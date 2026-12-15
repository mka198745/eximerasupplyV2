#!/bin/bash
# ── EXIMERA — Uygulamayı durdur (terminal/standalone modu) ─────────────────
# Kullanım: bash scripts/stop.sh
# Sadece BU kurulum köküne ait ve hedef portu kullanan süreçleri durdurur
# (PID dosyası + port + cmdline/cwd üçlü doğrulaması; admin/ikinci kurulum
# farklı port/klasörde olduğu için dokunulmaz).
set -u
. "$(dirname "$0")/eximera-lib.sh"
cd "$EXIMERA_APP_ROOT"

PIDS=$(eximera_target_pids)
if [ -z "$PIDS" ]; then
  echo "[stop] Çalışan uygulama bulunamadı (port:$EXIMERA_PORT)."
  rm -f "$EXIMERA_PID_FILE"
  exit 0
fi

echo "[stop] Durduruluyor: pid:$PIDS (SIGTERM)"
for p in $PIDS; do kill -TERM "$p" 2>/dev/null || true; done
for i in $(seq 1 15); do
  ALIVE=""
  for p in $PIDS; do kill -0 "$p" 2>/dev/null && ALIVE="$ALIVE $p"; done
  [ -z "$ALIVE" ] && break
  sleep 1
done
if [ -n "${ALIVE:-}" ]; then
  echo "[stop] 15 sn'de kapanmadı — SIGKILL: $ALIVE"
  for p in $ALIVE; do kill -KILL "$p" 2>/dev/null || true; done
fi
rm -f "$EXIMERA_PID_FILE"
echo "[stop] ✓ Durduruldu. (cPanel/Passenger kurulumunda panel kendi sürecini yönetir: cPanel → Setup Node.js App → Stop)"
exit 0
