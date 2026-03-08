"""
Audit Log Models
نماذج سجلات التدقيق
"""
from pydantic import BaseModel, Field, ConfigDict
from datetime import datetime, timezone
from typing import Optional, Dict, Any
import uuid


class AuditLog(BaseModel):
    """Comprehensive audit log model"""
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    action_type: str  # user_login, project_create, risk_create, risk_modify, role_change, company_suspend
    user_id: Optional[str] = None
    user_email: Optional[str] = None
    company_id: Optional[str] = None
    resource_type: Optional[str] = None  # user, project, risk, company, etc.
    resource_id: Optional[str] = None
    ip_address: Optional[str] = None
    user_agent: Optional[str] = None
    metadata: Dict[str, Any] = {}
    status: str = "success"  # success, failure
    error_message: Optional[str] = None
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))


# Audit action types with Arabic translations
AUDIT_ACTIONS = {
    # Authentication
    "user_login": "تسجيل دخول",
    "user_logout": "تسجيل خروج",
    "login_failed": "فشل تسجيل الدخول",
    "password_change": "تغيير كلمة المرور",
    
    # Projects
    "project_create": "إنشاء مشروع",
    "project_update": "تحديث مشروع",
    "project_delete": "حذف مشروع",
    "project_status_change": "تغيير حالة مشروع",
    
    # Risks
    "risk_create": "إنشاء خطر",
    "risk_update": "تحديث خطر",
    "risk_delete": "حذف خطر",
    "risk_status_change": "تغيير حالة خطر",
    
    # Users
    "user_create": "إنشاء مستخدم",
    "user_update": "تحديث مستخدم",
    "user_delete": "حذف مستخدم",
    "role_change": "تغيير صلاحية",
    "user_suspend": "تعليق مستخدم",
    "user_activate": "تفعيل مستخدم",
    
    # Companies
    "company_create": "إنشاء شركة",
    "company_update": "تحديث شركة",
    "company_delete": "حذف شركة",
    "company_suspend": "تعليق شركة",
    "company_activate": "تفعيل شركة",
    
    # Subscriptions
    "subscription_create": "إنشاء اشتراك",
    "subscription_renew": "تجديد اشتراك",
    "subscription_upgrade": "ترقية اشتراك",
    "subscription_downgrade": "تخفيض اشتراك",
    "subscription_cancel": "إلغاء اشتراك",
    "subscription_expire": "انتهاء اشتراك",
    
    # Workers
    "worker_create": "إضافة عامل",
    "worker_update": "تحديث عامل",
    "worker_delete": "حذف عامل",
    
    # Finance
    "expense_create": "إضافة مصروف",
    "expense_update": "تحديث مصروف",
    "expense_delete": "حذف مصروف",
    "invoice_create": "إنشاء فاتورة",
    
    # System
    "super_admin_login": "دخول Super Admin",
    "super_admin_action": "إجراء Super Admin",
    "settings_change": "تغيير الإعدادات",
    "backup_create": "إنشاء نسخة احتياطية"
}
