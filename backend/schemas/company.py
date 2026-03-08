"""
Company schemas
"""
from pydantic import BaseModel, EmailStr
from typing import Optional


class CompanyCreate(BaseModel):
    company_name: str
    activation_code: str


class CompanyCreateByAdmin(BaseModel):
    company_name: str
    admin_email: EmailStr
    admin_password: str
    admin_full_name: str
    subscription_type: str = "trial"
    duration_days: Optional[int] = None


class CompanySettingsUpdate(BaseModel):
    company_name: Optional[str] = None
    company_logo: Optional[str] = None
    company_slogan: Optional[str] = None


class ActivationCodeCreate(BaseModel):
    subscription_type: str = "trial"
    duration_days: Optional[int] = None


class RenewSubscriptionRequest(BaseModel):
    subscription_type: str = "monthly"
    custom_days: Optional[int] = None
