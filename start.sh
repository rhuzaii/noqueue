#!/bin/bash
# =============================================================================
#  NoQ Platform — Step-by-step startup script
#  Usage:
#    ./start.sh            — full start (build + infra + services + UI)
#    ./start.sh --no-build — skip Maven rebuild (use existing JARs)
#    ./start.sh --infra    — infra only (DBs / Kafka / OpenSearch)
#    ./start.sh --services — (re)start microservices only
#    ./start.sh --ui       — start UI dev server only
#    ./start.sh --status   — print health of every service and exit
# =============================================================================
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
cd "$ROOT"

# ── colours ────────────────────────────────────────────────────────────────
GREEN='\033[0;32m'; YELLOW='\033[1;33m'; RED='\033[0;31m'; CYAN='\033[0;36m'; NC='\033[0m'
ok()   { echo -e "${GREEN}  ✓${NC}  $*"; }
info() { echo -e "${CYAN}  ➜${NC}  $*"; }
warn() { echo -e "${YELLOW}  ⚠${NC}  $*"; }
fail() { echo -e "${RED}  ✗${NC}  $*"; exit 1; }
step() { echo -e "\n${CYAN}━━━ $* ━━━${NC}"; }

# ── arg parsing ────────────────────────────────────────────────────────────
DO_BUILD=true; DO_INFRA=true; DO_SERVICES=true; DO_UI=true; STATUS_ONLY=false
for arg in "$@"; do
  case $arg in
    --no-build) DO_BUILD=false ;;
    --infra)    DO_BUILD=false; DO_SERVICES=false; DO_UI=false ;;
    --services) DO_BUILD=false; DO_INFRA=false;    DO_UI=false ;;
    --ui)       DO_BUILD=false; DO_INFRA=false;    DO_SERVICES=false ;;
    --status)   STATUS_ONLY=true ;;
    --help|-h)
      sed -n '3,10p' "$0"
      exit 0 ;;
  esac
done

# ── helpers ────────────────────────────────────────────────────────────────
wait_http() {
  local name=$1 url=$2 timeout=${3:-120}
  local elapsed=0
  printf "  ⏳ Waiting for %-28s" "$name …"
  until curl -sf "$url" >/dev/null 2>&1; do
    sleep 3; elapsed=$((elapsed+3))
    if [ $elapsed -ge $timeout ]; then
      echo " TIMEOUT"; warn "$name did not become healthy in ${timeout}s"; return 1
    fi
    printf "."
  done
  echo " UP"
}

wait_docker_healthy() {
  local name=$1 timeout=${2:-120}
  local elapsed=0
  printf "  ⏳ Waiting for %-28s" "$name …"
  until [ "$(docker inspect -f '{{.State.Health.Status}}' "$name" 2>/dev/null)" = "healthy" ]; do
    sleep 3; elapsed=$((elapsed+3))
    if [ $elapsed -ge $timeout ]; then
      echo " TIMEOUT"; warn "$name not healthy after ${timeout}s"; return 1
    fi
    printf "."
  done
  echo " healthy"
}

container_running() { [ "$(docker inspect -f '{{.State.Status}}' "$1" 2>/dev/null)" = "running" ]; }
container_healthy()  { [ "$(docker inspect -f '{{.State.Health.Status}}' "$1" 2>/dev/null)" = "healthy" ]; }

# ── status-only mode ───────────────────────────────────────────────────────
if $STATUS_ONLY; then
  step "NoQ Platform Status"
  services=(
    "postgres-users:5432"   "postgres-business:5434"
    "postgres-queues:5433"  "postgres-notifications:5435"
    "postgres-analytics:5436" "redis:6379"
    "kafka:9092"            "opensearch:9200"
    "gateway:8080"          "user-service:8081"
    "business-service:8082" "queue-service:8083"
    "analytics-service:8086" "discovery-service:8087"
    "prediction-service:8088" "notification-service:8085"
  )
  for svc in "${services[@]}"; do
    name="${svc%%:*}"; port="${svc##*:}"
    cname="noqueue-$name"
    status="$(docker inspect -f '{{.State.Status}}' "$cname" 2>/dev/null || echo 'not found')"
    if [ "$status" = "running" ]; then
      echo -e "  ${GREEN}● ${NC} $cname  ($status)"
    else
      echo -e "  ${RED}○ ${NC} $cname  ($status)"
    fi
  done
  echo ""
  echo -e "  UI dev server: $(curl -sf http://localhost:3000 >/dev/null 2>&1 && echo "${GREEN}UP${NC}" || echo "${RED}DOWN${NC}")"
  exit 0
fi

