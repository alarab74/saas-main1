"""
Project routes
"""
from fastapi import APIRouter, HTTPException, Depends, Query, UploadFile, File
from typing import List, Optional
from datetime import datetime, timezone
import base64
import os
import tempfile

from core.database import db
from core.security import get_current_user
from models.user import User, UserRole
from models.project import Project, ProjectFile
from schemas.project import ProjectCreate, ProjectUpdate
from services.activity_service import log_activity, log_employee_activity, create_notification
from services.drive_service import get_drive_service

router = APIRouter(prefix="/projects", tags=["Projects"])


@router.get("", response_model=List[Project])
async def get_projects(current_user: User = Depends(get_current_user)):
    """Get all projects for current company"""
    projects = await db.projects.find({"company_id": current_user.company_id}, {"_id": 0}).to_list(1000)
    
    for project in projects:
        if isinstance(project.get('created_at'), str):
            project['created_at'] = datetime.fromisoformat(project['created_at'])
    
    return projects


@router.post("", response_model=Project)
async def create_project(project_data: ProjectCreate, current_user: User = Depends(get_current_user)):
    """Create a new project"""
    if current_user.role not in [UserRole.GENERAL_MANAGER, UserRole.PROJECT_SUPERVISOR]:
        raise HTTPException(status_code=403, detail="ليس لديك صلاحية لإنشاء مشروع")
    
    project = Project(**project_data.model_dump(), company_id=current_user.company_id)
    doc = project.model_dump()
    doc['created_at'] = doc['created_at'].isoformat()
    
    await db.projects.insert_one(doc)
    await log_activity(project.id, current_user.id, current_user.company_id, "create_project", f"تم إنشاء مشروع جديد: {project.name}")
    await create_notification(project.manager_id, current_user.company_id, "مشروع جديد", f"تم إضافتك كمدير للمشروع: {project.name}")
    
    return project


@router.get("/{project_id}", response_model=Project)
async def get_project(project_id: str, current_user: User = Depends(get_current_user)):
    """Get a single project"""
    project = await db.projects.find_one({"id": project_id, "company_id": current_user.company_id}, {"_id": 0})
    if not project:
        raise HTTPException(status_code=404, detail="المشروع غير موجود")
    
    if isinstance(project.get('created_at'), str):
        project['created_at'] = datetime.fromisoformat(project['created_at'])
    
    return Project(**project)


@router.put("/{project_id}", response_model=Project)
async def update_project(project_id: str, update_data: ProjectUpdate, current_user: User = Depends(get_current_user)):
    """Update a project"""
    project = await db.projects.find_one({"id": project_id, "company_id": current_user.company_id}, {"_id": 0})
    if not project:
        raise HTTPException(status_code=404, detail="المشروع غير موجود")
    
    update_dict = {k: v for k, v in update_data.model_dump().items() if v is not None}
    if update_dict:
        await db.projects.update_one({"id": project_id, "company_id": current_user.company_id}, {"$set": update_dict})
        await log_activity(project_id, current_user.id, current_user.company_id, "update_project", f"تم تحديث بيانات المشروع")
    
    updated_project = await db.projects.find_one({"id": project_id}, {"_id": 0})
    if isinstance(updated_project.get('created_at'), str):
        updated_project['created_at'] = datetime.fromisoformat(updated_project['created_at'])
    
    return Project(**updated_project)


@router.put("/{project_id}/progress")
async def update_project_progress(project_id: str, progress: float = Query(..., ge=0, le=100), current_user: User = Depends(get_current_user)):
    """Update project progress (general manager only)"""
    if current_user.role != UserRole.GENERAL_MANAGER:
        raise HTTPException(status_code=403, detail="فقط المدير العام يمكنه تعديل نسبة الإنجاز")
    
    project = await db.projects.find_one({"id": project_id, "company_id": current_user.company_id}, {"_id": 0})
    if not project:
        raise HTTPException(status_code=404, detail="المشروع غير موجود")
    
    old_progress = project.get('progress', 0)
    await db.projects.update_one(
        {"id": project_id, "company_id": current_user.company_id}, 
        {"$set": {"progress": progress}}
    )
    await log_activity(project_id, current_user.id, current_user.company_id, "update_progress", f"تم تحديث نسبة الإنجاز من {old_progress}% إلى {progress}%")
    
    await log_employee_activity(
        company_id=current_user.company_id,
        user=current_user,
        action="update",
        target_type="project",
        target_id=project_id,
        target_name=project.get('name', ''),
        details={"field": "progress", "old_value": old_progress, "new_value": progress}
    )
    
    return {"message": "تم تحديث نسبة الإنجاز بنجاح", "progress": progress}


