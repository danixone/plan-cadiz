#!/usr/bin/env python3
"""Prueba la web de Cristina con el motor de Safari de este Mac (el del iPhone) y el marco de QA web/qa/marco.html.
Sin ventanas y sin Chrome: Daniel no quiere pruebas en Chrome (28-12-2026).

  python3 web/cristina/herramientas/probar.py [--pagina web/cristina/out/pagina.html] [--ruta hoy] [--hoy 2026-10-12]
                                              [--ancho 390] [--alto 844] [--tema light] [--captura salida.png] [--abrir 1]
                                              [--extra clave=valor ...]

Imprime los errores de JavaScript (window.__errores), si hay desbordamiento horizontal y, con --captura,
guarda una captura PNG de la página, del ancho y el alto pedidos (al doble de píxeles).
"""
import argparse, os, sys, tempfile, urllib.parse

RAIZ = os.path.dirname(os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))))
sys.dont_write_bytecode = True
sys.path.insert(0, os.path.join(RAIZ, 'web', 'ejercicio', 'qa'))
import qa_safari


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--pagina', default='web/cristina/out/pagina.html')
    ap.add_argument('--ruta', default='hoy')
    ap.add_argument('--hoy', default='2026-10-12')
    ap.add_argument('--ancho', type=int, default=390)
    ap.add_argument('--alto', type=int, default=844)
    ap.add_argument('--tema', default='light')
    ap.add_argument('--captura')
    ap.add_argument('--abrir', help='abrir=1 abre todos los desplegables')
    ap.add_argument('--extra', nargs='*', default=[])
    a = ap.parse_args()
    pag = os.path.abspath(a.pagina)
    q = {'w': a.ancho, 'h': a.alto, 'ruta': a.ruta, 'tema': a.tema, 'hoy': a.hoy, 'pagina': '/_p/' + os.path.basename(pag)}
    if a.abrir:
        q['abrir'] = a.abrir
    for kv in a.extra:
        k, v = kv.split('=', 1)
        q[k] = v
    with tempfile.TemporaryDirectory() as T:
        os.symlink(os.path.join(RAIZ, 'web', 'qa'), T + '/qa'); os.mkdir(T + '/_p'); os.symlink(pag, T + '/_p/' + os.path.basename(pag))
        for k in ('img', 'temario'):                         # lo que la página pide aparte: de su carpeta o, si no está, de lo publicado
            b = next((x for x in (os.path.join(os.path.dirname(pag), k), os.path.join(RAIZ, 'docs', 'cristina', k)) if os.path.exists(x)), None)
            if b:
                os.symlink(b, T + '/_p/' + k)
        r = qa_safari.pasa([{'id': 'p', 'w': a.ancho, 'h': a.alto, 'ruta': 'qa/marco.html?' + urllib.parse.urlencode(q, quote_via=urllib.parse.quote),
                             'png': os.path.abspath(a.captura) if a.captura else ''}], T, 1)['p']
    if r.get('error'):
        print('SIN RESULTADO del marco:', r['error'])
        sys.exit(2)
    r = r.get('qa') or {}
    err = r.get('errores') or []
    print('errores JS (%d)%s' % (len(err), ':' if err else ''))
    for e in err:
        print('  x', e)
    sw, cw = r.get('scrollW'), r.get('clientW')
    print('ancho: scrollWidth %s · clientWidth %s%s' % (sw, cw, '  ← DESBORDA' if sw and cw and sw > cw + 1 else ''))
    if a.captura:
        print('captura:', a.captura)
    sys.exit(1 if err else 0)


if __name__ == '__main__':
    main()
