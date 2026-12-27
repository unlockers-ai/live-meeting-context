#!/usr/bin/env bash
#
#   ./deploy.sh            # sync, build, start
#   ./deploy.sh logs       # tail
#   ./deploy.sh down       # stop (the database volume survives)
#   ./deploy.sh key        # set MISTRAL_API_KEY from stdin, restart
#   ./deploy.sh copy-key   # copy the Mistral key already on the server (workspace-mcp's .env) into this app's .env,
#                          # on the server only: it never passes through this machine
#
# `.env` exists only on the server (600) and is never synced or overwritten.

set -euo pipefail

HOST="${LIVE_TRANSCRIPTION_HOST:-unlockers}"
REMOTE_DIR="${LIVE_TRANSCRIPTION_REMOTE_DIR:-/home/deploy/live-transcription}"
SOURCE_ENV="${LIVE_TRANSCRIPTION_KEY_SOURCE:-/home/deploy/workspace-mcp/.env}"

cd "$(dirname "$0")"

case "${1:-up}" in
  logs) exec ssh -t "$HOST" "cd $REMOTE_DIR && docker compose logs -f --tail=100" ;;
  down) exec ssh "$HOST" "cd $REMOTE_DIR && docker compose down" ;;
  key)
    IFS= read -r api_key
    [ -n "$api_key" ] || { echo "empty key on stdin" >&2; exit 1; }
    printf '%s\n' "$api_key" | ssh "$HOST" "bash -c '
      set -euo pipefail
      cd $REMOTE_DIR
      IFS= read -r k
      sed -i \"/^MISTRAL_API_KEY=/d\" .env 2>/dev/null || true
      (umask 077; printf \"MISTRAL_API_KEY=%s\n\" \"\$k\" >> .env)
      chmod 600 .env
      docker compose up -d
    '"
    echo "key stored"; exit 0 ;;
  copy-key)
    ssh "$HOST" "bash -s" <<REMOTE
set -euo pipefail
mkdir -p $REMOTE_DIR && cd $REMOTE_DIR
k=\$(grep -m1 '^MISTRAL_SINGLE_VOICE_KEY=' $SOURCE_ENV | cut -d= -f2-)
[ -n "\$k" ] || { echo "no key in $SOURCE_ENV" >&2; exit 1; }
touch .env && chmod 600 .env
sed -i '/^MISTRAL_API_KEY=/d' .env
printf 'MISTRAL_API_KEY=%s\n' "\$k" >> .env
echo "key copied (\${#k} chars)"
REMOTE
    exit 0 ;;
  up) ;;
  *) echo "usage: $0 [up|logs|down|key|copy-key]" >&2; exit 64 ;;
esac

ssh "$HOST" "mkdir -p $REMOTE_DIR"
rsync -az --delete --exclude node_modules --exclude test --exclude data --exclude .env ./ "$HOST:$REMOTE_DIR/"

ssh "$HOST" "bash -s" <<REMOTE
set -euo pipefail
cd "$REMOTE_DIR"
[ -f .env ] || { echo "no .env on the server: run ./deploy.sh copy-key (or key) first" >&2; exit 1; }
docker compose up -d --build
sleep 4
docker compose ps --format '{{.Name}} {{.Status}}'
docker compose logs --since 30s | tail -5
REMOTE