@router.delete("/{project_id}")
async def delete_project(project_id: str, current_user: User = Depends(get_current_user)):
    """Delete a project"""
    if current_user.role != UserRole.GENERAL_MANAGER:
        raise HTTPException(status_code=403, detail="ليس لديك صلاحية لحذف المشروع")
    
    await db.projects.delete_one({"id": project_id, "company_id": current_user.company_id})
    await log_activity(project_id, current_user.id, current_user.company_id, "delete_project", f"تم حذف المشروع")
    
    return {"message": "تم حذف المشروع بنجاح"}


@router.post("/{project_id}/files")
async def upload_project_file(
    project_id: str,
    file: UploadFile = File(...),
    file_type: str = Query(..., description="نوع الملف: contract, document, image"),
    current_user: User = Depends(get_current_user)
):
    """Upload a file to project via Google Drive"""
    project = await db.projects.find_one({"id": project_id, "company_id": current_user.company_id}, {"_id": 0})
    if not project:
        raise HTTPException(status_code=404, detail="المشروع غير موجود")
    
    service = await get_drive_service(current_user.company_id)
    if not service:
        raise HTTPException(status_code=400, detail="Google Drive غير مربوط. يرجى ربطه من الإعدادات.")
    
    settings = await db.drive_settings.find_one({"company_id": current_user.company_id}, {"_id": 0})
    root_folder_id = settings.get("root_folder_id")
    
    try:
        from googleapiclient.http import MediaFileUpload
        
        project_folder_id = project.get("drive_folder_id")
        if not project_folder_id:
            folder_metadata = {
                'name': f'مشروع: {project["name"]}',
                'mimeType': 'application/vnd.google-apps.folder',
                'parents': [root_folder_id]
            }
            folder = service.files().create(body=folder_metadata, fields='id').execute()
            project_folder_id = folder.get('id')
            await db.projects.update_one(
                {"id": project_id},
                {"$set": {"drive_folder_id": project_folder_id}}
            )
        
        file_content = await file.read()
        
        with tempfile.NamedTemporaryFile(delete=False) as temp_file:
            temp_file.write(file_content)
            temp_file_path = temp_file.name
        
        type_labels = {'contract': 'عقد', 'document': 'مستند', 'image': 'صورة'}
        type_label = type_labels.get(file_type, file_type)
        
        file_metadata = {
            'name': f'{type_label}_{file.filename}',
            'parents': [project_folder_id]
        }
        
        media = MediaFileUpload(temp_file_path, mimetype=file.content_type)
        uploaded_file = service.files().create(
            body=file_metadata,
            media_body=media,
            fields='id, webViewLink'
        ).execute()
        
        os.unlink(temp_file_path)
        
        file_info = {
            "id": uploaded_file.get('id'),
            "name": file.filename,
            "type": file_type,
            "link": uploaded_file.get('webViewLink'),
            "uploaded_at": datetime.now(timezone.utc).isoformat(),
            "uploaded_by": current_user.id
        }
        
        await db.projects.update_one(
            {"id": project_id},
            {"$push": {"files": file_info}}
        )
        
        await log_activity(project_id, current_user.id, current_user.company_id, "upload_file", f"تم رفع ملف: {file.filename}")
        
        return {"message": "تم رفع الملف بنجاح", "file": file_info}
    
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"فشل في رفع الملف: {str(e)}")


@router.get("/{project_id}/files")
async def get_project_files(project_id: str, current_user: User = Depends(get_current_user)):
    """Get project files"""
    project = await db.projects.find_one({"id": project_id, "company_id": current_user.company_id}, {"_id": 0})
    if not project:
        raise HTTPException(status_code=404, detail="المشروع غير موجود")
    
    return project.get("files", [])


@router.delete("/{project_id}/files/{file_id}")
async def delete_project_file(
    project_id: str,
    file_id: str,
    current_user: User = Depends(get_current_user)
):
    """Delete a project file"""
    project = await db.projects.find_one({"id": project_id, "company_id": current_user.company_id}, {"_id": 0})
    if not project:
        raise HTTPException(status_code=404, detail="المشروع غير موجود")
    
    service = await get_drive_service(current_user.company_id)
    if service:
        try:
            service.files().delete(fileId=file_id).execute()
        except:
            pass
    
    await db.projects.update_one(
        {"id": project_id},
        {"$pull": {"files": {"id": file_id}}}
    )
    
    await log_activity(project_id, current_user.id, current_user.company_id, "delete_file", f"تم حذف ملف من المشروع")
    
    return {"message": "تم حذف الملف بنجاح"}
