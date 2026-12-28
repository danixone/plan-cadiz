# -*- coding: utf-8 -*-
"""Prueba de derivar_ej.py contra los datos reales. Uso: python3 probar_derivar.py <plan.json> <web.json>
Aquí una forma desconocida SÍ es un error."""
import json, sys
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
# 4. protocolo de las rampas
ESPERA = {'2026-12-28': (5, 2, 5, True), '2026-12-30': (4, 4, 5, False), '2027-01-01': (5, 2, 5, True)}
for f, e in ESPERA.items():
    r = (x[f][0] or {}).get('rampa') or {}
    ok((r.get('max'), r.get('para'), r.get('dos'), r.get('uno')) == e, '%s: rampa %s' % (f, r))
for f in ('2027-01-20', '2027-01-22', '2027-01-25', '2027-02-08', '2027-02-10', '2027-02-12'):
    r = (x[f][0] or {}).get('rampa') or {}
    ok((r.get('max'), r.get('para')) == (3, 2), '%s: rampa corta %s' % (f, r))
# 5. una forma inventada no rompe: avisa
y, a = de.dia_ej({'fecha': '2027-05-01', 'tipo': 'carrera', 'sesion': 'Fartlek de 30 min', 'objetivo': ''}, plan)
ok(y is None and a, 'forma desconocida: aviso y sin ficha')
print('\nFALLOS: %d' % len(fallos))
sys.exit(1 if fallos else 0)
