#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""privacidad_ej.py · que lo privado de Daniel no llegue a un archivo público (regla del 27-12-2026, CLAUDE.md «Lo nuevo de su cuerpo es privado»).

  python3 web/herramientas/privacidad_ej.py            mira datos/historial.json, datos/plan.json y web/datos/web.json desde el 28-12-2026
  python3 web/herramientas/privacidad_ej.py --subir    además, lo que se va a subir: líneas añadidas y mensajes de los commits que no están en origin/main

Lo que mira:
  1. fuerza (historial.dominadas): solo fecha, sesion, hecho, motivo y valoracion, sin kilos, placas, series, repeticiones ni reserva.
  2. composicion: ninguna entrada nueva, ni listas nuevas con fecha en historial.json.
  3. todas las entradas de historial.json menos la lista sueno (el CSV de sueño sigue yendo ahí): sin kilos, series de fuerza, reserva, medidas, molestias
     ni sueño, ni en un campo ni en el texto. En garmin el sueño sí vale: es un factor de la predisposición. De un test de base, sin resultado.
  4. plan y web.json: ningún kilo en los días, las semanas siguientes ni los textos con fecha.
  5. el centinela del registro privado no está en ningún archivo que git vea.
Sale con 1 si encuentra algo. `comprobar(plan, historial, web)` devuelve la lista de errores para el validador.
"""
import json, os, re, subprocess, sys
RAIZ = os.environ.get('PLAN_RAIZ', os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))))
PRIVADO = os.environ.get('PLAN_PRIVADO', '/Users/Shared/plan-cadiz-privado/daniel/registro.json')
DESDE = '2026-12-28'
FUERZA_OK = {'fecha', 'sesion', 'hecho', 'motivo', 'valoracion'}
TEST_OK = {'fecha', 'sesion', 'objetivo', 'hecho', 'motivo', 'valoracion'}
CIFRA = re.compile(r'\d+(?:[.,]\d+)?\s*(?:kg|k|kilos?|placas?|discos?|lb)\b|\b\d+\s*[×x]\s*\d+|\bplaca\s*\d|\d+\s*(?:rep\b|reps\b|repeticiones)|\d+\s*(?:en|de)\s+reserva|reserva\s*(?:de\s*)?\d|\bRIR\s*\d', re.I)
KILOS = re.compile(r'\d+(?:[.,]\d+)?\s*(?:kg|kilos?)\b', re.I)
MOLESTIA = re.compile(r'\b(?:dol(?:or|ores|ió|ía|ido)|molest\w+|cintillo|peroneos?|aquiles|fascit\w+|pinchaz\w+|lesi(?:ón|ones|onad\w+))\b|(?<!elevación de )(?<!elevaciones de )\btal(?:ón|ones)\b|\b(?:gemelos?|rodillas?|codos?|hombros?|isquios?)\b', re.I)
SERIES = re.compile(r'\b\d+\s*series\b|\bdejando\s+\d|\bquedaban?\s+\d', re.I)                                            # solo en fuerza
SERIEC = re.compile(r'\b\d+\s*(?:[×x]|series\s+de)\s*\d{1,2}(?:\s*[-–]\s*\d+)?\b(?!\s*(?:min|m\b|s\b|km|h\b|metros|segundos))', re.I)   # en carrera, «6 × 3 min» y «4 × 200 m» valen
RESERVA = re.compile(r'\bdejando\s+\d+\b(?!\s*(?:min|m\b|s\b|km|metros|segundos))|\d+\s*(?:en|de)\s+reserva|\breserva\s*(?:de\s*)?\d|\bRIR\s*\d', re.I)
MEDIDA = re.compile(r'\d+(?:[.,]\d+)?\s*(?:cm|centímetros)\b|\b(?:ombligo|cintura|abdomen|cadera|brazo|muslo)\D{0,15}\d|\bpes(?:o|a|é|aba|ado)\D{0,6}\d|%\s*(?:de\s+)?grasa|\bgrasa\D{0,6}\d', re.I)
SINTOMA = re.compile(r'\bs[ií]ntomas?\b|\bfiebre\b|\bresfria\w+|\bcatarro\b|\bgripe\b', re.I)
SUENO = re.compile(r'\bsueño\b|\bdorm\w+|\bduerm\w+|\bdurm\w+|\binsomnio\b|\bdesvel\w+|\bnoche\s+(?:de|con)\s+\d', re.I)
CAMPO = re.compile(r'(?:kg|kilos?|pes(?:o|os|oKg)|cargas?|cargas?Kg|lastre\w*|placas?|series|reps?|repeticiones|reserva|rir|rm|maximo|validas|medidas?|cintura|ombligo|abdomen\w*|cuello|cadera|pecho|brazo|muslo|'
                   r'grasa\w*|masa\w*|imc|molestias?|dolor\w*|talon|cintillo|codo|hombro|sintomas?)$', re.I)
CAMPOSUENO = re.compile(r'(?:sueno\w*|horasSueno|dormido)$', re.I)
LISTAS = {'carrera', 'dominadas', 'circuito', 'sueno', 'garmin', 'evolucionEstimacion', 'composicion'}
TESTBASE = re.compile(r'metros por pulsaci|\b\d[\d.]*\s*(?:m|metros)\b', re.I)


def textos(x, ruta=''):
    if isinstance(x, str):
        yield ruta, x
    elif isinstance(x, dict):
        for k, v in x.items():
            yield from textos(v, ruta + '.' + k)
    elif isinstance(x, list):
        for i, v in enumerate(x):
            yield from textos(v, '%s[%d]' % (ruta, i))


def campos(x, ruta=''):
    if isinstance(x, dict):
        for k, v in x.items():
            yield ruta + '.' + k, k
            yield from campos(v, ruta + '.' + k)
    elif isinstance(x, list):
        for i, v in enumerate(x):
            yield from campos(v, '%s[%d]' % (ruta, i))


def comprobar(plan, historial, web):
    e = []
    for nom, lista in historial.items():
        if nom not in LISTAS and any(isinstance(x, dict) and max(str(x.get('fecha') or ''), str(x.get('f') or '')) >= DESDE for x in (lista if isinstance(lista, list) else [])):
            e.append('historial.%s: lista nueva: lo que apunta Daniel va a la carpeta privada' % nom)
    for x in historial.get('dominadas') or []:
        if (x.get('fecha') or '') < DESDE:
            continue
        sobra = sorted(set(x) - FUERZA_OK)
        if sobra:
            e.append('historial.dominadas %s: campos que van a la carpeta privada: %s' % (x['fecha'], ', '.join(sobra)))
        for r, t in textos({k: v for k, v in x.items() if k in FUERZA_OK}):
            for rx, que in ((CIFRA, 'cifra de fuerza'), (SERIES, 'series o reserva'), (MEDIDA, 'medida'), (MOLESTIA, 'molestia'), (SINTOMA, 'síntomas'), (SUENO, 'sueño')):
                m = rx.search(t)
                if m:
                    e.append('historial.dominadas %s%s: %s («%s»)' % (x['fecha'], r, que, m.group(0)))
    for x in historial.get('composicion') or []:
        if (x.get('fecha') or '') >= DESDE:
            e.append('historial.composicion %s: el peso y las medidas nuevas son privados' % x['fecha'])
    for x in historial.get('carrera') or []:
        if (x.get('fecha') or '') < DESDE:
            continue
        test = re.match(r'test de base', x.get('sesion') or '', re.I)
        if test and set(x) - TEST_OK:
            e.append('historial.carrera %s: un test de base no lleva %s: el resultado es privado' % (x['fecha'], ', '.join(sorted(set(x) - TEST_OK))))
        for r, t in textos({k: v for k, v in x.items() if k != 'objetivo'}):
            m = TESTBASE.search(t) if test and r != '.sesion' else None
            if m:
                e.append('historial.carrera %s%s: resultado de un test («%s»)' % (x['fecha'], r, m.group(0)))
    for nom in ('carrera', 'circuito', 'garmin', 'evolucionEstimacion'):
        for x in historial.get(nom) or []:
            if (x.get('fecha') or '') < DESDE:
                continue
            for r, k in campos(x):
                if CAMPO.match(k) or (nom != 'garmin' and CAMPOSUENO.match(k)):
                    e.append('historial.%s %s%s: ese campo va a la carpeta privada' % (nom, x['fecha'], r))
            for r, t in textos({k: v for k, v in x.items() if k != 'objetivo'}):   # el objetivo es el texto del plan, que ya es público
                for rx in (KILOS, SERIEC, RESERVA, MEDIDA, MOLESTIA, SINTOMA) + (() if nom == 'garmin' else (SUENO,)):
                    m = rx.search(t)
                    if m:
                        e.append('historial.%s %s%s: dato privado («%s»)' % (nom, x['fecha'], r, m.group(0)))
                        break
    dias = [('plan.calendario', s) for s in plan.get('calendario') or []] + [('plan2027.semanasSiguientes', s) for s in (plan.get('plan2027') or {}).get('semanasSiguientes') or []]
    for nom, s in dias:
        for d in s.get('dias') or []:
            if (d.get('fecha') or '') >= DESDE:
                for r, t in textos(d):
                    m = KILOS.search(t)
                    if m:
                        e.append('%s %s%s: kilos escritos («%s»)' % (nom, d['fecha'], r, m.group(0)))
    for nom in ('avisos', 'decisiones', 'resueltos'):
        for i, x in enumerate((web or {}).get(nom) or []):
            if isinstance(x, dict) and max([v for v in x.values() if isinstance(v, str) and re.match(r'\d{4}-\d\d-\d\d$', v)] or ['']) >= DESDE:
                for r, t in textos(x):
                    m = KILOS.search(t)
                    if m:
                        e.append('web.json %s[%d]%s: kilos («%s»)' % (nom, i, r, m.group(0)))
    return e


def git(*a):
    return subprocess.run(['git', '-C', RAIZ] + list(a), stdout=subprocess.PIPE, stderr=subprocess.DEVNULL).stdout.decode('utf-8', 'replace')


def centinela():
    """el registro privado, entero o a trozos, en un archivo que git ve"""
    if not os.path.exists(PRIVADO):
        return []
    c = (json.load(open(PRIVADO, encoding='utf-8')) or {}).get('_centinela') or ''
    if len(c) < 20:
        return ['el registro privado no lleva centinela (_centinela de 20 letras o más)']
    vistos = git('grep', '-lF', '--untracked', c).split('\n')
    return ['el registro privado está en %s' % f for f in vistos if f]


def subida():
    e = []
    for h in git('log', 'origin/main..HEAD', '--format=%h%x09%s %b%x1e').split('\x1e'):
        m = CIFRA.search(h) if h.strip() else None
        if m:
            e.append('mensaje de commit con una cifra: «%s» en «%s»' % (m.group(0), h.strip()[:80]))
    nuevas = [l[1:] for l in git('diff', 'origin/main', '--unified=0', '--', 'datos', 'CLAUDE.md', 'web/datos', 'web/ejercicio').split('\n') if l.startswith('+') and not l.startswith('+++')]
    pesos = set()
    if os.path.exists(PRIVADO):
        for x in (json.load(open(PRIVADO, encoding='utf-8')).get('peso') or []):
            k = x.get('kg')
            if isinstance(k, float) and k % 1:
                pesos |= {('%g' % k), ('%g' % k).replace('.', ',')}
    for l in nuevas:
        for p in pesos:
            if re.search(r'(?<![\d.,])%s(?![\d])' % re.escape(p), l):
                e.append('un peso del registro privado aparece en lo que se sube: %s' % l.strip()[:80])
    return e


if __name__ == '__main__':
    leer = lambda *p: json.load(open(os.path.join(RAIZ, *p), encoding='utf-8'))
    err = comprobar(leer('datos', 'plan.json'), leer('datos', 'historial.json'), leer('web', 'datos', 'web.json')) + centinela()
    if '--subir' in sys.argv:
        err += subida()
    print('privacidad: ' + ('nada privado en los datos públicos' if not err else '%d problema(s)' % len(err)))
    for x in err:
        print('  x  ' + x)
    sys.exit(1 if err else 0)
