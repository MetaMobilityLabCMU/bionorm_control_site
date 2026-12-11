#!/bin/bash
# Double-click on a Mac to preview this site in your browser.
# Starts Python's built-in web server for this folder (this computer only).
# Stop it with Ctrl+C or by closing the Terminal window.
cd "$(dirname "$0")" || exit 1

if ! command -v python3 >/dev/null 2>&1; then
  echo "python3 was not found. Running it once will offer to install Apple's command line tools:"
  echo "    python3 --version"
  read -r -p "Press Return to close."
  exit 1
fi

# first free port from 8000 to 8010
PORT=$(python3 - <<'PY'
import socket
for p in range(8000, 8011):
    s = socket.socket()
    try:
        s.bind(("127.0.0.1", p)); print(p); break
    except OSError:
        pass
    finally:
        s.close()
PY
)
if [ -z "$PORT" ]; then
  echo "No free port between 8000 and 8010. Is another preview already running?"
  read -r -p "Press Return to close."
  exit 1
fi

URL="http://localhost:$PORT/"
echo "Serving $(pwd)"
echo "Open    $URL"
echo "Stop with Ctrl+C or by closing this window."
( sleep 1; command -v open >/dev/null 2>&1 && open "$URL" ) &
exec python3 -m http.server "$PORT" --bind 127.0.0.1
