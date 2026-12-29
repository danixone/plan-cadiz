# -*- coding: utf-8 -*-
"""Prueba de derivar_ej.py contra los datos reales. Uso: python3 probar_derivar.py <plan.json> <web.json>
Aquí una forma desconocida SÍ es un error."""
import json, re, sys
import derivar_ej as de

plan = json.load(open(sys.argv[1], encoding='utf-8'))
web = json.load(open(sys.argv[2], encoding='utf-8'))
fallos = []


def ok(c, t):
    print(('  ok  ' if c else '  x   ') + t)
    if not c:
        fallos.append(t)


p27 = plan['plan2027']
desde = p27['desde']
sems = [s for s in plan['calendario'] if s['dias'][-1]['fecha'] >= desde] + p27['semanasSiguientes']
dias = [d for s in sems for d in s['dias'] if d['fecha'] >= desde]
car = [d for d in dias if d.get('tipo') in ('carrera', 'control')]
fue = [d for d in dias if d.get('sesionTipo')]
x = {d['fecha']: de.dia_ej(d, plan) for d in car + fue}
malos = [a for _, a in x.values() if a]
ok(not malos, '%d carreras y %d días de fuerza sin avisos%s' % (len(car), len(fue), (': ' + ' | '.join(malos)) if malos else ''))
# 1. los días escritos a mano en web.dias salen iguales
man = {f: e for f, e in web['dias'].items() if f >= desde and e.get('plantilla') == 'cr'}
for f, e in sorted(man.items()):
    d = x[f][0] or {}
    ok(d.get('pasos') == e['pasos'] and d.get('numeros') == e['numeros'], '%s: pasos y números iguales a los escritos a mano' % f)
# 2. minutos de trote por semana: los del plan (CLAUDE.md, «PLAN DESDE EL 28-12-2026»)
TROTE = [62, 70, 68, 52, 80, 81, 70, 88, 91, 98, 79, 108, 106, 122, 89]
sal = [sum((x[d['fecha']][0] or {}).get('trote', 0) for d in s['dias'] if d['fecha'] in x and not d.get('sesionTipo')) for s in sems]
ok(sal == TROTE, 'minutos de trote por semana: %s' % sal)
# 3. cada carrera con pasos: temporizadores enteros, techo y ningún paso vacío
for d in car:
    c = x[d['fecha']][0]
    if not c:
        continue
    for p in c['pasos']:
        if not p.get('t') or ('timer' in p and (not isinstance(p['timer'], int) or p['timer'] <= 0)):
            ok(False, '%s: paso mal formado %r' % (d['fecha'], p))
    if c['forma'] != 'acompanada' and not c['pasos']:
        ok(False, d['fecha'] + ': sin pasos')
# 3b. lo que decide si toca (literal) y los límites que cortan la sesión, dentro del paso
COND = {'2027-02-02': 'Las rectas, al final y solo si', '2027-02-16': 'Los 200 entran hoy solo si', '2027-02-23': 'Si los 200 aún no han entrado', '2027-03-02': 'Si los 200 aún no han entrado',
        '2027-03-16': 'Los bloques entran hoy solo si', '2027-03-23': 'Si los 200 aún no han entrado', '2027-03-30': 'Si los bloques aún no han entrado'}
COND.update({f: 'Con agujetas fuertes de la pierna: 15 min' for f in ('2026-12-31 2027-01-07 2027-01-14 2027-01-21 2027-01-28 2027-02-04 2027-02-11 2027-02-18 2027-02-25 2027-03-04 2027-03-11 2027-03-18 2027-03-25 '
             '2027-04-01 2027-04-08').split()}, **{'2027-01-23': 'Si las piernas siguen cargadas de la prueba'})