# ═══════════════════════════════════════════════════════════════════════════
echo ""
echo -e "${CYAN}╔══════════════════════════════════════╗${NC}"
echo -e "${CYAN}║         NoQ Platform Startup         ║${NC}"
echo -e "${CYAN}╚══════════════════════════════════════╝${NC}"
echo ""

# ── Step 1 · Prerequisites ─────────────────────────────────────────────────
step "Step 1 · Checking prerequisites"

command -v docker  >/dev/null 2>&1 || fail "docker not found. Install Docker Desktop."
command -v node    >/dev/null 2>&1 || fail "node not found. Install Node.js 18+."
docker info >/dev/null 2>&1        || fail "Docker daemon not running. Start Docker Desktop."
ok "Docker is running"

# Java 17 detection
JAVA17=""
for candidate in \
    "/opt/homebrew/Cellar/openjdk@17/17.0.18/libexec/openjdk.jdk/Contents/Home" \
    "/opt/homebrew/opt/openjdk@17/libexec/openjdk.jdk/Contents/Home" \
    "/usr/local/opt/openjdk@17/libexec/openjdk.jdk/Contents/Home" \
    "/usr/lib/jvm/java-17-openjdk-amd64"; do
  if [ -d "$candidate" ]; then JAVA17="$candidate"; break; fi
done
if [ -z "$JAVA17" ] && java -version 2>&1 | grep -q '"17'; then
  JAVA17="$JAVA_HOME"
fi
if [ -z "$JAVA17" ]; then
  warn "Java 17 not found at standard locations. Trying system java..."
  command -v java >/dev/null 2>&1 || fail "java not found. Install: brew install openjdk@17"
  JAVA17="$(java -XshowSettings:all -version 2>&1 | grep 'java.home' | awk '{print $3}' | head -1)"
fi
ok "Java 17 at: $JAVA17"

command -v mvn >/dev/null 2>&1 || fail "mvn not found. Install: brew install maven"
ok "Maven: $(mvn -v 2>/dev/null | head -1)"

NODE_VER=$(node --version 2>/dev/null)
ok "Node.js: $NODE_VER"

# ── Step 2 · Build Java services ──────────────────────────────────────────
if $DO_BUILD; then
  step "Step 2 · Building Java microservices (Maven, Java 17, skip tests)"

  info "This compiles all 8 Spring Boot services into JARs…"
  if JAVA_HOME="$JAVA17" mvn clean package -DskipTests -q \
      --no-transfer-progress 2>&1; then
    ok "All services compiled successfully"
  else
    fail "Maven build failed. Check output above."
  fi
else
  step "Step 2 · Build (skipped — using existing JARs)"
  ok "Skipping Maven build (--no-build)"
fi

# ── Step 3 · Infrastructure ────────────────────────────────────────────────
if $DO_INFRA; then
  step "Step 3 · Starting infrastructure containers"

  INFRA_SERVICES=(
    postgres-users postgres-business postgres-queues
    postgres-notifications postgres-analytics
    redis zookeeper kafka kafka-ui opensearch mailhog
  )

  info "Starting: ${INFRA_SERVICES[*]}"
  docker compose up -d "${INFRA_SERVICES[@]}" 2>&1 | grep -E "Starting|Started|Running|Healthy" || true

  echo ""
  info "Waiting for databases to become healthy…"
  wait_docker_healthy noqueue-postgres-users      90
  wait_docker_healthy noqueue-postgres-business   90
  wait_docker_healthy noqueue-postgres-queues     90
  wait_docker_healthy noqueue-postgres-notifications 90
  wait_docker_healthy noqueue-postgres-analytics  90

  info "Waiting for Redis…"
  wait_docker_healthy noqueue-redis 60

  info "Waiting for Kafka…"
  wait_docker_healthy noqueue-kafka 120

  info "Waiting for OpenSearch…"
  wait_http "OpenSearch" "http://localhost:9200/_cluster/health" 180
  ok "OpenSearch is reachable"

  echo ""
  info "Cleaning up stale queue entries (CALLED/WAITING older than 30 min)…"
  docker exec noqueue-postgres-queues psql -U noqueue -d queueplatform_queues -c "
    UPDATE queue_entries
    SET status = 'COMPLETED', completed_at = NOW()
    WHERE status IN ('CALLED','WAITING','SERVING')
      AND joined_at < NOW() - INTERVAL '30 minutes';
  " 2>/dev/null | grep -E "UPDATE [0-9]+" || true
  ok "Stale entries resolved"

  info "Creating Kafka topics (idempotent)…"
  bash "$ROOT/scripts/create-kafka-topics.sh" 2>&1 | grep -E "Created|already|topic" || true
  ok "Kafka topics ready"

  info "Creating OpenSearch index (idempotent)…"
  bash "$ROOT/scripts/create-opensearch-index.sh" 2>&1 | grep -v "^$" | tail -3 || true
  ok "OpenSearch index ready"
