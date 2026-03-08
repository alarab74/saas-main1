"""
Company and related models
"""
from pydantic import BaseModel, Field, ConfigDict
from datetime import datetime, timezone, timedelta
from typing import Optional
import uuid
import random
import string


def generate_support_code():
    """توليد كود دعم فريد - 8 أحرف"""
    chars = string.ascii_uppercase + string.digits
    return 'SC-' + ''.join(random.choices(chars, k=6))


class Company(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    company_name: str
    activation_code: str
    support_code: str = Field(default_factory=generate_support_code)
    subscription_status: str = "active"  # active, expired, suspended, trial
    subscription_type: str = "trial"  # trial, monthly, yearly
    subscription_start: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
    subscription_end: datetime = Field(default_factory=lambda: datetime.now(timezone.utc) + timedelta(days=7))
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))


class ActivationCode(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    code: str
    subscription_type: str = "trial"  # trial, monthly, yearly
    duration_days: int = 7  # 7 for trial, 30 for monthly, 365 for yearly
    is_used: bool = False
    used_by_company_id: Optional[str] = None
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
    used_at: Optional[datetime] = None


class CompanySettings(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    company_id: str
    company_name: str = "شركتي"
    company_logo: Optional[str] = None
    company_slogan: Optional[str] = None
    updated_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
