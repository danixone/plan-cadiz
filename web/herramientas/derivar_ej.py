# -*- coding: utf-8 -*-
"""derivar_ej.py · lo que la página nueva de Daniel necesita y el plan solo trae en texto (rediseño, 28-12-2026).

Lee `sesion`, `objetivo` y la regla «carrera» de plan2027 y saca, por día:
  carrera → {forma, min, trote, techo, numeros, pasos, cond}
  fuerza  → {rampa: {max, para, dos, uno, diez}, deja: {clave: repeticiones en reserva}, series: {clave: n}, notas: {clave: frase}, cond}
Regla: una forma que no conoce no rompe nada. Devuelve None, `aplicar` deja un AVISO y la página enseña el texto del plan.
El error solo salta en ejercicio/qa/probar_derivar.py.
"""
import re

ANDA1 = 'A paso vivo. No cuenta como trote.'
ANDA2 = 'Para acabar.'
CORE = set('rodillas-silla pallof plancha-frontal crunch-inverso lenador crunch-declinado piernas-colgado crunch-maquina plancha-lateral'.split())
SIN_CARGA, CUELGA = {'talon-una-pierna'}, {'dominadas-lastradas', 'fondos'}
AISLADOS = {'curl-scott', 'triceps-cuerda', 'elevaciones-laterales', 'curl-inclinado', 'triceps-sobre-cabeza'}
# cómo nombra el objetivo de un día a cada ejercicio, para llevar a su panel lo que diga solo de él
NOMBRES = {'pallof': r'\bPallof\b', 'peso-muerto-rumano': r'\brumano\b', 'lenador': r'\bleñador\b', 'crunch-declinado': r'\bcrunch declinado\b', 'press-banca': r'\bpress de banca\b',
           'crunch-inverso': r'\bcrunch inverso\b', 'crunch-maquina': r'\bcrunch en máquina\b', 'jalon': r'\bjalón\b', 'press-militar': r'\bpress militar\b', 'press-pecho-maquina': r'\bpress de pecho\b',
           'remo-t': r'\bremo en T\b', 'remo-polea-baja': r'\bremo en polea\b', 'dominadas-lastradas': r'\b[Dd]ominadas\b', 'fondos': r'\b[Ff]ondos\b', 'plancha-lateral': r'\bplancha lateral\b'}
RECTA_S, RAPIDO_S = 22, 45      # centro de 21-23 s y de 0:44-0:46: solo para el total de minutos de trote


def _n(rx, txt):
    m = re.search(rx, txt or '')
    return tuple(int(x) if x and x.isdigit() else x for x in m.groups()) if m else None


def _regla(plan, rid):
    return next((r.get('texto', '') for r in ((plan.get('plan2027') or {}).get('reglas') or []) if r.get('id') == rid), '')


def _anda(min_, d):
    return {'t': 'Anda %d min' % min_, 'd': d, 'timer': min_ * 60}


def _bordes(obj, regla):
    """minutos andando antes y después: del día o, si no los dice, de la regla «carrera»"""
    m = _n(r'Antes y después, (\d+) min andando', obj) or _n(r'empieza y acaba con (\d+) min andando', regla)
    return m[0] if m else None


def _techo(txt):
    """(techo, primeros minutos, techo de esos minutos)"""
    m = _n(r'[Tt]echo (\d+); los (\d+) primeros min, (\d+)', txt) or _n(r'techo (\d+), con los (\d+) primeros min a (\d+)', txt)
    if m:
        return m
    m = re.search(r'techo (\d+) \((\d+) los (\d+) primeros min\)', txt or '')
    return (int(m.group(1)), int(m.group(3)), int(m.group(2))) if m else None


def _suave(min_, techo, resto=''):
    """un trozo seguido: dos pasos si los primeros minutos llevan otro techo"""
    if not techo:
        return [{'t': 'Trota %d min' % min_, 'd': ('Suave' + resto), 'timer': min_ * 60}]
    t, prim, t1 = techo
    if min_ <= prim:
        return [{'t': 'Trota %d min' % min_, 'd': 'Suave · techo %d%s' % (t1, resto), 'timer': min_ * 60}]
    return [{'t': 'Trota %d min' % prim, 'd': 'Suave · techo %d' % t1, 'timer': prim * 60},
            {'t': 'Sigue %d min' % (min_ - prim), 'd': 'Sin parar · techo %d%s' % (t, resto), 'timer': (min_ - prim) * 60}]


