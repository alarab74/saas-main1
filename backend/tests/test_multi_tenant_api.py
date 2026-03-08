"""
Multi-Tenant Project Management System API Tests
Tests for:
- Super Admin activation code creation
- Company registration with activation code
- User login and token generation
- Project creation
- Project listing (company isolation)
- Dashboard stats
- Super Admin stats
"""

import pytest
import requests
import os
import uuid
from datetime import datetime

BASE_URL = os.environ.get('REACT_APP_BACKEND_URL', '').rstrip('/')
SUPER_ADMIN_KEY = "super-admin-key-change-me"

# Test data storage
test_data = {
    "activation_code": None,
    "company_id": None,
    "user_token": None,
    "user_id": None,
    "project_id": None
}


class TestSuperAdminActivationCodes:
    """Test Super Admin activation code creation"""
    
    def test_create_activation_code_trial(self):
        """Test creating a trial activation code"""
        response = requests.post(
            f"{BASE_URL}/api/super-admin/activation-codes",
            params={"super_key": SUPER_ADMIN_KEY},
            json={"subscription_type": "trial"}
        )
        
        assert response.status_code == 200, f"Expected 200, got {response.status_code}: {response.text}"
        
        data = response.json()
        assert "code" in data, "Response should contain 'code'"
        assert data["subscription_type"] == "trial"
        assert data["duration_days"] == 7
        assert data["code"].startswith("PROJ-")
        
        # Store for later tests
        test_data["activation_code"] = data["code"]
        print(f"Created activation code: {data['code']}")
    
    def test_create_activation_code_monthly(self):
        """Test creating a monthly activation code"""
        response = requests.post(
            f"{BASE_URL}/api/super-admin/activation-codes",
            params={"super_key": SUPER_ADMIN_KEY},
            json={"subscription_type": "monthly"}
        )
        
        assert response.status_code == 200
        data = response.json()
        assert data["subscription_type"] == "monthly"
        assert data["duration_days"] == 30
    
    def test_create_activation_code_yearly(self):
        """Test creating a yearly activation code"""
        response = requests.post(
            f"{BASE_URL}/api/super-admin/activation-codes",
            params={"super_key": SUPER_ADMIN_KEY},
            json={"subscription_type": "yearly"}
        )
        
        assert response.status_code == 200
        data = response.json()
        assert data["subscription_type"] == "yearly"
        assert data["duration_days"] == 365
    
    def test_create_activation_code_invalid_key(self):
        """Test creating activation code with invalid super admin key"""
        response = requests.post(
            f"{BASE_URL}/api/super-admin/activation-codes",
            params={"super_key": "invalid-key"},
            json={"subscription_type": "trial"}
        )
        
        assert response.status_code == 403
    
    def test_get_activation_codes(self):
        """Test listing all activation codes"""
        response = requests.get(
            f"{BASE_URL}/api/super-admin/activation-codes",
            params={"super_key": SUPER_ADMIN_KEY}
        )
        
        assert response.status_code == 200
        data = response.json()
        assert isinstance(data, list)
        print(f"Total activation codes: {len(data)}")


