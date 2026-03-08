"""
Activity logging service
"""
from typing import Optional
from datetime import datetime, timezone
from core.database import db
from models.activity import ActivityLog, EmployeeActivityLog
from models.user import User
from models.communication import Notification


async def log_activity(project_id: Optional[str], user_id: str, company_id: str, action: str, description: str):
    """Log general activity"""
    activity = ActivityLog(
        project_id=project_id,
        user_id=user_id,
        company_id=company_id,
        action=action,
        description=description
    )
    doc = activity.model_dump()
    doc['created_at'] = doc['created_at'].isoformat()
    await db.activity_logs.insert_one(doc)


async def log_employee_activity(
    company_id: str,
    user: User,
    action: str,
    target_type: str,
    target_id: str,
    target_name: str,
    details: dict = None
):
    """Log employee activity for monitoring"""
    log_entry = EmployeeActivityLog(
        company_id=company_id,
        user_id=user.id,
        user_name=user.full_name,
        user_role=user.role,
        action=action,
        target_type=target_type,
        target_id=target_id,
        target_name=target_name,
        details=details
    )
    doc = log_entry.model_dump()
    doc['created_at'] = doc['created_at'].isoformat()
    await db.employee_activity_logs.insert_one(doc)


async def create_notification(user_id: str, company_id: str, title: str, message: str, notif_type: str = "info"):
    """Create a notification for a user"""
    notification = Notification(
        user_id=user_id,
        company_id=company_id,
        title=title,
        message=message,
        type=notif_type
    )
    doc = notification.model_dump()
    doc['created_at'] = doc['created_at'].isoformat()
    await db.notifications.insert_one(doc)
