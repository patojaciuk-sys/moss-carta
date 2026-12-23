// saca el dibujo de las letras del cartel (V I A P A D E L) para darles volumen en 3D
import opentype from 'opentype.js'; import fs from 'fs';
const b = fs.readFileSync('tilt-warp.woff'); const f = opentype.parse(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength));
const out = {};
for (const c of new Set('VIAPADEL')) { const g = f.charToGlyph(c), p = g.getPath(0, 0, 1000); out[c] = { a: Math.round(g.advanceWidth * 1000 / f.unitsPerEm), d: p.commands.map(k => [k.type, ...['x1', 'y1', 'x2', 'y2', 'x', 'y'].filter(n => n in k).map(n => Math.round(n[0] === 'y' ? -k[n] : k[n]))]) }; }
fs.writeFileSync('letras.json', JSON.stringify(out)); console.log(Object.entries(out).map(([k, v]) => k + ' ' + v.a + ' ' + v.d.length).join(', '));
