"""
Project model
"""
from pydantic import BaseModel, Field, ConfigDict
from datetime import datetime, timezone
from typing import Optional
import uuid


class Project(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    name: str
    description: Optional[str] = None
    start_date: str
    end_date: Optional[str] = None
    budget: float
    spent: float = 0.0
    progress: float = 0.0
    status: str = "active"  # active, on_hold, completed, delayed
    currency: str = "IQD"  # USD or IQD
    manager_id: str
    company_id: str
    # Contract data
    contract_status: Optional[str] = None  # active, cancelled, expired
    contract_type: Optional[str] = None  # rent, residential, contracting, ownership
    contract_number: Optional[str] = None
    contract_date: Optional[str] = None
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))


class ProjectFile(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    project_id: str
    company_id: str
    filename: str
    file_type: str
    file_size: int
    file_data: str  # base64 encoded
    uploaded_by: str
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
