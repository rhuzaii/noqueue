#!/bin/bash
# =============================================================================
#  NoQ Platform — Shutdown script
#  Usage:
#    ./stop.sh           — stop all containers + UI dev server (keep volumes)
#    ./stop.sh --clean   — stop AND delete all volumes (full reset)
# =============================================================================
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
cd "$ROOT"

GREEN='\033[0;32m'; YELLOW='\033[1;33m'; CYAN='\033[0;36m'; NC='\033[0m'
ok()   { echo -e "${GREEN}  ✓${NC}  $*"; }
info() { echo -e "${CYAN}  ➜${NC}  $*"; }
warn() { echo -e "${YELLOW}  ⚠${NC}  $*"; }

CLEAN_VOLUMES=false
for arg in "$@"; do
  case $arg in --clean) CLEAN_VOLUMES=true ;; esac
done

echo ""
echo -e "${CYAN}━━━ Stopping NoQ Platform ━━━${NC}"
echo ""

# Stop UI dev server
UI_PID_FILE="$ROOT/logs/ui-dev.pid"
if [ -f "$UI_PID_FILE" ]; then
  PID=$(cat "$UI_PID_FILE")
  if kill -0 "$PID" 2>/dev/null; then
    info "Stopping UI dev server (PID $PID)…"
    kill "$PID" 2>/dev/null && ok "UI dev server stopped"
  fi
  rm -f "$UI_PID_FILE"
else
  # Fallback: find by name
  if pgrep -f "node.*dev.mjs" >/dev/null 2>&1; then
    info "Stopping UI dev server…"
    pkill -f "node.*dev.mjs" 2>/dev/null && ok "UI dev server stopped" || true
  fi
fi

# Stop Docker containers
info "Stopping all NoQ Docker containers…"
if $CLEAN_VOLUMES; then
  warn "--clean flag: ALL volumes (database data) will be deleted!"
  docker compose down -v 2>&1 | tail -3
  ok "Containers stopped and volumes removed (clean slate)"
else
  docker compose down 2>&1 | tail -3
  ok "Containers stopped (data volumes preserved)"
fi

echo ""
echo -e "  To start again:  ${YELLOW}./start.sh --no-build${NC}"
if $CLEAN_VOLUMES; then
  echo -e "  (Full rebuild needed: ${YELLOW}./start.sh${NC})"
fi
echo ""
