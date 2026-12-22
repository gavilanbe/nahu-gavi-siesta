#!/bin/zsh
# Abre el juego en el navegador (Chrome si está; si no, el que haya por defecto)
cd "$(dirname "$0")" || exit 1
f="dist/nahu-gavi.html"
[ -f "$f" ] || node tools/build.mjs
open -a "Google Chrome" "$f" 2>/dev/null || open "$f"
