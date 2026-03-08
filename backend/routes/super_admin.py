"""
Super Admin routes
"""
from fastapi import APIRouter, HTTPException, Query
from pydantic import BaseModel, EmailStr
from datetime import datetime, timezone, timedelta
from typing import Optional
import uuid
import secrets
import asyncio
import resend

from core.database import db
from core.security import get_password_hash, create_access_token
from core.config import SUPER_ADMIN_KEY, SUPER_ADMIN_EMAIL, RESEND_API_KEY
from models.user import User, UserRole
from models.company import Company, ActivationCode, generate_support_code
from schemas.company import ActivationCodeCreate, CompanyCreateByAdmin, RenewSubscriptionRequest

router = APIRouter(prefix="/super-admin", tags=["Super Admin"])

# Store for password reset codes
password_reset_codes = {}

# Initialize resend
if RESEND_API_KEY:
    resend.api_key = RESEND_API_KEY


async def get_current_super_admin_key():
    """Get current super admin key from database or fallback to env"""
    settings = await db.super_admin_settings.find_one({}, {"_id": 0})
    if settings and settings.get('admin_key'):
        return settings['admin_key']
    return SUPER_ADMIN_KEY


async def verify_super_admin(key: str):
    """Verify super admin key"""
    current_key = await get_current_super_admin_key()
    if key != current_key:
        raise HTTPException(status_code=403, detail="غير مصرح")


class PasswordChangeRequest(BaseModel):
    current_key: str


class PasswordChangeConfirm(BaseModel):
    verification_code: str
    new_key: str


class SupportAccessRequest(BaseModel):
    super_key: str
    company_id: str


@router.post("/request-key-change")
async def request_super_admin_key_change(request: PasswordChangeRequest):
    """Request to change super admin key"""
    current_key = await get_current_super_admin_key()
    if request.current_key != current_key:
        raise HTTPException(status_code=403, detail="المفتاح الحالي غير صحيح")
    
    verification_code = ''.join([str(secrets.randbelow(10)) for _ in range(6)])
    
    password_reset_codes['super_admin'] = {
        'code': verification_code,
        'expires_at': datetime.now(timezone.utc) + timedelta(minutes=10)
    }
    
    if RESEND_API_KEY:
        try:
            params = {
                "from": "onboarding@resend.dev",
                "to": [SUPER_ADMIN_EMAIL],
                "subject": "رمز تأكيد تغيير مفتاح Super Admin",
                "html": f"""
                <div dir="rtl" style="font-family: Arial, sans-serif; padding: 20px; background-color: #f5f5f5;">
                    <div style="max-width: 500px; margin: 0 auto; background: white; padding: 30px; border-radius: 10px; box-shadow: 0 2px 10px rgba(0,0,0,0.1);">
                        <h2 style="color: #0F172A; margin-bottom: 20px;">تغيير مفتاح Super Admin</h2>
                        <p style="color: #666; margin-bottom: 20px;">تم طلب تغيير مفتاح Super Admin. استخدم الرمز التالي للتأكيد:</p>
                        <div style="background: #F59E0B; color: #0F172A; font-size: 32px; font-weight: bold; padding: 20px; text-align: center; border-radius: 8px; letter-spacing: 8px;">
                            {verification_code}
                        </div>
                        <p style="color: #999; font-size: 12px; margin-top: 20px;">هذا الرمز صالح لمدة 10 دقائق فقط.</p>
                    </div>
                </div>
                """
            }
            await asyncio.to_thread(resend.Emails.send, params)
            return {
                "message": "تم إرسال رمز التأكيد إلى بريدك الإلكتروني",
                "email": SUPER_ADMIN_EMAIL[:3] + "***@" + SUPER_ADMIN_EMAIL.split('@')[1]
            }
        except Exception as e:
            return {
                "message": "تم إنشاء رمز التأكيد (البريد غير مفعل)",
                "verification_code": verification_code,
                "note": "هذا للاختبار فقط"
            }
    else:
        return {
            "message": "تم إنشاء رمز التأكيد (البريد غير مفعل)",
            "verification_code": verification_code
        }


