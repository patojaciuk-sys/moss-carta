# junta las piezas y escribe cacho/{index,agenda,turno}.html. Se editan las piezas de esta carpeta, nunca esos tres archivos
import os
os.chdir(os.path.dirname(os.path.abspath(__file__))); D = '../../cacho/'
leer = lambda f: open(f, encoding='utf8').read()
icos, css, intro = leer('sprite.html'), leer('intro.css'), leer('intro.html')
for n in ('index', 'agenda', 'turno'):
    s = leer(n + '.tpl.html')
    for a, b in (('%INTROCSS%', css), ('%INTROP%', intro.replace('<div id="intro"', '<div id="intro" data-panel')), ('%INTRO%', intro), ('%SPRITE%', icos), ('%MOD%', leer(n + '.mod.js'))): s = s.replace(a, b)
    open(D + n + '.html', 'w', encoding='utf8').write(s); print(n, len(s))
