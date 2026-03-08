"""
Subscription Plan Models
نماذج خطط الاشتراك
"""
from pydantic import BaseModel, Field, ConfigDict
from datetime import datetime, timezone
from typing import Optional, List
import uuid


class SubscriptionPlan(BaseModel):
    """Subscription plan definition"""
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    name: str  # basic, pro, enterprise
    display_name: str
    display_name_ar: str
    max_projects: int
    max_users: int
    risk_module_enabled: bool = False
    advanced_analytics_enabled: bool = False
    price_monthly: float = 0.0
    price_yearly: float = 0.0
    currency: str = "USD"
    features: List[str] = []
    is_active: bool = True
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))


class CompanySubscription(BaseModel):
    """Company subscription record"""
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    company_id: str
    plan_id: str
    plan_name: str
    status: str = "active"  # active, expired, suspended, cancelled
    start_date: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
    end_date: Optional[datetime] = None
    auto_renew: bool = False
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
    updated_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))


class SubscriptionHistory(BaseModel):
    """Subscription history record"""
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    company_id: str
    plan_id: str
    plan_name: str
    action: str  # created, upgraded, downgraded, renewed, cancelled, expired
    previous_plan: Optional[str] = None
    notes: Optional[str] = None
    performed_by: Optional[str] = None  # admin user id
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))


# Default subscription plans
DEFAULT_PLANS = [
    {
        "name": "basic",
        "display_name": "Basic",
        "display_name_ar": "أساسي",
        "max_projects": 5,
        "max_users": 10,
        "risk_module_enabled": False,
        "advanced_analytics_enabled": False,
        "price_monthly": 29.99,
        "price_yearly": 299.99,
        "features": ["إدارة المشاريع", "إدارة العمال", "التقارير الأساسية"]
    },
    {
        "name": "pro",
        "display_name": "Pro",
        "display_name_ar": "احترافي",
        "max_projects": 20,
        "max_users": 50,
        "risk_module_enabled": True,
        "advanced_analytics_enabled": False,
        "price_monthly": 79.99,
        "price_yearly": 799.99,
        "features": ["إدارة المشاريع", "إدارة العمال", "التقارير المتقدمة", "إدارة المخاطر", "النسخ الاحتياطي"]
    },
    {
        "name": "enterprise",
        "display_name": "Enterprise",
        "display_name_ar": "مؤسسي",
        "max_projects": -1,  # unlimited
        "max_users": -1,  # unlimited
        "risk_module_enabled": True,
        "advanced_analytics_enabled": True,
        "price_monthly": 199.99,
        "price_yearly": 1999.99,
        "features": ["جميع الميزات", "مشاريع غير محدودة", "مستخدمين غير محدودين", "تحليلات متقدمة", "API وصول", "دعم أولوية"]
    }
]
