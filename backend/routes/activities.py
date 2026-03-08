"""
Activity and Dashboard routes
"""
from fastapi import APIRouter, HTTPException, Depends
from typing import Optional
from datetime import datetime

from core.database import db
from core.security import get_current_user
from models.user import User, UserRole

router = APIRouter(tags=["Activities & Dashboard"])


@router.get("/activities")
async def get_activities(project_id: Optional[str] = None, current_user: User = Depends(get_current_user)):
    """Get activity logs"""
    query = {"company_id": current_user.company_id}
    if project_id:
        query["project_id"] = project_id
    activities = await db.activity_logs.find(query, {"_id": 0}).sort("created_at", -1).limit(100).to_list(100)
    
    for activity in activities:
        if isinstance(activity.get('created_at'), str):
            activity['created_at'] = datetime.fromisoformat(activity['created_at'])
    
    return activities


@router.get("/employee-activities")
async def get_employee_activities(
    target_type: Optional[str] = None,
    action: Optional[str] = None,
    user_id: Optional[str] = None,
    limit: int = 100,
    current_user: User = Depends(get_current_user)
):
    """Get employee activity logs (general manager and project supervisor only)"""
    if current_user.role not in [UserRole.GENERAL_MANAGER, UserRole.PROJECT_SUPERVISOR]:
        raise HTTPException(status_code=403, detail="ليس لديك صلاحية لعرض سجل المراقبة")
    
    query = {"company_id": current_user.company_id}
    if target_type:
        query["target_type"] = target_type
    if action:
        query["action"] = action
    if user_id:
        query["user_id"] = user_id
    
    activities = await db.employee_activity_logs.find(query, {"_id": 0}).sort("created_at", -1).limit(limit).to_list(limit)
    
    for activity in activities:
        if isinstance(activity.get('created_at'), str):
            activity['created_at'] = datetime.fromisoformat(activity['created_at'])
    
    return activities


@router.get("/employee-activities/stats")
async def get_employee_activities_stats(current_user: User = Depends(get_current_user)):
    """Get employee activity statistics"""
    if current_user.role not in [UserRole.GENERAL_MANAGER, UserRole.PROJECT_SUPERVISOR]:
        raise HTTPException(status_code=403, detail="ليس لديك صلاحية لعرض الإحصائيات")
    
    pipeline = [
        {"$match": {"company_id": current_user.company_id}},
        {"$group": {
            "_id": {"user_id": "$user_id", "user_name": "$user_name"},
            "total_actions": {"$sum": 1},
            "adds": {"$sum": {"$cond": [{"$eq": ["$action", "add"]}, 1, 0]}},
            "updates": {"$sum": {"$cond": [{"$eq": ["$action", "update"]}, 1, 0]}},
            "deletes": {"$sum": {"$cond": [{"$eq": ["$action", "delete"]}, 1, 0]}}
        }}
    ]
    
    stats = await db.employee_activity_logs.aggregate(pipeline).to_list(100)
    
    return [
        {
            "user_id": s["_id"]["user_id"],
            "user_name": s["_id"]["user_name"],
            "total_actions": s["total_actions"],
            "adds": s["adds"],
            "updates": s["updates"],
            "deletes": s["deletes"]
        }
        for s in stats
    ]


@router.get("/dashboard/stats")
async def get_dashboard_stats(current_user: User = Depends(get_current_user)):
    """Get dashboard statistics"""
    total_projects = await db.projects.count_documents({"company_id": current_user.company_id})
    active_projects = await db.projects.count_documents({"company_id": current_user.company_id, "status": "active"})
    total_workers = await db.workers.count_documents({"company_id": current_user.company_id, "status": "active"})
    
    projects = await db.projects.find({"company_id": current_user.company_id}, {"_id": 0, "budget": 1, "spent": 1}).to_list(1000)
    total_budget = sum(p.get('budget', 0) for p in projects)
    total_spent = sum(p.get('spent', 0) for p in projects)
    
    unread_notifications = await db.notifications.count_documents({"user_id": current_user.id, "company_id": current_user.company_id, "read": False})
    unread_messages = await db.messages.count_documents({"receiver_id": current_user.id, "company_id": current_user.company_id, "read": False})
    
    return {
        "total_projects": total_projects,
        "active_projects": active_projects,
        "total_workers": total_workers,
        "total_budget": total_budget,
        "total_spent": total_spent,
        "unread_notifications": unread_notifications,
        "unread_messages": unread_messages
    }


@router.get("/my-groups")
async def get_my_supervised_groups(current_user: User = Depends(get_current_user)):
    """Get groups supervised by current user"""
    groups = await db.worker_groups.find(
        {"supervisor_id": current_user.id, "company_id": current_user.company_id},
        {"_id": 0}
    ).to_list(100)
    
    for group in groups:
        if isinstance(group.get('created_at'), str):
            group['created_at'] = datetime.fromisoformat(group['created_at'])
        if isinstance(group.get('updated_at'), str):
            group['updated_at'] = datetime.fromisoformat(group['updated_at'])
        
        project = await db.projects.find_one({"id": group['project_id']}, {"_id": 0, "name": 1})
        group['project_name'] = project.get('name') if project else 'غير معروف'
        group['member_count'] = len(group.get('members', []))
    
    return groups
