"""
Worker routes
"""
from fastapi import APIRouter, HTTPException, Depends, Query, UploadFile, File
from typing import List, Optional
from datetime import datetime, timezone
import base64
import uuid
import os
import tempfile

from core.database import db
from core.security import get_current_user
from models.user import User, UserRole
from models.worker import Worker, WorkerGroup
from schemas.worker import WorkerCreate, WorkerUpdate, WorkerGroupCreate, WorkerGroupUpdate
from services.activity_service import log_activity, log_employee_activity
from services.drive_service import get_drive_service

router = APIRouter(prefix="/workers", tags=["Workers"])


@router.get("", response_model=List[Worker])
async def get_workers(project_id: Optional[str] = None, current_user: User = Depends(get_current_user)):
    """Get all workers"""
    query = {"company_id": current_user.company_id}
    if project_id:
        query["project_id"] = project_id
    workers = await db.workers.find(query, {"_id": 0}).to_list(1000)
    
    for worker in workers:
        if isinstance(worker.get('created_at'), str):
            worker['created_at'] = datetime.fromisoformat(worker['created_at'])
        if isinstance(worker.get('updated_at'), str):
            worker['updated_at'] = datetime.fromisoformat(worker['updated_at'])
    
    return workers


@router.get("/{worker_id}")
async def get_worker(worker_id: str, current_user: User = Depends(get_current_user)):
    """Get a single worker"""
    worker = await db.workers.find_one({"id": worker_id, "company_id": current_user.company_id}, {"_id": 0})
    if not worker:
        raise HTTPException(status_code=404, detail="العامل غير موجود")
    
    if isinstance(worker.get('created_at'), str):
        worker['created_at'] = datetime.fromisoformat(worker['created_at'])
    
    return worker


@router.post("", response_model=Worker)
async def create_worker(worker_data: WorkerCreate, current_user: User = Depends(get_current_user)):
    """Create a new worker"""
    worker = Worker(
        **worker_data.model_dump(), 
        company_id=current_user.company_id,
        created_by=current_user.id
    )
    doc = worker.model_dump()
    doc['created_at'] = doc['created_at'].isoformat()
    
    await db.workers.insert_one(doc)
    await log_activity(worker.project_id, current_user.id, current_user.company_id, "add_worker", f"تم إضافة عامل جديد: {worker.name}")
    
    await log_employee_activity(
        company_id=current_user.company_id,
        user=current_user,
        action="add",
        target_type="worker",
        target_id=worker.id,
        target_name=worker.name,
        details={"project_id": worker.project_id, "role": worker.role}
    )
    
    return worker


@router.put("/{worker_id}")
async def update_worker(worker_id: str, worker_data: WorkerUpdate, current_user: User = Depends(get_current_user)):
    """Update a worker"""
    old_worker = await db.workers.find_one({"id": worker_id, "company_id": current_user.company_id}, {"_id": 0})
    if not old_worker:
        raise HTTPException(status_code=404, detail="العامل غير موجود")
    
    update_dict = {k: v for k, v in worker_data.model_dump().items() if v is not None}
    update_dict['updated_at'] = datetime.now(timezone.utc).isoformat()
    update_dict['updated_by'] = current_user.id
    
    await db.workers.update_one(
        {"id": worker_id, "company_id": current_user.company_id}, 
        {"$set": update_dict}
    )
    await log_activity(old_worker.get('project_id'), current_user.id, current_user.company_id, "update_worker", f"تم تحديث بيانات العامل: {old_worker.get('name')}")
    
    await log_employee_activity(
        company_id=current_user.company_id,
        user=current_user,
        action="update",
        target_type="worker",
        target_id=worker_id,
        target_name=old_worker.get('name', ''),
        details={"changes": update_dict, "old_values": {k: old_worker.get(k) for k in update_dict.keys() if k not in ['updated_at', 'updated_by']}}
    )
    
    return {"message": "تم التحديث بنجاح"}


@router.delete("/{worker_id}")
async def delete_worker(worker_id: str, current_user: User = Depends(get_current_user)):
    """Delete a worker"""
    worker = await db.workers.find_one({"id": worker_id, "company_id": current_user.company_id}, {"_id": 0})
    if worker:
        await db.workers.delete_one({"id": worker_id, "company_id": current_user.company_id})
        await db.worker_groups.update_many(
            {"company_id": current_user.company_id},
            {"$pull": {"members": worker_id}}
        )
        await log_activity(worker['project_id'], current_user.id, current_user.company_id, "delete_worker", f"تم حذف العامل: {worker.get('name')}")
        
        await log_employee_activity(
            company_id=current_user.company_id,
            user=current_user,
            action="delete",
            target_type="worker",
            target_id=worker_id,
            target_name=worker.get('name', ''),
            details={"deleted_data": worker}
        )
    
    return {"message": "تم الحذف بنجاح"}


