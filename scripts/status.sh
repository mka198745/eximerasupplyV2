#!/bin/bash
# ── EXIMERA — Durum sorgusu (terminal kodu) ────────────────────────────────
# Kullanım: bash scripts/status.sh
set -u
. "$(dirname "$0")/eximera-lib.sh"
cd "$EXIMERA_APP_ROOT"
PIDS=$(eximera_target_pids)
if [ -z "$PIDS" ]; then
  echo "[status] DURDU — port:$EXIMERA_PORT üzerinde çalışan süreç yok."
  exit 1
fi
H=$(eximera_health)
echo "[status] ÇALIŞIYOR — pid:$PIDS port:$EXIMERA_PORT"
if [ -n "$H" ]; then echo "[status] Health: $H"; else echo "[status] Health yanıt vermedi (açılmaya devam ediyor olabilir)."; fi
