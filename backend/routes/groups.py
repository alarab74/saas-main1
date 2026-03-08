"""
Worker Groups routes
"""
from fastapi import APIRouter, HTTPException, Depends, Query
from typing import List, Optional
from datetime import datetime, timezone

from core.database import db
from core.security import get_current_user
from models.user import User, UserRole
from models.worker import WorkerGroup
from schemas.worker import WorkerGroupCreate, WorkerGroupUpdate
from services.activity_service import log_activity

router = APIRouter(prefix="/groups", tags=["Worker Groups"])


@router.get("")
async def get_worker_groups(project_id: Optional[str] = None, current_user: User = Depends(get_current_user)):
    """Get all worker groups"""
    query = {"company_id": current_user.company_id}
    if project_id:
        query["project_id"] = project_id
    
    groups = await db.worker_groups.find(query, {"_id": 0}).to_list(1000)
    
    for group in groups:
        if isinstance(group.get('created_at'), str):
            group['created_at'] = datetime.fromisoformat(group['created_at'])
        if isinstance(group.get('updated_at'), str):
            group['updated_at'] = datetime.fromisoformat(group['updated_at'])
        
        if group.get('supervisor_id'):
            supervisor = await db.users.find_one({"id": group['supervisor_id']}, {"_id": 0, "password": 0})
            group['supervisor'] = supervisor
        
        group['member_count'] = len(group.get('members', []))
        
        if group.get('members'):
            workers = await db.workers.find({"id": {"$in": group['members']}}, {"_id": 0}).to_list(100)
            group['member_details'] = workers
    
    return groups


@router.get("/{group_id}")
async def get_worker_group(group_id: str, current_user: User = Depends(get_current_user)):
    """Get a single worker group"""
    group = await db.worker_groups.find_one({"id": group_id, "company_id": current_user.company_id}, {"_id": 0})
    if not group:
        raise HTTPException(status_code=404, detail="الكروب غير موجود")
    
    if isinstance(group.get('created_at'), str):
        group['created_at'] = datetime.fromisoformat(group['created_at'])
    if isinstance(group.get('updated_at'), str):
        group['updated_at'] = datetime.fromisoformat(group['updated_at'])
    
    if group.get('supervisor_id'):
        supervisor = await db.users.find_one({"id": group['supervisor_id']}, {"_id": 0, "password": 0})
        group['supervisor'] = supervisor
    
    if group.get('members'):
        workers = await db.workers.find({"id": {"$in": group['members']}}, {"_id": 0}).to_list(100)
        group['member_details'] = workers
    
    group['member_count'] = len(group.get('members', []))
    
    return group


@router.post("")
async def create_worker_group(group_data: WorkerGroupCreate, current_user: User = Depends(get_current_user)):
    """Create a new worker group"""
    if current_user.role not in [UserRole.GENERAL_MANAGER, UserRole.PROJECT_SUPERVISOR, UserRole.WORK_SUPERVISOR]:
        raise HTTPException(status_code=403, detail="ليس لديك صلاحية لإنشاء كروب")
    
    group = WorkerGroup(**group_data.model_dump(), company_id=current_user.company_id)
    doc = group.model_dump()
    doc['created_at'] = doc['created_at'].isoformat()
    doc['updated_at'] = doc['updated_at'].isoformat()
    
    await db.worker_groups.insert_one(doc)
    await log_activity(group.project_id, current_user.id, current_user.company_id, "create_group", f"تم إنشاء كروب جديد: {group.name}")
    
    return {"id": group.id, "message": "تم إنشاء الكروب بنجاح"}


@router.put("/{group_id}")
async def update_worker_group(group_id: str, group_data: WorkerGroupUpdate, current_user: User = Depends(get_current_user)):
    """Update a worker group"""
    if current_user.role not in [UserRole.GENERAL_MANAGER, UserRole.PROJECT_SUPERVISOR, UserRole.WORK_SUPERVISOR]:
        raise HTTPException(status_code=403, detail="ليس لديك صلاحية لتعديل الكروب")
    
    group = await db.worker_groups.find_one({"id": group_id, "company_id": current_user.company_id}, {"_id": 0})
    if not group:
        raise HTTPException(status_code=404, detail="الكروب غير موجود")
    
    update_dict = {k: v for k, v in group_data.model_dump().items() if v is not None}
    update_dict['updated_at'] = datetime.now(timezone.utc).isoformat()
    
    await db.worker_groups.update_one({"id": group_id}, {"$set": update_dict})
    await log_activity(group['project_id'], current_user.id, current_user.company_id, "update_group", f"تم تحديث الكروب")
    
    return {"message": "تم تحديث الكروب بنجاح"}


