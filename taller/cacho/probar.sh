#!/bin/bash
# corre todas las pruebas con una base limpia para cada una. Tarda unos 6 minutos. Tiene que terminar en "TODO BIEN"
cd "$(dirname "$0")"; export NO_PROXY=localhost,127.0.0.1; mal=0
python3 armar.py >/dev/null || exit 1
ve() { ./srv.sh limpio >/dev/null || { echo "MAL   no arrancó el servidor"; exit 1; }; [ -n "$4" ] && node "$4" >/dev/null; o="$($2 2>&1)"; if echo "$o" | grep -qE "$3" && ! echo "$o" | grep -qE "Traceback|TAPADO|DESBORDA|^MAL|ENCIMADOS|CORTADO|AFUERA|FUERA DE PANTALLA"; then echo "bien  $1"; else echo "MAL   $1"; echo "$o" | grep -v "^ *at " | tail -12 | cut -c1-400; mal=1; fi; }
ve "servidor: turnos, cuentas, fijos, espera, tienda, caja" "node api.mjs" " 0 mal"
ve "servidor: de a dos y cliente nuevo" "node dos.mjs" " 0 mal"
ve "respuestas cortadas y datos guardados rotos" "python3 cortada.py" "^0 mal"
ve "recorrido del cliente y del panel" "python3 p1n.py" "ERRORES \[\]"
ve "reservar, cambiar y cancelar en un celular chico" "python3 ult.py" "^\[\]"
ve "ir de a dos, de punta a punta" "python3 par.py 390 745 q" "ERRORES \[\]"
ve "botón atrás del celular" "python3 atras.py" "ERRORES \[\]"
ve "ningún botón tapado" "python3 toquesn.py" "panel"
ve "zoom solo en las fotos" "python3 zoom_t.py" "pellizco en la foto"
ve "montos grandes en el panel" "python3 plata.py" "^0 mal"
ve "nada encimado ni cortado, estados raros" "python3 enc2.py" "ERRORES \[\]" lleno.mjs
./srv.sh parar; [ $mal = 0 ] && echo "TODO BIEN" || { echo "HAY ERRORES"; exit 1; }
