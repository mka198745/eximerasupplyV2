# ── EXIMERA start/stop ortak kütüphane (kaynak: scripts/*.sh) ──────────────
# APP_ROOT: script'in bulunduğu klasörün bir üstü (kurulum kökü).
EXIMERA_APP_ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
EXIMERA_PORT="${PORT:-3000}"
EXIMERA_PID_FILE="$EXIMERA_APP_ROOT/tmp/app.pid"
EXIMERA_LOG_FILE="$EXIMERA_APP_ROOT/logs/eximera.log"
EXIMERA_STARTUP="scripts/start-standalone.mjs"

# Verilen PID'in bu kurulumun ana uygulaması olduğunu doğrular:
# cmdline start-standalone.mjs veya server.ts içermeli (yanlış süreç koruması).
eximera_is_app_process() {
  local pid="$1" cmd cwd
  [ -d "/proc/$pid" ] || return 1
  cmd="$(tr '\0' ' ' < "/proc/$pid/cmdline" 2>/dev/null || true)"
  case "$cmd" in
    *start-standalone.mjs*|*server.ts*) : ;;
    *) return 1 ;;
  esac
  cwd="$(readlink "/proc/$pid/cwd" 2>/dev/null || true)"
  [ "$cwd" = "$EXIMERA_APP_ROOT" ] || return 1
  return 0
}

# Hedef portu dinleyen süreçlerin PID'lerini bulur (ss → pid).
eximera_port_pids() {
  ss -tlnp 2>/dev/null | grep ":$EXIMERA_PORT " | grep -oP 'pid=\K[0-9]+' | sort -u || true
}

# Uygulamayı kalibre eden süreçleri bulur: PID dosyasındaki canlı PID +
# hedef portu dinleyenler + cmd/cwd eşleşenler (environ PORT'u hedef portla
# uyumlu olanlar — ikinci kurulum/admin farklı porttadır, dokunulmaz).
eximera_target_pids() {
  local pids="" p cmd port_env
  if [ -f "$EXIMERA_PID_FILE" ]; then
    p="$(cat "$EXIMERA_PID_FILE" 2>/dev/null || true)"
    if [ -n "$p" ] && eximera_is_app_process "$p"; then pids="$pids $p"; fi
  fi
  for p in $(eximera_port_pids); do pids="$pids $p"; done
  for d in /proc/[0-9]*; do
    p="${d#/proc/}"
    eximera_is_app_process "$p" || continue
    port_env="$(tr '\0' '\n' < "$d/environ" 2>/dev/null | grep '^PORT=' | cut -d= -f2 || true)"
    if [ -z "$port_env" ]; then
      # PORT env yoksa server.ts default'u (3000) kullanır — yalnız hedef 3000 ise eşleşir
      [ "$EXIMERA_PORT" = "3000" ] && pids="$pids $p"
    elif [ "$port_env" = "$EXIMERA_PORT" ]; then
      pids="$pids $p"
    fi
  done
  printf '%s\n' $pids | sort -u | tr '\n' ' ' | sed 's/ $//'
}

eximera_health() {
  curl -s -m 3 "http://127.0.0.1:$EXIMERA_PORT/api/health" 2>/dev/null | head -c 200 || true
}
