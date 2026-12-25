# Webs para locales (Marcos Juárez)

Mati les hace webs a locales y se las vende. Este repo junta las webs y las herramientas para probarlas. Una web nueva es una carpeta nueva acá.

## Cómo trabajar con Mati
- Español rioplatense, mensajes cortos y sin tecnicismos. Contar qué quedó y qué falta, no los pasos.
- Hacer todo sin preguntar, también publicar en `main` y crear proyectos en Cloudflare: Mati lo pidió así. Preguntar solo antes de borrar datos, pagar o mandar un mensaje a alguien.
- Publicar es parte del trabajo: probar, `git push` a `main`, esperar el despliegue y mirar la web publicada en tamaño celular antes de decir "listo".
- Decir con claridad lo que no se pudo probar (por ejemplo, un iPhone de verdad).

## Cómo se hace una web
Usar siempre la skill `webs-pro`, que ordena a las demás (diseño, animación, SEO local y control de calidad).
1. **Averiguar** del local: Instagram, Google Maps, cómo toma turnos o pedidos hoy, precios y horarios. No inventar datos; lo que falte se marca como falta.
2. **Mostrar como propuesta:** tira "Propuesta, no es la web oficial", `noindex` y datos de ejemplo que se sacan de un toque.
3. **Entregar:** datos reales, sacar la propuesta, contraseña puesta por el dueño y pasar los turnos que ya tenía dados.

### Lo que Mati siempre pide
- Pensada para el celular: casi todos entran desde Instagram.
- Organizada por secciones con barra abajo, no una página larga. Poca información y ningún texto de relleno.
- Botones grandes, fáciles de ver y de usar: que parezcan botones y digan con palabras qué hacen. Nada de links finitos, botones gris clarito ni dibujos solos. "Mi cuenta" siempre arriba y un botón Volver.
- Fotos reales del local y de sus clientes, nítidas. Nada de dibujos en lugar de fotos.
- Que no parezca hecha con IA ni una plantilla: cada local con su estilo y sus colores.
- Una entrada corta con el logo, que se saltea con un toque.
- Que nada decorativo tape ni compita con lo que se usa.
- Un panel fácil para el dueño: agenda, avisos, caja y ajustes, con pestañas abajo.
- Cero problemas legales: términos y privacidad, botón de arrepentimiento, baja, permiso para las fotos.

### Reglas que no se negocian
- El repo es **público**: nunca contraseñas, claves, mails ni datos de clientes.
- Las contraseñas y los códigos los escribe la persona, nunca por el chat.
- Nada de música, fotos o tipografías sin permiso para uso comercial. El reproductor de Spotify no se puede incrustar en la web de un negocio; un link a la playlist sí.
- No pedir reseñas a cambio de algo, ni a quien todavía no fue.

## Qué hay en el repo
| Carpeta | Web | Proyecto en Cloudflare Pages |
|---|---|---|
| raíz | MOSS, carta y pedidos (queda como ejemplo) | `mosscafe` |
| `demo/` | BRISA, carta de muestra | `brisacafe` |
| `barberia/` | NAVAJA, turnos de muestra | `navajabarberia` |
| `cacho/` | **Cacho Barber**, turnos con panel | `cachobarber` |
| `cacho-reloj/` | Reloj que manda los recordatorios cada 10 minutos | Worker `cacho-reloj` |
| `taller/cacho/` | Piezas para editar y pruebas de Cacho Barber | no se publica aparte |
| `viapadel/` | **Via Padel + Bar**, propuesta con reservas, falta uno, torneos, bar y panel | `viapadel` |
| `taller/viapadel/` | Fotos, capturas y pruebas de Via Padel | no se publica aparte |

Cada push a `main` publica todos los proyectos; tarda entre 60 y 100 segundos. Estado: `gh api repos/patojaciuk-sys/moss-carta/commits/<sha>/check-runs`.

**Web nueva:** carpeta nueva y un proyecto de Cloudflare Pages conectado a este repo con esa carpeta como raíz. Si tiene turnos o cuentas, copiar la estructura de `cacho/` (HTML y JS sin framework, `functions/` para el servidor y D1 para los datos) y armar su propio `taller/`.

## Cacho Barber
https://cachobarber.pages.dev y el panel en `/agenda`. Blanco, negro y dorado con degradados.

