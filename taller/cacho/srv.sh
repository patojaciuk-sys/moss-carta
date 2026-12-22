#!/bin/bash
# servidor local en http://localhost:8790 con su propia base de datos de prueba.   ./srv.sh [limpio|parar]
AQUI="$(cd "$(dirname "$0")" && pwd)"; cd "$AQUI"
[ -f wr.pid ] && kill "$(cat wr.pid)" 2>/dev/null; rm -f wr.pid
for i in $(seq 20); do curl -s -o /dev/null --noproxy '*' localhost:8790 || break; sleep 0.5; done   # espera a que se apague de verdad
[ "$1" = parar ] && exit 0
curl -s -o /dev/null --noproxy '*' localhost:8790 && { echo "el puerto 8790 lo está usando otro programa"; exit 1; }
[ -x node_modules/.bin/wrangler ] || ./instalar.sh || exit 1
[ "$1" = limpio ] && rm -rf d1
cd ../../cacho
WRANGLER_SEND_METRICS=false CI=1 nohup "$AQUI/node_modules/.bin/wrangler" pages dev . --d1 DB=cacho --compatibility-date=2026-12-01 --port 8790 --persist-to "$AQUI/d1" > "$AQUI/wr.log" 2>&1 &
echo $! > "$AQUI/wr.pid"; cd "$AQUI"
for i in $(seq 60); do sleep 0.7; curl -s --noproxy '*' localhost:8790/api/clave | grep -q pub && echo listo && exit 0; done; tail -30 wr.log; exit 1
