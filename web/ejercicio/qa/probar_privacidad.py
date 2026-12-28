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
 {'sueno': [{'fecha': F, 'horas': '6h10'}]},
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
]
mal = 0
for i, h in enumerate(BUENOS):
    e = P.comprobar({}, h, {})
    if e: mal += 1; print('FALLA bueno', i, e)
for i, h in enumerate(MALOS):
    e = P.comprobar({}, h, {})
    if not e: mal += 1; print('FALLA malo sin detectar', i, json.dumps(h, ensure_ascii=False))
e = P.comprobar({'calendario': [{'dias': [{'fecha': F, 'objetivo': 'Jalón con 40 kg'}]}]}, {}, {})
if not e: mal += 1; print('FALLA: kilos en el calendario')
print('FALLOS:', mal)
sys.exit(1 if mal else 0)
