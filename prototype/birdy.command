#!/bin/bash
# 連按兩下開啟 Birdy。有新照片時會先分析。
base="$HOME/Library/Application Support/Birdy Prototype"
cd "$base/app/prototype" || exit 1
if curl -s -o /dev/null http://127.0.0.1:8765/; then open http://127.0.0.1:8765/; exit; fi
python="$base/.venv/bin/python"
"$python" -m birdy_prototype analyse --photos "$HOME/projects/personal/birdy/data" --work "$base/work" \
  --exiftool "$base/exiftool/exiftool" --models "$base/models" || exit 1
"$python" -m birdy_prototype serve --work "$base/work" --open
