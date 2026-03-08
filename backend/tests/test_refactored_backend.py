"""
Backend Regression Tests for Modular Architecture Refactoring
Tests all API endpoints after refactoring from monolithic server.py to clean architecture.

Modules tested:
- Authentication (auth.py)
- User Management (users.py)
- Projects (projects.py)
- Workers (workers.py)
- Worker Groups (groups.py)
- Finance - Expenses & Invoices (finance.py)
- Communication - Messages, Notifications, Notes (communication.py)
- Dashboard & Activities (activities.py)
- Super Admin (super_admin.py)
"""

import pytest
import requests
import os
import uuid
from datetime import datetime

BASE_URL = os.environ.get('REACT_APP_BACKEND_URL', '').rstrip('/')
SUPER_ADMIN_KEY = "ZIZI8814856zizi"

# Test session storage
class TestSession:
    token = None
    user_id = None
    company_id = None
    headers = {}
    test_email = None
    project_id = None
    worker_id = None
    group_id = None
    expense_id = None
    invoice_id = None
    note_id = None

session = TestSession()


@pytest.fixture(scope="module", autouse=True)
def setup_test_session():
    """Setup test session with a new company and user"""
    # Create activation code
    code_response = requests.post(
        f"{BASE_URL}/api/super-admin/activation-codes",
        params={"super_key": SUPER_ADMIN_KEY},
        json={"subscription_type": "trial"}
    )
    assert code_response.status_code == 200, f"Failed to create activation code: {code_response.text}"
    activation_code = code_response.json()["code"]
    
    # Register new company
    session.test_email = f"TEST_refactor_{uuid.uuid4().hex[:8]}@test.com"
    register_response = requests.post(
        f"{BASE_URL}/api/auth/register-with-code",
        json={
            "email": session.test_email,
            "password": "Test123!",
            "full_name": "مدير الاختبار",
            "company_name": f"شركة اختبار {uuid.uuid4().hex[:6]}",
            "activation_code": activation_code
        }
    )
    
    assert register_response.status_code == 200, f"Failed to register: {register_response.text}"
    data = register_response.json()
    session.token = data["access_token"]
    session.user_id = data["user"]["id"]
    session.company_id = data["user"]["company_id"]
    session.headers = {"Authorization": f"Bearer {session.token}"}
    
    yield
    
    # Cleanup - delete test company data (if needed)
    print(f"Test session completed for company: {session.company_id}")


# ==================== AUTHENTICATION TESTS ====================
class TestAuthentication:
    """Test authentication endpoints (auth.py)"""
    
    def test_login_valid_credentials(self):
        """Test POST /api/auth/login with valid credentials"""
        response = requests.post(
            f"{BASE_URL}/api/auth/login",
            json={"email": session.test_email, "password": "Test123!"}
        )
        assert response.status_code == 200
        data = response.json()
        assert "access_token" in data
        assert "user" in data
        assert data["user"]["email"] == session.test_email
        print(f"Login successful: {data['user']['email']}")
    
    def test_login_invalid_credentials(self):
        """Test POST /api/auth/login with invalid credentials"""
        response = requests.post(
            f"{BASE_URL}/api/auth/login",
            json={"email": session.test_email, "password": "WrongPassword!"}
        )
        assert response.status_code == 401
    
    def test_get_current_user(self):
        """Test GET /api/auth/me - get current user info"""
        response = requests.get(
            f"{BASE_URL}/api/auth/me",
            headers=session.headers
        )
        assert response.status_code == 200
        data = response.json()
        assert data["email"] == session.test_email
        assert data["role"] == "general_manager"
        print(f"Current user: {data['full_name']} ({data['role']})")
    
    def test_get_subscription_info(self):
        """Test GET /api/auth/subscription - get subscription info"""
        response = requests.get(
            f"{BASE_URL}/api/auth/subscription",
            headers=session.headers
        )
        assert response.status_code == 200
        data = response.json()
        assert "subscription_type" in data
        assert "subscription_status" in data
        assert "days_remaining" in data
        print(f"Subscription: {data['subscription_type']} - {data['days_remaining']} days remaining")
    
    def test_register_with_invalid_code(self):
        """Test POST /api/auth/register-with-code with invalid code"""
        response = requests.post(
            f"{BASE_URL}/api/auth/register-with-code",
            json={
                "email": f"TEST_invalid_{uuid.uuid4().hex[:8]}@test.com",
                "password": "Test123!",
                "full_name": "Test User",
                "company_name": "Test Company",
                "activation_code": "INVALID-CODE-12345"
            }
        )
        assert response.status_code == 400


