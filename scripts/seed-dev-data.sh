#!/bin/bash
BASE_URL="${BASE_URL:-http://localhost:8080}"

echo "==> Registering business owner..."
OWNER=$(curl -s -X POST "$BASE_URL/api/v1/users/register" \
  -H "Content-Type: application/json" \
  -d '{
    "firstName": "Alice",
    "lastName": "Owner",
    "email": "alice@demo.com",
    "password": "demo1234",
    "phoneNumber": "+1234567890",
    "role": "BUSINESS_OWNER"
  }')
OWNER_TOKEN=$(echo $OWNER | python3 -c "import sys,json; print(json.load(sys.stdin)['accessToken'])" 2>/dev/null)
echo "Owner token: $OWNER_TOKEN"

echo ""
echo "==> Registering customer..."
CUSTOMER=$(curl -s -X POST "$BASE_URL/api/v1/users/register" \
  -H "Content-Type: application/json" \
  -d '{
    "firstName": "Bob",
    "lastName": "Customer",
    "email": "bob@demo.com",
    "password": "demo1234",
    "phoneNumber": "+9876543210"
  }')
CUSTOMER_TOKEN=$(echo $CUSTOMER | python3 -c "import sys,json; print(json.load(sys.stdin)['accessToken'])" 2>/dev/null)
echo "Customer token: $CUSTOMER_TOKEN"

echo ""
echo "==> Creating business..."
BUSINESS=$(curl -s -X POST "$BASE_URL/api/v1/business/register" \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer $OWNER_TOKEN" \
  -d '{
    "name": "Demo Clinic",
    "category": "clinic",
    "description": "A demo healthcare clinic",
    "email": "clinic@demo.com",
    "phone": "+1112223333"
  }')
BUSINESS_ID=$(echo $BUSINESS | python3 -c "import sys,json; print(json.load(sys.stdin)['id'])" 2>/dev/null)
echo "Business ID: $BUSINESS_ID"

echo ""
echo "==> Adding business location..."
LOCATION=$(curl -s -X POST "$BASE_URL/api/v1/business/location" \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer $OWNER_TOKEN" \
  -d "{
    \"businessId\": \"$BUSINESS_ID\",
    \"address\": \"123 Main Street\",
    \"city\": \"Bangalore\",
    \"state\": \"Karnataka\",
    \"country\": \"India\",
    \"zipCode\": \"560001\",
    \"latitude\": 12.9716,
    \"longitude\": 77.5946,
    \"phone\": \"+1112223333\"
  }")
LOCATION_ID=$(echo $LOCATION | python3 -c "import sys,json; print(json.load(sys.stdin)['id'])" 2>/dev/null)
echo "Location ID: $LOCATION_ID"

echo ""
echo "==> Seed data complete!"
echo "  OWNER_TOKEN=$OWNER_TOKEN"
echo "  CUSTOMER_TOKEN=$CUSTOMER_TOKEN"
echo "  BUSINESS_ID=$BUSINESS_ID"
echo "  LOCATION_ID=$LOCATION_ID"
