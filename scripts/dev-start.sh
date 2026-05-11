#!/bin/bash
set -e

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$ROOT_DIR"

echo "==> Building all services..."
mvn clean package -DskipTests

echo "==> Starting infrastructure (DBs, Redis, Kafka, OpenSearch)..."
docker compose up -d postgres-users postgres-business postgres-queues postgres-notifications postgres-analytics redis zookeeper kafka opensearch mailhog

echo "==> Waiting 30s for infra to become healthy..."
sleep 30

echo "==> Creating Kafka topics..."
bash scripts/create-kafka-topics.sh

echo "==> Creating OpenSearch index..."
bash scripts/create-opensearch-index.sh

echo "==> Starting all microservices..."
docker compose up -d gateway-service user-service business-service queue-service notification-service analytics-service discovery-service prediction-service

echo ""
echo "✓ NoQ Platform is starting up!"
echo ""
echo "  Gateway:       http://localhost:8080"
echo "  User Service:  http://localhost:8081"
echo "  Kafka UI:      http://localhost:9093"
echo "  MailHog:       http://localhost:8025"
echo "  OpenSearch:    http://localhost:9200"
echo ""
echo "Run 'docker compose ps' to check container health."