# ==================== USER MANAGEMENT TESTS ====================
class TestUserManagement:
    """Test user management endpoints (users.py)"""
    
    def test_get_users_list(self):
        """Test GET /api/users - get all users (GM only)"""
        response = requests.get(
            f"{BASE_URL}/api/users",
            headers=session.headers
        )
        assert response.status_code == 200
        data = response.json()
        assert isinstance(data, list)
        assert len(data) >= 1  # At least the current user
        print(f"Users count: {len(data)}")
    
    def test_get_users_list_for_messaging(self):
        """Test GET /api/users/list - get users for messaging"""
        response = requests.get(
            f"{BASE_URL}/api/users/list",
            headers=session.headers
        )
        assert response.status_code == 200
        data = response.json()
        assert isinstance(data, list)
    
    def test_create_user(self):
        """Test POST /api/auth/register - create a new user (GM only)"""
        new_user_email = f"TEST_employee_{uuid.uuid4().hex[:8]}@test.com"
        response = requests.post(
            f"{BASE_URL}/api/auth/register",
            headers=session.headers,
            json={
                "email": new_user_email,
                "password": "Employee123!",
                "full_name": "موظف اختبار",
                "role": "employee"
            }
        )
        assert response.status_code == 200
        data = response.json()
        assert data["email"] == new_user_email
        assert data["role"] == "employee"
        self.__class__.test_user_id = data["id"]
        print(f"Created user: {data['full_name']} ({data['id']})")
    
    def test_suspend_user(self):
        """Test PUT /api/users/{id}/suspend - suspend a user"""
        if not hasattr(self.__class__, 'test_user_id'):
            pytest.skip("No test user created")
        
        response = requests.put(
            f"{BASE_URL}/api/users/{self.__class__.test_user_id}/suspend",
            headers=session.headers
        )
        assert response.status_code == 200
        data = response.json()
        assert data["status"] == "suspended"
        print(f"User suspended: {data['status']}")
        
        # Unsuspend
        response = requests.put(
            f"{BASE_URL}/api/users/{self.__class__.test_user_id}/suspend",
            headers=session.headers
        )
        assert response.status_code == 200
        assert response.json()["status"] == "active"
    
    def test_cannot_suspend_self(self):
        """Test that user cannot suspend themselves"""
        response = requests.put(
            f"{BASE_URL}/api/users/{session.user_id}/suspend",
            headers=session.headers
        )
        assert response.status_code == 400
    
    def test_change_user_password(self):
        """Test PUT /api/users/{id}/change-password - change user password"""
        if not hasattr(self.__class__, 'test_user_id'):
            pytest.skip("No test user created")
        
        response = requests.put(
            f"{BASE_URL}/api/users/{self.__class__.test_user_id}/change-password",
            headers=session.headers,
            json={"new_password": "NewPassword123!"}
        )
        assert response.status_code == 200
        print("Password changed successfully")
    
    def test_delete_user(self):
        """Test DELETE /api/users/{id} - delete a user"""
        if not hasattr(self.__class__, 'test_user_id'):
            pytest.skip("No test user created")
        
        response = requests.delete(
            f"{BASE_URL}/api/users/{self.__class__.test_user_id}",
            headers=session.headers
        )
        assert response.status_code == 200
        print("User deleted successfully")


