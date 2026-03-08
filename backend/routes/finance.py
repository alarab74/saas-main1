"""
Finance routes - Expenses and Invoices
"""
from fastapi import APIRouter, HTTPException, Depends
from typing import List, Optional
from datetime import datetime

from core.database import db
from core.security import get_current_user
from models.user import User
from models.finance import Expense, Invoice
from schemas.finance import ExpenseCreate, InvoiceCreate
from services.activity_service import log_activity

router = APIRouter(tags=["Finance"])


# Expenses Routes
@router.get("/expenses", response_model=List[Expense])
async def get_expenses(project_id: Optional[str] = None, current_user: User = Depends(get_current_user)):
    """Get all expenses"""
    query = {"company_id": current_user.company_id}
    if project_id:
        query["project_id"] = project_id
    expenses = await db.expenses.find(query, {"_id": 0}).to_list(1000)
    
    for expense in expenses:
        if isinstance(expense.get('created_at'), str):
            expense['created_at'] = datetime.fromisoformat(expense['created_at'])
    
    return expenses


@router.post("/expenses", response_model=Expense)
async def create_expense(expense_data: ExpenseCreate, current_user: User = Depends(get_current_user)):
    """Create a new expense"""
    expense = Expense(**expense_data.model_dump(), created_by=current_user.id, company_id=current_user.company_id)
    doc = expense.model_dump()
    doc['created_at'] = doc['created_at'].isoformat()
    
    await db.expenses.insert_one(doc)
    
    # Update project spent
    project = await db.projects.find_one({"id": expense.project_id, "company_id": current_user.company_id}, {"_id": 0})
    if project:
        new_spent = project.get('spent', 0) + expense.amount
        await db.projects.update_one({"id": expense.project_id}, {"$set": {"spent": new_spent}})
    
    await log_activity(expense.project_id, current_user.id, current_user.company_id, "add_expense", f"تم إضافة مصروف: {expense.amount}")
    
    return expense


@router.delete("/expenses/{expense_id}")
async def delete_expense(expense_id: str, current_user: User = Depends(get_current_user)):
    """Delete an expense"""
    expense = await db.expenses.find_one({"id": expense_id, "company_id": current_user.company_id}, {"_id": 0})
    if expense:
        await db.expenses.delete_one({"id": expense_id, "company_id": current_user.company_id})
        
        # Update project spent
        project = await db.projects.find_one({"id": expense['project_id']}, {"_id": 0})
        if project:
            new_spent = max(0, project.get('spent', 0) - expense['amount'])
            await db.projects.update_one({"id": expense['project_id']}, {"$set": {"spent": new_spent}})
        
        await log_activity(expense['project_id'], current_user.id, current_user.company_id, "delete_expense", f"تم حذف مصروف")
    
    return {"message": "تم الحذف بنجاح"}


# Invoices Routes
@router.get("/invoices", response_model=List[Invoice])
async def get_invoices(project_id: Optional[str] = None, current_user: User = Depends(get_current_user)):
    """Get all invoices"""
    query = {"company_id": current_user.company_id}
    if project_id:
        query["project_id"] = project_id
    invoices = await db.invoices.find(query, {"_id": 0}).to_list(1000)
    
    for invoice in invoices:
        if isinstance(invoice.get('created_at'), str):
            invoice['created_at'] = datetime.fromisoformat(invoice['created_at'])
    
    return invoices


@router.post("/invoices", response_model=Invoice)
async def create_invoice(invoice_data: InvoiceCreate, current_user: User = Depends(get_current_user)):
    """Create a new invoice"""
    invoice = Invoice(**invoice_data.model_dump(), company_id=current_user.company_id)
    doc = invoice.model_dump()
    doc['created_at'] = doc['created_at'].isoformat()
    
    await db.invoices.insert_one(doc)
    await log_activity(invoice.project_id, current_user.id, current_user.company_id, "add_invoice", f"تم إضافة فاتورة: {invoice.invoice_number}")
    
    return invoice


@router.put("/invoices/{invoice_id}/status")
async def update_invoice_status(invoice_id: str, status: str, current_user: User = Depends(get_current_user)):
    """Update invoice status"""
    await db.invoices.update_one({"id": invoice_id, "company_id": current_user.company_id}, {"$set": {"status": status}})
    await log_activity(None, current_user.id, current_user.company_id, "update_invoice", f"تم تحديث حالة الفاتورة")
    
    return {"message": "تم التحديث بنجاح"}


@router.delete("/invoices/{invoice_id}")
async def delete_invoice(invoice_id: str, current_user: User = Depends(get_current_user)):
    """Delete an invoice"""
    invoice = await db.invoices.find_one({"id": invoice_id, "company_id": current_user.company_id}, {"_id": 0})
    if invoice:
        await db.invoices.delete_one({"id": invoice_id, "company_id": current_user.company_id})
        await log_activity(invoice['project_id'], current_user.id, current_user.company_id, "delete_invoice", f"تم حذف الفاتورة")
    
    return {"message": "تم الحذف بنجاح"}
