"""
Enterprise Audit Logging System
نظام تسجيل الأحداث للمراقبة والتدقيق
"""
from datetime import datetime, timezone
from typing import Optional, Dict, Any
from pydantic import BaseModel, Field
import uuid
import logging

from core.database import db
from core.config import settings

logger = logging.getLogger(__name__)


class AuditLogLevel:
    """Audit log levels"""
    INFO = "info"
    WARNING = "warning"
    ERROR = "error"
    CRITICAL = "critical"


class AuditAction:
    """Standard audit actions"""
    # Authentication
    LOGIN = "auth.login"
    LOGOUT = "auth.logout"
    LOGIN_FAILED = "auth.login_failed"
    PASSWORD_CHANGED = "auth.password_changed"
    TOKEN_REFRESH = "auth.token_refresh"
    
    # User Management
    USER_CREATED = "user.created"
    USER_UPDATED = "user.updated"
    USER_DELETED = "user.deleted"
    USER_SUSPENDED = "user.suspended"
    USER_ACTIVATED = "user.activated"
    ROLE_CHANGED = "user.role_changed"
    
    # Project Management
    PROJECT_CREATED = "project.created"
    PROJECT_UPDATED = "project.updated"
    PROJECT_DELETED = "project.deleted"
    PROJECT_STATUS_CHANGED = "project.status_changed"
    
    # Worker Management
    WORKER_CREATED = "worker.created"
    WORKER_UPDATED = "worker.updated"
    WORKER_DELETED = "worker.deleted"
    
    # Group Management
    GROUP_CREATED = "group.created"
    GROUP_UPDATED = "group.updated"
    GROUP_DELETED = "group.deleted"
    GROUP_MEMBER_ADDED = "group.member_added"
    GROUP_MEMBER_REMOVED = "group.member_removed"
    
    # Finance
    EXPENSE_CREATED = "expense.created"
    EXPENSE_DELETED = "expense.deleted"
    INVOICE_CREATED = "invoice.created"
    INVOICE_STATUS_CHANGED = "invoice.status_changed"
    
    # File Operations
    FILE_UPLOADED = "file.uploaded"
    FILE_DELETED = "file.deleted"
    FILE_DOWNLOADED = "file.downloaded"
    
    # Settings
    SETTINGS_UPDATED = "settings.updated"
    DRIVE_CONNECTED = "drive.connected"
    DRIVE_DISCONNECTED = "drive.disconnected"
    
    # Data Operations
    BACKUP_EXPORTED = "backup.exported"
    BACKUP_IMPORTED = "backup.imported"
    
    # Admin Actions
    COMPANY_CREATED = "admin.company_created"
    COMPANY_DELETED = "admin.company_deleted"
    SUBSCRIPTION_RENEWED = "admin.subscription_renewed"
    ACTIVATION_CODE_CREATED = "admin.activation_code_created"
    SUPPORT_ACCESS = "admin.support_access"


class AuditLog(BaseModel):
    """Audit log entry model"""
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    
    # Who
    company_id: Optional[str] = None
    user_id: Optional[str] = None
    user_email: Optional[str] = None
    user_role: Optional[str] = None
    
    # What
    action: str
    resource_type: Optional[str] = None
    resource_id: Optional[str] = None
    resource_name: Optional[str] = None
    
    # Details
    level: str = AuditLogLevel.INFO
    message: Optional[str] = None
    old_values: Optional[Dict[str, Any]] = None
    new_values: Optional[Dict[str, Any]] = None
    metadata: Optional[Dict[str, Any]] = None
    
    # Context
    ip_address: Optional[str] = None
    user_agent: Optional[str] = None
    request_id: Optional[str] = None
    
    # When
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
    
    # Status
    success: bool = True
    error_message: Optional[str] = None