@router.post("/forgot-key")
async def forgot_super_admin_key():
    """Request key reset via email"""
    verification_code = ''.join([str(secrets.randbelow(10)) for _ in range(6)])
    
    password_reset_codes['super_admin_forgot'] = {
        'code': verification_code,
        'expires_at': datetime.now(timezone.utc) + timedelta(minutes=10)
    }
    
    if RESEND_API_KEY:
        try:
            params = {
                "from": "onboarding@resend.dev",
                "to": [SUPER_ADMIN_EMAIL],
                "subject": "استعادة مفتاح Super Admin",
                "html": f"""
                <div dir="rtl" style="font-family: Arial, sans-serif; padding: 20px; background-color: #f5f5f5;">
                    <div style="max-width: 500px; margin: 0 auto; background: white; padding: 30px; border-radius: 10px;">
                        <h2 style="color: #dc2626;">استعادة مفتاح Super Admin</h2>
                        <p>رمز الاستعادة:</p>
                        <div style="background: #dc2626; color: white; font-size: 32px; font-weight: bold; padding: 20px; text-align: center; border-radius: 8px; letter-spacing: 8px;">
                            {verification_code}
                        </div>
                        <p style="font-size: 12px; color: #999;">صالح لمدة 10 دقائق</p>
                    </div>
                </div>
                """
            }
            await asyncio.to_thread(resend.Emails.send, params)
            return {
                "message": "تم إرسال رمز الاستعادة إلى بريدك الإلكتروني",
                "email": SUPER_ADMIN_EMAIL[:3] + "***@" + SUPER_ADMIN_EMAIL.split('@')[1]
            }
        except:
            return {
                "message": "تم إنشاء رمز الاستعادة (البريد غير مفعل)",
                "verification_code": verification_code
            }
    else:
        return {
            "message": "تم إنشاء رمز الاستعادة (البريد غير مفعل)",
            "verification_code": verification_code
        }


@router.post("/reset-key")
async def reset_super_admin_key(request: PasswordChangeConfirm):
    """Reset super admin key with verification code"""
    stored = password_reset_codes.get('super_admin_forgot')
    if not stored:
        raise HTTPException(status_code=400, detail="لم يتم طلب استعادة المفتاح أو انتهت صلاحية الرمز")
    
    if datetime.now(timezone.utc) > stored['expires_at']:
        del password_reset_codes['super_admin_forgot']
        raise HTTPException(status_code=400, detail="انتهت صلاحية رمز الاستعادة")
    
    if request.verification_code != stored['code']:
        raise HTTPException(status_code=400, detail="رمز الاستعادة غير صحيح")
    
    if len(request.new_key) < 8:
        raise HTTPException(status_code=400, detail="المفتاح الجديد يجب أن يكون 8 أحرف على الأقل")
    
    await db.super_admin_settings.update_one(
        {},
        {"$set": {
            "admin_key": request.new_key,
            "email": SUPER_ADMIN_EMAIL,
            "updated_at": datetime.now(timezone.utc).isoformat()
        }},
        upsert=True
    )
    
    del password_reset_codes['super_admin_forgot']
    
    return {"message": "تم استعادة مفتاح Super Admin بنجاح"}


@router.post("/confirm-key-change")
async def confirm_super_admin_key_change(request: PasswordChangeConfirm):
    """Confirm and change super admin key"""
    stored = password_reset_codes.get('super_admin')
    if not stored:
        raise HTTPException(status_code=400, detail="لم يتم طلب تغيير المفتاح أو انتهت صلاحية الرمز")
    
    if datetime.now(timezone.utc) > stored['expires_at']:
        del password_reset_codes['super_admin']
        raise HTTPException(status_code=400, detail="انتهت صلاحية رمز التأكيد")
    
    if request.verification_code != stored['code']:
        raise HTTPException(status_code=400, detail="رمز التأكيد غير صحيح")
    
    if len(request.new_key) < 8:
        raise HTTPException(status_code=400, detail="المفتاح الجديد يجب أن يكون 8 أحرف على الأقل")
    
    await db.super_admin_settings.update_one(
        {},
        {"$set": {
            "admin_key": request.new_key,
            "email": SUPER_ADMIN_EMAIL,
            "updated_at": datetime.now(timezone.utc).isoformat()
        }},
        upsert=True
    )
    
    del password_reset_codes['super_admin']
    
    return {"message": "تم تغيير مفتاح Super Admin بنجاح"}


@router.get("/settings")
async def get_super_admin_settings(super_key: str):
    """Get super admin settings"""
    await verify_super_admin(super_key)
    
    return {
        "email": SUPER_ADMIN_EMAIL,
        "email_configured": bool(RESEND_API_KEY)
    }


