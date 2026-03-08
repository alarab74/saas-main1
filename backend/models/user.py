"""
User model
"""
from pydantic import BaseModel, Field, ConfigDict, EmailStr
from datetime import datetime, timezone
import uuid


class UserRole(str):
    GENERAL_MANAGER = "general_manager"
    PROJECT_SUPERVISOR = "project_supervisor"
    WORK_SUPERVISOR = "work_supervisor"
    EMPLOYEE = "employee"


class User(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    email: EmailStr
    full_name: str
    role: str
    company_id: str
    status: str = "active"  # active, suspended
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