# Worker Documents (Local Storage - Base64)
@router.post("/{worker_id}/upload-document")
async def upload_worker_document_local(
    worker_id: str,
    file: UploadFile = File(...),
    document_type: str = Query("other", description="نوع الوثيقة: id_card, passport, certificate, contract, other"),
    current_user: User = Depends(get_current_user)
):
    """Upload a document for worker - local storage"""
    worker = await db.workers.find_one({"id": worker_id, "company_id": current_user.company_id}, {"_id": 0})
    if not worker:
        raise HTTPException(status_code=404, detail="العامل غير موجود")
    
    file_content = await file.read()
    file_data = base64.b64encode(file_content).decode('utf-8')
    
    document_info = {
        "id": str(uuid.uuid4()),
        "name": file.filename,
        "type": document_type,
        "file_type": file.content_type,
        "file_size": len(file_content),
        "file_data": file_data,
        "uploaded_at": datetime.now(timezone.utc).isoformat(),
        "uploaded_by": current_user.id
    }
    
    await db.workers.update_one(
        {"id": worker_id, "company_id": current_user.company_id},
        {"$push": {"documents": document_info}}
    )
    
    await log_employee_activity(
        company_id=current_user.company_id,
        user=current_user,
        action="add",
        target_type="worker_document",
        target_id=worker_id,
        target_name=worker.get("name", ""),
        details={"document_type": document_type, "filename": file.filename}
    )
    
    return {
        "message": "تم رفع الوثيقة بنجاح",
        "document": {
            "id": document_info["id"],
            "name": document_info["name"],
            "type": document_info["type"],
            "file_type": document_info["file_type"],
            "uploaded_at": document_info["uploaded_at"]
        }
    }


@router.get("/{worker_id}/documents")
async def get_worker_documents(worker_id: str, current_user: User = Depends(get_current_user)):
    """Get worker documents"""
    worker = await db.workers.find_one({"id": worker_id, "company_id": current_user.company_id}, {"_id": 0})
    if not worker:
        raise HTTPException(status_code=404, detail="العامل غير موجود")
    
    documents = worker.get("documents") or []
    return [
        {
            "id": doc.get("id"),
            "name": doc.get("name"),
            "type": doc.get("type"),
            "file_type": doc.get("file_type"),
            "file_size": doc.get("file_size"),
            "uploaded_at": doc.get("uploaded_at"),
            "link": doc.get("link")
        }
        for doc in documents
    ]


@router.get("/{worker_id}/documents/{document_id}/download")
async def download_worker_document(
    worker_id: str,
    document_id: str,
    current_user: User = Depends(get_current_user)
):
    """Download a worker document"""
    worker = await db.workers.find_one({"id": worker_id, "company_id": current_user.company_id}, {"_id": 0})
    if not worker:
        raise HTTPException(status_code=404, detail="العامل غير موجود")
    
    documents = worker.get("documents", [])
    document = next((d for d in documents if d.get("id") == document_id), None)
    
    if not document:
        raise HTTPException(status_code=404, detail="الوثيقة غير موجودة")
    
    return {
        "filename": document.get("name"),
        "file_type": document.get("file_type"),
        "file_data": document.get("file_data")
    }


@router.delete("/{worker_id}/documents/{document_id}/remove")
async def remove_worker_document(
    worker_id: str,
    document_id: str,
    current_user: User = Depends(get_current_user)
):
    """Remove a worker document"""
    worker = await db.workers.find_one({"id": worker_id, "company_id": current_user.company_id}, {"_id": 0})
    if not worker:
        raise HTTPException(status_code=404, detail="العامل غير موجود")
    
    await db.workers.update_one(
        {"id": worker_id, "company_id": current_user.company_id},
        {"$pull": {"documents": {"id": document_id}}}
    )
    
    await log_employee_activity(
        company_id=current_user.company_id,
        user=current_user,
        action="delete",
        target_type="worker_document",
        target_id=worker_id,
        target_name=worker.get("name", ""),
        details={"document_id": document_id}
    )
    
    return {"message": "تم حذف الوثيقة بنجاح"}
