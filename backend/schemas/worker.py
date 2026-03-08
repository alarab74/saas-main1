"""
Worker schemas
"""
from pydantic import BaseModel
from typing import Optional


class WorkerCreate(BaseModel):
    project_id: str
    name: str
    role: str
    daily_rate: float
    joined_date: str
    phone: Optional[str] = None
    address: Optional[str] = None
    birth_date: Optional[str] = None
    nationality: Optional[str] = None
    id_number: Optional[str] = None
    skill_level: Optional[str] = "normal"


class WorkerUpdate(BaseModel):
    name: Optional[str] = None
    role: Optional[str] = None
    daily_rate: Optional[float] = None
    joined_date: Optional[str] = None
    phone: Optional[str] = None
    address: Optional[str] = None
    birth_date: Optional[str] = None
    nationality: Optional[str] = None
    id_number: Optional[str] = None
    skill_level: Optional[str] = None
    status: Optional[str] = None


class WorkerGroupCreate(BaseModel):
    project_id: str
    name: str
    description: Optional[str] = None
    supervisor_id: Optional[str] = None
    start_date: Optional[str] = None
    estimated_end_date: Optional[str] = None


class WorkerGroupUpdate(BaseModel):
    name: Optional[str] = None
    description: Optional[str] = None
    supervisor_id: Optional[str] = None
    progress: Optional[float] = None
    start_date: Optional[str] = None
    estimated_end_date: Optional[str] = None
    actual_end_date: Optional[str] = None
    status: Optional[str] = None
