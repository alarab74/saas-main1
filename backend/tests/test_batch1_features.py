"""
Test Batch 1 Features:
1. تعديل المشروع - Edit Project Modal
2. نسبة الإنجاز - Progress update (General Manager only) PUT /api/projects/{id}/progress
3. حذف المستخدم - Delete User DELETE /api/users/{id}
4. تعليق المستخدم - Suspend User PUT /api/users/{id}/suspend
5. عرض الملفات والصور - Files display in project details
"""

import pytest
import requests
import os
import uuid

BASE_URL = os.environ.get('REACT_APP_BACKEND_URL', '').rstrip('/')

class TestBatch1Features:
    """Test batch 1 features: Edit project, progress update, user management"""
    
    @pytest.fixture(autouse=True)
    def setup(self):
        """Setup test data"""
        self.base_url = BASE_URL
        self.session = requests.Session()
        self.session.headers.update({"Content-Type": "application/json"})
        
        # Test credentials - using test@groups.com which exists
        self.test_email = "test@groups.com"
        self.test_password = "test123"
        self.super_admin_key = "ZIZI8814856zizi"
        
        # Login and get token
        self.token = self._login()
        if self.token:
            self.session.headers.update({"Authorization": f"Bearer {self.token}"})
    
    def _login(self):
        """Login and return token"""
        try:
            response = self.session.post(f"{self.base_url}/api/auth/login", json={
                "email": self.test_email,
                "password": self.test_password
            })
            if response.status_code == 200:
                data = response.json()
                self.user = data.get("user", {})
                return data.get("access_token")
        except Exception as e:
            print(f"Login failed: {e}")
        return None
    
    # ============ Project Edit Tests ============
    
    def test_01_get_projects_list(self):
        """Test getting projects list"""
        if not self.token:
            pytest.skip("Login failed")
        
        response = self.session.get(f"{self.base_url}/api/projects")
        assert response.status_code == 200
        projects = response.json()
        assert isinstance(projects, list)
        print(f"Found {len(projects)} projects")
        
        if len(projects) > 0:
            self.project_id = projects[0]["id"]
            print(f"Using project ID: {self.project_id}")
    
    def test_02_update_project_basic_fields(self):
        """Test updating project basic fields (name, description, status)"""
        if not self.token:
            pytest.skip("Login failed")
        
        # First get a project
        response = self.session.get(f"{self.base_url}/api/projects")
        assert response.status_code == 200
        projects = response.json()
        
        if len(projects) == 0:
            pytest.skip("No projects to test")
        
        project_id = projects[0]["id"]
        original_name = projects[0]["name"]
        
        # Update project
        update_data = {
            "name": f"TEST_Updated_{original_name}",
            "description": "Updated description for testing",
            "status": "active"
        }
        
        response = self.session.put(f"{self.base_url}/api/projects/{project_id}", json=update_data)
        assert response.status_code == 200
        
        updated = response.json()
        assert "TEST_Updated_" in updated["name"]
        assert updated["description"] == "Updated description for testing"
        print(f"Project updated successfully: {updated['name']}")
        
        # Restore original name
        restore_data = {"name": original_name}
        self.session.put(f"{self.base_url}/api/projects/{project_id}", json=restore_data)
    
    def test_03_update_project_budget_and_spent(self):
        """Test updating project budget and spent"""
        if not self.token:
            pytest.skip("Login failed")
        
        response = self.session.get(f"{self.base_url}/api/projects")
        projects = response.json()
        
        if len(projects) == 0:
            pytest.skip("No projects to test")
        
        project_id = projects[0]["id"]
        original_budget = projects[0].get("budget", 0)
        original_spent = projects[0].get("spent", 0)
        
        # Update budget and spent
        update_data = {
            "budget": 500000,
            "spent": 150000
        }
        
        response = self.session.put(f"{self.base_url}/api/projects/{project_id}", json=update_data)
        assert response.status_code == 200
        
        updated = response.json()
        assert updated["budget"] == 500000
        assert updated["spent"] == 150000
        print(f"Budget: {updated['budget']}, Spent: {updated['spent']}")
        
        # Restore original values
        restore_data = {"budget": original_budget, "spent": original_spent}
        self.session.put(f"{self.base_url}/api/projects/{project_id}", json=restore_data)
    
    # ============ Progress Update Tests (General Manager Only) ============
    
    def test_04_update_progress_as_general_manager(self):
        """Test updating project progress - should work for general_manager"""
        if not self.token:
            pytest.skip("Login failed")
        
        if self.user.get("role") != "general_manager":
            pytest.skip("User is not general_manager")
        
        response = self.session.get(f"{self.base_url}/api/projects")
        projects = response.json()
        
        if len(projects) == 0:
            pytest.skip("No projects to test")
        
        project_id = projects[0]["id"]
        original_progress = projects[0].get("progress", 0)
        
        # Update progress
        new_progress = 75
        response = self.session.put(f"{self.base_url}/api/projects/{project_id}/progress?progress={new_progress}")
        
        assert response.status_code == 200
        data = response.json()
        assert data["progress"] == new_progress
        print(f"Progress updated to {new_progress}%")
        
        # Verify by getting project
        response = self.session.get(f"{self.base_url}/api/projects/{project_id}")
        assert response.status_code == 200
        project = response.json()
        assert project["progress"] == new_progress
        
        # Restore original progress
        self.session.put(f"{self.base_url}/api/projects/{project_id}/progress?progress={original_progress}")
    
    def test_05_progress_validation_min_max(self):
        """Test progress validation (0-100 range)"""
        if not self.token:
            pytest.skip("Login failed")
        
        if self.user.get("role") != "general_manager":
            pytest.skip("User is not general_manager")
        
        response = self.session.get(f"{self.base_url}/api/projects")
        projects = response.json()
        
        if len(projects) == 0:
            pytest.skip("No projects to test")
        
        project_id = projects[0]["id"]
        
        # Test invalid progress (> 100)
        response = self.session.put(f"{self.base_url}/api/projects/{project_id}/progress?progress=150")
        assert response.status_code == 422  # Validation error
        print("Progress > 100 rejected correctly")
        
        # Test invalid progress (< 0)
        response = self.session.put(f"{self.base_url}/api/projects/{project_id}/progress?progress=-10")
        assert response.status_code == 422  # Validation error
        print("Progress < 0 rejected correctly")
    
    # ============ User Management Tests ============
    
    def test_06_get_users_list(self):
        """Test getting users list (general_manager only)"""
        if not self.token:
            pytest.skip("Login failed")
        
        if self.user.get("role") != "general_manager":
            pytest.skip("User is not general_manager")
        
        response = self.session.get(f"{self.base_url}/api/users")
        assert response.status_code == 200
        
        users = response.json()
        assert isinstance(users, list)
        print(f"Found {len(users)} users")
        
        # Verify user structure
        if len(users) > 0:
            user = users[0]
            assert "id" in user
            assert "email" in user
            assert "full_name" in user
            assert "role" in user
    
    def test_07_create_test_user_for_suspend_delete(self):
        """Create a test user for suspend/delete tests"""
        if not self.token:
            pytest.skip("Login failed")
        
        if self.user.get("role") != "general_manager":
            pytest.skip("User is not general_manager")
        
        # Create test user
        test_user_data = {
            "email": f"TEST_user_{uuid.uuid4().hex[:8]}@test.com",
            "password": "testpass123",
            "full_name": "TEST User For Suspend Delete",
            "role": "employee"
        }
        
        response = self.session.post(f"{self.base_url}/api/auth/register", json=test_user_data)
        assert response.status_code == 200
        
        created_user = response.json()
        assert created_user["email"] == test_user_data["email"]
        print(f"Created test user: {created_user['email']}")
        
        # Store for later tests
        self.__class__.test_user_id = created_user["id"]
        self.__class__.test_user_email = created_user["email"]
    
    def test_08_suspend_user(self):
        """Test suspending a user"""
        if not self.token:
            pytest.skip("Login failed")
        
        if self.user.get("role") != "general_manager":
            pytest.skip("User is not general_manager")
        
        if not hasattr(self.__class__, 'test_user_id'):
            pytest.skip("No test user created")
        
        user_id = self.__class__.test_user_id
        
        # Suspend user
        response = self.session.put(f"{self.base_url}/api/users/{user_id}/suspend")
        assert response.status_code == 200
        
        data = response.json()
        assert data["status"] == "suspended"
        print(f"User suspended successfully")
        
        # Verify user is suspended in list
        response = self.session.get(f"{self.base_url}/api/users")
        users = response.json()
        suspended_user = next((u for u in users if u["id"] == user_id), None)
        assert suspended_user is not None
        assert suspended_user.get("status") == "suspended"
    
    def test_09_unsuspend_user(self):
        """Test unsuspending a user (toggle)"""
        if not self.token:
            pytest.skip("Login failed")
        
        if self.user.get("role") != "general_manager":
            pytest.skip("User is not general_manager")
        
        if not hasattr(self.__class__, 'test_user_id'):
            pytest.skip("No test user created")
        
        user_id = self.__class__.test_user_id
        
        # Unsuspend user (toggle)
        response = self.session.put(f"{self.base_url}/api/users/{user_id}/suspend")
        assert response.status_code == 200
        
        data = response.json()
        assert data["status"] == "active"
        print(f"User unsuspended successfully")
    
    def test_10_cannot_suspend_self(self):
        """Test that user cannot suspend themselves"""
        if not self.token:
            pytest.skip("Login failed")
        
        if self.user.get("role") != "general_manager":
            pytest.skip("User is not general_manager")
        
        my_id = self.user.get("id")
        
        response = self.session.put(f"{self.base_url}/api/users/{my_id}/suspend")
        assert response.status_code == 400
        print("Cannot suspend self - correctly rejected")
    
    def test_11_delete_user(self):
        """Test deleting a user"""
        if not self.token:
            pytest.skip("Login failed")
        
        if self.user.get("role") != "general_manager":
            pytest.skip("User is not general_manager")
        
        if not hasattr(self.__class__, 'test_user_id'):
            pytest.skip("No test user created")
        
        user_id = self.__class__.test_user_id
        
        # Delete user
        response = self.session.delete(f"{self.base_url}/api/users/{user_id}")
        assert response.status_code == 200
        
        data = response.json()
        assert "تم حذف المستخدم بنجاح" in data["message"]
        print(f"User deleted successfully")
        
        # Verify user is deleted
        response = self.session.get(f"{self.base_url}/api/users")
        users = response.json()
        deleted_user = next((u for u in users if u["id"] == user_id), None)
        assert deleted_user is None
        print("User no longer in list - confirmed deleted")
    
    def test_12_cannot_delete_self(self):
        """Test that user cannot delete themselves"""
        if not self.token:
            pytest.skip("Login failed")
        
        if self.user.get("role") != "general_manager":
            pytest.skip("User is not general_manager")
        
        my_id = self.user.get("id")
        
        response = self.session.delete(f"{self.base_url}/api/users/{my_id}")
        assert response.status_code == 400
        print("Cannot delete self - correctly rejected")
    
    # ============ Files Display Tests ============
    
    def test_13_get_project_files(self):
        """Test getting project files"""
        if not self.token:
            pytest.skip("Login failed")
        
        response = self.session.get(f"{self.base_url}/api/projects")
        projects = response.json()
        
        if len(projects) == 0:
            pytest.skip("No projects to test")
        
        project_id = projects[0]["id"]
        
        # Get files
        response = self.session.get(f"{self.base_url}/api/files/{project_id}")
        assert response.status_code == 200
        
        files = response.json()
        assert isinstance(files, list)
        print(f"Found {len(files)} files in project")
        
        # Check file structure if files exist
        if len(files) > 0:
            file = files[0]
            assert "id" in file
            assert "filename" in file
            assert "file_type" in file
    
    def test_14_get_project_drive_files(self):
        """Test getting project files from Drive API"""
        if not self.token:
            pytest.skip("Login failed")
        
        response = self.session.get(f"{self.base_url}/api/projects")
        projects = response.json()
        
        if len(projects) == 0:
            pytest.skip("No projects to test")
        
        project_id = projects[0]["id"]
        
        # Get files from Drive API
        response = self.session.get(f"{self.base_url}/api/projects/{project_id}/files")
        assert response.status_code == 200
        
        files = response.json()
        assert isinstance(files, list)
        print(f"Found {len(files)} Drive files in project")


