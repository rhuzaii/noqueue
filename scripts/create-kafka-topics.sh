#!/bin/bash
KAFKA_CONTAINER="noqueue-kafka"
BOOTSTRAP="kafka:29092"

topics=(
  "user.registered"
  "queue.joined"
  "queue.left"
  "queue.customer.called"
  "queue.entry.completed"
  "queue.entry.skipped"
)

for topic in "${topics[@]}"; do
  echo "Creating topic: $topic"
  docker exec "$KAFKA_CONTAINER" kafka-topics \
    --create \
    --if-not-exists \
    --bootstrap-server "$BOOTSTRAP" \
    --replication-factor 1 \
    --partitions 3 \
    --topic "$topic"
done

echo "All topics created."
docker exec "$KAFKA_CONTAINER" kafka-topics --list --bootstrap-server "$BOOTSTRAP"
