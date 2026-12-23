#!/bin/bash
# corre todas las pruebas de Via Padel; tiene que terminar en TODO BIEN.   ./probar.sh
cd "$(dirname "$0")"; export NODE_PATH="${NODE_PATH:-$(npm root -g)}"; S=0
curl -s -o /dev/null --noproxy '*' localhost:8791/ || { node srv.mjs > w_srv.log 2>&1 & S=$!; sleep 1; }
M=0; for p in cliente panel entrada escena salto; do (node pruebas/$p.cjs > w_$p.log 2>&1 || echo x >> w_mal.log) & [ $p = panel ] && wait -n; done; wait $(jobs -p | grep -vx "$S")
grep -h "MAL\|TODO BIEN" w_cliente.log w_panel.log w_entrada.log w_escena.log w_salto.log; [ -e w_mal.log ] && M=1; rm -f w_mal.log; [ "$S" != 0 ] && kill $S; [ $M = 0 ] && echo "TODO BIEN" || { echo "HAY ERRORES"; exit 1; }
