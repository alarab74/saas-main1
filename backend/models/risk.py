"""
Risk Management Models
نماذج إدارة المخاطر
"""
from pydantic import BaseModel, Field, ConfigDict
from datetime import datetime, timezone
from typing import Optional, List
import uuid


class Risk(BaseModel):
    """Project risk model"""
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    project_id: str
    company_id: str
    title: str
    description: Optional[str] = None
    category: str = "operational"  # operational, financial, technical, legal, environmental
    probability: str = "medium"  # low, medium, high, critical
    impact: str = "medium"  # low, medium, high, critical
    status: str = "open"  # open, mitigated, closed, occurred
    financial_impact: float = 0.0  # Estimated financial impact
    currency: str = "USD"
    mitigation_plan: Optional[str] = None
    owner_id: Optional[str] = None  # User responsible for the risk
    due_date: Optional[str] = None
    created_by: str
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
    updated_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))


class RiskHistory(BaseModel):
    """Risk change history"""
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    risk_id: str
    company_id: str
    action: str  # created, updated, status_changed, closed
    previous_status: Optional[str] = None
    new_status: Optional[str] = None
    changes: Optional[dict] = None
    performed_by: str
    notes: Optional[str] = None
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))


# Risk categories with Arabic translations
RISK_CATEGORIES = {
    "operational": "تشغيلي",
    "financial": "مالي",
    "technical": "تقني",
    "legal": "قانوني",
    "environmental": "بيئي",
    "safety": "سلامة",
    "schedule": "جدول زمني",
    "resource": "موارد"
}

RISK_PROBABILITY = {
    "low": "منخفض",
    "medium": "متوسط",
    "high": "عالي",
    "critical": "حرج"
}

RISK_IMPACT = {
    "low": "منخفض",
    "medium": "متوسط",
    "high": "عالي",
    "critical": "حرج"
}

RISK_STATUS = {
    "open": "مفتوح",
    "mitigated": "تم التخفيف",
    "closed": "مغلق",
    "occurred": "حدث"
}
