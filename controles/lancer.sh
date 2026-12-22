#!/bin/sh
# Lance tous les contrôles. Demande Node et Playwright avec Chromium. Voir LISEZMOI.md.
cd "$(dirname "$0")" || exit 1
SORTIE=$(mktemp -d)
{ for g in 1 2 3 4 5 6 7 8 9; do echo "etape-13 $g"; done; for g in 1 2 3 4 5 6 7 8; do echo "etape-14 $g"; done; } |
  xargs -P 4 -L 1 sh -c 'timeout 60 node "$0.js" "$1" > "'"$SORTIE"'/$0-$1.txt" 2>&1 || echo "$0, groupe $1 : à regarder" >> "'"$SORTIE"'/$0-$1.txt"'
for f in "$SORTIE"/*.txt; do echo "$(basename "$f" .txt) : $(cat "$f")"; done
! grep -rq 'à regarder' "$SORTIE"
