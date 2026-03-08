"""
Admin Dashboard API Tests - Super Admin Management System
Tests for Company Management, Statistics, Subscriptions, and Audit Logs
"""
import pytest
import requests
import os
from datetime import datetime

BASE_URL = os.environ.get('REACT_APP_BACKEND_URL', '').rstrip('/')
SUPER_ADMIN_KEY = "ZIZI8814856zizi"


class TestAdminDashboardSummary:
    """Tests for GET /api/admin/dashboard/summary"""

    def test_dashboard_summary_returns_statistics(self):
        """Dashboard summary returns all required statistics"""
        response = requests.get(
            f"{BASE_URL}/api/admin/dashboard/summary",
            params={"super_key": SUPER_ADMIN_KEY}
        )
        
        assert response.status_code == 200, f"Expected 200, got {response.status_code}: {response.text}"
        data = response.json()
        
        # Verify all required fields exist
        required_fields = [
            "total_companies", "total_projects", "total_users",
            "total_active_subscriptions", "total_open_risks", "total_financial_exposure"
        ]
        for field in required_fields:
            assert field in data, f"Missing required field: {field}"
        
        # Verify values are numbers
        for field in required_fields:
            assert isinstance(data[field], (int, float)), f"{field} should be a number"
        
        print(f"Dashboard Summary: {data}")

    def test_dashboard_summary_invalid_key(self):
        """Dashboard summary rejects invalid super key"""
        response = requests.get(
            f"{BASE_URL}/api/admin/dashboard/summary",
            params={"super_key": "invalid_key"}
        )
        
        assert response.status_code == 403, f"Expected 403, got {response.status_code}"

    def test_dashboard_summary_extended_stats(self):
        """Dashboard returns extended statistics"""
        response = requests.get(
            f"{BASE_URL}/api/admin/dashboard/summary",
            params={"super_key": SUPER_ADMIN_KEY}
        )
        
        assert response.status_code == 200
        data = response.json()
        
        # Check for extended stats
        extended_fields = [
            "suspended_companies", "expired_companies", "trial_companies",
            "total_risks", "active_projects", "completed_projects",
            "delayed_projects", "recent_logins_24h"
        ]
        for field in extended_fields:
            assert field in data, f"Missing extended field: {field}"
        
        print(f"Extended stats present: {list(data.keys())}")


class TestCompanyManagement:
    """Tests for Company Management APIs"""

    def test_get_all_companies(self):
        """GET /api/admin/companies returns companies list"""
        response = requests.get(
            f"{BASE_URL}/api/admin/companies",
            params={"super_key": SUPER_ADMIN_KEY}
        )
        
        assert response.status_code == 200, f"Expected 200, got {response.status_code}: {response.text}"
        data = response.json()
        
        assert "companies" in data
        assert "total" in data
        assert "skip" in data
        assert "limit" in data
        assert isinstance(data["companies"], list)
        
        print(f"Found {data['total']} companies")

    def test_get_companies_with_user_project_counts(self):
        """Companies list includes user and project counts"""
        response = requests.get(
            f"{BASE_URL}/api/admin/companies",
            params={"super_key": SUPER_ADMIN_KEY}
        )
        
        assert response.status_code == 200
        data = response.json()
        
        if data["companies"]:
            company = data["companies"][0]
            assert "user_count" in company, "Missing user_count"
            assert "project_count" in company, "Missing project_count"
            assert "risk_count" in company, "Missing risk_count"
            assert "days_remaining" in company, "Missing days_remaining"
            print(f"First company: {company.get('company_name')} - Users: {company.get('user_count')}, Projects: {company.get('project_count')}")
        else:
            print("No companies in database")

    def test_get_companies_with_status_filter(self):
        """Companies can be filtered by status"""
        for status in ["active", "suspended", "expired", "all"]:
            response = requests.get(
                f"{BASE_URL}/api/admin/companies",
                params={"super_key": SUPER_ADMIN_KEY, "status": status}
            )
            
            assert response.status_code == 200, f"Failed for status={status}"
            data = response.json()
            print(f"Status filter '{status}': {data['total']} companies")

    def test_get_companies_with_search(self):
        """Companies can be searched by name"""
        response = requests.get(
            f"{BASE_URL}/api/admin/companies",
            params={"super_key": SUPER_ADMIN_KEY, "search": "test"}
        )
        
        assert response.status_code == 200
        data = response.json()
        print(f"Search 'test': {data['total']} companies found")

    def test_get_companies_pagination(self):
        """Companies endpoint supports pagination"""
        response = requests.get(
            f"{BASE_URL}/api/admin/companies",
            params={"super_key": SUPER_ADMIN_KEY, "skip": 0, "limit": 10}
        )
        
        assert response.status_code == 200
        data = response.json()
        
        assert data["skip"] == 0
        assert data["limit"] == 10
        assert len(data["companies"]) <= 10

    def test_get_companies_invalid_key(self):
        """Companies endpoint rejects invalid key"""
        response = requests.get(
            f"{BASE_URL}/api/admin/companies",
            params={"super_key": "wrong_key"}
        )
        
        assert response.status_code == 403