# ==================== PROJECTS TESTS ====================
class TestProjects:
    """Test project endpoints (projects.py)"""
    
    def test_create_project(self):
        """Test POST /api/projects - create a new project"""
        response = requests.post(
            f"{BASE_URL}/api/projects",
            headers=session.headers,
            json={
                "name": f"مشروع اختبار {uuid.uuid4().hex[:6]}",
                "description": "وصف المشروع للاختبار",
                "start_date": "2025-01-01",
                "end_date": "2025-12-31",
                "budget": 100000,
                "currency": "IQD",
                "manager_id": session.user_id
            }
        )
        assert response.status_code == 200, f"Failed: {response.text}"
        data = response.json()
        assert "id" in data
        assert data["company_id"] == session.company_id
        session.project_id = data["id"]
        print(f"Created project: {data['name']} ({data['id']})")
    
    def test_get_projects(self):
        """Test GET /api/projects - get all projects"""
        response = requests.get(
            f"{BASE_URL}/api/projects",
            headers=session.headers
        )
        assert response.status_code == 200
        data = response.json()
        assert isinstance(data, list)
        # All projects should belong to the same company
        for project in data:
            assert project["company_id"] == session.company_id
        print(f"Projects count: {len(data)}")
    
    def test_get_single_project(self):
        """Test GET /api/projects/{id} - get single project"""
        if not session.project_id:
            pytest.skip("No project created")
        
        response = requests.get(
            f"{BASE_URL}/api/projects/{session.project_id}",
            headers=session.headers
        )
        assert response.status_code == 200
        data = response.json()
        assert data["id"] == session.project_id
    
    def test_update_project(self):
        """Test PUT /api/projects/{id} - update a project"""
        if not session.project_id:
            pytest.skip("No project created")
        
        response = requests.put(
            f"{BASE_URL}/api/projects/{session.project_id}",
            headers=session.headers,
            json={"description": "وصف محدث", "status": "active"}
        )
        assert response.status_code == 200
        data = response.json()
        assert data["description"] == "وصف محدث"
        print("Project updated successfully")
    
    def test_update_project_progress(self):
        """Test PUT /api/projects/{id}/progress - update project progress (GM only)"""
        if not session.project_id:
            pytest.skip("No project created")
        
        response = requests.put(
            f"{BASE_URL}/api/projects/{session.project_id}/progress",
            headers=session.headers,
            params={"progress": 50}
        )
        assert response.status_code == 200
        data = response.json()
        assert data["progress"] == 50
        print(f"Progress updated to: {data['progress']}%")
    
    def test_get_project_files(self):
        """Test GET /api/projects/{id}/files - get project files"""
        if not session.project_id:
            pytest.skip("No project created")
        
        response = requests.get(
            f"{BASE_URL}/api/projects/{session.project_id}/files",
            headers=session.headers
        )
        assert response.status_code == 200
        data = response.json()
        assert isinstance(data, list)