def _suaves(techo):
    """el techo de pulso cuando solo manda en los minutos suaves"""
    return [{'v': 'techo %d' % techo[0], 'l': 'en lo suave; los %d primeros min, %d' % (techo[1], techo[2])}] if techo else []


_COND = re.compile(r'solo si se cumpl|aún no han entrado|^Sin banda ese día|^Con agujetas fuertes|^Si las piernas siguen cargadas|^Si el Arsenal cierra|^Si la prueba de cargas de torso B|^El tercer 200, solo si')


def _cond(obj):
    """las frases del objetivo que dicen si hoy toca o qué se hace si no, literales; '' si no hay"""
    return ' '.join(f for f in re.split(r'(?<=\.)\s+', obj or '') if _COND.search(f))


def _limite(pat, obj, txt):
    """el límite que corta la sesión, dentro del paso: es lo que se mira corriendo"""
    m = re.search(pat, obj or '')
    return ' · ' + txt % m.groups() if m else ''


def _rectas(n, obj):
    m = re.search(r'Las rectas: (\d+) m en (\d+-\d+) s, con (\d+) s andando', obj or '')
    if not m:
        return None
    m_, s, a = m.group(1), m.group(2), int(m.group(3))
    lim = _limite(r'una recta por debajo de (\d+) s es la última', obj, 'si baja de %s s, es la última')
    out = []
    for i in range(1, n + 1):
        out.append({'t': 'Recta de %s m' % m_, 'd': 'Recta %d de %d · %s s' % (i, n, s) + lim})
        if i < n:
            out.append({'t': 'Anda %d s' % a, 'timer': a})
    return out, s


def _rapidos(n, extra, obj):
    m = re.search(r'Los 200: en (\d:\d\d-\d:\d\d), pasando el 100 en (\d:\d\d-\d:\d\d); entre uno y otro, (\d+) min andando como mínimo y no sales hasta bajar de (\d+)', obj or '')
    if not m:
        return None
    t, t1, a, fc = m.group(1), m.group(2), int(m.group(3)), m.group(4)
    lim = _limite(r'un 200 por debajo de (\d:\d\d) es el último', obj, 'si baja de %s' + (' o notas el cintillo' if 'si en uno notas el cintillo, también' in obj else '') + ', es el último')
    out = [{'t': 'Anda %d min' % a, 'd': 'Como mínimo: no salgas hasta bajar de %s' % fc, 'timer': a * 60}]
    total = extra or n
    for i in range(1, total + 1):
        out.append({'t': '200 m', 'd': '%s %d de %d · %s, el 100 en %s' % ('Rápido', i, total, t, t1) + lim + (' · solo si cabe' if i > n else '')})
        if i < total:
            out.append({'t': 'Anda %d min' % a, 'd': 'Como mínimo: no salgas hasta bajar de %s' % fc, 'timer': a * 60})
    return out, t


def _talon(obj):
    m = re.search(r'Después, en un escalón: elevación de talón a una pierna, ([^.]+)\.', obj or '')
    return [{'t': 'Elevación de talón a una pierna', 'd': 'En un escalón: %s.' % m.group(1)}] if m else []


