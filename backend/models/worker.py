"""
Worker and WorkerGroup models
"""
from pydantic import BaseModel, Field, ConfigDict
from datetime import datetime, timezone
from typing import Optional, List
import uuid


class Worker(BaseModel):
    """Worker model"""
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    project_id: str
    company_id: str
    name: str
    role: str  # Job title
    daily_rate: float
    joined_date: str
    status: str = "active"  # active, inactive
    phone: Optional[str] = None
    address: Optional[str] = None
    birth_date: Optional[str] = None
    nationality: Optional[str] = None
    id_number: Optional[str] = None
    skill_level: Optional[str] = "normal"  # excellent_plus, excellent, normal
    documents_folder_id: Optional[str] = None  # Google Drive folder ID
    documents: Optional[List[dict]] = None
    created_by: Optional[str] = None
    updated_by: Optional[str] = None
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
    updated_at: Optional[datetime] = None


class WorkerGroup(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    project_id: str
    company_id: str
    name: str
    description: Optional[str] = None
    supervisor_id: Optional[str] = None  # User ID of the group supervisor
    members: List[str] = []  # List of worker IDs
    progress: float = 0  # Progress 0-100
    start_date: Optional[str] = None
    estimated_end_date: Optional[str] = None
    actual_end_date: Optional[str] = None
    status: str = "active"  # active, completed, paused
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
    updated_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