@router.delete("/{group_id}")
async def delete_worker_group(group_id: str, current_user: User = Depends(get_current_user)):
    """Delete a worker group"""
    if current_user.role not in [UserRole.GENERAL_MANAGER, UserRole.PROJECT_SUPERVISOR, UserRole.WORK_SUPERVISOR]:
        raise HTTPException(status_code=403, detail="ليس لديك صلاحية لحذف الكروب")
    
    group = await db.worker_groups.find_one({"id": group_id, "company_id": current_user.company_id}, {"_id": 0})
    if group:
        await db.worker_groups.delete_one({"id": group_id})
        await log_activity(group['project_id'], current_user.id, current_user.company_id, "delete_group", f"تم حذف الكروب")
    
    return {"message": "تم حذف الكروب بنجاح"}


@router.post("/{group_id}/members/{worker_id}")
async def add_member_to_group(group_id: str, worker_id: str, current_user: User = Depends(get_current_user)):
    """Add a worker to group"""
    if current_user.role not in [UserRole.GENERAL_MANAGER, UserRole.PROJECT_SUPERVISOR, UserRole.WORK_SUPERVISOR]:
        raise HTTPException(status_code=403, detail="ليس لديك صلاحية لإضافة أعضاء")
    
    group = await db.worker_groups.find_one({"id": group_id, "company_id": current_user.company_id}, {"_id": 0})
    if not group:
        raise HTTPException(status_code=404, detail="الكروب غير موجود")
    
    worker = await db.workers.find_one({"id": worker_id, "company_id": current_user.company_id}, {"_id": 0})
    if not worker:
        raise HTTPException(status_code=404, detail="العامل غير موجود")
    
    members = group.get('members', [])
    if worker_id not in members:
        members.append(worker_id)
        await db.worker_groups.update_one(
            {"id": group_id},
            {"$set": {"members": members, "updated_at": datetime.now(timezone.utc).isoformat()}}
        )
        await log_activity(group['project_id'], current_user.id, current_user.company_id, "add_group_member", f"تم إضافة عامل للكروب: {worker['name']}")
    
    return {"message": "تم إضافة العامل للكروب بنجاح", "member_count": len(members)}


@router.delete("/{group_id}/members/{worker_id}")
async def remove_member_from_group(group_id: str, worker_id: str, current_user: User = Depends(get_current_user)):
    """Remove a worker from group"""
    if current_user.role not in [UserRole.GENERAL_MANAGER, UserRole.PROJECT_SUPERVISOR, UserRole.WORK_SUPERVISOR]:
        raise HTTPException(status_code=403, detail="ليس لديك صلاحية لإزالة أعضاء")
    
    group = await db.worker_groups.find_one({"id": group_id, "company_id": current_user.company_id}, {"_id": 0})
    if not group:
        raise HTTPException(status_code=404, detail="الكروب غير موجود")
    
    members = group.get('members', [])
    if worker_id in members:
        members.remove(worker_id)
        await db.worker_groups.update_one(
            {"id": group_id},
            {"$set": {"members": members, "updated_at": datetime.now(timezone.utc).isoformat()}}
        )
        await log_activity(group['project_id'], current_user.id, current_user.company_id, "remove_group_member", f"تم إزالة عامل من الكروب")
    
    return {"message": "تم إزالة العامل من الكروب بنجاح", "member_count": len(members)}


@router.put("/{group_id}/progress")
async def update_group_progress(
    group_id: str, 
    progress: float = Query(..., ge=0, le=100),
    current_user: User = Depends(get_current_user)
):
    """Update group progress"""
    group = await db.worker_groups.find_one({"id": group_id, "company_id": current_user.company_id}, {"_id": 0})
    if not group:
        raise HTTPException(status_code=404, detail="الكروب غير موجود")
    
    is_group_supervisor = group.get('supervisor_id') == current_user.id
    if current_user.role not in [UserRole.GENERAL_MANAGER, UserRole.PROJECT_SUPERVISOR] and not is_group_supervisor:
        raise HTTPException(status_code=403, detail="فقط المشرف يمكنه تحديث نسبة الإنجاز")
    
    old_progress = group.get('progress', 0)
    update_data = {
        "progress": progress,
        "updated_at": datetime.now(timezone.utc).isoformat()
    }
    
    if progress == 100:
        update_data['status'] = 'completed'
        update_data['actual_end_date'] = datetime.now(timezone.utc).strftime('%Y-%m-%d')
    
    await db.worker_groups.update_one({"id": group_id}, {"$set": update_data})
    await log_activity(group['project_id'], current_user.id, current_user.company_id, "update_group_progress", f"تم تحديث نسبة إنجاز الكروب من {old_progress}% إلى {progress}%")
    
    return {"message": "تم تحديث نسبة الإنجاز بنجاح", "progress": progress}