# ==================== WORKERS TESTS ====================
class TestWorkers:
    """Test worker endpoints (workers.py)"""
    
    def test_create_worker(self):
        """Test POST /api/workers - create a new worker"""
        if not session.project_id:
            pytest.skip("No project created")
        
        response = requests.post(
            f"{BASE_URL}/api/workers",
            headers=session.headers,
            json={
                "name": "عامل اختبار",
                "phone": "07801234567",
                "role": "عامل",
                "daily_rate": 50000,
                "joined_date": "2025-01-01",
                "project_id": session.project_id
            }
        )
        assert response.status_code == 200, f"Failed: {response.text}"
        data = response.json()
        assert "id" in data
        session.worker_id = data["id"]
        print(f"Created worker: {data['name']} ({data['id']})")
    
    def test_get_workers(self):
        """Test GET /api/workers - get all workers"""
        response = requests.get(
            f"{BASE_URL}/api/workers",
            headers=session.headers
        )
        assert response.status_code == 200
        data = response.json()
        assert isinstance(data, list)
        print(f"Workers count: {len(data)}")
    
    def test_get_workers_by_project(self):
        """Test GET /api/workers?project_id={id} - get workers by project"""
        if not session.project_id:
            pytest.skip("No project created")
        
        response = requests.get(
            f"{BASE_URL}/api/workers",
            headers=session.headers,
            params={"project_id": session.project_id}
        )
        assert response.status_code == 200
        data = response.json()
        for worker in data:
            assert worker["project_id"] == session.project_id
    
    def test_get_single_worker(self):
        """Test GET /api/workers/{id} - get single worker"""
        if not session.worker_id:
            pytest.skip("No worker created")
        
        response = requests.get(
            f"{BASE_URL}/api/workers/{session.worker_id}",
            headers=session.headers
        )
        assert response.status_code == 200
        data = response.json()
        assert data["id"] == session.worker_id
    
    def test_update_worker(self):
        """Test PUT /api/workers/{id} - update a worker"""
        if not session.worker_id:
            pytest.skip("No worker created")
        
        response = requests.put(
            f"{BASE_URL}/api/workers/{session.worker_id}",
            headers=session.headers,
            json={"daily_wage": 60000}
        )
        assert response.status_code == 200
        print("Worker updated successfully")
    
    def test_get_worker_documents(self):
        """Test GET /api/workers/{id}/documents - get worker documents"""
        if not session.worker_id:
            pytest.skip("No worker created")
        
        response = requests.get(
            f"{BASE_URL}/api/workers/{session.worker_id}/documents",
            headers=session.headers
        )
        assert response.status_code == 200
        data = response.json()
        assert isinstance(data, list)


# ==================== WORKER GROUPS TESTS ====================
class TestWorkerGroups:
    """Test worker groups endpoints (groups.py)"""
    
    def test_create_group(self):
        """Test POST /api/groups - create a new worker group"""
        if not session.project_id:
            pytest.skip("No project created")
        
        response = requests.post(
            f"{BASE_URL}/api/groups",
            headers=session.headers,
            json={
                "name": "كروب اختبار",
                "project_id": session.project_id,
                "supervisor_id": session.user_id,
                "members": []
            }
        )
        assert response.status_code == 200, f"Failed: {response.text}"
        data = response.json()
        assert "id" in data
        session.group_id = data["id"]
        print(f"Created group: {data['id']}")
    
    def test_get_groups(self):
        """Test GET /api/groups - get all groups"""
        response = requests.get(
            f"{BASE_URL}/api/groups",
            headers=session.headers
        )
        assert response.status_code == 200
        data = response.json()
        assert isinstance(data, list)
        print(f"Groups count: {len(data)}")
    
    def test_get_groups_by_project(self):
        """Test GET /api/groups?project_id={id} - get groups by project"""
        if not session.project_id:
            pytest.skip("No project created")
        
        response = requests.get(
            f"{BASE_URL}/api/groups",
            headers=session.headers,
            params={"project_id": session.project_id}
        )
        assert response.status_code == 200
        data = response.json()
        for group in data:
            assert group["project_id"] == session.project_id
    
    def test_get_single_group(self):
        """Test GET /api/groups/{id} - get single group"""
        if not session.group_id:
            pytest.skip("No group created")
        
        response = requests.get(
            f"{BASE_URL}/api/groups/{session.group_id}",
            headers=session.headers
        )
        assert response.status_code == 200
        data = response.json()
        assert data["id"] == session.group_id
    
    def test_add_member_to_group(self):
        """Test POST /api/groups/{group_id}/members/{worker_id} - add member to group"""
        if not session.group_id or not session.worker_id:
            pytest.skip("No group or worker created")
        
        response = requests.post(
            f"{BASE_URL}/api/groups/{session.group_id}/members/{session.worker_id}",
            headers=session.headers
        )
        assert response.status_code == 200
        data = response.json()
        assert data["member_count"] >= 1
        print(f"Added member, count: {data['member_count']}")
    
    def test_update_group_progress(self):
        """Test PUT /api/groups/{id}/progress - update group progress"""
        if not session.group_id:
            pytest.skip("No group created")
        
        response = requests.put(
            f"{BASE_URL}/api/groups/{session.group_id}/progress",
            headers=session.headers,
            params={"progress": 30}
        )
        assert response.status_code == 200
        data = response.json()
        assert data["progress"] == 30
        print(f"Group progress: {data['progress']}%")
    
    def test_update_group(self):
        """Test PUT /api/groups/{id} - update a group"""
        if not session.group_id:
            pytest.skip("No group created")
        
        response = requests.put(
            f"{BASE_URL}/api/groups/{session.group_id}",
            headers=session.headers,
            json={"name": "كروب محدث"}
        )
        assert response.status_code == 200
        print("Group updated successfully")
    
    def test_remove_member_from_group(self):
        """Test DELETE /api/groups/{group_id}/members/{worker_id} - remove member from group"""
        if not session.group_id or not session.worker_id:
            pytest.skip("No group or worker created")
        
        response = requests.delete(
            f"{BASE_URL}/api/groups/{session.group_id}/members/{session.worker_id}",
            headers=session.headers
        )
        assert response.status_code == 200