@router.post("/activation-codes")
async def create_activation_code(code_data: ActivationCodeCreate, super_key: str):
    """Create a new activation code"""
    await verify_super_admin(super_key)
    
    code_str = f"PROJ-{datetime.now().year}-{str(uuid.uuid4())[:8].upper()}"
    
    if code_data.duration_days:
        duration = code_data.duration_days
    else:
        duration = 7 if code_data.subscription_type == "trial" else (30 if code_data.subscription_type == "monthly" else 365)
    
    activation_code = ActivationCode(
        code=code_str,
        subscription_type=code_data.subscription_type,
        duration_days=duration
    )
    
    doc = activation_code.model_dump()
    doc['created_at'] = doc['created_at'].isoformat()
    await db.activation_codes.insert_one(doc)
    
    return {"code": code_str, "subscription_type": code_data.subscription_type, "duration_days": duration}


@router.post("/companies")
async def create_company_by_admin(company_data: CompanyCreateByAdmin, super_key: str):
    """Create a new company directly"""
    await verify_super_admin(super_key)
    
    existing = await db.users.find_one({"email": company_data.admin_email}, {"_id": 0})
    if existing:
        raise HTTPException(status_code=400, detail="البريد الإلكتروني مستخدم بالفعل")
    
    if company_data.duration_days:
        duration = company_data.duration_days
    else:
        duration = 7 if company_data.subscription_type == "trial" else (30 if company_data.subscription_type == "monthly" else 365)
    
    subscription_end = datetime.now(timezone.utc) + timedelta(days=duration)
    company = Company(
        company_name=company_data.company_name,
        activation_code="ADMIN-CREATED",
        subscription_type=company_data.subscription_type,
        subscription_end=subscription_end
    )
    company_doc = company.model_dump()
    company_doc['subscription_start'] = company_doc['subscription_start'].isoformat()
    company_doc['subscription_end'] = company_doc['subscription_end'].isoformat()
    company_doc['created_at'] = company_doc['created_at'].isoformat()
    await db.companies.insert_one(company_doc)
    
    hashed_password = get_password_hash(company_data.admin_password)
    user = User(
        email=company_data.admin_email,
        full_name=company_data.admin_full_name,
        role=UserRole.GENERAL_MANAGER,
        company_id=company.id
    )
    
    user_doc = user.model_dump()
    user_doc['created_at'] = user_doc['created_at'].isoformat()
    user_doc['password'] = hashed_password
    
    await db.users.insert_one(user_doc)
    
    return {
        "message": "تم إنشاء الشركة بنجاح",
        "company_id": company.id,
        "company_name": company_data.company_name,
        "admin_email": company_data.admin_email,
        "subscription_type": company_data.subscription_type,
        "subscription_end": subscription_end.isoformat()
    }


@router.get("/activation-codes")
async def get_activation_codes(super_key: str):
    """Get all activation codes"""
    await verify_super_admin(super_key)
    
    codes = await db.activation_codes.find({}, {"_id": 0}).to_list(1000)
    for code in codes:
        if isinstance(code.get('created_at'), str):
            code['created_at'] = datetime.fromisoformat(code['created_at'])
        if code.get('used_at') and isinstance(code['used_at'], str):
            code['used_at'] = datetime.fromisoformat(code['used_at'])
    
    return codes


@router.get("/companies")
async def get_all_companies(super_key: str):
    """Get all companies"""
    await verify_super_admin(super_key)
    
    companies = await db.companies.find({}, {"_id": 0}).to_list(1000)
    for company in companies:
        if isinstance(company.get('created_at'), str):
            company['created_at'] = datetime.fromisoformat(company['created_at'])
        if isinstance(company.get('subscription_start'), str):
            company['subscription_start'] = datetime.fromisoformat(company['subscription_start'])
        if isinstance(company.get('subscription_end'), str):
            company['subscription_end'] = datetime.fromisoformat(company['subscription_end'])
        
        if not company.get('support_code'):
            support_code = generate_support_code()
            await db.companies.update_one({"id": company['id']}, {"$set": {"support_code": support_code}})
            company['support_code'] = support_code
        
        user_count = await db.users.count_documents({"company_id": company['id']})
        company['user_count'] = user_count
        
        project_count = await db.projects.count_documents({"company_id": company['id']})
        company['project_count'] = project_count
    
    return companies


@router.put("/companies/{company_id}/subscription")
async def update_company_subscription(
    company_id: str,
    subscription_status: str,
    subscription_end: Optional[str] = None,
    super_key: str = None
):
    """Update company subscription"""
    await verify_super_admin(super_key)
    
    update_data = {"subscription_status": subscription_status}
    if subscription_end:
        update_data['subscription_end'] = subscription_end
    
    await db.companies.update_one({"id": company_id}, {"$set": update_data})
    
    return {"message": "تم تحديث الاشتراك بنجاح"}


