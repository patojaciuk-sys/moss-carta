#!/bin/bash
# corre todas las pruebas de Via Padel, de a dos por vez; tiene que terminar en TODO BIEN.   ./probar.sh
cd "$(dirname "$0")"; export NODE_PATH="${NODE_PATH:-$(npm root -g)}"; S=""
curl -s -o /dev/null --noproxy '*' localhost:8791/ || { node srv.mjs > w_srv.log 2>&1 & S=$!; sleep 1; }
printf '%s\n' cliente panel entrada escena salto texto | xargs -P 2 -I{} sh -c 'node pruebas/{}.cjs > w_{}.log 2>&1 || { [ -s w_{}.log ] || echo "{}: no corrió MAL" > w_{}.log; grep -q MAL w_{}.log || echo "{}: se cortó MAL" >> w_{}.log; }'
[ -n "$S" ] && kill "$S"
grep -h "MAL\|TODO BIEN" w_{cliente,panel,entrada,escena,salto,texto}.log
if grep -q MAL w_{cliente,panel,entrada,escena,salto,texto}.log; then echo "HAY ERRORES"; exit 1; fi; echo "TODO BIEN"
