"""
Files routes
"""
from fastapi import APIRouter, HTTPException, Depends, UploadFile, File
from typing import List
from datetime import datetime
import base64

from core.database import db
from core.security import get_current_user
from models.user import User
from models.project import ProjectFile
from services.activity_service import log_activity

router = APIRouter(prefix="/files", tags=["Files"])


@router.post("/upload")
async def upload_file(
    project_id: str,
    file: UploadFile = File(...),
    current_user: User = Depends(get_current_user)
):
    """Upload a file"""
    contents = await file.read()
    file_data = base64.b64encode(contents).decode('utf-8')
    
    project_file = ProjectFile(
        project_id=project_id,
        company_id=current_user.company_id,
        filename=file.filename,
        file_type=file.content_type,
        file_size=len(contents),
        file_data=file_data,
        uploaded_by=current_user.id
    )
    
    doc = project_file.model_dump()
    doc['created_at'] = doc['created_at'].isoformat()
    
    await db.project_files.insert_one(doc)
    await log_activity(project_id, current_user.id, current_user.company_id, "upload_file", f"تم رفع ملف: {file.filename}")
    
    return {"id": project_file.id, "filename": file.filename, "message": "تم رفع الملف بنجاح"}


@router.get("/{project_id}")
async def get_project_files(project_id: str, current_user: User = Depends(get_current_user)):
    """Get all files for a project"""
    files = await db.project_files.find(
        {"project_id": project_id, "company_id": current_user.company_id},
        {"_id": 0, "file_data": 0}
    ).to_list(1000)
    
    for file_doc in files:
        if isinstance(file_doc.get('created_at'), str):
            file_doc['created_at'] = datetime.fromisoformat(file_doc['created_at'])
    
    return files


@router.get("/download/{file_id}")
async def download_file(file_id: str, current_user: User = Depends(get_current_user)):
    """Download a file"""
    file_doc = await db.project_files.find_one({"id": file_id, "company_id": current_user.company_id}, {"_id": 0})
    if not file_doc:
        raise HTTPException(status_code=404, detail="الملف غير موجود")
    
    return {
        "filename": file_doc['filename'],
        "file_type": file_doc['file_type'],
        "file_data": file_doc['file_data']
    }


@router.delete("/{file_id}")
async def delete_file(file_id: str, current_user: User = Depends(get_current_user)):
    """Delete a file"""
    file_doc = await db.project_files.find_one({"id": file_id, "company_id": current_user.company_id}, {"_id": 0})
    if file_doc:
        await db.project_files.delete_one({"id": file_id, "company_id": current_user.company_id})
        await log_activity(file_doc['project_id'], current_user.id, current_user.company_id, "delete_file", f"تم حذف ملف")
    
    return {"message": "تم حذف الملف بنجاح"}