@router.post("/companies/{company_id}/renew")
async def renew_company_subscription(
    company_id: str,
    renew_data: RenewSubscriptionRequest,
    super_key: str
):
    """Renew company subscription"""
    await verify_super_admin(super_key)
    
    company = await db.companies.find_one({"id": company_id}, {"_id": 0})
    if not company:
        raise HTTPException(status_code=404, detail="الشركة غير موجودة")
    
    if renew_data.custom_days:
        duration = renew_data.custom_days
    else:
        duration = 7 if renew_data.subscription_type == "trial" else (30 if renew_data.subscription_type == "monthly" else 365)
    
    current_end = company.get('subscription_end')
    if isinstance(current_end, str):
        current_end = datetime.fromisoformat(current_end)
    
    if current_end and current_end > datetime.now(timezone.utc):
        new_end = current_end + timedelta(days=duration)
    else:
        new_end = datetime.now(timezone.utc) + timedelta(days=duration)
    
    await db.companies.update_one(
        {"id": company_id},
        {"$set": {
            "subscription_status": "active",
            "subscription_type": renew_data.subscription_type,
            "subscription_end": new_end.isoformat()
        }}
    )
    
    old_code = company.get('activation_code')
    if old_code and old_code != "ADMIN-CREATED":
        await db.activation_codes.update_one(
            {"code": old_code},
            {"$set": {
                "is_used": False,
                "used_by_company_id": None,
                "used_at": None
            }}
        )
    
    return {
        "message": "تم تجديد الاشتراك بنجاح",
        "company_id": company_id,
        "company_name": company.get('company_name'),
        "subscription_type": renew_data.subscription_type,
        "subscription_end": new_end.isoformat(),
        "days_added": duration
    }


@router.get("/companies/search")
async def search_companies(query: str, super_key: str):
    """Search companies"""
    await verify_super_admin(super_key)
    
    companies = await db.companies.find(
        {"$or": [
            {"company_name": {"$regex": query, "$options": "i"}},
            {"activation_code": {"$regex": query, "$options": "i"}},
            {"support_code": {"$regex": query, "$options": "i"}}
        ]},
        {"_id": 0}
    ).to_list(100)
    
    for company in companies:
        if isinstance(company.get('created_at'), str):
            company['created_at'] = datetime.fromisoformat(company['created_at'])
        if isinstance(company.get('subscription_start'), str):
            company['subscription_start'] = datetime.fromisoformat(company['subscription_start'])
        if isinstance(company.get('subscription_end'), str):
            company['subscription_end'] = datetime.fromisoformat(company['subscription_end'])
        
        if not company.get('support_code'):
            support_code = generate_support_code()
            await db.companies.update_one({"id": company['id']}, {"$set": {"support_code": support_code}})
            company['support_code'] = support_code
        
        user_count = await db.users.count_documents({"company_id": company['id']})
        company['user_count'] = user_count
        project_count = await db.projects.count_documents({"company_id": company['id']})
        company['project_count'] = project_count
    
    return companies


@router.get("/stats")
async def get_super_admin_stats(super_key: str):
    """Get super admin dashboard statistics"""
    await verify_super_admin(super_key)
    
    total_companies = await db.companies.count_documents({})
    active_companies = await db.companies.count_documents({"subscription_status": "active"})
    trial_companies = await db.companies.count_documents({"subscription_type": "trial"})
    expired_companies = await db.companies.count_documents({"subscription_status": "expired"})
    total_users = await db.users.count_documents({})
    total_projects = await db.projects.count_documents({})
    
    total_codes = await db.activation_codes.count_documents({})
    used_codes = await db.activation_codes.count_documents({"is_used": True})
    unused_codes = total_codes - used_codes
    
    return {
        "total_companies": total_companies,
        "active_companies": active_companies,
        "trial_companies": trial_companies,
        "expired_companies": expired_companies,
        "total_users": total_users,
        "total_projects": total_projects,
        "total_codes": total_codes,
        "used_codes": used_codes,
        "unused_codes": unused_codes
    }


