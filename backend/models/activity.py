"""
Activity log models
"""
from pydantic import BaseModel, Field, ConfigDict
from datetime import datetime, timezone
from typing import Optional
import uuid


class ActivityLog(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    project_id: Optional[str] = None
    company_id: str
    user_id: str
    action: str
    description: str
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))


class EmployeeActivityLog(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    company_id: str
    user_id: str
    user_name: str
    user_role: str
    action: str  # add, update, delete, view
    target_type: str  # worker, project, expense, invoice, etc.
    target_id: str
    target_name: str
    details: Optional[dict] = None
    ip_address: Optional[str] = None
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
