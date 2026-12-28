#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""qa_ej.py · aceptación de la página de ejercicio de Daniel, en Chrome sin cabecera y sin red.

  python3 ejercicio/qa/qa_ej.py [--pagina out/index.html] [--casos r1_hoy.json …] [--anchos 320,390,1280] [--temas light,dark] [--capturas capturas/r1] [--paralelo 2]

Cada caso (ejercicio/qa/casos/*.json, SOLO datos inventados) dice fecha, ruta, pasos y lo que se espera. Mide toda la página:
errores de JS, desbordes, toques de menos de 44 px y letra de menos de 12 px. Sale con 1 si algo falla.
"""
import argparse, concurrent.futures, glob, html, json, os, re, subprocess, sys, urllib.parse
AQUI = os.path.dirname(os.path.abspath(__file__)); WEB = os.path.dirname(os.path.dirname(AQUI))
CHROME = os.environ.get('CHROME', '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome')
# Sin esa opción, Chrome se copia a sí mismo al arrancar; con varios a la vez alguna copia queda a medias y macOS saca «Google Chrome no puede abrirse»
BASE = [CHROME, '--headless=new', '--disable-features=MacAppCodeSignClone', '--disable-gpu', '--hide-scrollbars', '--allow-file-access-from-files', '--mute-audio', '--host-resolver-rules=MAP * ~NOTFOUND']


def url(pag, caso, w, h, tema):
    q = {'p': os.path.relpath(os.path.abspath(pag), AQUI), 'w': w, 'h': h, 'tema': tema, 'hoy': caso.get('hoy', '2026-12-28'), 'ruta': caso.get('ruta', 'hoy'),
         'c': json.dumps({k: caso[k] for k in ('antes', 'pasos', 've', 'lee', 'guarda', 'chico') if k in caso}, ensure_ascii=False)}
    if caso.get('hora'):
        q['hora'] = caso['hora']
    return 'file://' + os.path.join(AQUI, 'marco_ej.html') + '?' + urllib.parse.urlencode(q)


def lanzar(extra, u, w, h):
    if not os.environ.get('PLAN_CHROME'):
        sys.exit('Daniel no quiere pruebas en Chrome (28-12-2026). Con el motor de Safari: python3 web/ejercicio/qa/qa_safari.py')
    ms = '--virtual-time-budget=14000'
    try:
        return subprocess.run(BASE + [ms, '--window-size=%d,%d' % (max(500, w), h)] + extra + [u], stdout=subprocess.PIPE, stderr=subprocess.DEVNULL, timeout=90).stdout.decode('utf-8', 'replace')
    except subprocess.TimeoutExpired:
        return ''


def medir(pag, caso, w, h, tema):
    r = {}
    for _ in range(3):                              # con muchas a la vez, Chrome a veces no llega a cargar: se repite
        m = re.search(r'<pre id="res">(.*?)</pre>', lanzar(['--dump-dom'], url(pag, caso, w, h, tema), w, h), re.S)
        r = json.loads(html.unescape(m.group(1))) if m and m.group(1).strip() else {'error': 'sin resultado del marco'}
        if not r.get('error'):
            break
    return r


def mirar(caso, r, w):
    if r.get('error'):
        return [r['error']]
    f = ['JS: ' + e for e in r['errores']] + ['paso: ' + e for e in r['fallosPaso']]
    if r['scrollW'] > r['ancho'] + 1:
        f.append('desborda la página: %d > %d' % (r['scrollW'], r['ancho']))
    f += ['desborda: ' + x for x in r['desborda'][:5]] + ['toque: ' + x for x in r['toques'][:8]] + ['letra: ' + x for x in r['letra'][:5]]
    if str(w) in caso.get('cabe', {}):
        for s in caso['cabe'][str(w)]:
            v = r['ve'].get(s)
            if not v or not v['cabe']:
                f.append('no se ve sin bajar: %s %s' % (s, v))
    for s, esp in caso.get('espera', {}).items():
        got = r['lee'].get(s)
        if got != esp:
            f.append('%s: espera %r y sale %r' % (s, esp, got))
    for t in caso.get('dice', []):
        if t not in r['texto']:
            f.append('falta el texto: ' + t)
    if 'guardaSolo' in caso:
        mal = [k for k in r.get('guarda', {}) if not re.match(caso['guardaSolo'], k) and k not in caso.get('antes', {})]
        if mal:
            f.append('ha escrito claves que no debe: %s' % mal)
        for k, v in r.get('antes', {}).items():                # lo que se puso, con las «@…» ya hechas hora
            if r['guarda'].get(k) != v:
                f.append('ha cambiado %s' % k)
    return f


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--pagina', default=os.path.join(WEB, 'out', 'index.html')); ap.add_argument('--casos', nargs='*')
    ap.add_argument('--anchos', default='320,390,1280'); ap.add_argument('--temas', default='light,dark'); ap.add_argument('--capturas'); ap.add_argument('--ver', action='store_true')
    ap.add_argument('--paralelo', type=int, default=2)
    a = ap.parse_args()
    a.paralelo = max(1, min(a.paralelo, 3))         # el Mac tiene 8 GB
    b = subprocess.run(['pmset', '-g', 'batt'], stdout=subprocess.PIPE).stdout.decode(errors='replace') if sys.platform == 'darwin' else ''
    c = re.search(r'(\d+)%', b)
    if 'Battery Power' in b and c and int(c.group(1)) < 40:
        sys.exit('El Mac está sin enchufar y al %s %%: no lanzo las pruebas.' % c.group(1))
    mal = total = 0
    rutas = [os.path.join(AQUI, 'casos', c) for c in a.casos] if a.casos else sorted(glob.glob(os.path.join(AQUI, 'casos', '*.json')))
    todos = [(caso, w, 900 if w >= 900 else 844, tema) for ruta in rutas for caso in json.load(open(ruta, encoding='utf-8')) for w in [int(x) for x in a.anchos.split(',')] for tema in a.temas.split(',')]

    def uno(x):
        caso, w, h, tema = x
        r = medir(a.pagina, caso, w, h, tema)
        if a.capturas and w >= 390:
            os.makedirs(a.capturas, exist_ok=True)
            lanzar(['--screenshot=' + os.path.abspath(os.path.join(a.capturas, '%s_%d_%s.png' % (caso['id'], w, 'claro' if tema == 'light' else 'oscuro')))], url(a.pagina, caso, w, h, tema), w, h)
        return r
    with concurrent.futures.ThreadPoolExecutor(a.paralelo) as ex:
        for (caso, w, h, tema), r in zip(todos, ex.map(uno, todos)):
            f = mirar(caso, r, w); total += 1; mal += bool(f)
            print('%s %s · %d · %s%s' % ('FALLA' if f else 'PASA ', caso['id'], w, tema, ''.join('\n        ' + x for x in f)), flush=True)
            if a.ver and not r.get('error'):
                print('        ve:', json.dumps(r['ve'], ensure_ascii=False), '· alto', r['alto'], '· y', r['y'], '·', r['hash'])
    print('%d casos, %d con fallos' % (total, mal))
    sys.exit(1 if mal else 0)


if __name__ == '__main__':
    main()