# ==================== FINANCE TESTS ====================
class TestFinance:
    """Test finance endpoints - Expenses and Invoices (finance.py)"""
    
    def test_create_expense(self):
        """Test POST /api/expenses - create a new expense"""
        if not session.project_id:
            pytest.skip("No project created")
        
        response = requests.post(
            f"{BASE_URL}/api/expenses",
            headers=session.headers,
            json={
                "amount": 50000,
                "description": "مصروف اختبار",
                "category": "مواد",
                "project_id": session.project_id,
                "date": "2025-01-15"
            }
        )
        assert response.status_code == 200, f"Failed: {response.text}"
        data = response.json()
        assert "id" in data
        session.expense_id = data["id"]
        print(f"Created expense: {data['amount']} IQD ({data['id']})")
    
    def test_get_expenses(self):
        """Test GET /api/expenses - get all expenses"""
        response = requests.get(
            f"{BASE_URL}/api/expenses",
            headers=session.headers
        )
        assert response.status_code == 200
        data = response.json()
        assert isinstance(data, list)
        print(f"Expenses count: {len(data)}")
    
    def test_get_expenses_by_project(self):
        """Test GET /api/expenses?project_id={id} - get expenses by project"""
        if not session.project_id:
            pytest.skip("No project created")
        
        response = requests.get(
            f"{BASE_URL}/api/expenses",
            headers=session.headers,
            params={"project_id": session.project_id}
        )
        assert response.status_code == 200
        data = response.json()
        for expense in data:
            assert expense["project_id"] == session.project_id
    
    def test_create_invoice(self):
        """Test POST /api/invoices - create a new invoice"""
        if not session.project_id:
            pytest.skip("No project created")
        
        response = requests.post(
            f"{BASE_URL}/api/invoices",
            headers=session.headers,
            json={
                "invoice_number": f"INV-TEST-{uuid.uuid4().hex[:6]}",
                "amount": 100000,
                "description": "فاتورة اختبار",
                "project_id": session.project_id,
                "status": "pending",
                "date": "2025-01-20"
            }
        )
        assert response.status_code == 200, f"Failed: {response.text}"
        data = response.json()
        assert "id" in data
        session.invoice_id = data["id"]
        print(f"Created invoice: {data['invoice_number']} ({data['id']})")
    
    def test_get_invoices(self):
        """Test GET /api/invoices - get all invoices"""
        response = requests.get(
            f"{BASE_URL}/api/invoices",
            headers=session.headers
        )
        assert response.status_code == 200
        data = response.json()
        assert isinstance(data, list)
        print(f"Invoices count: {len(data)}")
    
    def test_update_invoice_status(self):
        """Test PUT /api/invoices/{id}/status - update invoice status"""
        if not session.invoice_id:
            pytest.skip("No invoice created")
        
        response = requests.put(
            f"{BASE_URL}/api/invoices/{session.invoice_id}/status",
            headers=session.headers,
            params={"status": "paid"}
        )
        assert response.status_code == 200
        print("Invoice status updated to paid")