class TestCompanyRegistration:
    """Test company registration with activation code"""
    
    def test_register_company_with_valid_code(self):
        """Test registering a new company with valid activation code"""
        # First create a fresh activation code
        code_response = requests.post(
            f"{BASE_URL}/api/super-admin/activation-codes",
            params={"super_key": SUPER_ADMIN_KEY},
            json={"subscription_type": "trial"}
        )
        assert code_response.status_code == 200
        activation_code = code_response.json()["code"]
        
        # Register company
        unique_email = f"TEST_admin_{uuid.uuid4().hex[:8]}@testcompany.com"
        response = requests.post(
            f"{BASE_URL}/api/auth/register-with-code",
            json={
                "email": unique_email,
                "password": "Test123!",
                "full_name": "مدير الشركة",
                "company_name": f"شركة اختبار {uuid.uuid4().hex[:6]}",
                "activation_code": activation_code
            }
        )
        
        assert response.status_code == 200, f"Expected 200, got {response.status_code}: {response.text}"
        
        data = response.json()
        assert "access_token" in data
        assert "user" in data
        assert data["user"]["email"] == unique_email
        assert data["user"]["role"] == "general_manager"
        assert "company_id" in data["user"]
        
        # Store for later tests
        test_data["user_token"] = data["access_token"]
        test_data["user_id"] = data["user"]["id"]
        test_data["company_id"] = data["user"]["company_id"]
        
        print(f"Registered company with ID: {test_data['company_id']}")
    
    def test_register_with_invalid_code(self):
        """Test registration with invalid activation code"""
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
        assert "كود التفعيل غير صحيح" in response.json().get("detail", "")
    
    def test_register_with_used_code(self):
        """Test registration with already used activation code"""
        # Create and use a code first
        code_response = requests.post(
            f"{BASE_URL}/api/super-admin/activation-codes",
            params={"super_key": SUPER_ADMIN_KEY},
            json={"subscription_type": "trial"}
        )
        activation_code = code_response.json()["code"]
        
        # First registration (should succeed)
        first_response = requests.post(
            f"{BASE_URL}/api/auth/register-with-code",
            json={
                "email": f"TEST_first_{uuid.uuid4().hex[:8]}@test.com",
                "password": "Test123!",
                "full_name": "First User",
                "company_name": "First Company",
                "activation_code": activation_code
            }
        )
        assert first_response.status_code == 200
        
        # Second registration with same code (should fail)
        second_response = requests.post(
            f"{BASE_URL}/api/auth/register-with-code",
            json={
                "email": f"TEST_second_{uuid.uuid4().hex[:8]}@test.com",
                "password": "Test123!",
                "full_name": "Second User",
                "company_name": "Second Company",
                "activation_code": activation_code
            }
        )
        
        assert second_response.status_code == 400
        assert "مستخدم بالفعل" in second_response.json().get("detail", "")


class TestUserLogin:
    """Test user login and token generation"""
    
    def test_login_with_valid_credentials(self):
        """Test login with valid credentials"""
        # First create a user
        code_response = requests.post(
            f"{BASE_URL}/api/super-admin/activation-codes",
            params={"super_key": SUPER_ADMIN_KEY},
            json={"subscription_type": "trial"}
        )
        activation_code = code_response.json()["code"]
        
        test_email = f"TEST_login_{uuid.uuid4().hex[:8]}@test.com"
        test_password = "Test123!"
        
        # Register
        register_response = requests.post(
            f"{BASE_URL}/api/auth/register-with-code",
            json={
                "email": test_email,
                "password": test_password,
                "full_name": "Login Test User",
                "company_name": "Login Test Company",
                "activation_code": activation_code
            }
        )
        assert register_response.status_code == 200
        
        # Login
        login_response = requests.post(
            f"{BASE_URL}/api/auth/login",
            json={
                "email": test_email,
                "password": test_password
            }
        )
        
        assert login_response.status_code == 200
        data = login_response.json()
        assert "access_token" in data
        assert "user" in data
        assert data["user"]["email"] == test_email
        
        print(f"Login successful for: {test_email}")
    
    def test_login_with_invalid_password(self):
        """Test login with invalid password"""
        response = requests.post(
            f"{BASE_URL}/api/auth/login",
            json={
                "email": "admin@testcompany.com",
                "password": "WrongPassword123!"
            }
        )
        
        assert response.status_code == 401
    
    def test_login_with_nonexistent_email(self):
        """Test login with non-existent email"""
        response = requests.post(
            f"{BASE_URL}/api/auth/login",
            json={
                "email": "nonexistent@test.com",
                "password": "Test123!"
            }
        )
        
        assert response.status_code == 401


