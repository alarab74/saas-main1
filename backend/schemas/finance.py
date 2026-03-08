"""
Finance schemas
"""
from pydantic import BaseModel
from typing import Optional


class ExpenseCreate(BaseModel):
    project_id: str
    category: str
    amount: float
    description: str
    date: str


class InvoiceCreate(BaseModel):
    project_id: str
    invoice_number: str
    amount: float
    description: str
    date: str
    status: str = "pending"
    image_base64: Optional[str] = None  # صورة الفاتورة بصيغة Base64
