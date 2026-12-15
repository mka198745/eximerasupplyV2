#!/bin/bash
# ── EXIMERA — Yeniden başlat (TERMINAL kodu) ────────────────────────────────
# Kullanım: bash scripts/restart.sh
# Standalone modda stop + start yapar; Passenger (cPanel) kurulumunda aynı
# zamanda tmp/restart.txt dokunulur (Passenger restart tetikleyicisi).
set -u
. "$(dirname "$0")/eximera-lib.sh"
cd "$EXIMERA_APP_ROOT"
bash scripts/stop.sh
mkdir -p tmp && touch tmp/restart.txt   # Passenger kurulumunda restart'ı tetikler; standalone'da zararsız
bash scripts/start.sh