fi

# ── Step 4 · Build Docker images & start microservices ────────────────────
if $DO_SERVICES; then
  step "Step 4 · Building Docker images for microservices"

  MICROSERVICES=(
    gateway-service user-service business-service queue-service
    notification-service analytics-service discovery-service prediction-service
  )

  info "Building images…"
  docker compose build "${MICROSERVICES[@]}" 2>&1 \
    | grep -E "Built|Error|error" || true
  ok "All images built"

  step "Step 5 · Starting microservices (in dependency order)"

  # Tier 1 — no inter-service deps
  info "Tier 1: user-service, business-service, prediction-service"
  docker compose up -d user-service business-service prediction-service 2>&1 \
    | grep -E "Starting|Started|Running" || true

  wait_http "user-service      (8081)" "http://localhost:8081/actuator/health" 120
  wait_http "business-service  (8082)" "http://localhost:8082/actuator/health" 120
  wait_http "prediction-service(8088)" "http://localhost:8088/actuator/health" 120

  # Tier 2 — depend on Kafka + Redis
  info "Tier 2: queue-service, notification-service, analytics-service"
  docker compose up -d queue-service notification-service analytics-service 2>&1 \
    | grep -E "Starting|Started|Running" || true

  wait_http "queue-service     (8083)" "http://localhost:8083/actuator/health" 120
  wait_http "notification-svc  (8085)" "http://localhost:8085/actuator/health" 120
  wait_http "analytics-service (8086)" "http://localhost:8086/actuator/health" 120

  # Tier 3 — depends on OpenSearch
  info "Tier 3: discovery-service"
  docker compose up -d discovery-service 2>&1 \
    | grep -E "Starting|Started|Running" || true
  wait_http "discovery-service (8087)" "http://localhost:8087/actuator/health" 120

  # Tier 4 — gateway (routes to all above)
  info "Tier 4: gateway-service"
  docker compose up -d gateway-service 2>&1 \
    | grep -E "Starting|Started|Running" || true
  wait_http "gateway-service   (8080)" "http://localhost:8080/actuator/health" 90
fi

# ── Step 6 · Seed demo data ────────────────────────────────────────────────
if $DO_SERVICES; then
  step "Step 6 · Seeding demo data"

  # Check if alice@demo.com exists already
  LOGIN=$(curl -sf -X POST http://localhost:8080/api/v1/users/login \
    -H "Content-Type: application/json" \
    -d '{"email":"alice@demo.com","password":"demo1234"}' 2>/dev/null || echo "")

  if echo "$LOGIN" | grep -q "accessToken"; then
    ok "Demo data already seeded (alice@demo.com exists)"
    OWNER_TOKEN=$(echo "$LOGIN" | python3 -c "import sys,json; print(json.load(sys.stdin)['data']['accessToken'])" 2>/dev/null)
  else
    info "Running seed script…"

    # Register owner
    OWNER_REG=$(curl -sf -X POST http://localhost:8080/api/v1/users/register \
      -H "Content-Type: application/json" \
      -d '{"firstName":"Alice","lastName":"Owner","email":"alice@demo.com","password":"demo1234","phoneNumber":"+918000000001","role":"BUSINESS_OWNER"}' 2>/dev/null || echo "")
    OWNER_TOKEN=$(echo "$OWNER_REG" | python3 -c "import sys,json; print(json.load(sys.stdin)['data']['accessToken'])" 2>/dev/null || echo "")

    if [ -z "$OWNER_TOKEN" ]; then
      warn "Owner registration failed (may already exist). Trying login…"
      OWNER_TOKEN=$(curl -sf -X POST http://localhost:8080/api/v1/users/login \
        -H "Content-Type: application/json" \
        -d '{"email":"alice@demo.com","password":"demo1234"}' 2>/dev/null \
        | python3 -c "import sys,json; print(json.load(sys.stdin)['data']['accessToken'])" 2>/dev/null || echo "")
    fi

    # Register customer
    curl -sf -X POST http://localhost:8080/api/v1/users/register \
      -H "Content-Type: application/json" \
      -d '{"firstName":"Test","lastName":"Customer","email":"test@example.com","password":"Test@1234","phoneNumber":"+918000000002","role":"CUSTOMER"}' >/dev/null 2>&1 || true

    if [ -n "$OWNER_TOKEN" ]; then
      # Register business
      BIZ=$(curl -sf -X POST http://localhost:8080/api/v1/business/register \
        -H "Content-Type: application/json" \
        -H "Authorization: Bearer $OWNER_TOKEN" \
        -d '{"name":"City Health Clinic","category":"clinic","description":"Quality healthcare for all","email":"cityclinic@demo.com","phone":"+918012345678"}' 2>/dev/null || echo "")
      BIZ_ID=$(echo "$BIZ" | python3 -c "import sys,json; print(json.load(sys.stdin)['data']['id'])" 2>/dev/null || echo "")

      if [ -n "$BIZ_ID" ]; then
        # Add location
        LOC=$(curl -sf -X POST http://localhost:8080/api/v1/business/location \
          -H "Content-Type: application/json" \
          -H "Authorization: Bearer $OWNER_TOKEN" \
          -d "{\"businessId\":\"$BIZ_ID\",\"address\":\"123 MG Road\",\"city\":\"Bangalore\",\"state\":\"Karnataka\",\"country\":\"India\",\"latitude\":12.9716,\"longitude\":77.5946}" 2>/dev/null || echo "")
        LOC_ID=$(echo "$LOC" | python3 -c "import sys,json; print(json.load(sys.stdin)['data']['id'])" 2>/dev/null || echo "")

        # Create queues
        curl -sf -X POST http://localhost:8080/api/v1/queue \
          -H "Content-Type: application/json" \
          -H "Authorization: Bearer $OWNER_TOKEN" \
          -d "{\"businessId\":\"$BIZ_ID\",\"locationId\":\"$LOC_ID\",\"name\":\"General OPD\",\"avgServiceTimeMinutes\":10,\"activeStaffCount\":2,\"maxCapacity\":100}" >/dev/null 2>&1 || true

        curl -sf -X POST http://localhost:8080/api/v1/queue \
          -H "Content-Type: application/json" \
          -H "Authorization: Bearer $OWNER_TOKEN" \
          -d "{\"businessId\":\"$BIZ_ID\",\"locationId\":\"$LOC_ID\",\"name\":\"Specialist Consultation\",\"avgServiceTimeMinutes\":20,\"activeStaffCount\":1,\"maxCapacity\":50}" >/dev/null 2>&1 || true

        ok "Business '$BIZ_ID' + 2 queues created"
      else
        warn "Business registration failed (may already exist)"
      fi
    else
      warn "Could not seed demo data — services may still be starting"
    fi
    ok "Demo data seeding complete"
  fi
