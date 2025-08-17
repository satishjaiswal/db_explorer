#!/usr/bin/env python3
"""
Simple test script to verify the PostgreSQL Data Explorer setup
"""
import requests
import time
import sys

def test_backend_health():
    """Test if backend is running and healthy"""
    try:
        response = requests.get("http://localhost:8000/api/v1/health", timeout=5)
        if response.status_code == 200:
            data = response.json()
            print("✅ Backend health check passed")
            print(f"   Status: {data.get('status')}")
            print(f"   Database connected: {data.get('database_connected')}")
            return True
        else:
            print(f"❌ Backend health check failed: HTTP {response.status_code}")
            return False
    except requests.exceptions.RequestException as e:
        print(f"❌ Backend not accessible: {e}")
        return False

def test_frontend():
    """Test if frontend is accessible"""
    try:
        response = requests.get("http://localhost:3000", timeout=5)
        if response.status_code == 200:
            print("✅ Frontend (development) is accessible")
            return True
        else:
            print(f"❌ Frontend not accessible: HTTP {response.status_code}")
            return False
    except requests.exceptions.RequestException:
        # Try production frontend
        try:
            response = requests.get("http://localhost", timeout=5)
            if response.status_code == 200:
                print("✅ Frontend (production) is accessible")
                return True
            else:
                print(f"❌ Frontend not accessible: HTTP {response.status_code}")
                return False
        except requests.exceptions.RequestException as e:
            print(f"❌ Frontend not accessible: {e}")
            return False

def test_api_endpoints():
    """Test basic API endpoints"""
    try:
        # Test databases endpoint
        response = requests.get("http://localhost:8000/api/v1/databases", timeout=10)
        if response.status_code == 200:
            data = response.json()
            print(f"✅ Databases API working - found {data.get('count', 0)} databases")
            return True
        else:
            print(f"❌ Databases API failed: HTTP {response.status_code}")
            return False
    except requests.exceptions.RequestException as e:
        print(f"❌ API endpoints not accessible: {e}")
        return False

def main():
    print("🔍 Testing PostgreSQL Data Explorer Setup")
    print("=" * 50)
    
    # Wait a moment for services to start
    print("⏳ Waiting for services to start...")
    time.sleep(3)
    
    backend_ok = test_backend_health()
    frontend_ok = test_frontend()
    api_ok = test_api_endpoints() if backend_ok else False
    
    print("\n" + "=" * 50)
    print("📊 Test Results Summary:")
    print(f"   Backend Health: {'✅ PASS' if backend_ok else '❌ FAIL'}")
    print(f"   Frontend Access: {'✅ PASS' if frontend_ok else '❌ FAIL'}")
    print(f"   API Endpoints: {'✅ PASS' if api_ok else '❌ FAIL'}")
    
    if backend_ok and api_ok:
        print("\n🎉 Setup verification completed successfully!")
        print("   You can now access the application:")
        print("   - Frontend: http://localhost:3000 (dev) or http://localhost (prod)")
        print("   - Backend API: http://localhost:8000")
        print("   - API Docs: http://localhost:8000/docs")
        return 0
    else:
        print("\n⚠️  Some services are not working correctly.")
        print("   Please check the Docker containers and logs:")
        print("   docker-compose logs backend")
        print("   docker-compose logs frontend")
        return 1

if __name__ == "__main__":
    sys.exit(main())
