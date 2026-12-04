#!/usr/bin/env bash
# Tải các font nét đơn mã nguồn mở (SIL OFL) về thư mục tạm rồi tạo vendor/natural.json.
#   bash tools/fetch_natural.sh
set -euo pipefail
cd "$(dirname "$0")/.."
tmp=$(mktemp -d)
trap 'rm -rf "$tmp"' EXIT
ems=https://raw.githubusercontent.com/TobiasGrothmann/plottery/main/fonts/fonts
for f in EMSAllure EMSInvite EMSDecorousScript EMSBrush EMSSociety EMSBird EMSCasualHand EMSDelight; do
  curl -fsSL "$ems/$f.svg" -o "$tmp/$f.svg"
done
curl -fsSL "https://raw.githubusercontent.com/isdat-type/Mistral-SingleLine/main/fonts/open_paths_otf-svg/Mistral%20SingleLine%20OTF-SVG-Regular.otf" \
  -o "$tmp/Mistral SingleLine OTF-SVG-Regular.otf"
python3 tools/make_natural.py "$tmp"
