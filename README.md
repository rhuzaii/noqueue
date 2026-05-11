# NoQ — Digital Queue Management Platform

A production-ready microservices backend for managing digital queues. Customers join queues remotely, track their position in real-time, and receive notifications when their turn approaches. Businesses manage queues, call customers, and view analytics dashboards.

---

## Quick Start

### Prerequisites
- Java 17 (`brew install openjdk@17`)
- Maven (`brew install maven`)
- Docker + Docker Compose

### 1. Build All Services

```bash
./build.sh
```

Or manually with Java 17:
```bash
JAVA_HOME=/opt/homebrew/Cellar/openjdk@17/17.0.18/libexec/openjdk.jdk/Contents/Home \
  mvn clean install -DskipTests
```

### 2. Start Infrastructure + Services

```bash
docker compose up -d --build
```

### 3. Create Kafka Topics & OpenSearch Index

```bash
bash scripts/create-kafka-topics.sh
bash scripts/create-opensearch-index.sh
```

### 4. Seed Demo Data (optional)

```bash
bash scripts/seed-dev-data.sh
```

---

## Service Ports

| Service | Port | Description |
|---|---|---|
| **Gateway** | 8080 | Single public entry point — all API calls go here |
| User Service | 8081 | Auth, registration, JWT |
| Business Service | 8082 | Business profiles, OpenSearch indexing |
| Queue Service | 8083 | Core queue engine, WebSocket, Redis tokens |
| Notification Service | 8085 | Kafka consumer → email/SMS/push |
| Analytics Service | 8086 | Kafka consumer → business dashboards |
| Discovery Service | 8087 | OpenSearch geo-search for nearby businesses |
| Prediction Service | 8088 | Wait-time formula + Redis cache |
| Kafka UI | 9093 | Browse Kafka topics |
| MailHog | 8025 | View dev emails |
| OpenSearch | 9200 | Search engine |

---

## Core API Usage (via Gateway :8080)

### Register & Login

```bash
# Register as business owner
curl -s -X POST http://localhost:8080/api/v1/users/register \
  -H "Content-Type: application/json" \
  -d '{"firstName":"Alice","lastName":"Owner","email":"alice@demo.com","password":"demo1234","role":"BUSINESS_OWNER"}'

# Login
curl -s -X POST http://localhost:8080/api/v1/users/login \
  -H "Content-Type: application/json" \
  -d '{"email":"alice@demo.com","password":"demo1234"}'
# → save the accessToken from response
TOKEN="<accessToken>"
```

### Create a Business & Location

```bash
# Register business
curl -s -X POST http://localhost:8080/api/v1/business/register \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"name":"Apollo Clinic","category":"clinic","description":"Walk-in clinic"}'
# → save business id
BUSINESS_ID="<id>"

# Add location (indexed into OpenSearch for geo-search)
curl -s -X POST http://localhost:8080/api/v1/business/location \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d "{\"businessId\":\"$BUSINESS_ID\",\"address\":\"123 Main St\",\"city\":\"Bangalore\",\"latitude\":12.9716,\"longitude\":77.5946}"
```

### Create a Queue

```bash
curl -s -X POST http://localhost:8080/api/v1/queue \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d "{\"businessId\":\"$BUSINESS_ID\",\"name\":\"General Consultation\",\"avgServiceTimeMinutes\":10,\"activeStaffCount\":2}"
# → save queue id
QUEUE_ID="<id>"
```

### Customer Joins the Queue

```bash
# Register customer
CUST_TOKEN=$(curl -s -X POST http://localhost:8080/api/v1/users/register \
  -H "Content-Type: application/json" \
  -d '{"firstName":"Bob","lastName":"Patient","email":"bob@demo.com","password":"demo1234"}' \
  | python3 -c "import sys,json; print(json.load(sys.stdin)['data']['accessToken'])")

# Join queue
curl -s -X POST http://localhost:8080/api/v1/queue/join \
  -H "Authorization: Bearer $CUST_TOKEN" \
  -H "Content-Type: application/json" \
  -d "{\"queueId\":\"$QUEUE_ID\"}"
# → response includes tokenNumber and estimatedWaitMinutes
```

### Staff Operates the Queue

```bash
# Get waiting list
curl -s http://localhost:8080/api/v1/queue/waiting-list/$QUEUE_ID \
  -H "Authorization: Bearer $TOKEN"

# Call next customer
curl -s -X POST http://localhost:8080/api/v1/queue/callNext/$QUEUE_ID \
  -H "Authorization: Bearer $TOKEN"

# Complete entry
ENTRY_ID="<entryId from callNext response>"
curl -s -X POST http://localhost:8080/api/v1/queue/complete/$ENTRY_ID \
  -H "Authorization: Bearer $TOKEN"
```

### Discover Nearby Businesses

```bash
curl "http://localhost:8080/api/v1/businesses/nearby?lat=12.9716&lon=77.5946&radius=5&category=clinic"
```

### Wait-Time Prediction

```bash
curl "http://localhost:8080/api/v1/predictions/wait-time?queueId=$QUEUE_ID&position=5&activeStaff=2&avgServiceMinutes=10"
```

### Analytics Dashboard

```bash
curl "http://localhost:8080/api/v1/analytics/business/$BUSINESS_ID?days=7" \
  -H "Authorization: Bearer $TOKEN"
```

### WebSocket (Real-Time Updates)

Connect to `ws://localhost:8080/ws/queue` and send:
```json
{"type": "SUBSCRIBE_QUEUE", "queueId": "<queue-id>"}
```
You'll receive `QUEUE_STATE_UPDATE` messages whenever the queue changes.

---

## Architecture

```
Client → Gateway (:8080)
           ├── user-service     (:8081)  → PostgreSQL + Redis
           ├── business-service (:8082)  → PostgreSQL + OpenSearch
           ├── queue-service    (:8083)  → PostgreSQL + Redis + Kafka + WebSocket
           ├── analytics-service(:8086)  → PostgreSQL + Kafka consumer
           ├── discovery-service(:8087)  → OpenSearch
           └── prediction-service(:8088) → Redis cache

Kafka Topics: user.registered, queue.joined, queue.left,
              queue.customer.called, queue.entry.completed, queue.entry.skipped
              ↓
              notification-service → Email (MailHog dev) / SMS (stub) / Push (stub)
              analytics-service   → PostgreSQL analytics_events
```

---

## Health Checks

```bash
for port in 8080 8081 8082 8083 8085 8086 8087 8088; do
  echo -n "Port $port: "
  curl -s http://localhost:$port/actuator/health | python3 -c "import sys,json; d=json.load(sys.stdin); print(d.get('status','?'))" 2>/dev/null || echo "not responding"
done
```

---

## Project Structure

```
noqueue/
├── build.sh                    ← Build with Java 17
├── docker-compose.yml          ← Full infra + services
├── scripts/
│   ├── dev-start.sh            ← One-command startup
│   ├── seed-dev-data.sh        ← Create demo user/business/queue
│   ├── create-kafka-topics.sh
│   └── create-opensearch-index.sh
└── services/
    ├── shared-lib/             ← ApiResponse, JwtService, exceptions
    ├── gateway-service/        ← Routing, JWT filter, rate limiting
    ├── user-service/           ← Auth, registration, profile
    ├── business-service/       ← Business + location management
    ├── queue-service/          ← Core queue engine
    ├── notification-service/   ← Email/SMS/push notifications
    ├── analytics-service/      ← Reporting dashboards
    ├── discovery-service/      ← Geo-search nearby businesses
    └── prediction-service/     ← Wait-time estimation
```
