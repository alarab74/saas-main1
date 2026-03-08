"""
Test Worker Groups API - كروبات العمل
Tests for creating, managing, and deleting worker groups
"""
import pytest
import requests
import os

BASE_URL = os.environ.get('REACT_APP_BACKEND_URL', '').rstrip('/')

# Test credentials
TEST_EMAIL = "test@groups.com"
TEST_PASSWORD = "test123"
PROJECT_ID = "3bdf7cd4-18f2-4553-9ebd-ad7e1563bbb3"


class TestGroupsAPI:
    """Worker Groups API Tests"""
    
    @pytest.fixture(autouse=True)
    def setup(self):
        """Setup - get auth token"""
        self.session = requests.Session()
        self.session.headers.update({"Content-Type": "application/json"})
        
        # Login to get token
        login_response = self.session.post(f"{BASE_URL}/api/auth/login", json={
            "email": TEST_EMAIL,
            "password": TEST_PASSWORD
        })
        
        if login_response.status_code == 200:
            token = login_response.json().get("access_token")
            self.session.headers.update({"Authorization": f"Bearer {token}"})
            self.token = token
            self.user = login_response.json().get("user")
        else:
            pytest.skip(f"Login failed: {login_response.status_code} - {login_response.text}")
    
    def test_01_login_success(self):
        """Test login with test@groups.com credentials"""
        response = requests.post(f"{BASE_URL}/api/auth/login", json={
            "email": TEST_EMAIL,
            "password": TEST_PASSWORD
        })
        
        assert response.status_code == 200, f"Login failed: {response.text}"
        data = response.json()
        assert "access_token" in data, "No access_token in response"
        assert "user" in data, "No user in response"
        assert data["user"]["email"] == TEST_EMAIL
        print(f"✓ Login successful for {TEST_EMAIL}")
        print(f"  User role: {data['user'].get('role')}")
    
    def test_02_get_project_details(self):
        """Test getting project details"""
        response = self.session.get(f"{BASE_URL}/api/projects/{PROJECT_ID}")
        
        assert response.status_code == 200, f"Get project failed: {response.text}"
        data = response.json()
        assert "id" in data, "No id in project response"
        assert "name" in data, "No name in project response"
        print(f"✓ Project found: {data.get('name')}")
        print(f"  Budget: {data.get('budget')} IQD")
        print(f"  Progress: {data.get('progress')}%")
    
    def test_03_get_groups_list(self):
        """Test getting list of groups for project"""
        response = self.session.get(f"{BASE_URL}/api/groups?project_id={PROJECT_ID}")
        
        assert response.status_code == 200, f"Get groups failed: {response.text}"
        data = response.json()
        assert isinstance(data, list), "Response should be a list"
        print(f"✓ Found {len(data)} groups")
        for group in data:
            print(f"  - {group.get('name')}: {group.get('member_count', 0)} members")
    
    def test_04_get_workers_list(self):
        """Test getting list of workers for project"""
        response = self.session.get(f"{BASE_URL}/api/workers?project_id={PROJECT_ID}")
        
        assert response.status_code == 200, f"Get workers failed: {response.text}"
        data = response.json()
        assert isinstance(data, list), "Response should be a list"
        print(f"✓ Found {len(data)} workers")
        for worker in data[:5]:  # Show first 5
            print(f"  - {worker.get('name')}: {worker.get('role')}")
    
    def test_05_create_group(self):
        """Test creating a new group"""
        group_data = {
            "project_id": PROJECT_ID,
            "name": "TEST_كروب الاختبار",
            "description": "كروب للاختبار التلقائي"
        }
        
        response = self.session.post(f"{BASE_URL}/api/groups", json=group_data)
        
        assert response.status_code == 200, f"Create group failed: {response.text}"
        data = response.json()
        assert "id" in data, "No id in create response"
        self.created_group_id = data["id"]
        print(f"✓ Group created with ID: {data['id']}")
        
        # Verify group was created by fetching it
        verify_response = self.session.get(f"{BASE_URL}/api/groups/{data['id']}")
        assert verify_response.status_code == 200, "Failed to verify created group"
        verify_data = verify_response.json()
        assert verify_data["name"] == group_data["name"]
        print(f"✓ Group verified: {verify_data['name']}")
    
    def test_06_get_single_group(self):
        """Test getting a single group by ID"""
        # First get list to find a group ID
        list_response = self.session.get(f"{BASE_URL}/api/groups?project_id={PROJECT_ID}")
        groups = list_response.json()
        
        if not groups:
            pytest.skip("No groups available to test")
        
        group_id = groups[0]["id"]
        response = self.session.get(f"{BASE_URL}/api/groups/{group_id}")
        
        assert response.status_code == 200, f"Get single group failed: {response.text}"
        data = response.json()
        assert data["id"] == group_id
        assert "name" in data
        assert "member_count" in data
        print(f"✓ Got group: {data['name']} with {data['member_count']} members")
    
    def test_07_add_member_to_group(self):
        """Test adding a worker to a group"""
        # Get groups and workers
        groups_response = self.session.get(f"{BASE_URL}/api/groups?project_id={PROJECT_ID}")
        workers_response = self.session.get(f"{BASE_URL}/api/workers?project_id={PROJECT_ID}")
        
        groups = groups_response.json()
        workers = workers_response.json()
        
        if not groups:
            pytest.skip("No groups available")
        if not workers:
            pytest.skip("No workers available")
        
        group = groups[0]
        group_id = group["id"]
        
        # Find a worker not in the group
        member_ids = group.get("members", [])
        available_workers = [w for w in workers if w["id"] not in member_ids]
        
        if not available_workers:
            print("✓ All workers already in group - skipping add test")
            pytest.skip("All workers already in group")
        
        worker = available_workers[0]
        worker_id = worker["id"]
        
        response = self.session.post(f"{BASE_URL}/api/groups/{group_id}/members/{worker_id}")
        
        assert response.status_code == 200, f"Add member failed: {response.text}"
        data = response.json()
        assert "message" in data
        print(f"✓ Added worker '{worker['name']}' to group '{group['name']}'")
        print(f"  New member count: {data.get('member_count')}")
        
        # Store for cleanup
        self.added_worker_id = worker_id
        self.added_to_group_id = group_id
    
    def test_08_remove_member_from_group(self):
        """Test removing a worker from a group"""
        # Get groups with members
        groups_response = self.session.get(f"{BASE_URL}/api/groups?project_id={PROJECT_ID}")
        groups = groups_response.json()
        
        # Find a group with members
        group_with_members = None
        for g in groups:
            if g.get("member_count", 0) > 0:
                group_with_members = g
                break
        
        if not group_with_members:
            pytest.skip("No groups with members to test removal")
        
        group_id = group_with_members["id"]
        member_ids = group_with_members.get("members", [])
        
        if not member_ids:
            pytest.skip("No members in group")
        
        worker_id = member_ids[0]
        
        response = self.session.delete(f"{BASE_URL}/api/groups/{group_id}/members/{worker_id}")
        
        assert response.status_code == 200, f"Remove member failed: {response.text}"
        data = response.json()
        assert "message" in data
        print(f"✓ Removed worker from group '{group_with_members['name']}'")
        print(f"  New member count: {data.get('member_count')}")
    
    def test_09_update_group(self):
        """Test updating a group"""
        # Get a group to update
        groups_response = self.session.get(f"{BASE_URL}/api/groups?project_id={PROJECT_ID}")
        groups = groups_response.json()
        
        if not groups:
            pytest.skip("No groups available")
        
        group = groups[0]
        group_id = group["id"]
        
        update_data = {
            "description": "وصف محدث للاختبار"
        }
        
        response = self.session.put(f"{BASE_URL}/api/groups/{group_id}", json=update_data)
        
        assert response.status_code == 200, f"Update group failed: {response.text}"
        data = response.json()
        assert "message" in data
        print(f"✓ Updated group '{group['name']}'")
        
        # Verify update
        verify_response = self.session.get(f"{BASE_URL}/api/groups/{group_id}")
        verify_data = verify_response.json()
        assert verify_data["description"] == update_data["description"]
        print(f"✓ Update verified")
    
    def test_10_delete_test_groups(self):
        """Cleanup - delete TEST_ prefixed groups"""
        groups_response = self.session.get(f"{BASE_URL}/api/groups?project_id={PROJECT_ID}")
        groups = groups_response.json()
        
        deleted_count = 0
        for group in groups:
            if group["name"].startswith("TEST_"):
                response = self.session.delete(f"{BASE_URL}/api/groups/{group['id']}")
                if response.status_code == 200:
                    deleted_count += 1
                    print(f"✓ Deleted test group: {group['name']}")
        
        print(f"✓ Cleanup complete: {deleted_count} test groups deleted")
    
    def test_11_get_users_list(self):
        """Test getting users list for supervisor selection"""
        response = self.session.get(f"{BASE_URL}/api/users/list")
        
        assert response.status_code == 200, f"Get users failed: {response.text}"
        data = response.json()
        assert isinstance(data, list), "Response should be a list"
        print(f"✓ Found {len(data)} users")
        
        # Check for supervisors
        supervisors = [u for u in data if u.get('role') in ['general_manager', 'project_supervisor', 'work_supervisor']]
        print(f"  Supervisors available: {len(supervisors)}")
    
    def test_12_create_group_with_supervisor(self):
        """Test creating a group with a supervisor assigned"""
        # Get supervisors
        users_response = self.session.get(f"{BASE_URL}/api/users/list")
        users = users_response.json()
        
        supervisors = [u for u in users if u.get('role') in ['general_manager', 'project_supervisor', 'work_supervisor']]
        
        supervisor_id = supervisors[0]["id"] if supervisors else None
        
        group_data = {
            "project_id": PROJECT_ID,
            "name": "TEST_كروب مع مشرف",
            "description": "كروب للاختبار مع مشرف",
            "supervisor_id": supervisor_id
        }
        
        response = self.session.post(f"{BASE_URL}/api/groups", json=group_data)
        
        assert response.status_code == 200, f"Create group with supervisor failed: {response.text}"
        data = response.json()
        assert "id" in data
        print(f"✓ Group with supervisor created: {data['id']}")
        
        # Verify supervisor is set
        verify_response = self.session.get(f"{BASE_URL}/api/groups/{data['id']}")
        verify_data = verify_response.json()
        
        if supervisor_id:
            assert verify_data.get("supervisor_id") == supervisor_id
            print(f"✓ Supervisor verified: {verify_data.get('supervisor', {}).get('full_name')}")
        
        # Cleanup
        self.session.delete(f"{BASE_URL}/api/groups/{data['id']}")
        print(f"✓ Test group cleaned up")
    
    def test_13_group_not_found(self):
        """Test 404 for non-existent group"""
        fake_id = "non-existent-group-id-12345"
        response = self.session.get(f"{BASE_URL}/api/groups/{fake_id}")
        
        assert response.status_code == 404, f"Expected 404, got {response.status_code}"
        print(f"✓ Correctly returns 404 for non-existent group")
    
    def test_14_dashboard_stats(self):
        """Test dashboard stats endpoint"""
        response = self.session.get(f"{BASE_URL}/api/dashboard/stats")
        
        assert response.status_code == 200, f"Dashboard stats failed: {response.text}"
        data = response.json()
        assert "total_projects" in data
        assert "total_workers" in data
        print(f"✓ Dashboard stats retrieved")
        print(f"  Total projects: {data.get('total_projects')}")
        print(f"  Total workers: {data.get('total_workers')}")


if __name__ == "__main__":
    pytest.main([__file__, "-v", "--tb=short"])
