"""
Admin Routes - Enterprise Super Admin API Endpoints
مسارات API لإدارة Super Admin
"""
from fastapi import APIRouter, HTTPException, Query, Request
from pydantic import BaseModel
from datetime import datetime
from typing import Optional, List
import logging

from core.database import db
from core.config import SUPER_ADMIN_KEY, SUPER_ADMIN_EMAIL
from services.admin_service import AdminService

router = APIRouter(prefix="/admin", tags=["Admin Dashboard"])
logger = logging.getLogger(__name__)


# ============ Helper Functions ============

async def get_current_super_admin_key():
    """Get current super admin key from database or fallback to env"""
    settings = await db.super_admin_settings.find_one({}, {"_id": 0})
    if settings and settings.get('admin_key'):
        return settings['admin_key']
    return SUPER_ADMIN_KEY


async def verify_super_admin(key: str):
    """Verify super admin key"""
    current_key = await get_current_super_admin_key()
    if key != current_key:
        raise HTTPException(status_code=403, detail="غير مصرح - مفتاح Super Admin غير صحيح")


# ============ Request/Response Models ============

class CompanyStatusUpdate(BaseModel):
    status: str  # active, suspended


class SubscriptionUpdate(BaseModel):
    plan_name: str
    duration_days: Optional[int] = None
    expiration_date: Optional[str] = None


# ============ Dashboard Summary Endpoints ============

@router.get("/dashboard/summary")
async def get_dashboard_summary(super_key: str):
    """
    Get global statistics for Super Admin dashboard
    
    Returns:
    - total_companies: Total registered companies
    - total_projects: Total projects across all companies
    - total_users: Total users across all companies
    - total_active_subscriptions: Companies with active subscriptions
    - total_open_risks: Open risks across all companies
    - total_financial_exposure: Sum of financial impact from open risks
    """
    await verify_super_admin(super_key)
    
    summary = await AdminService.get_dashboard_summary()
    return summary


# ============ Company Management Endpoints ============

@router.get("/companies")
async def get_all_companies(
    super_key: str,
    skip: int = Query(0, ge=0),
    limit: int = Query(50, ge=1, le=200),
    status: Optional[str] = Query(None, description="Filter by status: active, suspended, expired, all"),
    search: Optional[str] = Query(None, description="Search by company name or code"),
    sort_by: str = Query("created_at", description="Sort field"),
    sort_order: int = Query(-1, description="Sort order: 1 for asc, -1 for desc")
):
    """
    Get all registered companies with filtering
    
    Query Parameters:
    - status: Filter by subscription status
    - search: Search by company name, support code, or activation code
    - sort_by: Field to sort by
    - sort_order: 1 for ascending, -1 for descending
    """
    await verify_super_admin(super_key)
    
    result = await AdminService.get_all_companies(
        skip=skip,
        limit=limit,
        status_filter=status,
        search=search,
        sort_by=sort_by,
        sort_order=sort_order
    )
    return result


@router.put("/company/{company_id}/status")
async def update_company_status(
    company_id: str,
    update: CompanyStatusUpdate,
    super_key: str
):
    """
    Update company subscription status (suspend or activate)
    
    Status values: active, suspended
    """
    await verify_super_admin(super_key)
    
    if update.status not in ["active", "suspended"]:
        raise HTTPException(status_code=400, detail="الحالة يجب أن تكون 'active' أو 'suspended'")
    
    result = await AdminService.update_company_status(
        company_id=company_id,
        new_status=update.status,
        performed_by="super_admin"
    )
    
    if not result["success"]:
        raise HTTPException(status_code=400, detail=result.get("error", "فشل في تحديث الحالة"))
    
    return {
        "message": f"تم تحديث حالة الشركة إلى '{update.status}'",
        "company_id": company_id,
        "company_name": result.get("company_name"),
        "old_status": result.get("old_status"),
        "new_status": result.get("new_status")
    }


@router.delete("/company/{company_id}")
async def delete_company(
    company_id: str,
    super_key: str,
    confirm: bool = Query(False, description="Must be true to confirm deletion")
):
    """
    Delete a company and all its data (requires confirmation)
    
    This action is irreversible and will delete:
    - All users
    - All projects
    - All workers
    - All financial data
    - All files
    - All activity logs
    """
    await verify_super_admin(super_key)
    
    if not confirm:
        raise HTTPException(
            status_code=400,
            detail="يجب تأكيد الحذف بإضافة ?confirm=true"
        )
    
    result = await AdminService.delete_company(
        company_id=company_id,
        performed_by="super_admin"
    )
    
    if not result["success"]:
        raise HTTPException(status_code=400, detail=result.get("error", "فشل في حذف الشركة"))
    
    return {
        "message": f"تم حذف الشركة '{result['company_name']}' وجميع بياناتها بنجاح",
        "deleted_data": result.get("deleted_data")
    }