def carrera(dia, plan):
    """la ficha de una carrera o None si no conoce la forma"""
    s, obj, regla = (dia.get('sesion') or '').strip(), dia.get('objetivo') or '', _regla(plan, 'carrera')
    pista = (dia.get('lugar') or '').startswith('Pista')
    giro = pista and 'cambia de sentido a mitad' in regla
    borde, techo_r = _bordes(obj, regla), _techo(regla)
    ini = [_anda(borde, ANDA1)] if borde else []
    fin = [_anda(borde, ANDA2)] if borde else []
    out = None

    m = _n(r'^Trote con pausas: (\d+) min: (\d+) andando \+ (\d+) × \((\d+) trote \+ (\d+) andando\) \+ (\d+) andando$', s)
    if m:
        _, a, n, t, p, z = m
        tc = _techo(obj) or techo_r
        media = n // 2 + 1 if 'Cambia de sentido a mitad' in obj else None
        pasos = [_anda(a, ANDA1)]
        for i in range(1, n + 1):
            d = 'Tramo %d de %d' % (i, n)
            if i == 1 and tc:
                d += ' · techo %d; los %d primeros min, %d' % tc
            if i == media:
                d += ' · cambia de sentido'
            pasos += [{'t': 'Trota %d min' % t, 'd': d, 'timer': t * 60}, {'t': 'Anda %d min' % p, 'timer': p * 60}]
        pasos += [_anda(z, ANDA2)]
        num = [{'v': '%d × %d min' % (n, t), 'l': 'de trote'}, {'v': '%d min' % p, 'l': 'andando entre tramos'}]
        if tc:
            num.append({'v': 'techo %d' % tc[0], 'l': 'los %d primeros min, %d' % (tc[1], tc[2])})
        out = {'forma': 'pausas', 'trote': n * t, 'techo': tc[0] if tc else None, 'numeros': num, 'pasos': pasos}

    m = None if out else _n(r'^Trote suave (\d+) min seguidos(?:, techo (\d+))?$', s)
    if m:
        t, tc = m
        tc = tc or (techo_r[0] if techo_r else None)
        out = {'forma': 'suave', 'trote': t, 'techo': tc,
               'numeros': [{'v': '%d min' % t, 'l': 'de trote seguido'}] + ([{'v': 'techo %d' % tc, 'l': 'todo el rato'}] if tc else []),
               'pasos': ini + [{'t': 'Trota %d min' % t, 'd': 'Sin parar' + (' · techo %d todo el rato' % tc if tc else ''), 'timer': t * 60}] + fin}

    m = None if out else _n(r'^Rodaje (\d+) min seguidos(?:, corto)?(?: \+ (\d+) rectas)?$', s)
    if m:
        t, r = m
        rec = _rectas(r, obj) if r else ([], None)
        if rec is not None:
            num = [{'v': '%d min' % t, 'l': 'de trote seguido'}]
            if techo_r:
                num.append({'v': 'techo %d' % techo_r[0], 'l': 'los %d primeros min, %d' % (techo_r[1], techo_r[2])})
            if r:
                num.append({'v': '%d rectas' % r, 'l': '100 m en %s s' % rec[1]})
            out = {'forma': 'rodaje', 'trote': t + (r or 0) * RECTA_S // 60, 'techo': techo_r[0] if techo_r else None, 'numeros': num,
                   'pasos': ini + _suave(t, techo_r, ' · cambia de sentido a mitad' if giro else '') + rec[0] + fin}

    m = None if out else _n(r'^Test de base \((T\d)\): (\d+) min de trote por debajo de (\d+) \+ (\d+) min a (\d+)-(\d+)(?: \+ (\d+) rectas)?$', s)
    if m:
        nom, a, bajo, b, p1, p2, r = m
        ex = _n(r'(\d+) min andando, \d+ min de trote por debajo', obj)
        borde_t = ex[0] if ex else borde
        rec = _rectas(r, obj) if r else ([], None)
        if rec is not None:
            out = {'forma': 'test', 'test': nom, 'trote': a + b + (r or 0) * RECTA_S // 60, 'techo': p2,
                   'numeros': [{'v': '%d min' % b, 'l': 'a %d-%d de pulso' % (p1, p2)}, {'v': '%d min' % a, 'l': 'antes, por debajo de %d' % bajo}] +
                              ([{'v': '%d rectas' % r, 'l': '100 m en %s s' % rec[1]}] if r else []),
                   'pasos': ([_anda(borde_t, ANDA1)] if borde_t else []) +
                            [{'t': 'Trota %d min' % a, 'd': 'Por debajo de %d' % bajo, 'timer': a * 60},
                             {'t': 'Test: %d min' % (b // 2), 'd': 'Pulso %d-%d · al acabar, mira los metros' % (p1, p2), 'timer': b * 30},
                             {'t': 'Test: otros %d min' % (b - b // 2), 'd': 'Pulso %d-%d · sin parar' % (p1, p2), 'timer': b * 60 - b * 30}] +
                            rec[0] + ([_anda(borde_t, ANDA2)] if borde_t else [])}

    m = None if out else _n(r'^Rectas y 200: (\d+) min suaves \+ (\d+) rectas \+ (\d+) × 200 m(?: \((\d+) si cabe\))? \+ (\d+) min suaves$', s)
    if m:
        a, r, n, ex, z = m
        tc = _techo(obj) or techo_r
        rec, rap = _rectas(r, obj), _rapidos(n, ex, obj)
        if rec and rap:
            out = {'forma': 'rapidos', 'trote': a + z + (r * RECTA_S + n * RAPIDO_S) // 60, 'techo': tc[0] if tc else None,
                   'numeros': [{'v': '%d min' % (a + z), 'l': 'suaves en total'}, {'v': '%d rectas' % r, 'l': '100 m en %s s' % rec[1]},
                               {'v': '%d × 200 m' % n, 'l': 'en ' + rap[1]}] + _suaves(tc),
                   'pasos': ini + _suave(a, tc) + rec[0] + rap[0] + [{'t': 'Trota %d min' % z, 'd': 'Muy suave', 'timer': z * 60}] + fin}

    m = None if out else _n(r'^Bloques a (\d+)-(\d+): (\d+) min suaves \+ (\d+) rectas \+ (\d+) × (\d+) min, con (\d+) min andando entre bloques, \+ (\d+) min suaves$', s)
    if m:
        p1, p2, a, r, n, t, p, z = m
        rec = _rectas(r, obj)
        if rec:
            blo, lim = [], _limite(r'nunca más rápido de (\d:\d\d) /km', obj, 'no más rápido de %s /km') + _limite(r'Si el pulso llega a (\d+), aflojas hasta (\d+)', obj, 'si llega a %s, afloja hasta %s') + \
                _limite(r'si pasa (dos veces) en un bloque, ese es el último', obj, 'si pasa %s, es el último')
            for i in range(1, n + 1):
                blo.append({'t': 'Bloque de %d min' % t, 'd': 'Bloque %d de %d · pulso %d-%d' % (i, n, p1, p2) + lim, 'timer': t * 60})
                if i < n:
                    blo.append({'t': 'Anda %d min' % p, 'timer': p * 60})
            out = {'forma': 'bloques', 'trote': a + n * t + z + r * RECTA_S // 60, 'techo': techo_r[0] if techo_r else None,
                   'numeros': [{'v': '%d × %d min' % (n, t), 'l': 'pulso %d-%d' % (p1, p2)}, {'v': '%d min' % p, 'l': 'andando entre bloques'},
                               {'v': '%d rectas' % r, 'l': '100 m en %s s' % rec[1]}] + _suaves(techo_r),
                   'pasos': ini + _suave(a, techo_r) + rec[0] + blo + [{'t': 'Trota %d min' % z, 'd': 'Muy suave', 'timer': z * 60}] + fin}

    m = None if out else re.match(r'^Trote suave (\d+) min con Cristina: (.+)$', s)
    if m:
        tc = _n(r'Lo suave, con techo (\d+)', obj)
        su = re.search(r'su primer 200 marcándole el paso \((\d:\d\d,\d), con (\d:\d\d,\d) a los 100 m', obj)
        out = {'forma': 'acompanada', 'trote': int(m.group(1)), 'techo': tc[0] if tc else None, 'pasos': [],
               'numeros': [{'v': m.group(1) + ' min', 'l': 'de trote, con Cristina'}] +
                          ([{'v': su.group(1), 'l': 'su primer 200'}, {'v': su.group(2), 'l': 'a los 100 m'}] if su else []) +
                          ([{'v': 'techo %d' % tc[0], 'l': 'en lo suave'}] if tc else [])}

    if not out:
        return None
    if out['pasos']:
        out['pasos'] += _talon(obj)
    if _cond(obj):
        out['cond'] = _cond(obj)
    out['min'] = sum(p.get('timer', 0) for p in out['pasos']) // 60 or None
    return out


def rampa(dia, bloques):
    """protocolo de la prueba de cargas de ese día, o None si no hay rampas o el texto no lo dice entero"""
    if not any(b.get('series') == 'rampa' for b in bloques):
        return None
    t = dia.get('objetivo') or ''
    mx = _n(r'(\d+) series como mucho', t)
    pa = _n(r'te dej[ea] (\d+) o menos', t) or _n(r'que deje (\d+) en reserva', t)
    if not mx or not pa:
        return None
    return {'max': mx[0], 'para': pa[0], 'dos': 5 if re.search(r'Con 5 o más (?:repeticiones )?en reserva subes dos escalones', t) else None,
            'uno': bool(re.search(r'con 3 o 4, uno|subes un escalón', t)), 'diez': 'Con barra o discos, si te sobran 10 o más, dos' in t}


def id_ejercicio(b):
    return b.get('ej')


def reserva(dia, bloques):
    """cuántas repeticiones se dejan en reserva en cada ejercicio, por clave. Solo lo que el objetivo de ese día dice con una de sus formas; el core no lleva"""
    t, out = dia.get('objetivo') or '', {}
    todo = _n(r'^\d+ series de cada ejercicio, dejando (\d) repeticiones en reserva', t) or _n(r'El resto, \d+ series con (\d) en reserva', t)
    pierna = _n(r'; todo dejando (\d) en reserva', t)
    dos = _n(r'dejando (\d) en reserva; (?:laterales, )?curl y tríceps, de \d+-\d+ dejando (\d)', t)
    cuelga = _n(r'Dominadas y fondos: [^.;]*dejando (\d)', t)
    for b in bloques:
        i, n = id_ejercicio(b), None
        if i in CORE or b.get('series') == 'rampa':
            continue
        if i in CUELGA and cuelga:
            n = cuelga[0]
        elif todo:
            n = todo[0]
        elif pierna and i not in SIN_CARGA:
            n = pierna[0]
        elif dos and i not in CUELGA:
            n = dos[1] if i in AISLADOS else dos[0]
        if n is not None:
            out[b.get('clave')] = n
    return out


def series_dia(dia, bloques):
    """las series que el objetivo de ese día cambia sobre la plantilla: «la plancha lateral, una vez por lado»"""
    t = (dia.get('objetivo') or '').lower()
    return {b.get('clave'): 1 for b in bloques if b.get('ejercicio') and b['ejercicio'].lower() + ', una vez por lado' in t}


def notas(dia, bloques):
    """lo que el objetivo de ese día dice de UN ejercicio («El rumano empieza con la barra sola»), por clave. Fuera lo que la página ya enseña de otra forma: repeticiones, reserva, series y rampas cortas"""
    out = {}
    for f in re.split(r'(?<=\.)\s+', dia.get('objetivo') or ''):
        tr = []
        for x in re.split(r';\s+', re.sub(r'^Abdomen: ', '', f).rstrip('.')):
            if tr and x.startswith('si '):
                tr[-1] += '; ' + x
            else:
                tr.append(x)
        for x in tr:
            b = [b for b in bloques if id_ejercicio(b) in NOMBRES and re.search(NOMBRES[id_ejercicio(b)], x)]
            if len(b) == 1 and not re.search(r'Rampa corta|dejando|\bde \d+-\d+|una vez por lado', x):
                out[b[0].get('clave')] = x[0].upper() + x[1:] + '.'
    return out


def dia_ej(dia, plan):
    """(ficha derivada, aviso)"""
    f = dia.get('fecha')
    if dia.get('sesionTipo'):
        pl = ((plan.get('sesionesTipo') or {}).get('gimnasio') or {}).get(dia['sesionTipo'])
        if not pl:
            return None, '%s: sesionesTipo.gimnasio no tiene «%s»' % (f, dia['sesionTipo'])
        sin = [b.get('ejercicio') for b in pl.get('bloques') or [] if not id_ejercicio(b)]
        r = rampa(dia, pl.get('bloques') or [])
        av = None
        if sin:
            av = '%s: ejercicios sin id: %s' % (f, ', '.join(sin))
        elif r is None and any(b.get('series') == 'rampa' for b in pl.get('bloques') or []):
            av = '%s: hay rampas y el objetivo no dice el máximo de series o cuándo parar: la página no sugiere nada' % f
        out = {'rampa': r} if r else {}
        for k, v in (('deja', reserva(dia, pl.get('bloques') or [])), ('series', series_dia(dia, pl.get('bloques') or [])), ('notas', notas(dia, pl.get('bloques') or [])), ('cond', _cond(dia.get('objetivo') or ''))):
            if v:
                out[k] = v
        return out, av
    if dia.get('tipo') in ('carrera', 'control'):
        c = carrera(dia, plan)
        return c, (None if c else '%s: forma de carrera desconocida, la página enseña el texto: «%s»' % (f, dia.get('sesion')))
    return None, None


def aplicar(datos, plan, web, errores, avisos):
    p27 = plan.get('plan2027') or {}
    desde = p27.get('desde')
    if not desde:
        errores.append('plan.plan2027.desde: falta la fecha de inicio del plan nuevo')
        return
    ej = {'desde': desde, 'dias': {}}
    for sem in (plan.get('calendario') or []) + (p27.get('semanasSiguientes') or []):
        for d in sem.get('dias') or []:
            if (d.get('fecha') or '') < desde:
                continue
            x, av = dia_ej(d, plan)
            if x:
                ej['dias'][d['fecha']] = x
            if av:
                avisos.append('derivar_ej: ' + av)
    datos['derivados']['ej'] = ej