class TestCompanyStatusUpdate:
    """Tests for PUT /api/admin/company/{id}/status"""

    @pytest.fixture
    def test_company_id(self):
        """Get a company ID for testing"""
        response = requests.get(
            f"{BASE_URL}/api/admin/companies",
            params={"super_key": SUPER_ADMIN_KEY, "limit": 1}
        )
        if response.status_code == 200 and response.json()["companies"]:
            return response.json()["companies"][0]["id"]
        pytest.skip("No companies available for testing")

    def test_suspend_company(self, test_company_id):
        """Can suspend a company"""
        response = requests.put(
            f"{BASE_URL}/api/admin/company/{test_company_id}/status",
            params={"super_key": SUPER_ADMIN_KEY},
            json={"status": "suspended"}
        )
        
        assert response.status_code == 200, f"Expected 200, got {response.status_code}: {response.text}"
        data = response.json()
        
        assert "message" in data
        assert "new_status" in data
        assert data["new_status"] == "suspended"
        print(f"Company {test_company_id} suspended: {data}")

    def test_activate_company(self, test_company_id):
        """Can activate a company"""
        response = requests.put(
            f"{BASE_URL}/api/admin/company/{test_company_id}/status",
            params={"super_key": SUPER_ADMIN_KEY},
            json={"status": "active"}
        )
        
        assert response.status_code == 200
        data = response.json()
        
        assert data["new_status"] == "active"
        print(f"Company {test_company_id} activated: {data}")

    def test_invalid_status_rejected(self, test_company_id):
        """Invalid status values are rejected"""
        response = requests.put(
            f"{BASE_URL}/api/admin/company/{test_company_id}/status",
            params={"super_key": SUPER_ADMIN_KEY},
            json={"status": "invalid_status"}
        )
        
        assert response.status_code == 400

    def test_nonexistent_company_status(self):
        """Status update for non-existent company returns error"""
        response = requests.put(
            f"{BASE_URL}/api/admin/company/nonexistent123/status",
            params={"super_key": SUPER_ADMIN_KEY},
            json={"status": "active"}
        )
        
        assert response.status_code == 400


class TestCompanyDeletion:
    """Tests for DELETE /api/admin/company/{id}"""

    def test_delete_requires_confirmation(self):
        """Delete requires confirm=true"""
        response = requests.delete(
            f"{BASE_URL}/api/admin/company/test123",
            params={"super_key": SUPER_ADMIN_KEY}
        )
        
        assert response.status_code == 400, f"Expected 400, got {response.status_code}"
        assert "confirm" in response.text.lower() or "تأكيد" in response.text

    def test_delete_nonexistent_company(self):
        """Delete non-existent company returns error"""
        response = requests.delete(
            f"{BASE_URL}/api/admin/company/nonexistent123",
            params={"super_key": SUPER_ADMIN_KEY, "confirm": "true"}
        )
        
        assert response.status_code == 400