class TestProjectCRUD:
    """Test project creation and listing with company isolation"""
    
    @pytest.fixture(autouse=True)
    def setup_auth(self):
        """Setup authentication for project tests"""
        # Create a fresh company for testing
        code_response = requests.post(
            f"{BASE_URL}/api/super-admin/activation-codes",
            params={"super_key": SUPER_ADMIN_KEY},
            json={"subscription_type": "trial"}
        )
        activation_code = code_response.json()["code"]
        
        test_email = f"TEST_project_{uuid.uuid4().hex[:8]}@test.com"
        
        register_response = requests.post(
            f"{BASE_URL}/api/auth/register-with-code",
            json={
                "email": test_email,
                "password": "Test123!",
                "full_name": "Project Test User",
                "company_name": "Project Test Company",
                "activation_code": activation_code
            }
        )
        
        if register_response.status_code == 200:
            data = register_response.json()
            self.token = data["access_token"]
            self.user_id = data["user"]["id"]
            self.company_id = data["user"]["company_id"]
            self.headers = {"Authorization": f"Bearer {self.token}"}
    
    def test_create_project(self):
        """Test creating a new project"""
        project_data = {
            "name": f"مشروع اختبار {uuid.uuid4().hex[:6]}",
            "description": "وصف المشروع للاختبار",
            "start_date": "2025-01-01",
            "end_date": "2025-12-31",
            "budget": 100000,
            "currency": "IQD",
            "manager_id": self.user_id
        }
        
        response = requests.post(
            f"{BASE_URL}/api/projects",
            headers=self.headers,
            json=project_data
        )
        
        assert response.status_code == 200, f"Expected 200, got {response.status_code}: {response.text}"
        
        data = response.json()
        assert data["name"] == project_data["name"]
        assert data["budget"] == project_data["budget"]
        assert data["company_id"] == self.company_id
        assert "id" in data
        
        self.project_id = data["id"]
        print(f"Created project: {data['name']} with ID: {data['id']}")
    
    def test_get_projects_company_isolation(self):
        """Test that projects are isolated by company_id"""
        # Create a project first
        project_data = {
            "name": f"مشروع عزل {uuid.uuid4().hex[:6]}",
            "description": "اختبار العزل",
            "start_date": "2025-01-01",
            "budget": 50000,
            "currency": "IQD",
            "manager_id": self.user_id
        }
        
        create_response = requests.post(
            f"{BASE_URL}/api/projects",
            headers=self.headers,
            json=project_data
        )
        assert create_response.status_code == 200
        
        # Get projects
        response = requests.get(
            f"{BASE_URL}/api/projects",
            headers=self.headers
        )
        
        assert response.status_code == 200
        projects = response.json()
        
        # Verify all projects belong to the same company
        for project in projects:
            assert project["company_id"] == self.company_id, \
                f"Project {project['id']} has company_id {project['company_id']}, expected {self.company_id}"
        
        print(f"Retrieved {len(projects)} projects, all belonging to company {self.company_id}")
    
    def test_get_single_project(self):
        """Test getting a single project by ID"""
        # Create a project first
        project_data = {
            "name": f"مشروع فردي {uuid.uuid4().hex[:6]}",
            "description": "اختبار الحصول على مشروع",
            "start_date": "2025-01-01",
            "budget": 75000,
            "currency": "IQD",
            "manager_id": self.user_id
        }
        
        create_response = requests.post(
            f"{BASE_URL}/api/projects",
            headers=self.headers,
            json=project_data
        )
        project_id = create_response.json()["id"]
        
        # Get single project
        response = requests.get(
            f"{BASE_URL}/api/projects/{project_id}",
            headers=self.headers
        )
        
        assert response.status_code == 200
        data = response.json()
        assert data["id"] == project_id
        assert data["name"] == project_data["name"]
    
    def test_update_project(self):
        """Test updating a project"""
        # Create a project first
        project_data = {
            "name": f"مشروع للتحديث {uuid.uuid4().hex[:6]}",
            "description": "سيتم تحديثه",
            "start_date": "2025-01-01",
            "budget": 60000,
            "currency": "IQD",
            "manager_id": self.user_id
        }
        
        create_response = requests.post(
            f"{BASE_URL}/api/projects",
            headers=self.headers,
            json=project_data
        )
        project_id = create_response.json()["id"]
        
        # Update project
        update_data = {
            "progress": 50,
            "status": "active"
        }
        
        response = requests.put(
            f"{BASE_URL}/api/projects/{project_id}",
            headers=self.headers,
            json=update_data
        )
        
        assert response.status_code == 200
        data = response.json()
        assert data["progress"] == 50
    
    def test_delete_project(self):
        """Test deleting a project"""
        # Create a project first
        project_data = {
            "name": f"مشروع للحذف {uuid.uuid4().hex[:6]}",
            "description": "سيتم حذفه",
            "start_date": "2025-01-01",
            "budget": 30000,
            "currency": "IQD",
            "manager_id": self.user_id
        }
        
        create_response = requests.post(
            f"{BASE_URL}/api/projects",
            headers=self.headers,
            json=project_data
        )
        project_id = create_response.json()["id"]
        
        # Delete project
        response = requests.delete(
            f"{BASE_URL}/api/projects/{project_id}",
            headers=self.headers
        )
        
        assert response.status_code == 200
        
        # Verify deletion
        get_response = requests.get(
            f"{BASE_URL}/api/projects/{project_id}",
            headers=self.headers
        )
        assert get_response.status_code == 404


