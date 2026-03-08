"""
Admin Service - Enterprise Admin Operations
خدمات إدارة Super Admin
"""
from datetime import datetime, timezone, timedelta
from typing import Optional, List, Dict, Any
import logging

from core.database import db
from models.subscription import SubscriptionPlan, CompanySubscription, SubscriptionHistory, DEFAULT_PLANS
from models.audit import AuditLog, AUDIT_ACTIONS

logger = logging.getLogger(__name__)


class AdminService:
    """Enterprise Admin Service for Super Admin operations"""
    
    # ============ Dashboard Summary ============
    
    @staticmethod
    async def get_dashboard_summary() -> Dict[str, Any]:
        """Get global statistics for Super Admin dashboard"""
        try:
            # Basic counts
            total_companies = await db.companies.count_documents({})
            total_projects = await db.projects.count_documents({})
            total_users = await db.users.count_documents({})
            
            # Subscription stats
            active_subscriptions = await db.companies.count_documents({"subscription_status": "active"})
            suspended_companies = await db.companies.count_documents({"subscription_status": "suspended"})
            expired_companies = await db.companies.count_documents({"subscription_status": "expired"})
            trial_companies = await db.companies.count_documents({"subscription_type": "trial"})
            
            # Risk stats
            total_open_risks = await db.risks.count_documents({"status": "open"})
            total_risks = await db.risks.count_documents({})
            
            # Financial exposure from open risks
            pipeline = [
                {"$match": {"status": "open"}},
                {"$group": {"_id": None, "total": {"$sum": "$financial_impact"}}}
            ]
            exposure_result = await db.risks.aggregate(pipeline).to_list(1)
            total_financial_exposure = exposure_result[0]["total"] if exposure_result else 0
            
            # Projects by status
            active_projects = await db.projects.count_documents({"status": "active"})
            completed_projects = await db.projects.count_documents({"status": "completed"})
            delayed_projects = await db.projects.count_documents({"status": "delayed"})
            
            # Recent activity (last 24 hours)
            yesterday = datetime.now(timezone.utc) - timedelta(hours=24)
            recent_logins = await db.audit_logs.count_documents({
                "action_type": "user_login",
                "created_at": {"$gte": yesterday.isoformat()}
            })
            
            return {
                "total_companies": total_companies,
                "total_projects": total_projects,
                "total_users": total_users,
                "total_active_subscriptions": active_subscriptions,
                "suspended_companies": suspended_companies,
                "expired_companies": expired_companies,
                "trial_companies": trial_companies,
                "total_open_risks": total_open_risks,
                "total_risks": total_risks,
                "total_financial_exposure": total_financial_exposure,
                "active_projects": active_projects,
                "completed_projects": completed_projects,
                "delayed_projects": delayed_projects,
                "recent_logins_24h": recent_logins
            }
        except Exception as e:
            logger.error(f"Error getting dashboard summary: {e}")
            return {
                "total_companies": 0,
                "total_projects": 0,
                "total_users": 0,
                "total_active_subscriptions": 0,
                "total_open_risks": 0,
                "total_financial_exposure": 0
            }
    
    # ============ Company Management ============
    
    @staticmethod
    async def get_all_companies(
        skip: int = 0,
        limit: int = 50,
        status_filter: Optional[str] = None,
        search: Optional[str] = None,
        sort_by: str = "created_at",
        sort_order: int = -1
    ) -> Dict[str, Any]:
        """Get all companies with filtering and pagination"""
        try:
            query = {}
            
            # Status filter
            if status_filter and status_filter != "all":
                query["subscription_status"] = status_filter
            
            # Search filter
            if search:
                query["$or"] = [
                    {"company_name": {"$regex": search, "$options": "i"}},
                    {"support_code": {"$regex": search, "$options": "i"}},
                    {"activation_code": {"$regex": search, "$options": "i"}}
                ]
            
            # Get total count
            total = await db.companies.count_documents(query)
            
            # Get companies
            companies = await db.companies.find(
                query,
                {"_id": 0}
            ).sort(sort_by, sort_order).skip(skip).limit(limit).to_list(limit)
            
            # Enrich with user and project counts
            for company in companies:
                company["user_count"] = await db.users.count_documents({"company_id": company["id"]})
                company["project_count"] = await db.projects.count_documents({"company_id": company["id"]})
                company["risk_count"] = await db.risks.count_documents({"company_id": company["id"], "status": "open"})
                
                # Calculate days remaining
                if company.get("subscription_end"):
                    end_date = company["subscription_end"]
                    if isinstance(end_date, str):
                        try:
                            end_date = datetime.fromisoformat(end_date.replace("Z", "+00:00"))
                        except:
                            end_date = None
                    
                    if end_date:
                        # Ensure timezone aware
                        if end_date.tzinfo is None:
                            end_date = end_date.replace(tzinfo=timezone.utc)
                        days_remaining = (end_date - datetime.now(timezone.utc)).days
                        company["days_remaining"] = max(0, days_remaining)
                    else:
                        company["days_remaining"] = 0
                else:
                    company["days_remaining"] = 0
            
            return {
                "companies": companies,
                "total": total,
                "skip": skip,
                "limit": limit
            }
        except Exception as e:
            logger.error(f"Error getting companies: {e}")
            return {"companies": [], "total": 0, "skip": skip, "limit": limit}
    
    @staticmethod
    async def update_company_status(company_id: str, new_status: str, performed_by: str = None) -> Dict[str, Any]:
        """Update company subscription status (suspend/activate)"""
        try:
            company = await db.companies.find_one({"id": company_id}, {"_id": 0})
            if not company:
                return {"success": False, "error": "الشركة غير موجودة"}
            
            old_status = company.get("subscription_status")
            
            # Update status
            await db.companies.update_one(
                {"id": company_id},
                {"$set": {
                    "subscription_status": new_status,
                    "updated_at": datetime.now(timezone.utc).isoformat()
                }}
            )
            
            # Log the action
            audit_log = AuditLog(
                action_type="company_suspend" if new_status == "suspended" else "company_activate",
                user_id=performed_by,
                company_id=company_id,
                resource_type="company",
                resource_id=company_id,
                metadata={
                    "company_name": company.get("company_name"),
                    "old_status": old_status,
                    "new_status": new_status
                }
            )
            audit_doc = audit_log.model_dump()
            audit_doc["created_at"] = audit_doc["created_at"].isoformat()
            await db.audit_logs.insert_one(audit_doc)
            
            return {
                "success": True,
                "company_id": company_id,
                "company_name": company.get("company_name"),
                "old_status": old_status,
                "new_status": new_status
            }
        except Exception as e:
            logger.error(f"Error updating company status: {e}")
            return {"success": False, "error": str(e)}
    
    @staticmethod
    async def delete_company(company_id: str, performed_by: str = None) -> Dict[str, Any]:
        """Safely delete a company and all its data"""
        try:
            company = await db.companies.find_one({"id": company_id}, {"_id": 0})
            if not company:
                return {"success": False, "error": "الشركة غير موجودة"}
            
            company_name = company.get("company_name", "Unknown")
            
            # Delete all related data
            collections_to_clean = [
                "users", "projects", "workers", "worker_groups",
                "expenses", "invoices", "messages", "notes",
                "notifications", "files", "activity_logs",
                "company_settings", "risks", "risk_history",
                "subscription_history"
            ]
            
            deleted_counts = {}
            for collection in collections_to_clean:
                result = await db[collection].delete_many({"company_id": company_id})
                deleted_counts[collection] = result.deleted_count
            
            # Delete the company itself
            await db.companies.delete_one({"id": company_id})
            
            # Log the deletion
            audit_log = AuditLog(
                action_type="company_delete",
                user_id=performed_by,
                company_id=company_id,
                resource_type="company",
                resource_id=company_id,
                metadata={
                    "company_name": company_name,
                    "deleted_data": deleted_counts
                }
            )
            audit_doc = audit_log.model_dump()
            audit_doc["created_at"] = audit_doc["created_at"].isoformat()
            await db.audit_logs.insert_one(audit_doc)
            
            return {
                "success": True,
                "company_name": company_name,
                "deleted_data": deleted_counts
            }
        except Exception as e:
            logger.error(f"Error deleting company: {e}")
            return {"success": False, "error": str(e)}
    
    # ============ Subscription Management ============
    
    @staticmethod
    async def initialize_default_plans():
        """Initialize default subscription plans if not exist"""
        try:
            for plan_data in DEFAULT_PLANS:
                existing = await db.subscription_plans.find_one({"name": plan_data["name"]})
                if not existing:
                    plan = SubscriptionPlan(**plan_data)
                    plan_doc = plan.model_dump()
                    plan_doc["created_at"] = plan_doc["created_at"].isoformat()
                    await db.subscription_plans.insert_one(plan_doc)
                    logger.info(f"Created subscription plan: {plan_data['name']}")
        except Exception as e:
            logger.error(f"Error initializing plans: {e}")
    
    @staticmethod
    async def get_subscription_plans() -> List[Dict[str, Any]]:
        """Get all subscription plans"""
        try:
            plans = await db.subscription_plans.find({"is_active": True}, {"_id": 0}).to_list(100)
            return plans
        except Exception as e:
            logger.error(f"Error getting plans: {e}")
            return DEFAULT_PLANS
    
    @staticmethod
    async def get_all_subscriptions(
        skip: int = 0,
        limit: int = 50,
        status_filter: Optional[str] = None
    ) -> Dict[str, Any]:
        """Get all company subscriptions with details"""
        try:
            query = {}
            if status_filter and status_filter != "all":
                query["subscription_status"] = status_filter
            
            total = await db.companies.count_documents(query)
            
            companies = await db.companies.find(
                query,
                {"_id": 0}
            ).sort("subscription_end", 1).skip(skip).limit(limit).to_list(limit)
            
            subscriptions = []
            for company in companies:
                sub = {
                    "company_id": company["id"],
                    "company_name": company.get("company_name"),
                    "plan_name": company.get("subscription_type", "trial"),
                    "status": company.get("subscription_status", "active"),
                    "start_date": company.get("subscription_start"),
                    "end_date": company.get("subscription_end"),
                    "days_remaining": 0
                }
                
                if sub["end_date"]:
                    end = sub["end_date"]
                    if isinstance(end, str):
                        try:
                            end = datetime.fromisoformat(end.replace("Z", "+00:00"))
                        except:
                            end = None
                    
                    if end:
                        if end.tzinfo is None:
                            end = end.replace(tzinfo=timezone.utc)
                        sub["days_remaining"] = max(0, (end - datetime.now(timezone.utc)).days)
                
                subscriptions.append(sub)
            
            return {
                "subscriptions": subscriptions,
                "total": total,
                "skip": skip,
                "limit": limit
            }
        except Exception as e:
            logger.error(f"Error getting subscriptions: {e}")
            return {"subscriptions": [], "total": 0, "skip": skip, "limit": limit}
    
    @staticmethod
    async def update_company_subscription(
        company_id: str,
        plan_name: str,
        duration_days: Optional[int] = None,
        expiration_date: Optional[str] = None,
        performed_by: str = None
    ) -> Dict[str, Any]:
        """Update company subscription plan"""
        try:
            company = await db.companies.find_one({"id": company_id}, {"_id": 0})
            if not company:
                return {"success": False, "error": "الشركة غير موجودة"}
            
            old_plan = company.get("subscription_type")
            old_end = company.get("subscription_end")
            
            # Calculate new end date
            if expiration_date:
                new_end = expiration_date
            elif duration_days:
                # Extend from current end or now
                if old_end:
                    if isinstance(old_end, str):
                        try:
                            old_end = datetime.fromisoformat(old_end.replace("Z", "+00:00"))
                        except:
                            old_end = None
                    
                    if old_end:
                        # Ensure timezone aware
                        if old_end.tzinfo is None:
                            old_end = old_end.replace(tzinfo=timezone.utc)
                        
                        if old_end > datetime.now(timezone.utc):
                            new_end = (old_end + timedelta(days=duration_days)).isoformat()
                        else:
                            new_end = (datetime.now(timezone.utc) + timedelta(days=duration_days)).isoformat()
                    else:
                        new_end = (datetime.now(timezone.utc) + timedelta(days=duration_days)).isoformat()
                else:
                    new_end = (datetime.now(timezone.utc) + timedelta(days=duration_days)).isoformat()
            else:
                # Default durations
                default_days = {"trial": 7, "basic": 30, "pro": 30, "monthly": 30, "yearly": 365, "enterprise": 365}
                days = default_days.get(plan_name, 30)
                new_end = (datetime.now(timezone.utc) + timedelta(days=days)).isoformat()
            
            # Update company
            await db.companies.update_one(
                {"id": company_id},
                {"$set": {
                    "subscription_type": plan_name,
                    "subscription_status": "active",
                    "subscription_end": new_end,
                    "updated_at": datetime.now(timezone.utc).isoformat()
                }}
            )
            
            # Determine action type
            if old_plan == plan_name:
                action = "renewed"
            elif plan_name in ["enterprise", "pro"] and old_plan in ["basic", "trial"]:
                action = "upgraded"
            elif plan_name in ["basic", "trial"] and old_plan in ["enterprise", "pro"]:
                action = "downgraded"
            else:
                action = "updated"
            
            # Record subscription history
            history = SubscriptionHistory(
                company_id=company_id,
                plan_id=plan_name,
                plan_name=plan_name,
                action=action,
                previous_plan=old_plan,
                performed_by=performed_by
            )
            history_doc = history.model_dump()
            history_doc["created_at"] = history_doc["created_at"].isoformat()
            await db.subscription_history.insert_one(history_doc)
            
            # Audit log
            audit_log = AuditLog(
                action_type=f"subscription_{action}",
                user_id=performed_by,
                company_id=company_id,
                resource_type="subscription",
                resource_id=company_id,
                metadata={
                    "company_name": company.get("company_name"),
                    "old_plan": old_plan,
                    "new_plan": plan_name,
                    "new_end_date": new_end
                }
            )
            audit_doc = audit_log.model_dump()
            audit_doc["created_at"] = audit_doc["created_at"].isoformat()
            await db.audit_logs.insert_one(audit_doc)
            
            return {
                "success": True,
                "company_id": company_id,
                "company_name": company.get("company_name"),
                "old_plan": old_plan,
                "new_plan": plan_name,
                "action": action,
                "new_end_date": new_end
            }
        except Exception as e:
            logger.error(f"Error updating subscription: {e}")
            return {"success": False, "error": str(e)}
    
    @staticmethod
    async def get_subscription_history(
        company_id: Optional[str] = None,
        skip: int = 0,
        limit: int = 50
    ) -> Dict[str, Any]:
        """Get subscription history"""
        try:
            query = {}
            if company_id:
                query["company_id"] = company_id
            
            total = await db.subscription_history.count_documents(query)
            
            history = await db.subscription_history.find(
                query,
                {"_id": 0}
            ).sort("created_at", -1).skip(skip).limit(limit).to_list(limit)
            
            # Enrich with company names
            for record in history:
                company = await db.companies.find_one({"id": record["company_id"]}, {"_id": 0, "company_name": 1})
                record["company_name"] = company.get("company_name") if company else "Unknown"
            
            return {
                "history": history,
                "total": total,
                "skip": skip,
                "limit": limit
            }
        except Exception as e:
            logger.error(f"Error getting subscription history: {e}")
            return {"history": [], "total": 0, "skip": skip, "limit": limit}
    
    # ============ Audit Logs ============
    
    @staticmethod
    async def get_audit_logs(
        company_id: Optional[str] = None,
        action_type: Optional[str] = None,
        start_date: Optional[str] = None,
        end_date: Optional[str] = None,
        skip: int = 0,
        limit: int = 100
    ) -> Dict[str, Any]:
        """Get audit logs with filtering"""
        try:
            query = {}
            
            if company_id:
                query["company_id"] = company_id
            
            if action_type:
                query["action_type"] = action_type
            
            if start_date or end_date:
                date_query = {}
                if start_date:
                    date_query["$gte"] = start_date
                if end_date:
                    date_query["$lte"] = end_date
                if date_query:
                    query["created_at"] = date_query
            
            total = await db.audit_logs.count_documents(query)
            
            logs = await db.audit_logs.find(
                query,
                {"_id": 0}
            ).sort("created_at", -1).skip(skip).limit(limit).to_list(limit)
            
            # Enrich with company names
            for log in logs:
                if log.get("company_id"):
                    company = await db.companies.find_one({"id": log["company_id"]}, {"_id": 0, "company_name": 1})
                    log["company_name"] = company.get("company_name") if company else None
                
                # Add Arabic action name
                log["action_type_ar"] = AUDIT_ACTIONS.get(log.get("action_type"), log.get("action_type"))
            
            return {
                "logs": logs,
                "total": total,
                "skip": skip,
                "limit": limit,
                "action_types": list(AUDIT_ACTIONS.keys())
            }
        except Exception as e:
            logger.error(f"Error getting audit logs: {e}")
            return {"logs": [], "total": 0, "skip": skip, "limit": limit}
    
    @staticmethod
    async def get_audit_logs_summary() -> Dict[str, Any]:
        """Get audit logs summary statistics"""
        try:
            total = await db.audit_logs.count_documents({})
            
            # By action type
            pipeline = [
                {"$group": {"_id": "$action_type", "count": {"$sum": 1}}},
                {"$sort": {"count": -1}},
                {"$limit": 10}
            ]
            by_action = await db.audit_logs.aggregate(pipeline).to_list(10)
            
            # By company
            pipeline = [
                {"$match": {"company_id": {"$ne": None}}},
                {"$group": {"_id": "$company_id", "count": {"$sum": 1}}},
                {"$sort": {"count": -1}},
                {"$limit": 10}
            ]
            by_company = await db.audit_logs.aggregate(pipeline).to_list(10)
            
            # Enrich company names
            for item in by_company:
                if item["_id"]:
                    company = await db.companies.find_one({"id": item["_id"]}, {"_id": 0, "company_name": 1})
                    item["company_name"] = company.get("company_name") if company else "Unknown"
            
            # Recent activity (last 7 days)
            week_ago = (datetime.now(timezone.utc) - timedelta(days=7)).isoformat()
            recent_count = await db.audit_logs.count_documents({"created_at": {"$gte": week_ago}})
            
            return {
                "total_logs": total,
                "recent_logs_7d": recent_count,
                "by_action_type": [{"action": a["_id"], "action_ar": AUDIT_ACTIONS.get(a["_id"], a["_id"]), "count": a["count"]} for a in by_action],
                "by_company": [{"company_id": c["_id"], "company_name": c.get("company_name"), "count": c["count"]} for c in by_company]
            }
        except Exception as e:
            logger.error(f"Error getting audit summary: {e}")
            return {"total_logs": 0, "by_action_type": [], "by_company": []}
    
    @staticmethod
    async def create_audit_log(
        action_type: str,
        user_id: Optional[str] = None,
        user_email: Optional[str] = None,
        company_id: Optional[str] = None,
        resource_type: Optional[str] = None,
        resource_id: Optional[str] = None,
        ip_address: Optional[str] = None,
        user_agent: Optional[str] = None,
        metadata: Dict[str, Any] = None,
        status: str = "success",
        error_message: Optional[str] = None
    ):
        """Create a new audit log entry"""
        try:
            audit_log = AuditLog(
                action_type=action_type,
                user_id=user_id,
                user_email=user_email,
                company_id=company_id,
                resource_type=resource_type,
                resource_id=resource_id,
                ip_address=ip_address,
                user_agent=user_agent,
                metadata=metadata or {},
                status=status,
                error_message=error_message
            )
            audit_doc = audit_log.model_dump()
            audit_doc["created_at"] = audit_doc["created_at"].isoformat()
            await db.audit_logs.insert_one(audit_doc)
            return True
        except Exception as e:
            logger.error(f"Error creating audit log: {e}")
            return False