@router.delete("/companies/{company_id}")
async def delete_company(company_id: str, super_key: str):
    """Delete a company and all related data"""
    await verify_super_admin(super_key)
    
    company = await db.companies.find_one({"id": company_id}, {"_id": 0})
    if not company:
        raise HTTPException(status_code=404, detail="الشركة غير موجودة")
    
    company_name = company.get('company_name', 'Unknown')
    
    await db.users.delete_many({"company_id": company_id})
    await db.projects.delete_many({"company_id": company_id})
    await db.workers.delete_many({"company_id": company_id})
    await db.worker_groups.delete_many({"company_id": company_id})
    await db.expenses.delete_many({"company_id": company_id})
    await db.invoices.delete_many({"company_id": company_id})
    await db.messages.delete_many({"company_id": company_id})
    await db.notes.delete_many({"company_id": company_id})
    await db.notifications.delete_many({"company_id": company_id})
    await db.files.delete_many({"company_id": company_id})
    await db.activity_logs.delete_many({"company_id": company_id})
    await db.company_settings.delete_many({"company_id": company_id})
    
    await db.companies.delete_one({"id": company_id})
    
    return {"message": f"تم حذف الشركة '{company_name}' وجميع بياناتها بنجاح"}


@router.post("/support-access")
async def support_access_login(request: SupportAccessRequest):
    """Secret endpoint for Super Admin to access any company"""
    await verify_super_admin(request.super_key)
    
    company = await db.companies.find_one({"id": request.company_id}, {"_id": 0})
    if not company:
        raise HTTPException(status_code=404, detail="الشركة غير موجودة")
    
    support_user_id = f"support_{request.company_id}"
    
    access_token = create_access_token(
        data={
            "sub": support_user_id,
            "is_support": True,
            "company_id": request.company_id
        }
    )
    
    support_user = {
        "id": support_user_id,
        "email": "support@system.admin",
        "full_name": "دعم النظام",
        "role": "general_manager",
        "company_id": request.company_id,
        "is_support": True
    }
    
    return {
        "access_token": access_token,
        "token_type": "bearer",
        "user": support_user,
        "company_name": company.get('company_name', '')
    }



# ============ Enterprise Audit Logs ============

@router.get("/audit-logs")
async def get_audit_logs(
    super_key: str,
    company_id: Optional[str] = None,
    action: Optional[str] = None,
    level: Optional[str] = None,
    limit: int = Query(100, le=1000),
    skip: int = 0
):
    """Get audit logs (Super Admin only)"""
    await verify_super_admin(super_key)
    
    query = {}
    if company_id:
        query["company_id"] = company_id
    if action:
        query["action"] = {"$regex": action, "$options": "i"}
    if level:
        query["level"] = level
    
    logs = await db.audit_logs.find(
        query,
        {"_id": 0}
    ).sort("created_at", -1).skip(skip).limit(limit).to_list(limit)
    
    total = await db.audit_logs.count_documents(query)
    
    return {
        "logs": logs,
        "total": total,
        "limit": limit,
        "skip": skip
    }


@router.get("/audit-logs/stats")
async def get_audit_logs_stats(super_key: str):
    """Get audit logs statistics"""
    await verify_super_admin(super_key)
    
    total_logs = await db.audit_logs.count_documents({})
    error_logs = await db.audit_logs.count_documents({"level": "error"})
    warning_logs = await db.audit_logs.count_documents({"level": "warning"})
    
    # Get logs by action type
    pipeline = [
        {"$group": {"_id": "$action", "count": {"$sum": 1}}},
        {"$sort": {"count": -1}},
        {"$limit": 10}
    ]
    top_actions = await db.audit_logs.aggregate(pipeline).to_list(10)
    
    return {
        "total_logs": total_logs,
        "error_logs": error_logs,
        "warning_logs": warning_logs,
        "top_actions": [{"action": a["_id"], "count": a["count"]} for a in top_actions]
    }


@router.get("/system-metrics")
async def get_system_metrics(super_key: str):
    """Get system metrics for monitoring"""
    await verify_super_admin(super_key)
    
    import psutil
    
    # Database stats
    collections_stats = {}
    collections = ["companies", "users", "projects", "workers", "worker_groups", 
                   "expenses", "invoices", "messages", "notifications", "audit_logs"]
    for coll in collections:
        try:
            count = await db[coll].count_documents({})
            collections_stats[coll] = count
        except:
            collections_stats[coll] = 0
    
    # System stats
    memory = psutil.virtual_memory()
    disk = psutil.disk_usage('/')
    
    return {
        "timestamp": datetime.now(timezone.utc).isoformat(),
        "database": {
            "collections": collections_stats,
            "total_documents": sum(collections_stats.values())
        },
        "system": {
            "cpu_percent": psutil.cpu_percent(),
            "memory_percent": memory.percent,
            "memory_available_gb": round(memory.available / (1024**3), 2),
            "disk_percent": disk.percent,
            "disk_free_gb": round(disk.free / (1024**3), 2)
        }
    }
