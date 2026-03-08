"""
Company settings and backup routes
"""
from fastapi import APIRouter, HTTPException, Depends, UploadFile, File
from datetime import datetime, timezone
import base64

from core.database import db
from core.security import get_current_user
from models.user import User, UserRole
from models.company import CompanySettings, generate_support_code
from schemas.company import CompanySettingsUpdate
from services.activity_service import log_activity

router = APIRouter(tags=["Company"])


@router.get("/company/info")
async def get_company_info(current_user: User = Depends(get_current_user)):
    """Get company info including support code"""
    company = await db.companies.find_one({"id": current_user.company_id}, {"_id": 0})
    if not company:
        raise HTTPException(status_code=404, detail="الشركة غير موجودة")
    
    if not company.get('support_code'):
        support_code = generate_support_code()
        await db.companies.update_one({"id": current_user.company_id}, {"$set": {"support_code": support_code}})
        company['support_code'] = support_code
    
    return {
        "id": company.get("id"),
        "company_name": company.get("company_name"),
        "support_code": company.get("support_code"),
        "subscription_status": company.get("subscription_status"),
        "subscription_type": company.get("subscription_type"),
        "subscription_end": company.get("subscription_end"),
        "created_at": company.get("created_at")
    }


@router.get("/settings/company")
async def get_company_settings(current_user: User = Depends(get_current_user)):
    """Get company settings"""
    settings = await db.company_settings.find_one({"company_id": current_user.company_id}, {"_id": 0})
    if not settings:
        default_settings = CompanySettings(company_id=current_user.company_id)
        doc = default_settings.model_dump()
        doc['updated_at'] = doc['updated_at'].isoformat()
        await db.company_settings.insert_one(doc)
        return default_settings
    
    if isinstance(settings.get('updated_at'), str):
        settings['updated_at'] = datetime.fromisoformat(settings['updated_at'])
    
    return CompanySettings(**settings)


@router.put("/settings/company")
async def update_company_settings(settings_data: CompanySettingsUpdate, current_user: User = Depends(get_current_user)):
    """Update company settings"""
    if current_user.role != UserRole.GENERAL_MANAGER:
        raise HTTPException(status_code=403, detail="ليس لديك صلاحية لتحديث الإعدادات")
    
    update_dict = {k: v for k, v in settings_data.model_dump().items() if v is not None}
    update_dict['updated_at'] = datetime.now(timezone.utc).isoformat()
    
    existing = await db.company_settings.find_one({"company_id": current_user.company_id}, {"_id": 0})
    if existing:
        await db.company_settings.update_one({"company_id": current_user.company_id}, {"$set": update_dict})
    else:
        default_settings = CompanySettings(company_id=current_user.company_id, **update_dict)
        doc = default_settings.model_dump()
        doc['updated_at'] = doc['updated_at'].isoformat()
        await db.company_settings.insert_one(doc)
    
    await log_activity(None, current_user.id, current_user.company_id, "update_settings", "تم تحديث إعدادات الشركة")
    
    return {"message": "تم تحديث الإعدادات بنجاح"}


@router.post("/settings/company/logo")
async def upload_company_logo(file: UploadFile = File(...), current_user: User = Depends(get_current_user)):
    """Upload company logo"""
    if current_user.role != UserRole.GENERAL_MANAGER:
        raise HTTPException(status_code=403, detail="ليس لديك صلاحية لرفع الشعار")
    
    contents = await file.read()
    file_data = base64.b64encode(contents).decode('utf-8')
    logo_url = f"data:{file.content_type};base64,{file_data}"
    
    update_dict = {
        'company_logo': logo_url,
        'updated_at': datetime.now(timezone.utc).isoformat()
    }
    
    existing = await db.company_settings.find_one({"company_id": current_user.company_id}, {"_id": 0})
    if existing:
        await db.company_settings.update_one({"company_id": current_user.company_id}, {"$set": update_dict})
    else:
        default_settings = CompanySettings(company_id=current_user.company_id, company_logo=logo_url)
        doc = default_settings.model_dump()
        doc['updated_at'] = doc['updated_at'].isoformat()
        await db.company_settings.insert_one(doc)
    
    await log_activity(None, current_user.id, current_user.company_id, "upload_logo", "تم رفع شعار الشركة")
    
    return {"message": "تم رفع الشعار بنجاح", "logo_url": logo_url}


@router.get("/backup/export")
async def export_backup(current_user: User = Depends(get_current_user)):
    """Export backup data"""
    if current_user.role != UserRole.GENERAL_MANAGER:
        raise HTTPException(status_code=403, detail="ليس لديك صلاحية للنسخ الاحتياطي")
    
    company_filter = {"company_id": current_user.company_id}
    backup_data = {
        "projects": await db.projects.find(company_filter, {"_id": 0}).to_list(10000),
        "users": await db.users.find(company_filter, {"_id": 0, "password": 0}).to_list(10000),
        "workers": await db.workers.find(company_filter, {"_id": 0}).to_list(10000),
        "expenses": await db.expenses.find(company_filter, {"_id": 0}).to_list(10000),
        "invoices": await db.invoices.find(company_filter, {"_id": 0}).to_list(10000),
        "notes": await db.notes.find(company_filter, {"_id": 0}).to_list(10000),
        "messages": await db.messages.find(company_filter, {"_id": 0}).to_list(10000),
        "exported_at": datetime.now(timezone.utc).isoformat(),
        "company_id": current_user.company_id
    }
    
    await log_activity(None, current_user.id, current_user.company_id, "export_backup", "تم تصدير نسخة احتياطية من البيانات")
    
    return backup_data


@router.post("/backup/import")
async def import_backup(backup_data: dict, current_user: User = Depends(get_current_user)):
    """Import backup data"""
    if current_user.role != UserRole.GENERAL_MANAGER:
        raise HTTPException(status_code=403, detail="ليس لديك صلاحية للاستيراد")
    
    try:
        if "projects" in backup_data:
            for project in backup_data["projects"]:
                if project.get("company_id") == current_user.company_id:
                    existing = await db.projects.find_one({"id": project["id"]}, {"_id": 0})
                    if not existing:
                        await db.projects.insert_one(project)
        
        if "workers" in backup_data:
            for worker in backup_data["workers"]:
                if worker.get("company_id") == current_user.company_id:
                    existing = await db.workers.find_one({"id": worker["id"]}, {"_id": 0})
                    if not existing:
                        await db.workers.insert_one(worker)
        
        if "expenses" in backup_data:
            for expense in backup_data["expenses"]:
                if expense.get("company_id") == current_user.company_id:
                    existing = await db.expenses.find_one({"id": expense["id"]}, {"_id": 0})
                    if not existing:
                        await db.expenses.insert_one(expense)
        
        if "invoices" in backup_data:
            for invoice in backup_data["invoices"]:
                if invoice.get("company_id") == current_user.company_id:
                    existing = await db.invoices.find_one({"id": invoice["id"]}, {"_id": 0})
                    if not existing:
                        await db.invoices.insert_one(invoice)
        
        if "notes" in backup_data:
            for note in backup_data["notes"]:
                if note.get("company_id") == current_user.company_id:
                    existing = await db.notes.find_one({"id": note["id"]}, {"_id": 0})
                    if not existing:
                        await db.notes.insert_one(note)
        
        await log_activity(None, current_user.id, current_user.company_id, "import_backup", "تم استيراد نسخة احتياطية")
        
        return {"message": "تم استيراد البيانات بنجاح", "success": True}
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"فشل في استيراد البيانات: {str(e)}")
