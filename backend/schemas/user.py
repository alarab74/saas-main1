"""
User schemas
"""
from pydantic import BaseModel, EmailStr
from typing import Optional
from models.user import UserRole


class UserCreate(BaseModel):
    email: EmailStr
    password: str
    full_name: str
    role: str = UserRole.EMPLOYEE
    company_id: Optional[str] = None


class ChangePasswordRequest(BaseModel):
    new_password: str
