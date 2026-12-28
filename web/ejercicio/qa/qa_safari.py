#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""qa_safari.py · los mismos casos que qa_ej.py, con el motor de Safari de este Mac (WebKit, el del iPhone) en lugar de Chrome.

  python3 ejercicio/qa/qa_safari.py [--pagina out/index.html] [--casos r1_hoy.json …] [--solo id …] [--anchos 390] [--temas light] [--capturas carpeta] [--a 2] [-v]
  python3 ejercicio/qa/qa_safari.py --ruta plan --hoy 2026-12-28 [--alto 1600] --capturas carpeta      solo mirar una pantalla: sirve también para la de Cristina (--pagina cristina/out/pagina.html)
  python3 ejercicio/qa/qa_safari.py --pagina cristina/out/pagina.html --casos cristina/qa/figuras.json      los casos de la de Cristina

Va en tiempo real, no acelerado: un caso que cuente segundos exactos puede fallar por uno con el Mac cargado; se repite solo ese.
No prueba lo que solo tiene un teléfono de verdad: vibrar (en el iPhone la web no puede), el botón de silencio o la pantalla bloqueada.
Compila safari.swift la primera vez en la carpeta temporal y sirve la página en 127.0.0.1 mientras dura la prueba.
"""
import argparse, functools, glob, hashlib, http.server, json, os, shutil, subprocess, sys, tempfile, threading, urllib.parse
sys.dont_write_bytecode = True
AQUI = os.path.dirname(os.path.abspath(__file__)); WEB = os.path.dirname(os.path.dirname(AQUI)); sys.path.insert(0, AQUI)
import qa_ej


def motor():
    f = os.path.join(AQUI, 'safari.swift'); b = os.path.join(tempfile.gettempdir(), 'qa_safari_' + hashlib.sha256(open(f, 'rb').read()).hexdigest()[:12])
    if not os.path.exists(b):
        subprocess.run(['swiftc', '-O', f, '-o', b], check=True, stderr=subprocess.DEVNULL)
    return b


class Servidor(http.server.ThreadingHTTPServer):
    daemon_threads = True
    def handle_error(self, *a): pass


class Pide(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass


ATASCO = ('el motor de Safari no', 'la página no terminó de cargar')


def pasa(lista, carpeta, a='2'):
    """abre con el motor de Safari cada {id, w, h, ruta, png} de la lista, con «carpeta» servida en 127.0.0.1 mientras dura, y devuelve {id: lo que dejó el marco en «res»}.
    Cada proceso abre 24 como mucho; lo que se quede sin cargar porque el motor se atasca se repite con otro, hasta tres veces, y se dice"""
    srv = Servidor(('127.0.0.1', 0), functools.partial(Pide, directory=carpeta)); threading.Thread(target=srv.serve_forever, daemon=True).start()
    R, faltan = {}, list(lista)
    for vuelta in range(3):
        for i in range(0, len(faltan), 24):
            with tempfile.TemporaryDirectory() as T:
                json.dump([{'id': x['id'], 'w': x['w'], 'h': x['h'], 'png': x.get('png') or '', 'url': 'http://127.0.0.1:%d/%s' % (srv.server_address[1], x['ruta'])} for x in faltan[i:i + 24]], open(T + '/lista.json', 'w'))
                subprocess.run([motor(), T + '/lista.json', T + '/sale.json', str(a)], stderr=subprocess.DEVNULL)
                sale = json.load(open(T + '/sale.json')) if os.path.exists(T + '/sale.json') else {}
            for x in faltan[i:i + 24]:
                R[x['id']] = json.loads(sale.get(x['id']) or '{"error": "el motor de Safari no respondió"}')
        faltan = [x for x in faltan if str(R[x['id']].get('error') or '').startswith(ATASCO)]
        if not faltan:
            break
        print('el motor se atascó: %d sin cargar%s' % (len(faltan), '' if vuelta == 2 else ', se repiten'))
    srv.shutdown(); return R


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--pagina', default=os.path.join(WEB, 'out', 'index.html')); ap.add_argument('--casos', nargs='*'); ap.add_argument('--solo', nargs='*')
    ap.add_argument('--anchos', default='390'); ap.add_argument('--temas', default='light'); ap.add_argument('--capturas'); ap.add_argument('--a', default='2'); ap.add_argument('--ruta', nargs='*'); ap.add_argument('--hoy', default='2026-12-28'); ap.add_argument('--alto', type=int); ap.add_argument('-v', action='store_true')
    a = ap.parse_args(); mal = 0
    with tempfile.TemporaryDirectory() as T:
        shutil.copy(a.pagina, T + '/p.html')
        docs = os.path.join(os.path.dirname(WEB), 'docs', 'cristina' if os.sep + 'cristina' + os.sep in os.path.abspath(a.pagina) else '')   # cada página pide lo suyo a su carpeta
        for k in ('img', 'cristina', 'temario'):
            if os.path.exists(os.path.join(docs, k)):
                os.symlink(os.path.join(docs, k), os.path.join(T, k))
        m = open(os.path.join(AQUI, 'marco_ej.html'), encoding='utf-8').read()
        for x, y in (('}, 9000);', '}, 50000);'),   # va en tiempo real: más margen
                     ('W = f.contentWindow, D = W.document;', 'W = f.contentWindow, D = W.document; if (!W.PC || f._ya) return; f._ya = 1;')):   # WebKit avisa también de la página vacía
            assert m.count(x) == 1, x; m = m.replace(x, y)
        open(T + '/marco.html', 'w', encoding='utf-8').write(m)
        L, Q = [], {}
        listas = [[{'id': r.replace('/', '-'), 'hoy': a.hoy, 'ruta': r} for r in a.ruta]] if a.ruta else [json.load(open(ruta, encoding='utf-8')) for ruta in ([c if os.path.exists(c) else os.path.join(AQUI, 'casos', c) for c in a.casos] if a.casos else sorted(glob.glob(os.path.join(AQUI, 'casos', '*.json'))))]
        for lista in listas:
            for c in lista:
                if a.solo and c['id'] not in a.solo:
                    continue
                for w in map(int, a.anchos.split(',')):
                    for t in a.temas.split(','):
                        h = a.alto or (900 if w >= 900 else 844); i = '%s_%d_%s' % (c['id'], w, 'claro' if t == 'light' else 'oscuro'); i = i if i not in Q else '%s_%d' % (i, len(Q)); Q[i] = (c, w)   # dos archivos pueden repetir id
                        u = urllib.parse.urlparse(qa_ej.url(T + '/p.html', c, w, h, t)); q = dict(urllib.parse.parse_qsl(u.query), p='p.html')
                        L.append({'id': i, 'w': w, 'h': h, 'ruta': 'marco.html?' + urllib.parse.urlencode(q, quote_via=urllib.parse.quote),
                                  'png': os.path.join(os.path.abspath(a.capturas), i + '.png') if a.capturas else ''})
        if a.capturas:
            os.makedirs(a.capturas, exist_ok=True)
        R = pasa(L, T, a.a)
    for i, (c, w) in Q.items():
        f = qa_ej.mirar(c, R[i], w); mal += bool(f)
        if f or a.v:
            print('%s %s%s' % ('FALLA' if f else 'PASA ', i, ''.join('\n        ' + x for x in f)))
    print('%d casos en el motor de Safari, %d con fallos' % (len(Q), mal)); sys.exit(1 if mal else 0)


if __name__ == '__main__':
    main()