# ==================== COMMUNICATION TESTS ====================
class TestCommunication:
    """Test communication endpoints - Messages, Notifications, Notes (communication.py)"""
    
    def test_get_messages(self):
        """Test GET /api/messages - get all messages"""
        response = requests.get(
            f"{BASE_URL}/api/messages",
            headers=session.headers
        )
        assert response.status_code == 200
        data = response.json()
        assert isinstance(data, list)
        print(f"Messages count: {len(data)}")
    
    def test_get_notifications(self):
        """Test GET /api/notifications - get all notifications"""
        response = requests.get(
            f"{BASE_URL}/api/notifications",
            headers=session.headers
        )
        assert response.status_code == 200
        data = response.json()
        assert isinstance(data, list)
        print(f"Notifications count: {len(data)}")
    
    def test_mark_all_notifications_read(self):
        """Test PUT /api/notifications/read-all - mark all notifications as read"""
        response = requests.put(
            f"{BASE_URL}/api/notifications/read-all",
            headers=session.headers
        )
        assert response.status_code == 200
    
    def test_create_note(self):
        """Test POST /api/notes - create a new note"""
        response = requests.post(
            f"{BASE_URL}/api/notes",
            headers=session.headers,
            json={
                "title": "ملاحظة اختبار",
                "content": "محتوى الملاحظة",
                "project_id": session.project_id
            }
        )
        assert response.status_code == 200, f"Failed: {response.text}"
        data = response.json()
        assert "id" in data
        session.note_id = data["id"]
        print(f"Created note: {data['title']} ({data['id']})")
    
    def test_get_notes(self):
        """Test GET /api/notes - get all notes"""
        response = requests.get(
            f"{BASE_URL}/api/notes",
            headers=session.headers
        )
        assert response.status_code == 200
        data = response.json()
        assert isinstance(data, list)
        print(f"Notes count: {len(data)}")
    
    def test_update_note(self):
        """Test PUT /api/notes/{id} - update a note"""
        if not session.note_id:
            pytest.skip("No note created")
        
        response = requests.put(
            f"{BASE_URL}/api/notes/{session.note_id}",
            headers=session.headers,
            json={
                "title": "ملاحظة محدثة",
                "content": "محتوى محدث"
            }
        )
        assert response.status_code == 200


# ==================== DASHBOARD & ACTIVITIES TESTS ====================
class TestDashboardActivities:
    """Test dashboard and activities endpoints (activities.py)"""
    
    def test_get_dashboard_stats(self):
        """Test GET /api/dashboard/stats - get dashboard statistics"""
        response = requests.get(
            f"{BASE_URL}/api/dashboard/stats",
            headers=session.headers
        )
        assert response.status_code == 200
        data = response.json()
        
        expected_fields = ["total_projects", "active_projects", "total_workers", 
                         "total_budget", "total_spent", "unread_notifications", "unread_messages"]
        for field in expected_fields:
            assert field in data, f"Missing field: {field}"
        
        print(f"Dashboard stats: Projects={data['total_projects']}, Workers={data['total_workers']}, Budget={data['total_budget']}")
    
    def test_get_activities(self):
        """Test GET /api/activities - get activity logs"""
        response = requests.get(
            f"{BASE_URL}/api/activities",
            headers=session.headers
        )
        assert response.status_code == 200
        data = response.json()
        assert isinstance(data, list)
        print(f"Activities count: {len(data)}")
    
    def test_get_activities_by_project(self):
        """Test GET /api/activities?project_id={id} - get activities by project"""
        if not session.project_id:
            pytest.skip("No project created")
        
        response = requests.get(
            f"{BASE_URL}/api/activities",
            headers=session.headers,
            params={"project_id": session.project_id}
        )
        assert response.status_code == 200
    
    def test_get_my_groups(self):
        """Test GET /api/my-groups - get groups supervised by current user"""
        response = requests.get(
            f"{BASE_URL}/api/my-groups",
            headers=session.headers
        )
        assert response.status_code == 200
        data = response.json()
        assert isinstance(data, list)
        print(f"My supervised groups: {len(data)}")
    
    def test_get_employee_activities(self):
        """Test GET /api/employee-activities - get employee activity logs"""
        response = requests.get(
            f"{BASE_URL}/api/employee-activities",
            headers=session.headers
        )
        assert response.status_code == 200
        data = response.json()
        assert isinstance(data, list)
    
    def test_get_employee_activities_stats(self):
        """Test GET /api/employee-activities/stats - get employee activity stats"""
        response = requests.get(
            f"{BASE_URL}/api/employee-activities/stats",
            headers=session.headers
        )
        assert response.status_code == 200
        data = response.json()
        assert isinstance(data, list)


