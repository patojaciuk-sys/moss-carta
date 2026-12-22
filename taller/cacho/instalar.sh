#!/bin/bash
# una sola vez por máquina: servidor local (wrangler) y navegador de pruebas (playwright)
cd "$(dirname "$0")"
npm install --no-audit --no-fund || exit 1
P=""; python3 -m pip install --help 2>/dev/null | grep -q break-system && P=--break-system-packages
python3 -c "import playwright, PIL, numpy" 2>/dev/null || python3 -m pip install -q $P playwright pillow numpy
python3 - <<'P' || python3 -m playwright install --with-deps chromium
from playwright.sync_api import sync_playwright
with sync_playwright() as p: p.chromium.launch().close()
P
echo instalado