class TestSubscriptionManagement:
    """Tests for Subscription APIs"""

    def test_get_all_subscriptions(self):
        """GET /api/admin/subscriptions returns list"""
        response = requests.get(
            f"{BASE_URL}/api/admin/subscriptions",
            params={"super_key": SUPER_ADMIN_KEY}
        )
        
        assert response.status_code == 200, f"Expected 200, got {response.status_code}: {response.text}"
        data = response.json()
        
        assert "subscriptions" in data
        assert "total" in data
        assert isinstance(data["subscriptions"], list)
        
        if data["subscriptions"]:
            sub = data["subscriptions"][0]
            assert "company_id" in sub
            assert "company_name" in sub
            assert "plan_name" in sub
            assert "status" in sub
            assert "days_remaining" in sub
        
        print(f"Found {data['total']} subscriptions")

    def test_get_subscription_plans(self):
        """GET /api/admin/subscriptions/plans returns Basic/Pro/Enterprise"""
        response = requests.get(
            f"{BASE_URL}/api/admin/subscriptions/plans",
            params={"super_key": SUPER_ADMIN_KEY}
        )
        
        assert response.status_code == 200, f"Expected 200, got {response.status_code}: {response.text}"
        data = response.json()
        
        assert "plans" in data
        plans = data["plans"]
        assert isinstance(plans, list)
        
        # Verify plan structure
        if plans:
            plan = plans[0]
            assert "name" in plan
            assert "display_name" in plan
            assert "max_projects" in plan
            assert "max_users" in plan
            assert "features" in plan
            
        # Check for expected plan names
        plan_names = [p.get("name") for p in plans]
        print(f"Available plans: {plan_names}")
        
        # Verify at least Basic, Pro, Enterprise exist
        expected_plans = ["basic", "pro", "enterprise"]
        for expected in expected_plans:
            assert expected in plan_names, f"Missing plan: {expected}"

    def test_update_company_subscription(self):
        """PUT /api/admin/company/{id}/subscription updates plan"""
        # Get a company first
        companies_response = requests.get(
            f"{BASE_URL}/api/admin/companies",
            params={"super_key": SUPER_ADMIN_KEY, "limit": 1}
        )
        
        if companies_response.status_code != 200 or not companies_response.json()["companies"]:
            pytest.skip("No companies available for testing")
        
        company_id = companies_response.json()["companies"][0]["id"]
        
        # Update subscription
        response = requests.put(
            f"{BASE_URL}/api/admin/company/{company_id}/subscription",
            params={"super_key": SUPER_ADMIN_KEY},
            json={"plan_name": "pro"}
        )
        
        assert response.status_code == 200, f"Expected 200, got {response.status_code}: {response.text}"
        data = response.json()
        
        assert "message" in data
        assert "new_plan" in data
        assert data["new_plan"] == "pro"
        print(f"Subscription updated: {data}")

    def test_update_subscription_with_duration(self):
        """Can update subscription with custom duration"""
        companies_response = requests.get(
            f"{BASE_URL}/api/admin/companies",
            params={"super_key": SUPER_ADMIN_KEY, "limit": 1}
        )
        
        if companies_response.status_code != 200 or not companies_response.json()["companies"]:
            pytest.skip("No companies available for testing")
        
        company_id = companies_response.json()["companies"][0]["id"]
        
        response = requests.put(
            f"{BASE_URL}/api/admin/company/{company_id}/subscription",
            params={"super_key": SUPER_ADMIN_KEY},
            json={"plan_name": "enterprise", "duration_days": 90}
        )
        
        assert response.status_code == 200
        data = response.json()
        assert "new_end_date" in data
        print(f"Subscription updated with 90 days: {data}")

    def test_get_subscription_history(self):
        """GET /api/admin/subscriptions/history returns records"""
        response = requests.get(
            f"{BASE_URL}/api/admin/subscriptions/history",
            params={"super_key": SUPER_ADMIN_KEY}
        )
        
        assert response.status_code == 200, f"Expected 200, got {response.status_code}: {response.text}"
        data = response.json()
        
        assert "history" in data
        assert "total" in data
        assert isinstance(data["history"], list)
        print(f"Found {data['total']} subscription history records")