fi

# ── Step 7 · UI Dev Server ─────────────────────────────────────────────────
if $DO_UI; then
  step "Step 7 · Starting UI dev server"

  UI_DIR="$ROOT/noqueue-ui"
  [ -d "$UI_DIR" ] || fail "noqueue-ui directory not found at $UI_DIR"

  if curl -sf http://localhost:3000 >/dev/null 2>&1; then
    ok "UI dev server already running on http://localhost:3000"
  else
    # Install node deps if needed
    if [ ! -d "$UI_DIR/node_modules" ]; then
      info "Installing Node dependencies…"
      cd "$UI_DIR" && npm install --silent && cd "$ROOT"
      ok "npm install complete"
    fi

    info "Starting dev server on http://localhost:3000 (background)…"
    cd "$UI_DIR"
    nohup node dev.mjs >"$ROOT/logs/ui-dev.log" 2>&1 &
    UI_PID=$!
    echo $UI_PID > "$ROOT/logs/ui-dev.pid"
    cd "$ROOT"

    # Wait for it
    elapsed=0
    printf "  ⏳ Waiting for UI dev server …"
    until curl -sf http://localhost:3000 >/dev/null 2>&1; do
      sleep 2; elapsed=$((elapsed+2))
      printf "."
      if [ $elapsed -ge 30 ]; then echo " TIMEOUT"; warn "UI server slow to start — check logs/ui-dev.log"; break; fi
    done
    echo " UP"
    ok "UI dev server running (PID $UI_PID) → logs/ui-dev.log"
  fi
fi

# ── Summary ────────────────────────────────────────────────────────────────
step "NoQ Platform is ready! 🚀"
echo ""
echo -e "  ${GREEN}Web UI:${NC}              http://localhost:3000"
echo -e "  ${GREEN}API Gateway:${NC}         http://localhost:8080"
echo ""
echo -e "  ${CYAN}Demo accounts:${NC}"
echo    "    Business Owner:  alice@demo.com  /  demo1234"
echo    "    Customer:        test@example.com / Test@1234"
echo ""
echo -e "  ${CYAN}Dev tools:${NC}"
echo    "    Kafka UI:        http://localhost:9093"
echo    "    MailHog:         http://localhost:8025"
echo    "    OpenSearch:      http://localhost:9200"
echo ""
echo -e "  Run  ${YELLOW}./stop.sh${NC}   to tear everything down."
echo -e "  Run  ${YELLOW}./start.sh --status${NC}   to check health."
echo ""