class AuditLogger:
    """Enterprise audit logger"""
    
    @staticmethod
    async def log(
        action: str,
        company_id: Optional[str] = None,
        user_id: Optional[str] = None,
        user_email: Optional[str] = None,
        user_role: Optional[str] = None,
        resource_type: Optional[str] = None,
        resource_id: Optional[str] = None,
        resource_name: Optional[str] = None,
        level: str = AuditLogLevel.INFO,
        message: Optional[str] = None,
        old_values: Optional[Dict] = None,
        new_values: Optional[Dict] = None,
        metadata: Optional[Dict] = None,
        ip_address: Optional[str] = None,
        user_agent: Optional[str] = None,
        request_id: Optional[str] = None,
        success: bool = True,
        error_message: Optional[str] = None
    ):
        """Create an audit log entry"""
        if not settings.AUDIT_LOG_ENABLED:
            return
        
        try:
            audit_entry = AuditLog(
                company_id=company_id,
                user_id=user_id,
                user_email=user_email,
                user_role=user_role,
                action=action,
                resource_type=resource_type,
                resource_id=resource_id,
                resource_name=resource_name,
                level=level,
                message=message,
                old_values=old_values,
                new_values=new_values,
                metadata=metadata,
                ip_address=ip_address,
                user_agent=user_agent,
                request_id=request_id,
                success=success,
                error_message=error_message
            )
            
            doc = audit_entry.model_dump()
            doc['created_at'] = doc['created_at'].isoformat()
            
            await db.audit_logs.insert_one(doc)
            
            # Also log to application logger for immediate visibility
            log_msg = f"AUDIT: {action} | company={company_id} | user={user_id} | resource={resource_type}:{resource_id}"
            if level == AuditLogLevel.ERROR:
                logger.error(log_msg)
            elif level == AuditLogLevel.WARNING:
                logger.warning(log_msg)
            else:
                logger.info(log_msg)
                
        except Exception as e:
            logger.error(f"Failed to create audit log: {e}")
    
    @staticmethod
    async def log_auth(
        action: str,
        user_email: str,
        company_id: Optional[str] = None,
        user_id: Optional[str] = None,
        ip_address: Optional[str] = None,
        user_agent: Optional[str] = None,
        success: bool = True,
        error_message: Optional[str] = None
    ):
        """Log authentication events"""
        await AuditLogger.log(
            action=action,
            company_id=company_id,
            user_id=user_id,
            user_email=user_email,
            resource_type="auth",
            level=AuditLogLevel.INFO if success else AuditLogLevel.WARNING,
            ip_address=ip_address,
            user_agent=user_agent,
            success=success,
            error_message=error_message
        )
    
    @staticmethod
    async def log_data_change(
        action: str,
        company_id: str,
        user_id: str,
        user_email: str,
        user_role: str,
        resource_type: str,
        resource_id: str,
        resource_name: Optional[str] = None,
        old_values: Optional[Dict] = None,
        new_values: Optional[Dict] = None,
        ip_address: Optional[str] = None
    ):
        """Log data changes (create, update, delete)"""
        await AuditLogger.log(
            action=action,
            company_id=company_id,
            user_id=user_id,
            user_email=user_email,
            user_role=user_role,
            resource_type=resource_type,
            resource_id=resource_id,
            resource_name=resource_name,
            old_values=old_values,
            new_values=new_values,
            ip_address=ip_address
        )
    
    @staticmethod
    async def log_admin_action(
        action: str,
        admin_email: str,
        target_company_id: Optional[str] = None,
        target_company_name: Optional[str] = None,
        metadata: Optional[Dict] = None,
        ip_address: Optional[str] = None
    ):
        """Log super admin actions"""
        await AuditLogger.log(
            action=action,
            user_email=admin_email,
            resource_type="company",
            resource_id=target_company_id,
            resource_name=target_company_name,
            level=AuditLogLevel.WARNING,  # Admin actions are always important
            metadata=metadata,
            ip_address=ip_address
        )
    
    @staticmethod
    async def log_error(
        action: str,
        error_message: str,
        company_id: Optional[str] = None,
        user_id: Optional[str] = None,
        metadata: Optional[Dict] = None,
        ip_address: Optional[str] = None
    ):
        """Log error events"""
        await AuditLogger.log(
            action=action,
            company_id=company_id,
            user_id=user_id,
            level=AuditLogLevel.ERROR,
            success=False,
            error_message=error_message,
            metadata=metadata,
            ip_address=ip_address
        )
    
    @staticmethod
    async def get_logs(
        company_id: Optional[str] = None,
        user_id: Optional[str] = None,
        action: Optional[str] = None,
        resource_type: Optional[str] = None,
        level: Optional[str] = None,
        start_date: Optional[datetime] = None,
        end_date: Optional[datetime] = None,
        limit: int = 100,
        skip: int = 0
    ) -> list:
        """Query audit logs with filters"""
        query = {}
        
        if company_id:
            query["company_id"] = company_id
        if user_id:
            query["user_id"] = user_id
        if action:
            query["action"] = {"$regex": action, "$options": "i"}
        if resource_type:
            query["resource_type"] = resource_type
        if level:
            query["level"] = level
        if start_date:
            query["created_at"] = {"$gte": start_date.isoformat()}
        if end_date:
            if "created_at" in query:
                query["created_at"]["$lte"] = end_date.isoformat()
            else:
                query["created_at"] = {"$lte": end_date.isoformat()}
        
        logs = await db.audit_logs.find(
            query,
            {"_id": 0}
        ).sort("created_at", -1).skip(skip).limit(limit).to_list(limit)
        
        return logs


# Singleton instance
audit_logger = AuditLogger()
