#!/usr/bin/env python3
"""probar_privacidad.py · casos INVENTADOS: los buenos no dan nada y cada malo da al menos un error."""
import json, os, sys
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'web', 'herramientas')); sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'herramientas'))
import privacidad_ej as P
F = '2027-03-01'
BUENOS = [
 {'dominadas': [{'fecha': F, 'sesion': 'Torso A, prueba de cargas', 'hecho': True, 'valoracion': 'Hecha entera y con buena técnica.'}]},
 {'dominadas': [{'fecha': F, 'sesion': 'Pierna, descarga', 'hecho': False, 'motivo': 'El gimnasio estaba cerrado.'}]},
 {'dominadas': [{'fecha': '2026-10-13', 'sesion': 'lastre', 'lastreKg': 12, 'valoracion': '4 × 3 con 12 kg'}]},
 {'carrera': [{'fecha': F, 'sesion': 'Rodaje 20 min seguidos', 'objetivo': 'Al acabar, elevación de talón a una pierna.', 'valoracion': 'Techo respetado: 20 min a 141 de pulso.', 'resultado': {'fcMedia': 141}}]},
 {'carrera': [{'fecha': F, 'sesion': 'Rodaje 33 min seguidos', 'valoracion': 'Hechas las elevaciones de talón.'}]},
 {'carrera': [{'fecha': F, 'sesion': 'Test de base (T1): 10 min de trote por debajo de 140 + 20 min a 141-144', 'hecho': True, 'valoracion': 'Válido.'}]},
 {'sueno': [{'fecha': F, 'horas': '6h10', 'valoracion': 'Dormido 6h10.'}]},
 {'carrera': [{'fecha': F, 'sesion': 'Rectas y 200: 12 min suaves + 4 rectas + 4 × 200 m + 10 min suaves', 'valoracion': 'Los 4 × 200 en 48-50 s y 2 × 12 min por debajo del techo.', 'resultado': {'cargaSesion': 90, 'tiemposS': [48, 50]}}]},
 {'garmin': [{'fecha': F, 'valoracion': 'Predisposición media por el sueño.'}]},
]
MALOS = [
 {'dominadas': [{'fecha': F, 'sesion': 'Torso A', 'hecho': True, 'valoracion': 'Jalón 45 kg con buena técnica'}]},
 {'dominadas': [{'fecha': F, 'sesion': 'Torso A', 'hecho': True, 'valoracion': 'Remo 3 × 10'}]},
 {'dominadas': [{'fecha': F, 'sesion': 'Torso A', 'hecho': True, 'valoracion': 'Llegó a la placa 9'}]},
 {'dominadas': [{'fecha': F, 'sesion': 'Torso A', 'hecho': True, 'valoracion': 'Con 2 en reserva'}]},
 {'dominadas': [{'fecha': F, 'sesion': 'Torso B', 'hecho': True, 'maximo': 11}]},
 {'dominadas': [{'fecha': F, 'sesion': 'Torso B', 'hecho': True, 'valoracion': 'Bien, con una molestia en el codo'}]},
 {'composicion': [{'fecha': F, 'pesoKg': 70.0}]},
 {'carrera': [{'fecha': F, 'sesion': 'Rodaje 20 min', 'valoracion': 'Notó el cintillo al final'}]},
 {'carrera': [{'fecha': F, 'sesion': 'Rodaje 20 min', 'relato': 'dolor en el talón'}]},
 {'carrera': [{'fecha': F, 'sesion': 'Test de base (T1)', 'hecho': True, 'resultado': {'metros': 3400}}]},
 {'carrera': [{'fecha': F, 'sesion': 'Test de base (T1)', 'hecho': True, 'valoracion': '3.400 m en los 20 min'}]},
] + [{a: [{'fecha': F, 'sesion': s, 'hecho': True, 'valoracion': t}]} for a, s in (('dominadas', 'Torso A'), ('carrera', 'Rodaje 20 min seguidos'), ('circuito', 'Circuito')) for t in (
  'Con 40 kg', '3 series de 10', '3 × 10', 'Con 2 en reserva', 'RIR 2', 'Cintura 80 cm', 'El ombligo, 80 centímetros', 'Peso 70,5', 'Un 11 % de grasa', 'Con molestias', 'dolor en el talón', 'Síntomas por encima del cuello', 'Dormí 5 h', 'Con 5h10 de sueño', 'Tras una noche de 4 horas')
] + [{a: [{'fecha': F, 'sesion': 'Rodaje 20 min', 'hecho': True, 'resultado': {k: 7}}]} for a in ('dominadas', 'carrera', 'circuito') for k in ('kg', 'peso', 'pesos', 'series', 'reps', 'reserva', 'rir', 'medidas', 'cintura', 'molestias', 'talon', 'sueno', 'horasSueno')
] + [{'garmin': [{'fecha': F, 'pesoKg': 70}]}, {'pesos': [{'fecha': F, 'kg': 70}]}, {'registro': [{'f': F, 'kg': 70}]}, {'dominadas': [{'fecha': F, 'sesion': 'Torso A', 'hecho': True, 'valoracion': 'Todas dejando 2'}]}]
mal = 0
for i, h in enumerate(BUENOS):
    e = P.comprobar({}, h, {})
    if e: mal += 1; print('FALLA bueno', i, e)
for i, h in enumerate(MALOS):
    e = P.comprobar({}, h, {})
    if not e: mal += 1; print('FALLA malo sin detectar', i, json.dumps(h, ensure_ascii=False))
e = P.comprobar({'calendario': [{'dias': [{'fecha': F, 'objetivo': 'Jalón con 40 kg'}]}]}, {}, {})
if not e: mal += 1; print('FALLA: kilos en el calendario')
# registrar un día con el texto del plan tal cual no puede saltar
R = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', '..', 'datos', 'plan.json')
plan = json.load(open(R, encoding='utf-8')) if os.path.exists(R) else {}
for s in (plan.get('calendario') or []) + ((plan.get('plan2027') or {}).get('semanasSiguientes') or []):
    for d in s.get('dias') or []:
        if (d.get('fecha') or '') < P.DESDE or d.get('tipo') == 'descanso': continue
        a = 'dominadas' if d['tipo'] == 'fuerza' else 'carrera'; x = {'fecha': d['fecha'], 'sesion': d['sesion'], 'hecho': True}
        if a == 'carrera': x['objetivo'] = d.get('objetivo') or ''
        e = P.comprobar({}, {a: [x]}, {})
        if e: mal += 1; print('FALLA: el texto del plan salta', e)
print('FALLOS:', mal)
sys.exit(1 if mal else 0)
