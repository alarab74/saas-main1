"""
Project schemas
"""
from pydantic import BaseModel
from typing import Optional


class ProjectCreate(BaseModel):
    name: str
    description: Optional[str] = None
    start_date: str
    end_date: Optional[str] = None
    budget: float
    currency: str = "IQD"
    manager_id: str
    contract_status: Optional[str] = None
    contract_type: Optional[str] = None
    contract_number: Optional[str] = None
    contract_date: Optional[str] = None


class ProjectUpdate(BaseModel):
    name: Optional[str] = None
    description: Optional[str] = None
    end_date: Optional[str] = None
    budget: Optional[float] = None
    spent: Optional[float] = None
    progress: Optional[float] = None
    status: Optional[str] = None
    image_url: Optional[str] = None
    contract_status: Optional[str] = None
    contract_type: Optional[str] = None
    contract_number: Optional[str] = None
    contract_date: Optional[str] = None
