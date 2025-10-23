import requests
import sys
import os
import tempfile
from datetime import datetime

class HireEaseAPITester:
    def __init__(self, base_url="https://resume-coach-6.preview.emergentagent.com"):
        self.base_url = base_url
        self.api_url = f"{base_url}/api"
        self.tests_run = 0
        self.tests_passed = 0

    def run_test(self, name, test_func):
        """Run a single test"""
        self.tests_run += 1
        print(f"\n🔍 Testing {name}...")
        
        try:
            success = test_func()
            if success:
                self.tests_passed += 1
                print(f"✅ Passed")
            else:
                print(f"❌ Failed")
            return success
        except Exception as e:
            print(f"❌ Failed - Error: {str(e)}")
            return False

    def test_api_root(self):
        """Test API root endpoint"""
        try:
            response = requests.get(f"{self.api_url}/")
            if response.status_code == 200:
                data = response.json()
                print(f"   Response: {data}")
                return data.get('message') == 'HireEase API'
            else:
                print(f"   Status: {response.status_code}")
                return False
        except Exception as e:
            print(f"   Error: {str(e)}")
            return False

    def create_test_file(self, content, filename):
        """Create a temporary test file"""
        temp_file = tempfile.NamedTemporaryFile(mode='w', suffix=filename, delete=False)
        temp_file.write(content)
        temp_file.close()
        return temp_file.name

    def test_analyze_with_txt_file(self):
        """Test analyze endpoint with TXT file"""
        try:
            # Create test resume file
            resume_content = """
John Doe
Software Engineer

EXPERIENCE:
- 5 years Python development
- FastAPI and React experience
- Database design and optimization
- Team leadership and mentoring

SKILLS:
- Python, JavaScript, SQL
- FastAPI, React, MongoDB
- Docker, Kubernetes
- Git, CI/CD

EDUCATION:
- BS Computer Science, University of Technology
"""
            
            test_file = self.create_test_file(resume_content, "_test_resume.txt")
            
            job_description = """
We are looking for a Senior Software Engineer with:
- 3+ years Python experience
- FastAPI framework knowledge
- React frontend development
- Database design skills
- Leadership experience preferred
"""
            
            # Test the analyze endpoint
            with open(test_file, 'rb') as f:
                files = {'resume': ('test_resume.txt', f, 'text/plain')}
                data = {'jobDescription': job_description}
                
                response = requests.post(f"{self.api_url}/analyze", files=files, data=data)
                
            # Clean up
            os.unlink(test_file)
            
            if response.status_code == 200:
                result = response.json()
                print(f"   Score: {result.get('score')}")
                print(f"   Strengths: {len(result.get('strengths', []))} items")
                print(f"   Weaknesses: {len(result.get('weaknesses', []))} items")
                print(f"   Tips: {len(result.get('improvementTips', []))} items")
                
                # Validate response structure
                required_fields = ['score', 'strengths', 'weaknesses', 'improvementTips']
                has_all_fields = all(field in result for field in required_fields)
                
                # Validate data types and ranges
                valid_score = isinstance(result.get('score'), int) and 0 <= result.get('score') <= 100
                valid_lists = all(isinstance(result.get(field), list) for field in ['strengths', 'weaknesses', 'improvementTips'])
                
                return has_all_fields and valid_score and valid_lists
            else:
                print(f"   Status: {response.status_code}")
                print(f"   Response: {response.text}")
                return False
                
        except Exception as e:
            print(f"   Error: {str(e)}")
            return False

    def test_analyze_missing_file(self):
        """Test analyze endpoint without file"""
        try:
            data = {'jobDescription': 'Test job description'}
            response = requests.post(f"{self.api_url}/analyze", data=data)
            
            # Should return 422 (validation error) for missing file
            if response.status_code == 422:
                print(f"   Correctly rejected missing file")
                return True
            else:
                print(f"   Unexpected status: {response.status_code}")
                return False
                
        except Exception as e:
            print(f"   Error: {str(e)}")
            return False

    def test_analyze_missing_job_description(self):
        """Test analyze endpoint without job description"""
        try:
            resume_content = "Test resume content"
            test_file = self.create_test_file(resume_content, "_test_resume.txt")
            
            with open(test_file, 'rb') as f:
                files = {'resume': ('test_resume.txt', f, 'text/plain')}
                response = requests.post(f"{self.api_url}/analyze", files=files)
                
            os.unlink(test_file)
            
            # Should return 422 (validation error) for missing job description
            if response.status_code == 422:
                print(f"   Correctly rejected missing job description")
                return True
            else:
                print(f"   Unexpected status: {response.status_code}")
                return False
                
        except Exception as e:
            print(f"   Error: {str(e)}")
            return False

    def test_analyze_empty_job_description(self):
        """Test analyze endpoint with empty job description"""
        try:
            resume_content = "Test resume content"
            test_file = self.create_test_file(resume_content, "_test_resume.txt")
            
            with open(test_file, 'rb') as f:
                files = {'resume': ('test_resume.txt', f, 'text/plain')}
                data = {'jobDescription': '   '}  # Empty/whitespace only
                response = requests.post(f"{self.api_url}/analyze", files=files, data=data)
                
            os.unlink(test_file)
            
            # Should return 400 for empty job description
            if response.status_code == 400:
                print(f"   Correctly rejected empty job description")
                return True
            else:
                print(f"   Unexpected status: {response.status_code}")
                print(f"   Response: {response.text}")
                return False
                
        except Exception as e:
            print(f"   Error: {str(e)}")
            return False

    def test_analyze_unsupported_file_type(self):
        """Test analyze endpoint with unsupported file type"""
        try:
            # Create a fake image file
            test_file = self.create_test_file("fake image content", "_test_image.jpg")
            
            job_description = "Test job description"
            
            with open(test_file, 'rb') as f:
                files = {'resume': ('test_image.jpg', f, 'image/jpeg')}
                data = {'jobDescription': job_description}
                response = requests.post(f"{self.api_url}/analyze", files=files, data=data)
                
            os.unlink(test_file)
            
            # Should return 400 for unsupported file type
            if response.status_code == 400:
                print(f"   Correctly rejected unsupported file type")
                return True
            else:
                print(f"   Unexpected status: {response.status_code}")
                print(f"   Response: {response.text}")
                return False
                
        except Exception as e:
            print(f"   Error: {str(e)}")
            return False

def main():
    print("🚀 Starting HireEase API Tests")
    print("=" * 50)
    
    tester = HireEaseAPITester()
    
    # Run all tests
    tests = [
        ("API Root Endpoint", tester.test_api_root),
        ("Analyze with TXT File", tester.test_analyze_with_txt_file),
        ("Missing File Validation", tester.test_analyze_missing_file),
        ("Missing Job Description Validation", tester.test_analyze_missing_job_description),
        ("Empty Job Description Validation", tester.test_analyze_empty_job_description),
        ("Unsupported File Type Validation", tester.test_analyze_unsupported_file_type),
    ]
    
    for test_name, test_func in tests:
        tester.run_test(test_name, test_func)
    
    # Print results
    print("\n" + "=" * 50)
    print(f"📊 Test Results: {tester.tests_passed}/{tester.tests_run} passed")
    
    if tester.tests_passed == tester.tests_run:
        print("🎉 All tests passed!")
        return 0
    else:
        print("❌ Some tests failed")
        return 1

if __name__ == "__main__":
    sys.exit(main())