class TestNonGeneralManagerRestrictions:
    """Test that non-general_manager users cannot access restricted features"""
    
    @pytest.fixture(autouse=True)
    def setup(self):
        """Setup - create a non-GM user or skip"""
        self.base_url = BASE_URL
        self.session = requests.Session()
        self.session.headers.update({"Content-Type": "application/json"})
        
        # Try to login as test user (if exists)
        # For now, we'll test with the main user and check role
        self.test_email = "test@groups.com"
        self.test_password = "test123"
        
        response = self.session.post(f"{self.base_url}/api/auth/login", json={
            "email": self.test_email,
            "password": self.test_password
        })
        
        if response.status_code == 200:
            data = response.json()
            self.token = data.get("access_token")
            self.user = data.get("user", {})
            self.session.headers.update({"Authorization": f"Bearer {self.token}"})
        else:
            self.token = None
    
    def test_progress_update_requires_general_manager(self):
        """Verify progress update API requires general_manager role"""
        if not self.token:
            pytest.skip("Login failed")
        
        # This test documents the expected behavior
        # The API should return 403 for non-general_manager users
        
        response = self.session.get(f"{self.base_url}/api/projects")
        projects = response.json()
        
        if len(projects) == 0:
            pytest.skip("No projects to test")
        
        project_id = projects[0]["id"]
        
        # If user is general_manager, this should work
        # If not, it should return 403
        response = self.session.put(f"{self.base_url}/api/projects/{project_id}/progress?progress=50")
        
        if self.user.get("role") == "general_manager":
            assert response.status_code == 200
            print("General manager can update progress")
        else:
            assert response.status_code == 403
            print("Non-general_manager correctly rejected from updating progress")


if __name__ == "__main__":
    pytest.main([__file__, "-v", "--tb=short"])