class TestDashboardStats:
    """Test dashboard statistics endpoint"""
    
    @pytest.fixture(autouse=True)
    def setup_auth(self):
        """Setup authentication for dashboard tests"""
        code_response = requests.post(
            f"{BASE_URL}/api/super-admin/activation-codes",
            params={"super_key": SUPER_ADMIN_KEY},
            json={"subscription_type": "trial"}
        )
        activation_code = code_response.json()["code"]
        
        test_email = f"TEST_dashboard_{uuid.uuid4().hex[:8]}@test.com"
        
        register_response = requests.post(
            f"{BASE_URL}/api/auth/register-with-code",
            json={
                "email": test_email,
                "password": "Test123!",
                "full_name": "Dashboard Test User",
                "company_name": "Dashboard Test Company",
                "activation_code": activation_code
            }
        )
        
        if register_response.status_code == 200:
            data = register_response.json()
            self.token = data["access_token"]
            self.user_id = data["user"]["id"]
            self.headers = {"Authorization": f"Bearer {self.token}"}
    
    def test_get_dashboard_stats(self):
        """Test getting dashboard statistics"""
        response = requests.get(
            f"{BASE_URL}/api/dashboard/stats",
            headers=self.headers
        )
        
        assert response.status_code == 200
        data = response.json()
        
        # Verify all expected fields are present
        expected_fields = [
            "total_projects",
            "active_projects",
            "total_workers",
            "total_budget",
            "total_spent",
            "unread_notifications",
            "unread_messages"
        ]
        
        for field in expected_fields:
            assert field in data, f"Missing field: {field}"
        
        print(f"Dashboard stats: {data}")
    
    def test_dashboard_stats_after_project_creation(self):
        """Test that dashboard stats update after creating a project"""
        # Get initial stats
        initial_response = requests.get(
            f"{BASE_URL}/api/dashboard/stats",
            headers=self.headers
        )
        initial_stats = initial_response.json()
        
        # Create a project
        project_data = {
            "name": f"مشروع إحصائيات {uuid.uuid4().hex[:6]}",
            "description": "لاختبار الإحصائيات",
            "start_date": "2025-01-01",
            "budget": 100000,
            "currency": "IQD",
            "manager_id": self.user_id
        }
        
        requests.post(
            f"{BASE_URL}/api/projects",
            headers=self.headers,
            json=project_data
        )
        
        # Get updated stats
        updated_response = requests.get(
            f"{BASE_URL}/api/dashboard/stats",
            headers=self.headers
        )
        updated_stats = updated_response.json()
        
        # Verify project count increased
        assert updated_stats["total_projects"] == initial_stats["total_projects"] + 1
        assert updated_stats["total_budget"] == initial_stats["total_budget"] + 100000