**`cacho/index.html`, `agenda.html` y `turno.html` se generan.** Se editan las piezas de `taller/cacho/` y después `python3 armar.py`:
- `index.*` web del cliente, `agenda.*` panel, `turno.*` página de cada turno (`.tpl.html` = estructura y estilos, `.mod.js` = funcionamiento)
- `intro.css` e `intro.html` entrada con el logo, compartida por la web y el panel; `sprite.html` íconos
- Se editan directo: `cacho/js/` (estilo, reglas de turnos, conexión, zoom), `cacho/legal.html` y `cacho/functions/` (servidor)
- Al cambiar un archivo de `cacho/js/` hay que subirle el número `?v=` en todos los lugares donde se lo llama.

**Portada:** debajo de la primera pantalla sigue `#sus` (sus cortes, turno fijo, el local y el curso, con fotos reales). La indicación para deslizar es `#sigue`, pegada a la barra de abajo; su texto cambia según la sección (`SIGUE` en `index.mod.js`) y solo aparece si de verdad hay más para ver.

**Tienda:** la gorra y la remera son fotos de muestra de un banco libre, con su crédito en `legal.html`. Al cargar productos de verdad desde el panel, las muestras y el crédito se van solos.

**Probar** (desde `taller/cacho/`, en Linux o Mac):
- `./instalar.sh` una vez; `./srv.sh limpio` levanta la web en `localhost:8790` con base vacía; `./srv.sh parar`
- La contraseña que figura en las pruebas es solo de la base local; no abre nada publicado.
- `./probar.sh` corre todo y tiene que terminar en `TODO BIEN` (unos 7 minutos). Correrlo antes de publicar algo que toque turnos, panel o datos guardados.
- `python3 cap.py a,390,745,2,inicio` saca una captura (`w_a.png`) y `python3 mos.py v.png 3 390 745 a b c` las junta. Mirarlas siempre: hay errores que ninguna prueba ve.
- `python3 enc.py 360x640 390x745` busca textos cortados, encimados o tapados en todas las pantallas. `enc2.py 320x568 360x640` hace lo mismo con todo cargado, solo en esos tamaños: se pueden correr varias a la vez.

**Errores que ya pasaron, para no repetirlos**
- Una respuesta cortada del servidor quedaba guardada y la web dejaba de mostrar las horas. Todo lo guardado en el celular se valida antes de usarlo (`cortada.py`).
- Con una hoja abierta, el "atrás" del celular sacaba de la web. Las hojas usan `atrasCierra` (`atras.py`).
- Montos grandes y nombres largos rompían cuadros del panel. Probar también de tarde, con la caja llena.
- La base publicada ya tiene datos: una columna nueva se agrega con cuidado en `functions/_lib/base.js`, sin borrar nada.

**Reservas de prueba en la web publicada:** cancelarlas apenas se comprueba.

**Lo que falta para entregarla**
- Datos del dueño: precios y horarios confirmados, nombre o razón social y CUIT, qué vende, datos del curso y permiso de los padres si hay menores en las fotos.
- `OFICIAL = true` en `cacho/js/logica.js`, quitar `noindex` (los cuatro HTML y `_headers`) y completar `legal.html`.
- Sacar los clientes inventados desde el panel (Más, Ajustes) y las reservas de prueba, con el sí de Mati.
- Pasar a la agenda los turnos ya dados, para que no se pisen con el sistema anterior.
- Probar en un iPhone.
- Ideas ofrecidas y sin hacer: seña con Mercado Pago, ficha de cada cliente, botón "Estoy atrasado", música original para la web.

## Via Padel + Bar
Propuesta para mostrarle al club (Hermano Fernando 162). https://viapadel.pages.dev y el panel en `/panel`. La web en `viapadel/`, el panel en `viapadel/panel.html`. Fondo blanco y tinta casi negra; el azul de la cancha es solo para lo que se toca y el amarillo solo para la pelota que marca la hora. Una sola letra, Archivo, con los números más angostos (clase `h`); Tilt Warp queda para el nombre del club.

**Que se vea profesional.** Mati sintió que la primera versión delataba a una IA: un color fuerte distinto por sección, todo en cajas con borde, la misma receta en cada pantalla y un objeto suelto en el medio de cada foto. No volver a eso: renglones con líneas finas en vez de tarjetas, cada sección ordenada según lo suyo, y fotos con una situación, no con un objeto solo y centrado.

