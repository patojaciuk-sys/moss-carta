#!/bin/bash
# corre todas las pruebas de Via Padel, de a tres por vez; tiene que terminar en TODO BIEN.   ./probar.sh
cd "$(dirname "$0")"; export NODE_PATH="${NODE_PATH:-$(npm root -g)}"; S=""
curl -s -o /dev/null --noproxy '*' localhost:8791/ || { node srv.mjs > w_srv.log 2>&1 & S=$!; sleep 1; }
printf '%s\n' cliente panel torneos entrada escena salto 'texto 320 360' 'texto 430 768 1366' | xargs -P 3 -I{} bash -c 'set -- {}; n=$1${2:-}; g=w_$n.log; shift; p=${n//[0-9]/}; node pruebas/$p.cjs "$@" > $g 2>&1 || { [ -s $g ] || echo "$n: no corrió MAL" > $g; grep -q MAL $g || echo "$n: se cortó MAL" >> $g; }'
[ -n "$S" ] && kill "$S"
grep -h "MAL\|TODO BIEN" w_{cliente,panel,torneos,entrada,escena,salto,texto320,texto430}.log
if grep -q MAL w_{cliente,panel,torneos,entrada,escena,salto,texto320,texto430}.log; then echo "HAY ERRORES"; exit 1; fi; echo "TODO BIEN"