# ==================== COMPANY SETTINGS TESTS ====================
class TestCompanySettings:
    """Test company settings endpoints (company.py)"""
    
    def test_get_company_info(self):
        """Test GET /api/company/info - get company info including support code"""
        response = requests.get(
            f"{BASE_URL}/api/company/info",
            headers=session.headers
        )
        assert response.status_code == 200
        data = response.json()
        assert "company_name" in data
        assert "support_code" in data
        assert "subscription_status" in data
        print(f"Company: {data['company_name']}, Support code: {data['support_code']}")
    
    def test_get_company_settings(self):
        """Test GET /api/settings/company - get company settings"""
        response = requests.get(
            f"{BASE_URL}/api/settings/company",
            headers=session.headers
        )
        assert response.status_code == 200
        data = response.json()
        assert "company_id" in data
    
    def test_update_company_settings(self):
        """Test PUT /api/settings/company - update company settings"""
        response = requests.put(
            f"{BASE_URL}/api/settings/company",
            headers=session.headers,
            json={"default_currency": "USD"}
        )
        assert response.status_code == 200


# ==================== SUPER ADMIN TESTS ====================
class TestSuperAdmin:
    """Test super admin endpoints (super_admin.py)"""
    
    def test_get_super_admin_stats(self):
        """Test GET /api/super-admin/stats - get super admin statistics"""
        response = requests.get(
            f"{BASE_URL}/api/super-admin/stats",
            params={"super_key": SUPER_ADMIN_KEY}
        )
        assert response.status_code == 200
        data = response.json()
        
        expected_fields = ["total_companies", "active_companies", "trial_companies",
                         "expired_companies", "total_users", "total_projects",
                         "total_codes", "used_codes", "unused_codes"]
        for field in expected_fields:
            assert field in data, f"Missing field: {field}"
        
        print(f"Super Admin Stats: Companies={data['total_companies']}, Users={data['total_users']}, Projects={data['total_projects']}")
    
    def test_get_super_admin_stats_invalid_key(self):
        """Test super admin stats with invalid key"""
        response = requests.get(
            f"{BASE_URL}/api/super-admin/stats",
            params={"super_key": "invalid-key"}
        )
        assert response.status_code == 403
    
    def test_get_all_companies(self):
        """Test GET /api/super-admin/companies - get all companies"""
        response = requests.get(
            f"{BASE_URL}/api/super-admin/companies",
            params={"super_key": SUPER_ADMIN_KEY}
        )
        assert response.status_code == 200
        data = response.json()
        assert isinstance(data, list)
        
        if len(data) > 0:
            company = data[0]
            assert "id" in company
            assert "company_name" in company
            assert "subscription_status" in company
            assert "user_count" in company
            assert "project_count" in company
        
        print(f"Total companies: {len(data)}")
    
    def test_get_activation_codes(self):
        """Test GET /api/super-admin/activation-codes - get all activation codes"""
        response = requests.get(
            f"{BASE_URL}/api/super-admin/activation-codes",
            params={"super_key": SUPER_ADMIN_KEY}
        )
        assert response.status_code == 200
        data = response.json()
        assert isinstance(data, list)
        print(f"Total activation codes: {len(data)}")
    
    def test_create_activation_code_trial(self):
        """Test POST /api/super-admin/activation-codes - create trial code"""
        response = requests.post(
            f"{BASE_URL}/api/super-admin/activation-codes",
            params={"super_key": SUPER_ADMIN_KEY},
            json={"subscription_type": "trial"}
        )
        assert response.status_code == 200
        data = response.json()
        assert "code" in data
        assert data["subscription_type"] == "trial"
        assert data["duration_days"] == 7
        print(f"Created trial code: {data['code']}")
    
    def test_create_activation_code_monthly(self):
        """Test POST /api/super-admin/activation-codes - create monthly code"""
        response = requests.post(
            f"{BASE_URL}/api/super-admin/activation-codes",
            params={"super_key": SUPER_ADMIN_KEY},
            json={"subscription_type": "monthly"}
        )
        assert response.status_code == 200
        data = response.json()
        assert data["duration_days"] == 30
    
    def test_create_activation_code_yearly(self):
        """Test POST /api/super-admin/activation-codes - create yearly code"""
        response = requests.post(
            f"{BASE_URL}/api/super-admin/activation-codes",
            params={"super_key": SUPER_ADMIN_KEY},
            json={"subscription_type": "yearly"}
        )
        assert response.status_code == 200
        data = response.json()
        assert data["duration_days"] == 365
    
    def test_search_companies(self):
        """Test GET /api/super-admin/companies/search - search companies"""
        response = requests.get(
            f"{BASE_URL}/api/super-admin/companies/search",
            params={"super_key": SUPER_ADMIN_KEY, "query": "اختبار"}
        )
        assert response.status_code == 200
        data = response.json()
        assert isinstance(data, list)
    
    def test_get_super_admin_settings(self):
        """Test GET /api/super-admin/settings - get super admin settings"""
        response = requests.get(
            f"{BASE_URL}/api/super-admin/settings",
            params={"super_key": SUPER_ADMIN_KEY}
        )
        assert response.status_code == 200
        data = response.json()
        assert "email" in data
        assert "email_configured" in data


