#!/usr/bin/env python3
"""Pasa el Libro de temas a la web de Cristina: un archivo cifrado por tema, para leerlo en el móvil apartado a apartado.

  python3 web/cristina/herramientas/temario_web.py            genera docs/cristina/temario/ (solo cambia lo que haya cambiado)
  python3 web/cristina/herramientas/temario_web.py --comprueba  descifra lo publicado y lo compara con el libro

La web es pública; el libro, no: cada archivo va con AES-GCM de 256 bits y una llave que sale del código (PBKDF2, 3 millones de vueltas).
El código NO está en este repositorio ni debe escribirse aquí: vive en el taller de Cristina (plan/clave_temario.txt).
Si se cambia, hay que volver a meterlo en su móvil.

Además del libro salen: planning.bin (semanas) y hojas.bin (el PDF de la academia), de plan/planning/ del taller, y juegos.bin (banco de los juegos, de
plan/juegos.json, que hace scripts/juegos.py del taller). Los juegos van con OTRA llave, derivada de la primera: la web la guarda sin caducidad y no abre lo demás."""
import os, sys, json, re, base64, hashlib, hmac, secrets
from cryptography.hazmat.primitives.ciphers.aead import AESGCM
RAIZ = os.path.dirname(os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))))
LT = '/Users/Daniel/Documents/Oposicion Escala Basica/Simulacros/Claude Code Simulacros/pipeline/trabajo/libro_temas'
TALLER = os.path.expanduser('~/Library/Mobile Documents/com~apple~CloudDocs/Estudio Cristina/5 Taller de Claude (no tocar)')
CLAVE = os.path.join(TALLER, 'plan', 'clave_temario.txt'); SAL = os.path.join(RAIZ, 'docs', 'cristina', 'temario')
sys.path.insert(0, os.path.join(LT, 'render'))
import build_libro as L


def clave():
    c = open(CLAVE).read().strip(); p = os.path.join(SAL, 'llave.json'); os.makedirs(SAL, exist_ok=True)
    if not os.path.exists(p): json.dump({'s': base64.b64encode(secrets.token_bytes(16)).decode(), 'i': 3000000}, open(p, 'w'))
    d = json.load(open(p))
    return hashlib.pbkdf2_hmac('sha256', c.encode(), base64.b64decode(d['s']), d['i'], 32)


def movil(h):
    h = re.sub(r'<img class="placa-img"[^>]*>', '', h)                      # el emblema lo pone la hoja de estilos
    h = h.replace('<div class="tabla-tit">', '<div class="tabla-tit">').replace('<table>', '<div class="tb"><table>').replace('</table>', '</table></div>')
    return h


def tema(T, tn):
    secs = []
    for s in T['secciones']:
        secs.append({'id': s['id'], 't': s['titulo'], 'b': s.get('bloque') or '', 'g': L.inline(s.get('gancho')), 'h': movil(''.join(L.bloque_html(b) for b in s.get('bloques', [])))})
    return {'n': T['n'], 't': T['titulo'], 'b': tn['bloque'], 'epi': tn['texto'], 'frase': T.get('frase') or '', 'e': L.inline(T.get('entrada')),
            's': secs, 'r': [L.inline(x) for x in T.get('repaso') or []]}


def main():
    k = clave()
    tem = {t['n']: t for t in json.load(open(os.path.join(LT, 'temario.json')))['temas']}; pag = json.load(open(os.path.join(TALLER, 'plan', 'libro.json')))['temas']
    ind = []; cam = 0; tot = 0; comp = '--comprueba' in sys.argv

    def saca(nombre, obj, k=k):
        nonlocal cam, tot
        A = AESGCM(k)
        x = json.dumps(obj, ensure_ascii=False, separators=(',', ':')).encode(); p = os.path.join(SAL, nombre)
        n = hmac.new(k, nombre.encode() + b'\0' + x, hashlib.sha256).digest()[:12]   # mismo texto, mismo archivo: no engorda el repositorio
        y = n + A.encrypt(n, x, None); tot += len(y)
        viejo = open(p, 'rb').read() if os.path.exists(p) else b''
        if comp:
            assert viejo == y and A.decrypt(viejo[:12], viejo[12:], None) == x, 'no coincide ' + nombre
        elif viejo != y: open(p, 'wb').write(y); cam += 1
        return hashlib.sha256(y).hexdigest()[:10]
    for n in range(1, 46):
        T = json.load(open(os.path.join(LT, 'temas_r', 'libro', f'tema_{n:02d}.json'))); t = tema(T, tem[n])
        v = saca(f't{n:02d}.bin', t)
        ind.append({'n': n, 't': t['t'], 'b': t['b'], 'v': v, 's': [[s['id'], s['t']] for s in t['s']]})
    saca('indice.bin', {'v': 1, 'temas': ind})
    pl = json.load(open(os.path.join(TALLER, 'plan', 'planning', 'planning.json')))
    saca('planning.bin', {'semanas': [{x: y for x, y in s.items() if x != 'az'} for s in pl['semanas']]})
    saca('hojas.bin', {'n': pl['pdf'], 'b': base64.b64encode(open(os.path.join(TALLER, 'plan', 'planning', pl['pdf']), 'rb').read()).decode()})
    saca('juegos.bin', json.load(open(os.path.join(TALLER, 'plan', 'juegos.json'))), hmac.new(k, b'juegos', hashlib.sha256).digest())
    print(('comprobados' if comp else 'cambiados %d de' % cam), '49 archivos ·', round(tot / 1048576, 1), 'MB ·', sum(len(t['s']) for t in ind), 'apartados')


if __name__ == '__main__': main()
