#!/bin/bash
# Build script that forces Java 17 (required for Spring Boot 3.2 + Lombok compatibility)
set -e

JAVA17_HOME="/opt/homebrew/Cellar/openjdk@17/17.0.18/libexec/openjdk.jdk/Contents/Home"

if [ ! -d "$JAVA17_HOME" ]; then
  echo "ERROR: Java 17 not found at $JAVA17_HOME"
  echo "Install with: brew install openjdk@17"
  exit 1
fi

echo "==> Building with Java 17..."
JAVA_HOME="$JAVA17_HOME" mvn clean install -DskipTests "$@"
echo ""
echo "✓ Build successful! JARs are in each service's target/ directory."
echo ""
echo "To run locally (requires Docker for infra):"
echo "  docker compose up -d postgres-users postgres-business postgres-queues postgres-notifications postgres-analytics redis zookeeper kafka opensearch mailhog"
echo "  # Then start each service individually or via docker compose up"
