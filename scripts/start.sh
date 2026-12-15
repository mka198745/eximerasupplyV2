#!/bin/bash
# ── EXIMERA — Uygulamayı başlat (terminal/standalone modu) ─────────────────
# Kullanım: bash scripts/start.sh   (veya: npm run start-standalone)
# Passenger (cPanel) kurulumunda uygulamayı panel yönetir — bu script yine de
# güvenlidir: zaten çalışıyorsa dokunmaz. Restart için: scripts/restart.sh
set -u
. "$(dirname "$0")/eximera-lib.sh"
cd "$EXIMERA_APP_ROOT"

RUNNING=$(eximera_target_pids)
if [ -n "$RUNNING" ]; then
  echo "[start] Uygulama zaten çalışıyor (pid:$RUNNING, port:$EXIMERA_PORT). Dokunulmadı."
  echo "[start] Yeniden başlatmak için: bash scripts/restart.sh"
  exit 0
fi

if [ ! -d node_modules ]; then
  echo "[start] HATA: node_modules yok — önce 'npm install --omit=dev' çalıştırın." >&2
  exit 1
fi
if [ ! -d .next ]; then
  echo "[start] UYARI: .next build klasörü yok — prebuilt zip kullanın veya 'npm run build' çalıştırın." >&2
fi
mkdir -p tmp logs

echo "[start] Başlatılıyor: port=$EXIMERA_PORT · log=$EXIMERA_LOG_FILE"
if command -v setsid >/dev/null 2>&1; then
  PORT="$EXIMERA_PORT" setsid nohup node "$EXIMERA_STARTUP" >> "$EXIMERA_LOG_FILE" 2>&1 &
else
  PORT="$EXIMERA_PORT" nohup node "$EXIMERA_STARTUP" >> "$EXIMERA_LOG_FILE" 2>&1 &
fi
echo $! > "$EXIMERA_PID_FILE"

# Health bekleme (en fazla 30 sn)
for i in $(seq 1 30); do
  H=$(eximera_health)
  case "$H" in *'"ok":true'*|*'"ok" : true'*)
    echo "[start] ✓ ÇALIŞIYOR — pid:$(cat "$EXIMERA_PID_FILE") port:$EXIMERA_PORT"
    echo "[start] Health: $H"
    exit 0
  ;;
  esac
  sleep 1
done

echo "[start] ✗ Health 30 sn içinde gelmedi — son log satırları:" >&2
tail -20 "$EXIMERA_LOG_FILE" >&2 || true
exit 1
