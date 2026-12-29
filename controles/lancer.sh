#!/bin/sh
# Lance tous les contrôles, ou ceux d'une étape : « sh controles/lancer.sh 15 ».
# Demande Node et Playwright avec Chromium. Voir LISEZMOI.md.
cd "$(dirname "$0")" || exit 1
SORTIE=$(mktemp -d)
for e in ${1:-13 14 15 16 17 18 19}; do for g in 1 2 3 4 5 6 7 8 9; do case $e$g in 149|168|169|177|178|179|185|186|187|188|189|197|198|199) ;; *) echo "etape-$e $g";; esac; done; done |
  xargs -P 4 -L 1 sh -c 'timeout 60 node "$0.js" "$1" > "'"$SORTIE"'/$0-$1.txt" 2>&1 || echo "$0, groupe $1 : à regarder" >> "'"$SORTIE"'/$0-$1.txt"'
for f in "$SORTIE"/*.txt; do echo "$(basename "$f" .txt) : $(cat "$f")"; done
! grep -rq 'à regarder' "$SORTIE"