**Todo con fotos reales.** Mati lo pidió: nada hecho por computadora. En diciembre de 2026 se cambiaron las escenas de Blender por fotos de verdad, libres y con su autor en `legal.html#fotos`. No son del club: cada una lleva el cartelito "Foto de muestra". Cuando el club pase las suyas, van en su lugar con el mismo nombre de archivo.

- **Fotos** (`viapadel/fotos/`): `inicio`, `dia-sol`, `dia-tarde`, `dia-noche` (reservar, según el sol de la hora elegida), `falta`, `torneos`, `cuenta`, `birra`, `gaseosa` y `picada`. Cada una va con su `-hondo.webp`, un mapa en grises de qué está cerca y qué lejos, para que la cámara se mueva de verdad al arrastrar el dedo. Se arman con `python taller/viapadel/fotos/armar.py <originales> <modelos>`; recortes y pesos en `fotos.json`, y el punto que siempre se tiene que ver en `TOMA` de `js/escena.js`.
- **Entrada:** se prenden las luces de la cancha y sube la hoja, dos segundos, con Saltear. Una vez por visita.
- **Indicación de deslizar** (`#sigue`, arriba de la barra): dice qué hay más abajo en cada sección. Solo aparece si de verdad queda algo tapado, y se va al bajar.
- En la compu y con el celular acostado, la foto va a la izquierda y la hoja a la derecha.
- **Botones** (en `css/estilo.css`): azul lleno para lo principal y para lo elegido, borde azul o celeste para lo demás, rojo para borrar, de 48 o más. En la agenda los turnos van en tonos claros, así el azul lleno es siempre un botón.
- **Panel** (`panel.html`): Agenda, Pedidos, Clientes, Torneos, Caja y Ajustes. Está ordenado como el de El Nuevo Andén, que es el que Mati quiere de modelo, con los colores y la letra de Via Padel.
- Las reservas de la web entran sin confirmar y el dueño las acepta en Pedidos (se apaga en Ajustes). Las parejas que se anotan a un torneo también.
- Se edita directo, no se genera nada: `js/logica.js` (reglas, precios de ejemplo y carta), `js/datos.js` (dónde se guarda), `js/comun.js` (hojas y formularios), `js/torneos.js` (zonas, llave, tablas y marcador, para la web y el panel), `js/web.js`, `js/panel.js`, `js/panel-torneos.js` y `js/escena.js` (fotos con profundidad y luces de la cancha).
- Los datos de la muestra quedan en el celular de cada uno. La web y el panel los comparten solo en el mismo celular. Para la versión real falta el servidor: cambiar `js/datos.js` y sumar `functions/` y D1 como en `cacho/`.
- Al cambiar un archivo de `js/` o `css/`, subirle el `?v=` en todos los lugares donde se lo llama.
- Horas, precios, carta, torneos y jugadores son inventados. `OFICIAL = true` en `js/logica.js` saca la tira.

**Probar** (desde `taller/viapadel/`): `node srv.mjs` levanta la web en `localhost:8791`, `./probar.sh` corre todo y termina en `TODO BIEN` (un minuto y medio; `node pruebas/torneos.cjs` corre una sola), `node cap.cjs w_caps 390 745 1 "inicio=#inicio" "agenda=panel.html"` saca capturas, `node video.cjs salida.mp4` graba un recorrido por la web para mostrar.

**Fotos** (desde `taller/viapadel/fotos/`): `armar.py` necesita `pip install onnxruntime pillow numpy` y el modelo Depth Anything V2 small en `depth_anything_v2_vits_dynamic.onnx`. `node compartir.cjs` saca la imagen que se ve al compartir el link. Lo de `taller/viapadel/filmar/` (Blender) ya no se usa.

**Lo que falta para mostrarla y entregarla**
- Si se le pone un dominio propio, cambiar `og:url` y `og:image` en `index.html`: van con la dirección completa, si no WhatsApp no muestra la foto al compartir el link.
- Del dueño: logo, fotos de la cancha y del bar, precio, horario, carta, torneos, cómo se cancela y los datos para `legal.html`.
- Probar en un iPhone de verdad.
