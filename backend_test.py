#!/usr/bin/env python3

import requests
import sys
import json
from datetime import datetime
from typing import Dict, Any

class SymptomCheckerAPITester:
    def __init__(self, base_url="https://symptom-capture.preview.emergentagent.com"):
        self.base_url = base_url
        self.api_url = f"{base_url}/api"
        self.tests_run = 0
        self.tests_passed = 0
        self.test_results = []

    def log_test(self, name: str, success: bool, details: str = "", response_data: Any = None):
        """Log test result"""
        self.tests_run += 1
        if success:
            self.tests_passed += 1
        
        result = {
            "test_name": name,
            "success": success,
            "details": details,
            "response_data": response_data
        }
        self.test_results.append(result)
        
        status = "✅ PASS" if success else "❌ FAIL"
        print(f"{status} - {name}")
        if details:
            print(f"    Details: {details}")
        if not success and response_data:
            print(f"    Response: {response_data}")
        print()

    def test_api_root(self):
        """Test API root endpoint"""
        try:
            response = requests.get(f"{self.api_url}/", timeout=10)
            success = response.status_code == 200
            
            if success:
                data = response.json()
                expected_message = "Multi Disease Detection API"
                if data.get("message") == expected_message:
                    self.log_test("API Root Endpoint", True, f"Status: {response.status_code}, Message: {data.get('message')}")
                else:
                    self.log_test("API Root Endpoint", False, f"Unexpected message: {data.get('message')}")
            else:
                self.log_test("API Root Endpoint", False, f"Status: {response.status_code}", response.text)
                
        except Exception as e:
            self.log_test("API Root Endpoint", False, f"Connection error: {str(e)}")

    def test_submit_valid_symptoms(self):
        """Test submitting valid symptoms"""
        test_data = {
            "symptoms": [
                {"name": "Headache", "severity": "mild"},
                {"name": "Fever", "severity": "medium"}
            ]
        }
        
        try:
            response = requests.post(
                f"{self.api_url}/symptoms",
                json=test_data,
                headers={"Content-Type": "application/json"},
                timeout=10
            )
            
            success = response.status_code == 200
            if success:
                data = response.json()
                # Verify response structure
                required_fields = ["id", "symptoms", "timestamp"]
                has_all_fields = all(field in data for field in required_fields)
                
                if has_all_fields and len(data["symptoms"]) == 2:
                    self.log_test("Submit Valid Symptoms", True, f"Symptoms submitted successfully with ID: {data.get('id')}")
                    return data.get("id")
                else:
                    self.log_test("Submit Valid Symptoms", False, "Response missing required fields", data)
            else:
                self.log_test("Submit Valid Symptoms", False, f"Status: {response.status_code}", response.text)
                
        except Exception as e:
            self.log_test("Submit Valid Symptoms", False, f"Request error: {str(e)}")
        
        return None

    def test_submit_empty_symptoms(self):
        """Test submitting empty symptoms list"""
        test_data = {"symptoms": []}
        
        try:
            response = requests.post(
                f"{self.api_url}/symptoms",
                json=test_data,
                headers={"Content-Type": "application/json"},
                timeout=10
            )
            
            # Should return 400 Bad Request
            success = response.status_code == 400
            if success:
                data = response.json()
                expected_detail = "At least one symptom is required"
                if expected_detail in data.get("detail", ""):
                    self.log_test("Empty Symptoms Validation", True, f"Correctly rejected empty symptoms: {data.get('detail')}")
                else:
                    self.log_test("Empty Symptoms Validation", False, f"Unexpected error message: {data.get('detail')}")
            else:
                self.log_test("Empty Symptoms Validation", False, f"Expected 400, got {response.status_code}", response.text)
                
        except Exception as e:
            self.log_test("Empty Symptoms Validation", False, f"Request error: {str(e)}")

    def test_invalid_severity_levels(self):
        """Test submitting symptoms with invalid severity levels"""
        test_data = {
            "symptoms": [
                {"name": "Headache", "severity": "extreme"},  # Invalid severity
                {"name": "Fever", "severity": "mild"}
            ]
        }
        
        try:
            response = requests.post(
                f"{self.api_url}/symptoms",
                json=test_data,
                headers={"Content-Type": "application/json"},
                timeout=10
            )
            
            # Should return 400 Bad Request
            success = response.status_code == 400
            if success:
                data = response.json()
                detail = data.get("detail", "")
                if "Invalid severity level" in detail and "extreme" in detail:
                    self.log_test("Invalid Severity Validation", True, f"Correctly rejected invalid severity: {detail}")
                else:
                    self.log_test("Invalid Severity Validation", False, f"Unexpected error message: {detail}")
            else:
                self.log_test("Invalid Severity Validation", False, f"Expected 400, got {response.status_code}", response.text)
                
        except Exception as e:
            self.log_test("Invalid Severity Validation", False, f"Request error: {str(e)}")

    def test_case_insensitive_severity(self):
        """Test that severity levels are case insensitive"""
        test_data = {
            "symptoms": [
                {"name": "Headache", "severity": "MILD"},
                {"name": "Fever", "severity": "Medium"},
                {"name": "Cough", "severity": "SEVERE"}
            ]
        }
        
        try:
            response = requests.post(
                f"{self.api_url}/symptoms",
                json=test_data,
                headers={"Content-Type": "application/json"},
                timeout=10
            )
            
            success = response.status_code == 200
            if success:
                data = response.json()
                if len(data.get("symptoms", [])) == 3:
                    self.log_test("Case Insensitive Severity", True, "Successfully accepted mixed case severity levels")
                else:
                    self.log_test("Case Insensitive Severity", False, "Unexpected response structure", data)
            else:
                self.log_test("Case Insensitive Severity", False, f"Status: {response.status_code}", response.text)
                
        except Exception as e:
            self.log_test("Case Insensitive Severity", False, f"Request error: {str(e)}")

    def test_get_symptoms(self):
        """Test retrieving submitted symptoms"""
        try:
            response = requests.get(f"{self.api_url}/symptoms", timeout=10)
            
            success = response.status_code == 200
            if success:
                data = response.json()
                if isinstance(data, list):
                    self.log_test("Get Symptoms", True, f"Retrieved {len(data)} symptom submissions")
                else:
                    self.log_test("Get Symptoms", False, "Response is not a list", data)
            else:
                self.log_test("Get Symptoms", False, f"Status: {response.status_code}", response.text)
                
        except Exception as e:
            self.log_test("Get Symptoms", False, f"Request error: {str(e)}")

    def test_malformed_request(self):
        """Test malformed JSON request"""
        try:
            response = requests.post(
                f"{self.api_url}/symptoms",
                data="invalid json",
                headers={"Content-Type": "application/json"},
                timeout=10
            )
            
            # Should return 422 Unprocessable Entity or 400 Bad Request
            success = response.status_code in [400, 422]
            if success:
                self.log_test("Malformed Request Handling", True, f"Correctly rejected malformed JSON with status {response.status_code}")
            else:
                self.log_test("Malformed Request Handling", False, f"Expected 400/422, got {response.status_code}", response.text)
                
        except Exception as e:
            self.log_test("Malformed Request Handling", False, f"Request error: {str(e)}")

    def run_all_tests(self):
        """Run all backend API tests"""
        print("🧪 Starting Symptom Checker Backend API Tests")
        print("=" * 60)
        print()
        
        # Test API connectivity first
        self.test_api_root()
        
        # Test core functionality
        self.test_submit_valid_symptoms()
        self.test_get_symptoms()
        
        # Test validation
        self.test_submit_empty_symptoms()
        self.test_invalid_severity_levels()
        self.test_case_insensitive_severity()
        
        # Test error handling
        self.test_malformed_request()
        
        # Print summary
        print("=" * 60)
        print(f"📊 Test Summary: {self.tests_passed}/{self.tests_run} tests passed")
        
        if self.tests_passed == self.tests_run:
            print("🎉 All backend tests passed!")
            return True
        else:
            print("⚠️  Some backend tests failed. Check details above.")
            return False

def main():
    tester = SymptomCheckerAPITester()
    success = tester.run_all_tests()
    
    # Save detailed results
    with open("/app/backend_test_results.json", "w") as f:
        json.dump({
            "timestamp": datetime.now().isoformat(),
            "total_tests": tester.tests_run,
            "passed_tests": tester.tests_passed,
            "success_rate": f"{(tester.tests_passed/tester.tests_run)*100:.1f}%",
            "test_results": tester.test_results
        }, f, indent=2)
    
    return 0 if success else 1

if __name__ == "__main__":
    sys.exit(main())