# ==================== CLEANUP TESTS ====================
class TestCleanup:
    """Cleanup test data - run last"""
    
    def test_delete_note(self):
        """Test DELETE /api/notes/{id} - delete a note"""
        if not session.note_id:
            pytest.skip("No note created")
        
        response = requests.delete(
            f"{BASE_URL}/api/notes/{session.note_id}",
            headers=session.headers
        )
        assert response.status_code == 200
        print("Note deleted")
    
    def test_delete_invoice(self):
        """Test DELETE /api/invoices/{id} - delete an invoice"""
        if not session.invoice_id:
            pytest.skip("No invoice created")
        
        response = requests.delete(
            f"{BASE_URL}/api/invoices/{session.invoice_id}",
            headers=session.headers
        )
        assert response.status_code == 200
        print("Invoice deleted")
    
    def test_delete_expense(self):
        """Test DELETE /api/expenses/{id} - delete an expense"""
        if not session.expense_id:
            pytest.skip("No expense created")
        
        response = requests.delete(
            f"{BASE_URL}/api/expenses/{session.expense_id}",
            headers=session.headers
        )
        assert response.status_code == 200
        print("Expense deleted")
    
    def test_delete_group(self):
        """Test DELETE /api/groups/{id} - delete a group"""
        if not session.group_id:
            pytest.skip("No group created")
        
        response = requests.delete(
            f"{BASE_URL}/api/groups/{session.group_id}",
            headers=session.headers
        )
        assert response.status_code == 200
        print("Group deleted")
    
    def test_delete_worker(self):
        """Test DELETE /api/workers/{id} - delete a worker"""
        if not session.worker_id:
            pytest.skip("No worker created")
        
        response = requests.delete(
            f"{BASE_URL}/api/workers/{session.worker_id}",
            headers=session.headers
        )
        assert response.status_code == 200
        print("Worker deleted")
    
    def test_delete_project(self):
        """Test DELETE /api/projects/{id} - delete a project"""
        if not session.project_id:
            pytest.skip("No project created")
        
        response = requests.delete(
            f"{BASE_URL}/api/projects/{session.project_id}",
            headers=session.headers
        )
        assert response.status_code == 200
        print("Project deleted")


if __name__ == "__main__":
    pytest.main([__file__, "-v", "--tb=short"])