class TestAuditLogs:
    """Tests for Audit Log APIs"""

    def test_get_audit_logs(self):
        """GET /api/admin/audit-logs returns logs"""
        response = requests.get(
            f"{BASE_URL}/api/admin/audit-logs",
            params={"super_key": SUPER_ADMIN_KEY}
        )
        
        assert response.status_code == 200, f"Expected 200, got {response.status_code}: {response.text}"
        data = response.json()
        
        assert "logs" in data
        assert "total" in data
        assert isinstance(data["logs"], list)
        
        if data["logs"]:
            log = data["logs"][0]
            # Support both field naming conventions (action or action_type)
            assert "action_type" in log or "action" in log, "Log should have action or action_type field"
            assert "created_at" in log
        
        print(f"Found {data['total']} audit logs")

    def test_get_audit_logs_with_action_filter(self):
        """Audit logs can be filtered by action type"""
        response = requests.get(
            f"{BASE_URL}/api/admin/audit-logs",
            params={"super_key": SUPER_ADMIN_KEY, "action_type": "company_suspend"}
        )
        
        assert response.status_code == 200
        data = response.json()
        print(f"Filtered by action 'company_suspend': {data['total']} logs")

    def test_get_audit_logs_with_date_filter(self):
        """Audit logs can be filtered by date range"""
        today = datetime.now().strftime("%Y-%m-%d")
        
        response = requests.get(
            f"{BASE_URL}/api/admin/audit-logs",
            params={
                "super_key": SUPER_ADMIN_KEY,
                "start_date": today
            }
        )
        
        assert response.status_code == 200
        data = response.json()
        print(f"Logs from {today}: {data['total']}")

    def test_get_audit_action_types(self):
        """GET /api/admin/audit-logs/action-types returns types"""
        response = requests.get(
            f"{BASE_URL}/api/admin/audit-logs/action-types",
            params={"super_key": SUPER_ADMIN_KEY}
        )
        
        assert response.status_code == 200, f"Expected 200, got {response.status_code}: {response.text}"
        data = response.json()
        
        assert "action_types" in data
        action_types = data["action_types"]
        assert isinstance(action_types, list)
        
        if action_types:
            assert "key" in action_types[0]
            assert "label_ar" in action_types[0]
        
        print(f"Found {len(action_types)} action types")

    def test_get_audit_logs_summary(self):
        """GET /api/admin/audit-logs/summary returns statistics"""
        response = requests.get(
            f"{BASE_URL}/api/admin/audit-logs/summary",
            params={"super_key": SUPER_ADMIN_KEY}
        )
        
        assert response.status_code == 200, f"Expected 200, got {response.status_code}: {response.text}"
        data = response.json()
        
        assert "total_logs" in data
        assert "by_action_type" in data
        assert "by_company" in data
        
        print(f"Audit summary - Total: {data['total_logs']}, Actions: {len(data['by_action_type'])}, Companies: {len(data['by_company'])}")


class TestSecurityAndValidation:
    """Tests for security and validation"""

    def test_all_endpoints_require_super_key(self):
        """All admin endpoints require super_key"""
        endpoints = [
            ("GET", "/api/admin/dashboard/summary"),
            ("GET", "/api/admin/companies"),
            ("GET", "/api/admin/subscriptions"),
            ("GET", "/api/admin/subscriptions/plans"),
            ("GET", "/api/admin/audit-logs"),
        ]
        
        for method, endpoint in endpoints:
            if method == "GET":
                response = requests.get(f"{BASE_URL}{endpoint}")
            else:
                response = requests.request(method, f"{BASE_URL}{endpoint}")
            
            # Should get 422 (missing required param) or 403 (forbidden)
            assert response.status_code in [403, 422], f"{endpoint} should require super_key, got {response.status_code}"
            print(f"{endpoint}: Correctly requires authentication")

    def test_invalid_super_key_rejected(self):
        """Invalid super keys are rejected"""
        response = requests.get(
            f"{BASE_URL}/api/admin/dashboard/summary",
            params={"super_key": "totally_wrong_key"}
        )
        
        assert response.status_code == 403
        # Should contain Arabic error message
        assert "غير مصرح" in response.text or "unauthorized" in response.text.lower()


if __name__ == "__main__":
    pytest.main([__file__, "-v", "--tb=short"])
