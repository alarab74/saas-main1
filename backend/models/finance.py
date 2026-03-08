"""
Finance models - Expense and Invoice
"""
from pydantic import BaseModel, Field, ConfigDict
from typing import Optional
from datetime import datetime, timezone
import uuid


class Expense(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    project_id: str
    company_id: str
    category: str  # materials, labor, equipment, other
    amount: float
    description: str
    date: str
    created_by: str
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))


class Invoice(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    project_id: str
    company_id: str
    invoice_number: str
    amount: float
    description: str
    date: str
    status: str = "pending"  # pending, paid, overdue
    image_base64: Optional[str] = None  # صورة الفاتورة بصيغة Base64
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