for d in car:
    c, e = x[d['fecha']][0] or {}, COND.get(d['fecha'])
    t = c.get('cond', '')
    ok(t.startswith(e) and all(p in d['objetivo'] for p in re.split(r'(?<=\.)\s+', t)), d['fecha'] + ': lleva su condición, literal') if e else t and ok(False, d['fecha'] + ': condición sin esperar: ' + t)
    for p in c.get('pasos', []):
        for a, b in ((r'^Recta \d', 'si baja de 20 s, es la última'), (r'^Rápido \d', 'si baja de 0:42 o notas el cintillo, es el último'), (r'^Bloque \d', 'no más rápido de 5:55 /km · si llega a 172, afloja hasta 165 · si pasa dos veces, es el último')):
            if re.search(a, p.get('d', '')) and b not in p['d']:
                ok(False, '%s: paso sin su límite: %s' % (d['fecha'], p['d']))
    B = [p['t'] for p in c.get('pasos', []) if re.match(r'Bloque de|Anda 2 min', p['t'])] if c.get('forma') == 'bloques' else None
    if B:
        ok(B[0][0] == 'B' and B[-1][0] == 'B' and len(B) == 5, d['fecha'] + ': se anda solo entre bloques')
# 4. protocolo de las rampas
ESPERA = {'2026-12-28': (5, 2, 5, True, False), '2026-12-30': (4, 4, None, True, True), '2027-01-01': (5, 2, None, True, True)}   # desde el 30-12, de escalón en escalón
for f, e in ESPERA.items():
    r = (x[f][0] or {}).get('rampa') or {}
    ok((r.get('max'), r.get('para'), r.get('dos'), r.get('uno'), r.get('diez')) == e, '%s: rampa %s' % (f, r))
for f in ('2027-01-20', '2027-01-22', '2027-01-25', '2027-02-08', '2027-02-10', '2027-02-12'):
    r = (x[f][0] or {}).get('rampa') or {}
    ok((r.get('max'), r.get('para')) == (3, 2), '%s: rampa corta %s' % (f, r))
ok({f for f in (d['fecha'] for d in fue) if (x[f][0] or {}).get('cond')} == {'2027-01-01', '2027-01-06', '2027-01-08', '2027-03-26'}, 'los avisos de fuerza: «Si el Arsenal cierra», en los tres festivos, y la prueba de torso B pendiente, el 8-1')
# 4b. la reserva: en cada día de fuerza, todos los ejercicios con peso que no van en rampa llevan la suya, y es una cifra del objetivo
G = plan['sesionesTipo']['gimnasio']
for d in fue:
    B, y = G[d['sesionTipo']]['bloques'], x[d['fecha']][0] or {}
    sin = [b['clave'] for b in B if de.id_ejercicio(b) not in de.CORE and de.id_ejercicio(b) not in de.SIN_CARGA and b['series'] != 'rampa' and b['clave'] not in y.get('deja', {})]
    raras = [k for k, v in y.get('deja', {}).items() if not re.search(r'dejando %d|con %d en reserva' % (v, v), d['objetivo'])]
    if sin or raras:
        ok(False, '%s: reserva sin leer en %s, sin respaldo en %s' % (d['fecha'], sin, raras))
ok(len(fue) == 44, 'reserva leída en los días de fuerza: %d' % len(fue))
DEJA = {'2027-01-04': dict.fromkeys('ABCDEF', 4), '2027-01-27': dict.fromkeys('ABCDEF', 3), '2027-01-29': dict(dict.fromkeys('ABCD', 3), **dict.fromkeys('EFG', 2)), '2027-02-12': dict(A=2, D=2, E=4, F=4, G=4), '2027-02-15': dict(dict.fromkeys('ABCD', 2), E=1, F=1)}
for f, e in DEJA.items():
    ok((x[f][0] or {}).get('deja') == e, '%s: reserva %s' % (f, (x[f][0] or {}).get('deja')))
ok({f: y[0]['series'] for f, y in x.items() if (y[0] or {}).get('series')} == {'2027-01-01': {'J': 1}}, 'la plancha lateral, una vez por lado, solo el 1-1')
NOTAS = {'2026-12-28': 'H', '2026-12-30': 'BIJ', '2027-01-01': 'B'}
ok({f: ''.join(sorted(y[0]['notas'])) for f, y in x.items() if (y[0] or {}).get('notas')} == NOTAS, 'lo que el día dice de un ejercicio en concreto, solo en %s' % ', '.join(sorted(NOTAS)))
# 5. una forma inventada no rompe: avisa
y, a = de.dia_ej({'fecha': '2027-05-01', 'tipo': 'carrera', 'sesion': 'Fartlek de 30 min', 'objetivo': ''}, plan)
ok(y is None and a, 'forma desconocida: aviso y sin ficha')
print('\nFALLOS: %d' % len(fallos))
sys.exit(1 if fallos else 0)
