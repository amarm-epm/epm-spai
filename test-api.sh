#!/bin/bash

# AI Prompt Management Library API Test Script
# This script tests the core API endpoints with curl commands

BASE_URL="http://localhost:3001"
API_BASE="$BASE_URL/api"

echo "🧪 Testing AI Prompt Management Library API"
echo "==============================================="
echo "Base URL: $BASE_URL"
echo ""
echo -e "${YELLOW}⚠️  NOTE: This project is in early development.${NC}"
echo -e "${YELLOW}   Most endpoints will return 404 until implemented.${NC}"
echo ""

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
BLUE='\033[0;34m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

# Function to make API request and show result
test_endpoint() {
    local method=$1
    local endpoint=$2
    local data=$3
    local description=$4

    echo -e "${BLUE}Testing:${NC} $description"
    echo -e "${YELLOW}$method${NC} $endpoint"

    if [ -n "$data" ]; then
        echo -e "${YELLOW}Data:${NC} $data"
        response=$(curl -s -w "HTTPSTATUS:%{http_code}" \
            -X "$method" \
            -H "Content-Type: application/json" \
            -d "$data" \
            "$API_BASE$endpoint")
    else
        response=$(curl -s -w "HTTPSTATUS:%{http_code}" \
            -X "$method" \
            -H "Content-Type: application/json" \
            "$API_BASE$endpoint")
    fi

    # Extract HTTP status code
    http_code=$(echo $response | tr -d '\n' | sed -e 's/.*HTTPSTATUS://')
    body=$(echo $response | sed -E 's/HTTPSTATUS:[0-9]{3}$//')

    # Color code based on status
    if [[ $http_code -ge 200 && $http_code -lt 300 ]]; then
        echo -e "${GREEN}✓ HTTP $http_code${NC}"
    elif [[ $http_code -ge 400 && $http_code -lt 500 ]]; then
        echo -e "${YELLOW}! HTTP $http_code${NC}"
    else
        echo -e "${RED}✗ HTTP $http_code${NC}"
    fi

    # Pretty print JSON response
    echo "$body" | python3 -m json.tool 2>/dev/null || echo "$body"
    echo ""
}

# Check if server is running
echo -e "${BLUE}Checking if server is running...${NC}"
if ! curl -s "$BASE_URL/health" > /dev/null; then
    echo -e "${RED}❌ Server is not running on $BASE_URL${NC}"
    echo "Please start the server with: npm run dev"
    exit 1
fi
echo -e "${GREEN}✅ Server is running${NC}"
echo ""

# Test Health Check (direct endpoint, not under /api)
echo -e "${BLUE}Testing:${NC} Health check (direct endpoint)"
echo -e "${YELLOW}GET${NC} $BASE_URL/health"
response=$(curl -s -w "HTTPSTATUS:%{http_code}" -X "GET" "$BASE_URL/health")
http_code=$(echo $response | tr -d '\n' | sed -e 's/.*HTTPSTATUS://')
body=$(echo $response | sed -E 's/HTTPSTATUS:[0-9]{3}$//')
if [[ $http_code -ge 200 && $http_code -lt 300 ]]; then
    echo -e "${GREEN}✓ HTTP $http_code${NC}"
else
    echo -e "${RED}✗ HTTP $http_code${NC}"
fi
echo "$body" | python3 -m json.tool 2>/dev/null || echo "$body"
echo ""

# Test API Info
test_endpoint "GET" "" "" "API information"

# Test Folder Endpoints
echo -e "${BLUE}=== FOLDER ENDPOINTS ===${NC}"
test_endpoint "GET" "/folders/tree" "" "Get folder tree"
test_endpoint "POST" "/folders" '{"name":"Test Folder","description":"A test folder"}' "Create new folder"

# If we get a folder ID from create, we can test more endpoints
# For now, using a mock UUID for demonstration
MOCK_FOLDER_ID="550e8400-e29b-41d4-a716-446655440001"
test_endpoint "GET" "/folders/$MOCK_FOLDER_ID" "" "Get folder by ID (will fail - demo only)"

# Test Prompt Endpoints
echo -e "${BLUE}=== PROMPT ENDPOINTS ===${NC}"
test_endpoint "GET" "/prompts" "" "Get all prompts"
test_endpoint "GET" "/prompts?limit=5" "" "Get prompts with limit"
test_endpoint "GET" "/prompts/recent" "" "Get recent prompts"
test_endpoint "GET" "/prompts/popular" "" "Get popular prompts"

# Create a test prompt
test_endpoint "POST" "/prompts" '{
    "title": "Test Prompt",
    "content": "This is a test prompt for {{variable}}",
    "description": "A simple test prompt",
    "tags": ["test", "demo"],
    "variables": [
        {
            "name": "variable",
            "type": "text",
            "description": "A test variable"
        }
    ]
}' "Create new prompt"

# Test Tag Endpoints
echo -e "${BLUE}=== TAG ENDPOINTS ===${NC}"
test_endpoint "GET" "/tags" "" "Get all tags"
test_endpoint "POST" "/tags" '{"name":"test-tag","color":"#FF0000","description":"A test tag"}' "Create new tag"

# Test Search Endpoints
echo -e "${BLUE}=== SEARCH ENDPOINTS ===${NC}"
test_endpoint "GET" "/search?q=test" "" "Search for 'test'"
test_endpoint "GET" "/search/suggestions?q=te" "" "Get search suggestions"
test_endpoint "GET" "/search/quick?q=test" "" "Quick search"
test_endpoint "GET" "/search/tags" "" "Search tags"

# Test Error Handling
echo -e "${BLUE}=== ERROR HANDLING ===${NC}"
test_endpoint "GET" "/nonexistent" "" "Test 404 error"
test_endpoint "POST" "/prompts" '{"invalid":"data"}' "Test validation error"

# Test Rate Limiting (optional - might hit actual limits)
echo -e "${BLUE}=== RATE LIMITING TEST ===${NC}"
echo -e "${YELLOW}Note: Skipping rate limit test to avoid hitting actual limits${NC}"
# Uncomment below to test rate limiting (be careful!)
# for i in {1..10}; do
#     test_endpoint "GET" "/health" "" "Rate limit test $i/10"
# done

echo ""
echo -e "${GREEN}🎉 API Testing Complete!${NC}"
echo ""
echo -e "${BLUE}Next Steps:${NC}"
echo "1. Set up the database with: npm run migrate"
echo "2. Seed test data with: npm run seed"
echo "3. Test with real data once database is set up"
echo "4. Implement authentication endpoints"
echo "5. Add integration tests with proper test database"