class TestSuperAdminStats:
    """Test Super Admin statistics endpoint"""
    
    def test_get_super_admin_stats(self):
        """Test getting super admin statistics"""
        response = requests.get(
            f"{BASE_URL}/api/super-admin/stats",
            params={"super_key": SUPER_ADMIN_KEY}
        )
        
        assert response.status_code == 200
        data = response.json()
        
        # Verify all expected fields are present
        expected_fields = [
            "total_companies",
            "active_companies",
            "trial_companies",
            "expired_companies",
            "total_users",
            "total_projects",
            "total_codes",
            "used_codes",
            "unused_codes"
        ]
        
        for field in expected_fields:
            assert field in data, f"Missing field: {field}"
        
        print(f"Super Admin stats: {data}")
    
    def test_super_admin_stats_invalid_key(self):
        """Test super admin stats with invalid key"""
        response = requests.get(
            f"{BASE_URL}/api/super-admin/stats",
            params={"super_key": "invalid-key"}
        )
        
        assert response.status_code == 403
    
    def test_get_all_companies(self):
        """Test getting all companies as super admin"""
        response = requests.get(
            f"{BASE_URL}/api/super-admin/companies",
            params={"super_key": SUPER_ADMIN_KEY}
        )
        
        assert response.status_code == 200
        data = response.json()
        assert isinstance(data, list)
        
        # Verify company structure
        if len(data) > 0:
            company = data[0]
            assert "id" in company
            assert "company_name" in company
            assert "subscription_status" in company
            assert "user_count" in company
            assert "project_count" in company
        
        print(f"Total companies: {len(data)}")


class TestMultiTenantIsolation:
    """Test multi-tenant data isolation"""
    
    def test_company_data_isolation(self):
        """Test that companies cannot see each other's data"""
        # Create Company A
        code_a_response = requests.post(
            f"{BASE_URL}/api/super-admin/activation-codes",
            params={"super_key": SUPER_ADMIN_KEY},
            json={"subscription_type": "trial"}
        )
        code_a = code_a_response.json()["code"]
        
        register_a = requests.post(
            f"{BASE_URL}/api/auth/register-with-code",
            json={
                "email": f"TEST_companyA_{uuid.uuid4().hex[:8]}@test.com",
                "password": "Test123!",
                "full_name": "Company A Admin",
                "company_name": "Company A",
                "activation_code": code_a
            }
        )
        token_a = register_a.json()["access_token"]
        user_a_id = register_a.json()["user"]["id"]
        headers_a = {"Authorization": f"Bearer {token_a}"}
        
        # Create Company B
        code_b_response = requests.post(
            f"{BASE_URL}/api/super-admin/activation-codes",
            params={"super_key": SUPER_ADMIN_KEY},
            json={"subscription_type": "trial"}
        )
        code_b = code_b_response.json()["code"]
        
        register_b = requests.post(
            f"{BASE_URL}/api/auth/register-with-code",
            json={
                "email": f"TEST_companyB_{uuid.uuid4().hex[:8]}@test.com",
                "password": "Test123!",
                "full_name": "Company B Admin",
                "company_name": "Company B",
                "activation_code": code_b
            }
        )
        token_b = register_b.json()["access_token"]
        user_b_id = register_b.json()["user"]["id"]
        headers_b = {"Authorization": f"Bearer {token_b}"}
        
        # Create project for Company A
        project_a = requests.post(
            f"{BASE_URL}/api/projects",
            headers=headers_a,
            json={
                "name": "مشروع شركة أ",
                "description": "مشروع خاص بشركة أ",
                "start_date": "2025-01-01",
                "budget": 100000,
                "currency": "IQD",
                "manager_id": user_a_id
            }
        )
        project_a_id = project_a.json()["id"]
        
        # Create project for Company B
        project_b = requests.post(
            f"{BASE_URL}/api/projects",
            headers=headers_b,
            json={
                "name": "مشروع شركة ب",
                "description": "مشروع خاص بشركة ب",
                "start_date": "2025-01-01",
                "budget": 200000,
                "currency": "IQD",
                "manager_id": user_b_id
            }
        )
        project_b_id = project_b.json()["id"]
        
        # Company A should only see their project
        projects_a = requests.get(f"{BASE_URL}/api/projects", headers=headers_a)
        project_ids_a = [p["id"] for p in projects_a.json()]
        assert project_a_id in project_ids_a, "Company A should see their own project"
        assert project_b_id not in project_ids_a, "Company A should NOT see Company B's project"
        
        # Company B should only see their project
        projects_b = requests.get(f"{BASE_URL}/api/projects", headers=headers_b)
        project_ids_b = [p["id"] for p in projects_b.json()]
        assert project_b_id in project_ids_b, "Company B should see their own project"
        assert project_a_id not in project_ids_b, "Company B should NOT see Company A's project"
        
        print("Multi-tenant isolation verified successfully!")


if __name__ == "__main__":
    pytest.main([__file__, "-v", "--tb=short"])