# ============ Subscription Management Endpoints ============

@router.get("/subscriptions")
async def get_all_subscriptions(
    super_key: str,
    skip: int = Query(0, ge=0),
    limit: int = Query(50, ge=1, le=200),
    status: Optional[str] = Query(None, description="Filter by status")
):
    """
    Get all company subscriptions
    """
    await verify_super_admin(super_key)
    
    result = await AdminService.get_all_subscriptions(
        skip=skip,
        limit=limit,
        status_filter=status
    )
    return result


@router.get("/subscriptions/plans")
async def get_subscription_plans(super_key: str):
    """
    Get all available subscription plans
    
    Plans: basic, pro, enterprise
    """
    await verify_super_admin(super_key)
    
    plans = await AdminService.get_subscription_plans()
    return {"plans": plans}


@router.put("/company/{company_id}/subscription")
async def update_company_subscription(
    company_id: str,
    update: SubscriptionUpdate,
    super_key: str
):
    """
    Update company subscription plan
    
    - plan_name: basic, pro, enterprise, trial, monthly, yearly
    - duration_days: Optional custom duration in days
    - expiration_date: Optional specific expiration date (ISO format)
    """
    await verify_super_admin(super_key)
    
    result = await AdminService.update_company_subscription(
        company_id=company_id,
        plan_name=update.plan_name,
        duration_days=update.duration_days,
        expiration_date=update.expiration_date,
        performed_by="super_admin"
    )
    
    if not result["success"]:
        raise HTTPException(status_code=400, detail=result.get("error", "فشل في تحديث الاشتراك"))
    
    return {
        "message": f"تم تحديث اشتراك الشركة '{result['company_name']}'",
        "company_id": company_id,
        "old_plan": result.get("old_plan"),
        "new_plan": result.get("new_plan"),
        "action": result.get("action"),
        "new_end_date": result.get("new_end_date")
    }


@router.get("/subscriptions/history")
async def get_subscription_history(
    super_key: str,
    company_id: Optional[str] = None,
    skip: int = Query(0, ge=0),
    limit: int = Query(50, ge=1, le=200)
):
    """
    Get subscription history (all or for specific company)
    """
    await verify_super_admin(super_key)
    
    result = await AdminService.get_subscription_history(
        company_id=company_id,
        skip=skip,
        limit=limit
    )
    return result


# ============ Audit Log Endpoints ============

@router.get("/audit-logs")
async def get_audit_logs(
    super_key: str,
    company_id: Optional[str] = Query(None, description="Filter by company"),
    action_type: Optional[str] = Query(None, description="Filter by action type"),
    start_date: Optional[str] = Query(None, description="Start date (ISO format)"),
    end_date: Optional[str] = Query(None, description="End date (ISO format)"),
    skip: int = Query(0, ge=0),
    limit: int = Query(100, ge=1, le=500)
):
    """
    Get audit logs with filtering
    
    Filters:
    - company_id: Filter by specific company
    - action_type: Filter by action type (user_login, project_create, etc.)
    - start_date: Filter logs after this date
    - end_date: Filter logs before this date
    """
    await verify_super_admin(super_key)
    
    result = await AdminService.get_audit_logs(
        company_id=company_id,
        action_type=action_type,
        start_date=start_date,
        end_date=end_date,
        skip=skip,
        limit=limit
    )
    return result


@router.get("/audit-logs/summary")
async def get_audit_logs_summary(super_key: str):
    """
    Get audit logs summary statistics
    
    Returns:
    - total_logs: Total number of audit logs
    - recent_logs_7d: Logs in the last 7 days
    - by_action_type: Top 10 actions by count
    - by_company: Top 10 companies by log count
    """
    await verify_super_admin(super_key)
    
    result = await AdminService.get_audit_logs_summary()
    return result


@router.get("/audit-logs/action-types")
async def get_audit_action_types(super_key: str):
    """
    Get all available audit action types with Arabic translations
    """
    await verify_super_admin(super_key)
    
    from models.audit import AUDIT_ACTIONS
    
    return {
        "action_types": [
            {"key": key, "label_ar": value}
            for key, value in AUDIT_ACTIONS.items()
        ]
    }


# ============ Initialize Default Plans on Startup ============

@router.on_event("startup")
async def startup_init():
    """Initialize default subscription plans"""
    await AdminService.initialize_default_plans()
