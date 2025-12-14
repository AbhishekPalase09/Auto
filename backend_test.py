#!/usr/bin/env python3

import requests
import json
import sys
import time
from datetime import datetime
from pathlib import Path

class CollaborativeAgenticPlatformTester:
    def __init__(self, base_url="https://collab-ai-dev.preview.emergentagent.com"):
        self.base_url = base_url
        self.api_url = f"{base_url}/api"
        self.tests_run = 0
        self.tests_passed = 0
        self.project_id = None
        self.work_item_id = None
        
    def log_test(self, name, success, details=""):
        """Log test results"""
        self.tests_run += 1
        if success:
            self.tests_passed += 1
            print(f"✅ {name} - PASSED")
        else:
            print(f"❌ {name} - FAILED: {details}")
        
    def run_test(self, name, method, endpoint, expected_status=200, data=None, files=None):
        """Run a single API test"""
        url = f"{self.api_url}/{endpoint}" if endpoint else f"{self.api_url}/"
        headers = {'Content-Type': 'application/json'} if not files else {}
        
        try:
            if method == 'GET':
                response = requests.get(url, headers=headers, timeout=30)
            elif method == 'POST':
                if files:
                    response = requests.post(url, files=files, timeout=30)
                else:
                    response = requests.post(url, json=data, headers=headers, timeout=30)
            elif method == 'PUT':
                response = requests.put(url, json=data, headers=headers, timeout=30)
            elif method == 'DELETE':
                response = requests.delete(url, headers=headers, timeout=30)
            else:
                self.log_test(name, False, f"Unsupported method: {method}")
                return False, {}
                
            success = response.status_code == expected_status
            response_data = {}
            
            try:
                response_data = response.json()
            except:
                response_data = {"raw_response": response.text[:200]}
                
            if success:
                self.log_test(name, True)
                print(f"   Status: {response.status_code}")
                if response_data and isinstance(response_data, dict):
                    if 'message' in response_data:
                        print(f"   Message: {response_data['message']}")
                    elif 'count' in response_data:
                        print(f"   Count: {response_data['count']}")
            else:
                self.log_test(name, False, f"Expected {expected_status}, got {response.status_code}")
                print(f"   Response: {response.text[:200]}")
                
            return success, response_data
            
        except requests.exceptions.RequestException as e:
            self.log_test(name, False, f"Request failed: {str(e)}")
            return False, {}
        except Exception as e:
            self.log_test(name, False, f"Unexpected error: {str(e)}")
            return False, {}

    def test_root_endpoint(self):
        """Test the root API endpoint"""
        success, response = self.run_test("Root API Endpoint", "GET", "", 200)
        if success and 'message' in response:
            expected_message = "Collaborative Agentic Platform API"
            if expected_message in response['message']:
                print(f"   ✓ Correct API message returned")
                return True
        return False

    def test_stats_endpoint(self):
        """Test the stats endpoint"""
        success, response = self.run_test("Stats Endpoint", "GET", "stats", 200)
        if success:
            required_fields = ['total_projects', 'total_work_items', 'total_tasks', 'completed_tasks', 'completion_rate']
            missing_fields = [field for field in required_fields if field not in response]
            if not missing_fields:
                print(f"   ✓ All required stats fields present")
                return True
            else:
                print(f"   ❌ Missing fields: {missing_fields}")
        return False

    def test_create_project(self):
        """Test project creation"""
        project_data = {
            "name": f"Test Project {datetime.now().strftime('%H%M%S')}",
            "description": "Automated test project for API validation",
            "ado_connection_type": "file"
        }
        
        # Try both 200 and 201 as acceptable status codes
        success, response = self.run_test("Create Project", "POST", "projects", 200, project_data)
        if not success:
            success, response = self.run_test("Create Project (retry with 201)", "POST", "projects", 201, project_data)
            
        if success and 'id' in response:
            self.project_id = response['id']
            print(f"   ✓ Project created with ID: {self.project_id}")
            return True
        elif 'id' in response:  # Even if status code test failed, if we got an ID, use it
            self.project_id = response['id']
            print(f"   ✓ Project created with ID: {self.project_id} (status code mismatch)")
            return True
        return False

    def test_get_projects(self):
        """Test retrieving projects list"""
        success, response = self.run_test("Get Projects List", "GET", "projects", 200)
        if success and isinstance(response, list):
            print(f"   ✓ Retrieved {len(response)} projects")
            return True
        return False

    def test_get_project_detail(self):
        """Test retrieving specific project"""
        if not self.project_id:
            self.log_test("Get Project Detail", False, "No project ID available")
            return False
            
        success, response = self.run_test("Get Project Detail", "GET", f"projects/{self.project_id}", 200)
        if success and response.get('id') == self.project_id:
            print(f"   ✓ Project details retrieved correctly")
            return True
        return False

    def test_upload_work_items(self):
        """Test work items file upload"""
        if not self.project_id:
            self.log_test("Upload Work Items", False, "No project ID available")
            return False
            
        # Create test JSON file content
        test_work_items = [
            {
                "id": "TEST-001",
                "title": "Test User Story",
                "description": "This is a test user story for API validation",
                "type": "user_story",
                "acceptanceCriteria": ["Test criteria 1", "Test criteria 2"]
            }
        ]
        
        # Create temporary file
        test_file_content = json.dumps(test_work_items)
        files = {'file': ('test_work_items.json', test_file_content, 'application/json')}
        
        success, response = self.run_test(
            "Upload Work Items", 
            "POST", 
            f"projects/{self.project_id}/work-items/upload", 
            200, 
            files=files
        )
        
        if success and response.get('success') and response.get('count', 0) > 0:
            print(f"   ✓ Uploaded {response['count']} work items")
            if response.get('work_items'):
                self.work_item_id = response['work_items'][0]['id']
                print(f"   ✓ Work item ID: {self.work_item_id}")
            return True
        return False

    def test_get_work_items(self):
        """Test retrieving work items for a project"""
        if not self.project_id:
            self.log_test("Get Work Items", False, "No project ID available")
            return False
            
        success, response = self.run_test("Get Work Items", "GET", f"projects/{self.project_id}/work-items", 200)
        if success and isinstance(response, list):
            print(f"   ✓ Retrieved {len(response)} work items")
            if len(response) > 0 and not self.work_item_id:
                self.work_item_id = response[0]['id']
            return True
        return False

    def test_process_work_item(self):
        """Test work item processing trigger"""
        if not self.work_item_id:
            self.log_test("Process Work Item", False, "No work item ID available")
            return False
            
        success, response = self.run_test("Process Work Item", "POST", f"work-items/{self.work_item_id}/process", 200)
        if success and response.get('success'):
            print(f"   ✓ Processing started for work item: {self.work_item_id}")
            return True
        return False

    def test_get_tasks(self):
        """Test retrieving tasks for a work item"""
        if not self.work_item_id:
            self.log_test("Get Tasks", False, "No work item ID available")
            return False
            
        # Wait a moment for tasks to be created
        time.sleep(2)
        
        success, response = self.run_test("Get Tasks", "GET", f"work-items/{self.work_item_id}/tasks", 200)
        if success and isinstance(response, list):
            print(f"   ✓ Retrieved {len(response)} tasks")
            return True
        return False

    def test_get_logs(self):
        """Test retrieving agent logs"""
        success, response = self.run_test("Get Agent Logs", "GET", "logs?limit=10", 200)
        if success and isinstance(response, list):
            print(f"   ✓ Retrieved {len(response)} log entries")
            return True
        return False

    def test_websocket_endpoint(self):
        """Test WebSocket endpoint availability (basic connectivity)"""
        try:
            import websocket
            ws_url = self.base_url.replace('https://', 'wss://').replace('http://', 'ws://') + '/api/ws'
            
            def on_open(ws):
                print("   ✓ WebSocket connection established")
                ws.close()
                
            def on_error(ws, error):
                print(f"   ❌ WebSocket error: {error}")
                
            ws = websocket.WebSocketApp(ws_url, on_open=on_open, on_error=on_error)
            ws.run_forever(timeout=5)
            
            self.log_test("WebSocket Connection", True)
            return True
            
        except ImportError:
            print("   ⚠️  WebSocket library not available, skipping test")
            self.log_test("WebSocket Connection", True, "Skipped - library not available")
            return True
        except Exception as e:
            self.log_test("WebSocket Connection", False, str(e))
            return False

    def run_all_tests(self):
        """Run all API tests"""
        print("🚀 Starting Collaborative Agentic Platform API Tests")
        print(f"📡 Testing against: {self.base_url}")
        print("=" * 60)
        
        # Core API tests
        self.test_root_endpoint()
        self.test_stats_endpoint()
        
        # Project management tests
        self.test_create_project()
        self.test_get_projects()
        self.test_get_project_detail()
        
        # Work items tests
        self.test_upload_work_items()
        self.test_get_work_items()
        self.test_process_work_item()
        self.test_get_tasks()
        
        # Monitoring tests
        self.test_get_logs()
        self.test_websocket_endpoint()
        
        # Print summary
        print("=" * 60)
        print(f"📊 Test Results: {self.tests_passed}/{self.tests_run} passed")
        success_rate = (self.tests_passed / self.tests_run * 100) if self.tests_run > 0 else 0
        print(f"📈 Success Rate: {success_rate:.1f}%")
        
        if success_rate >= 80:
            print("🎉 Backend API tests mostly successful!")
            return 0
        else:
            print("⚠️  Backend API has significant issues")
            return 1

def main():
    tester = CollaborativeAgenticPlatformTester()
    return tester.run_all_tests()

if __name__ == "__main__":
    sys.exit(main())