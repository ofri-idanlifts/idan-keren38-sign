#!/bin/bash
# Build a client's signing page: tools/build.sh <client-folder-name>
# Needs: python3 with pdfplumber, node with playwright, pdftoppm.
set -e
T="$(cd "$(dirname "$0")" && pwd)"; C="$T/clients/$1"; OUT="$T/../$1"; W="$(mktemp -d)"
python3 "$T/contract_gen.py" "$C/config.json" "$T/logo.png" "$W/contract.html"
node "$T/render.js" "$W/contract.html" "$W/contract.pdf"
python3 -I "$T/locate.py" "$W/contract.pdf" "$W/contract.html.hf.json" > "$W/fields.json"
mkdir -p "$W/img" "$OUT"; pdftoppm -r 120 -jpeg -jpegopt quality=72 "$W/contract.pdf" "$W/img/p"
python3 -I "$T/page_gen.py" "$T/base_page.html" "$T/app.js" "$W/contract.pdf" "$W/fields.json" "$C/page.json" "$W/img" "$T/pdf-lib.min.js" "$OUT/index.html"
cp "$W/contract.pdf" "$C/contract.pdf"; echo "built $OUT/index.html"
