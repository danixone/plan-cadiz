/* 70_estudio.js · pestaña «Estudio» de la web de Cristina. La lleva la sesión del estudio (web/cristina/doc/integracion-estudio.md, §5).
   · El plan sale de PC.D.estudio (datos/cristina/estudio.json), que genera el pipeline de la oposición y es PÚBLICO:
     solo temas, tareas y minutos. Nada de horas, trabajo, sueño, salud ni lugares.
   · Lo que marca Cristina se guarda solo en este móvil (PC.store «estudio-AAAA-MM-DD» → índices de tareas hechas).
     «Escribe a Claude» da el mensaje de cada día, listo para copiar para pegarlo en el chat del estudio (antes, el parte diario).
   · «Mis notas» (PC.store «estudio-notas») tampoco sale del móvil: la página es pública.
   · El plan guarda todo el pasado desde el 16-11-2026: E.dias no se recorta nunca (construir.py se para si falta algún día).
   · Fechas con PC.hoyIso() (respeta ?hoy=). Clases e ids con prefijo «es-». */
(function () {
  'use strict';
  var PC = window.PC;
  if (!PC || !PC.D || !PC.D.estudio || !PC.vista) return;
  var E = PC.D.estudio, esc = PC.esc, LETRA = ['L', 'M', 'X', 'J', 'V', 'S', 'D'];
  var NIV = { f: 'bajo', m: 'medio', a: 'avanzado' }, FASE = { '1': '1.ª vuelta', '2': '2.ª vuelta', f: 'Simulacros' };
  var UI = { sel: null };
  var DIAS = Object.keys(E.dias || {}).sort(), PRIMERO = DIAS[0] || E.desde, ULTIMO = E.hasta;

  function delos(v) { return (v.length > 1 ? 'de los temas ' : 'del tema ') + v.join(', ').replace(/, (\d+)$/, ' y $1'); }
  /* color de cada tarea: li libro, vi vídeo, de repaso y Desafío, te test de la página, cl lo que da Claude, ps psicotécnicos */
  function clase(t) {
    var c = t[0].replace('+', '');
    if (c === 'T') return t[4] === 'M' ? 'cl' : t[4] === 'D' ? 'de' : 'te';
    if (c === 'Q') return t[6] === 'M' ? 'cl' : 'de';
    if (c === 'o' && t[4]) return t[4];   /* «o»: tarea suelta [título, detalle, minutos, color, reloj, mensaje] */
    return { b: 'li', V: 'li', l: 'li', e: 'li', w: 'vi', c: 'vi', q: 'de', k: 'de', r: 'de', A: 'de', t: 'te', L: 'cl', M: 'cl', s: 'cl', E: 'cl', C: 'cl', p: 'ps' }[c] || 'ps';
  }
  function emo(t) {
    var c = t[0].replace('+', ''), k = clase(t);
    return c === 'k' || c === 'A' ? '🛟' : c === 's' ? '⏱️' : c === 'h' ? '✔' : c === 'L' || c === 'E' ? '📬' : c === 'C' ? '🔍' : { li: '📖', vi: '🎬', de: '⚡', te: '📝', cl: '📄', ps: '🧩' }[k];
  }
  /* reloj de cada tarea: en los tests, el tiempo de examen (medio minuto por pregunta) */
  function reloj(t) {
    var c = t[0].replace('+', ''), z = desafio(t);
    if (c === 'T') return t[4] ? (t[4] === 2 ? 25 : 15) : 25;
    if (c === 'M' || (c === 'Q' && t[6] === 'M')) return 15;
    if (c === 's') return Math.round(t[1] / 2);
    if (c === 'L' || c === 'E') return fichas(t)[0].indexOf('20') === 0 ? 10 : 15;
    return c === 'o' ? t[5] || 0 : c === 'h' ? 0 : z && c === 'k' ? 15 : desc(t)[2] || 0;
  }
  function resul(f, i) { var v = PC.store.get('estudio-des-' + f, null); v = v && typeof v === 'object' ? v[i] : null; return Array.isArray(v) ? v : []; }
  function campus(t) { return (t[0].replace('+', '') === 'T' && t[4] !== 'M') || t[0] === 't' || !!desafio(t); }
  /* tema del libro al que lleva la tarea: [tema, apartados] */
  function libro(t) { var c = t[0].replace('+', ''); return c === 'b' ? [t[1], t[5]] : (c === 'V' || c === 'w') && t[1] ? [t[1], ''] : c === 'q' && t[3] ? [t[3], ''] : null; }
  function pieTarea(t, f, i, z) {
    if (f < E.desde) return '';
    var m = reloj(t), v = resul(f, i), N = ['Bien', 'Mal', 'Blanco'], ps = t[0].replace('+', '') === 'p' && t[2] !== 'v', pg = ps && PC.psico.del(f), l = libro(t);
    return (z ? '<p class="es-res-t">Al acabar el Desafío, apunta:</p><div class="es-res" role="group" aria-label="Resultado del Desafío">' + N.map(function (n, k) { return '<label>' + n + '<input type="number" inputmode="numeric" min="0" max="' + z[1] + '" data-res="' + i + '" data-k="' + k + '" value="' + (v[k] == null ? '' : v[k]) + '" placeholder="–"></label>'; }).join('') + '</div>' : '') +
      '<div class="es-ex">' + (l ? '<button type="button" class="es-ini ll" data-es="leer" data-i="' + i + '">📖 ' + (l[1] ? 'Leer ' + esc(l[1]) : 'Abrir el tema ' + l[0]) + '</button>' : '') +
      (campus(t) ? '<a class="es-ini ll" href="' + (z ? PC.campus.des : PC.campus.url) + '" target="_blank" rel="noopener noreferrer">' + (z ? '🥊 Ir a Desafíos' : '🎓 Ir al campus') + '</a>' : '') +
      (ps ? '<button type="button" class="es-ini ll" data-es="calc">🧮 ' + (pg ? 'Nota: ' + PC.psico.nota(pg) : 'Calcular mi nota') + '</button>' : '') +
      (m ? '<button type="button" class="es-ini" data-es="ini" data-i="' + i + '">▶ Reloj de ' + m + ' min</button>' : '') +
      (msjTarea(t, f) ? '<button type="button" class="es-ini" data-es="sub" data-k="claude">💬 Mensaje</button>' : '') + '</div>';
  }
  /* cuenta atrás: se guarda la hora de final, así sigue aunque se cierre la página */
  function crono() { var c = PC.store.get('estudio-crono', null); return c && typeof c === 'object' && c.min && (c.i < 0 || tareas(c.f)[c.i]) && (c.pausa != null || Date.now() - c.fin < 12 * 3600000) ? c : null; }
  function mmss(x) { x = Math.max(0, Math.ceil(x / 1000)); return Math.floor(x / 60) + ':' + ('0' + x % 60).slice(-2); }
  function pintarCrono() {
    var h = document.getElementById('es-cron'), c = crono(); if (!h) return;
    h.hidden = !c; clearTimeout(UI.tic); if (!c) return;
    var q = c.pausa != null ? c.pausa : c.fin - Date.now(), fin = q <= 0;
    h.className = 'es-cron' + (fin ? ' fin' : '');
    var est = (fin ? 'fin' : c.pausa != null ? 'pausa' : 'va') + c.f + c.i + c.tit + c.min;
    if (h.getAttribute('data-est') !== est) {
      h.setAttribute('data-est', est);
      h.innerHTML = '<div><b class="num"></b><small>' + esc(c.tit) + '</small></div>' + (fin ? (c.res ? '<button type="button" data-es="rhecho">🌱 ¡Lo hice!</button>' : c.i < 0 ? '' : '<button type="button" data-es="checho">✔ Marcar hecha</button>') : '<button type="button" data-es="cpausa">' + (c.pausa != null ? '▶ Seguir' : 'Pausa') + '</button>') + '<button type="button" data-es="cquita" aria-label="Quitar el reloj">✕</button>';
      if (fin && !c.aviso) { c.aviso = 1; PC.store.set('estudio-crono', c); PC.vibrar([200, 100, 200]); PC.toast('¡Tiempo!'); }
    }
    h.querySelector('b').textContent = fin ? '¡Tiempo!' : mmss(q);
    if (!fin && c.pausa == null) UI.tic = setTimeout(pintarCrono, 500);
  }
  /* lleva a una tarea (o al día) y la hace destacar un momento */
  function ira(root, i) {
    var x = i != null && root.querySelector('.es-t[data-i="' + i + '"]'); x = x ? x.closest('li') : root.querySelector('#es-dia'); if (!x) return;
    x.scrollIntoView({ block: i != null ? 'center' : 'start', behavior: PC.reduceMotion() ? 'auto' : 'smooth' });
    x.classList.add('es-foco'); setTimeout(function () { x.classList.remove('es-foco'); }, 1600);
  }
  /* reloj suelto, sin tarea: el de los psicotécnicos y el rescate de 5 minutos */
  function libre(m, tit, res) { PC.store.set('estudio-crono', { f: PC.hoyIso(), i: -1, min: m, tit: tit, res: res ? 1 : 0, fin: Date.now() + m * 60000, pausa: null }); pintarCrono(); PC.toast('Reloj en marcha: ' + m + ' min'); }
  function empieza(f, i) {
    var ya = crono();
    if (ya && ya.f === f && ya.i === i && (ya.pausa != null || ya.fin > Date.now())) {
      if (ya.pausa != null) { ya.fin = Date.now() + ya.pausa; ya.pausa = null; PC.store.set('estudio-crono', ya); pintarCrono(); }
      PC.toast('El reloj de esta tarea sigue en marcha'); return;
    }
    var t = tareas(f)[i], m = t && reloj(t); if (!m) return;
    PC.store.set('estudio-crono', { f: f, i: i, min: m, tit: corto(desc(t)[0]), fin: Date.now() + m * 60000, pausa: null }); pintarCrono(); PC.toast('Reloj en marcha: ' + m + ' min');
  }
  function corto(x) { return x.replace(/( parte \d+) de \d+: apartados? .*$/, '$1').replace(/, (50|30|20) preguntas$/, ''); }
  function fichas(t) {
    var c = t[0].replace('+', '');
    if (c === 'b') return [(/[ay]/.test(t[5]) ? 'apartados ' : 'apartado ') + t[5], 'página ' + t[6]];
    if (c === 'T' && !t[4]) return ['50 preguntas', '1.er intento'];
    if (c === 'T' && t[4] === 2) return ['50 preguntas', '2.º intento'];
    if (c === 'L' || c === 'E') return [(t[1] === 'e' && t[2] <= 15 ? 20 : 30) + ' preguntas'];
    if (c === 'M' || (c === 'T' && t[4] === 'M') || (c === 'Q' && t[6] === 'M')) return ['30 preguntas', '15 min de reloj'];
    return [];
  }
  function tema(n) { return (E.temas || {})[n] || ''; }
  /* el Desafío que lleva cada tarea: [de qué temas, preguntas, nivel] */
  function desafio(t) {
    var c = t[0].replace('+', ''), v = Array.isArray(t[1]) ? t[1] : [];
    var ts = v.length ? (v.length > 1 ? 'temas ' : 'tema ') + v.join(', ').replace(/, (\d+)$/, ' y $1') : '';
    if (c === 'q' && v.length) return [ts, !t[3] && !t[4] ? 20 : 10, NIV[t[5] || 'f']];
    if (c === 'Q' && t[6] !== 'M') return [ts, 30, NIV[t[5] || 'f']];
    if (c === 'V') return ['tema ' + t[1], 10, NIV.a];
    if (c === 'T' && t[4] === 'D') return ['tema ' + t[1], 30, NIV[t[2]]];
    if (c === 'k') return ['tus temas más flojos', 30, NIV.m];
    return null;
  }
  /* tarea → [título, detalle, minutos, icono] */
  function desc(t) {
    var c = t[0].replace('+', '');
    if (c === 'b') return ['Tema ' + t[1] + ', parte ' + t[2] + ' de ' + t[3] + (/[ay]/.test(t[5]) ? ': apartados ' : ': apartado ') + t[5], 'Desde la página ' + t[6] + '. Lee un apartado, cierra el libro y cuéntalo en voz alta. Pon ? en lo que no entiendas.', t[4], 'editar'];
    if (c === 'w') return t[3] ? ['Tema ' + t[1] + ': lo que te falta de la clase', 'Primero los trozos que tienes con ?; después, lo que no habías visto. A 1,25x.', t[2], 'video'] :
      ['Tema ' + t[1] + ': vídeo de dudas', 'Solo los trozos de la clase que tienes con ?, a 1,25x. Al acabar, explícalos sin mirar.', t[2], 'video'];
    /* dos plataformas distintas: la página de ACRAPOL (3 tests de 50 por tema, 2 intentos) y Desafíos (10, 20 o 30 preguntas, sin límite) */
    var CUAD = 'Cuadernillo que te prepara Claude con preguntas de otros exámenes: 30 preguntas en 15 minutos, sin libro. ';
    if (c === 'M') return ['Modelo de examen del tema ' + (t[1] || 'que peor lleves') + ', ' + t[2] + ' preguntas', CUAD + 'Mándale las letras y lee su corrección.', t[3], 'examen'];
    if (c === 'T') {
      if (t[4] === 'M') return ['Modelo de examen del tema ' + t[1] + ', 30 preguntas', CUAD + 'Cierra el tema sin gastar tu segundo intento de la página. Antes, 5 min de hoja en blanco. Mándale las letras y lee su corrección.', t[3], 'examen'];
      if (t[4] === 'D') return ['Desafío de 30 del tema ' + t[1] + ', nivel ' + NIV[t[2]], 'En Desafíos, para cerrar el tema sin gastar tu segundo intento de la página. 5 min de hoja en blanco, 15 de test y el resto, leer la justificación de cada fallo y cada blanco. Captura las 30 corregidas para Claude.', t[3], 'examen'];
      var ini = t[4] === 2 ? 'En la página de ACRAPOL, segundo y último intento. Antes, relee lo que fallaste. ' : 'En la página de ACRAPOL, primer intento. ';
      return ['Test de nivel ' + NIV[t[2]] + ' del tema ' + t[1] + ', 50 preguntas', ini + (t[2] === 'f' ? '5 min de hoja en blanco, 25 de test' : '25 min de test') + ' y el resto, leer la justificación de cada fallo y cada blanco. Captura las 50 corregidas para Claude.', t[3], 'examen'];
    }
    if (c === 'q') {
      if (t[4]) return ['Repaso corto: acaba de corregir el test del tema ' + t[4], 'Primero, los fallos y blancos que te quedaron. Después, ' + (t[1].length ? 'el Desafío' : t[3] ? '5 min sin mirar sobre lo último del tema ' + t[3] : 'cuéntate los que más te costaron') + '.', t[2], 'temporizador'];
      return ['Repaso corto' + (t[3] ? ' de lo último del tema ' + t[3] : '') + (t[1].length ? (t[3] ? ' y ' : ' ') + delos(t[1]) : ''),
        t[1].length && !t[3] ? '10 min de Desafío y 5 de leer los fallos.' : 'Primero 5 min sin mirar: escribe lo que recuerdas' + (t[3] ? ' del tema ' + t[3] : '') + '. Después, ' + (t[1].length ? 'el Desafío' : 'mira en el libro lo que te faltó') + '.', t[2], 'temporizador'];
    }
    if (c === 'Q' && t[6] === 'M') return ['Modelo de examen combinado ' + delos(t[1]), CUAD + 'Hace de repaso largo. Mándale las letras y lee su corrección.', t[2], 'examen'];
    if (c === 'Q') return ['Repaso largo ' + delos(t[1]), (t[1].length > 1 ? 'Hoja en blanco del que peor lleves' : 'Hoja en blanco') + ', 5 min. Después, el Desafío y sus fallos.', t[2], 'lista'];
    if (c === 'L') return t[1] === 'a' ? ['Hoja de acertadas, 30 preguntas', 'Te la da Claude: 15 que ya acertaste y 15 gemelas, que preguntan lo mismo de otra forma. Mándale las letras: la que falles pasa a tus errores.', t[2], 'examen'] :
      t[1] === 'g' ? ['Hoja de gemelas, 30 preguntas', 'Te la da Claude: lo mismo que ya te salió, preguntado de otra forma. Primero, lo fallado; después, las blancas y lo acertado. Mándale las letras.', t[2], 'examen'] :
      ['Hoja de la semana, ' + (t[2] > 15 ? 30 : 20) + ' preguntas', 'Te la da Claude con lo de tus tests: ' + (t[2] > 15 ? '22 de fallos y blancas y 8' : '15 de fallos y blancas y 5') + ' de acertadas. Mándale las letras. Si aún no la tienes, pídesela o haz un Desafío de 10 de tu último tema, nivel bajo.', t[2], 'examen'];
    if (c === 'A') return ['Ajuste: ponte al día', 'Por este orden: repetir un test bajo con menos de 5 (antes, relee lo que fallaste), o recuperar algo pendiente.', t[1], 'reloj'];
    if (c === 'V') return ['Segunda vuelta del tema ' + t[1], tema(t[1]) + '. Lo marcado con placa y los trucos. Lo que fallaste de él va en la hoja de la semana. Los 10 últimos minutos, el Desafío.', t[2], 'lista'];
    if (c === 'C') return ['Corrección del simulacro', 'Manda las letras a Claude y lee su corrección: fallos, blancos y dudas.', t[1] || 60, 'lista'];
    if (c === 'E') return ['Hoja de errores, 30 preguntas', 'Te la da Claude, empezando por lo que has fallado más de una vez. Mándale las letras.', t[1], 'examen'];
    if (c === 'c') return ['Clase del tema ' + t[1] + (t[3] > 1 ? ', parte ' + t[2] + ' de ' + t[3] : ''), tema(t[1]) + '.', t[4] || 90, 'video'];
    if (c === 'l' && t[5]) return /clase/.test(t[5])
      ? ['Tema ' + t[1] + ': ' + t[5], /apoyo/.test(t[5]) ? 'Mira solo los trozos de la clase que no entendiste con el resumen.' : 'Sigue la clase donde la dejaste y toma tus apuntes.', t[4] || 50, 'video']
      : ['Tema ' + t[1] + ': ' + t[5], 'Lee el resumen, subraya y haz tu esquema. Lo que no entiendas, apúntalo para verlo en la clase.', t[4] || 50, 'editar'];
    if (c === 'l') return ['Estudia el tema ' + t[1] + (t[3] > 1 ? ', parte ' + t[2] + ' de ' + t[3] : ''), tema(t[1]) + '. Sin clase: con tu material.', t[4] || 50, 'editar'];
    if (c === 'e') return ['Estudio activo del tema ' + t[1], 'Esquema con el resumen, la ley literal y lo que más cae. Al acabar, 10 preguntas en modo estudio.', t[2], 'editar'];
    if (c === 't') return ['Test ' + NIV[t[2]] + ' del tema ' + t[1], 'ACRAPOL. Marca las que contestes arriesgando.', 45, 'examen'];
    if (c === 'r') return ['Reto de ' + t[2] + ' preguntas', (t[1] && t[1].length ? 'Temas ' + t[1].join(', ') : 'Las materias donde más puntos se van') + '.', t[2], 'temporizador'];
    if (c === 'h') return [t[1], t[2] || 'Apuntado con tu parte diario.', t[3] || 0, 'check'];
    if (c === 'o') return [t[1], t[2] || '', t[3] || 0, 'lista'];
    if (c === 'p') return ['Psicotécnicos' + (t[1] ? ', semana ' + t[1] : ''), t[2] === 'v' ? 'Los 3 vídeos de la semana.' : 'Ómnibus cronometrado.', t[2] === 'v' ? 50 : (t[1] ? 45 : 60), 'reloj'];
    if (c === 'v') return ['Segunda vuelta del tema ' + t[1], tema(t[1]) + '. Resumen, ley literal y esquema.', 90, 'lista'];
    if (c === 's' && t[2] === 'm') return ['Simulacro a tu medida, ' + t[1] + ' preguntas', 'Lo prepara Claude con los temas que ya has cerrado: cada uno, con las preguntas que le tocan en un examen de 100. Tienes ' + Math.round(t[1] / 2) + ' minutos, seguidos y con ? en las dudas.', t[3], 'examen'];
    if (c === 's') return ['Simulacro de 100 preguntas' + (t[4] ? ': ' + t[4] : ''), (/oficial/.test(t[4] || '') ? 'Un examen oficial de verdad.' : 'Un simulacro completo de la promoción anterior.') + ' Pídeselo a Claude. 50 minutos, con ? en las dudas.', 60, 'examen'];
    if (c === 'k') return ['Colchón', 'Lo que no salió esta semana. Si vas al día, el Desafío, y el resto, libre.', 60, 'descanso'];
    if (c === 'R') return ({ s: ['Repaso de la semana', 'Relee tus esquemas de lo visto.', 30], e: ['Repaso de esquemas', 'Los de los últimos temas.', 45],
      l: ['Libro de errores', 'El bloque más antiguo sin repasar.', 60], c: ['Corrección del simulacro', 'Fallos, blancos y dudas.', 60] })[t[1]].concat('lista');
    return [c, '', 0, 'info'];
  }
  function extra(t) { return t[0].charAt(0) === '+'; }
  function fijo(t) { return t[0] === 'h'; }   /* «h»: ya hecho, apuntado por Claude con el parte diario */
  function tareas(f) { var T = (E.dias || {})[f] || []; return T.length && T[0][0] === 'x' ? [] : T; }
  function bloqueado(f) { var T = (E.dias || {})[f] || []; return !!(T.length && T[0][0] === 'x'); }
  function hechas(f) { var h = PC.store.get('estudio-' + f, null); return Array.isArray(h) ? h : []; }
  function hecho(f, i, H) { var t = tareas(f)[i]; return !!t && (fijo(t) || (H || hechas(f)).indexOf(i) >= 0); }
  function marcar(f, i) { if (fijo(tareas(f)[i] || ['x'])) return; var h = hechas(f), k = h.indexOf(i); if (k < 0) h.push(i); else h.splice(k, 1); PC.store.set('estudio-' + f, h); }
  function minimas(f) { return tareas(f).map(function (t, i) { return extra(t) ? -1 : i; }).filter(function (i) { return i >= 0; }); }
  function lunesDe(f) { return PC.sumarDias(f, -((PC.fecha(f).getDay() + 6) % 7)); }
  function semanaDe(f) { var l = lunesDe(f); return (E.sem || []).filter(function (s) { return s[0] === l; })[0] || null; }
  function faseDe(f) { var s = semanaDe(f); return s ? FASE[s[1]] : ''; }
  function cuenta(dias) {
    var m = 0, h = 0;
    dias.forEach(function (f) { var H = hechas(f); minimas(f).forEach(function (i) { m++; if (hecho(f, i, H)) h++; }); });
    return { m: m, h: h };
  }
  function minTxt(n) { return n >= 60 ? Math.floor(n / 60) + ' h' + (n % 60 ? ' ' + (n % 60) + ' min' : '') : n + ' min'; }
  function semana(l) { return [0, 1, 2, 3, 4, 5, 6].map(function (i) { return PC.sumarDias(l, i); }); }

  /* ------------------------------------------------------------------ partes */
  function pintarSemana(root, hoy) {
    var l = lunesDe(UI.sel), dias = semana(l), c = cuenta(dias);
    root.querySelector('#es-sem-t').textContent = 'Del ' + PC.fmt.dia(l, 'dm') + ' al ' + PC.fmt.dia(dias[6], 'dm');
    root.querySelector('#es-sem-c').textContent = c.m ? c.h + ' de ' + c.m + ' tareas hechas' : 'sin tareas';
    if (UI.k) {
      var mk = 0; dias.forEach(function (f) { tareas(f).forEach(function (t) { if (!extra(t) && clase(t) === UI.k) mk += desc(t)[2] || 0; }); });
      root.querySelector('#es-sem-c').textContent = 'De este color: ' + (mk ? minTxt(mk) : 'nada') + ' esta semana';
    }
    root.querySelector('#es-week').setAttribute('data-k', UI.k || '');
    [].forEach.call(root.querySelectorAll('[data-es="ley"]'), function (b) { b.setAttribute('aria-pressed', String(b.getAttribute('data-k') === UI.k)); });
    var tot = dias.map(function (f) { return tareas(f).reduce(function (a, t) { return a + (extra(t) ? 0 : desc(t)[2] || 0); }, 0); }), max = Math.max.apply(null, tot.concat(60));
    root.querySelector('#es-week').innerHTML = dias.map(function (f, i) {
      var m = minimas(f), H = hechas(f), cls = [], ok = m.length && m.every(function (x) { return hecho(f, x, H); }), mk = ok ? '' : PC.marcador.estado(f);
      if (f === hoy) cls.push('hoy'); if (ok) cls.push('ok'); else if (m.length && f < hoy && f >= E.desde) cls.push('pte');
      var lab = PC.fmt.dia(f, 'larga') + (bloqueado(f) ? ', sin estudio' : (m.length ? ', ' + m.length + ' tareas, ' + minTxt(tot[i]) : ', descanso')) + (ok ? ', hecho' : mk ? ', ' + PC.marcador.nombre(mk) : '');
      return '<button type="button" class="' + cls.join(' ') + '" data-f="' + f + '" aria-pressed="' + (f === UI.sel) + '"' + (f === hoy ? ' aria-current="date"' : '') + ' aria-label="' + esc(lab) + '">' +
        '<span class="es-min" aria-hidden="true">' + (ok ? '✔' : mk ? PC.marcador.cara(mk) : tot[i] ? (tot[i] < 60 ? tot[i] + '′' : PC.fmt.num(tot[i] / 60, 1).replace(/,0$/, '') + ' h') : '–') + '</span>' +
        '<span class="es-pila" aria-hidden="true">' + m.map(function (x) { var t = tareas(f)[x], n = desc(t)[2] || 0; return n ? '<i class="es-k-' + clase(t) + (hecho(f, x, H) ? ' on' : '') + '" style="height:' + Math.max(4, Math.round(50 * n / max)) + 'px"></i>' : ''; }).join('') + '</span>' +
        '<span class="es-pie-d" aria-hidden="true">' + LETRA[i] + ' <b>' + (+f.slice(8)) + '</b></span></button>';
    }).join('');
    root.querySelector('[data-es="ant"]').disabled = l <= lunesDe(PRIMERO);
    root.querySelector('[data-es="sig"]').disabled = l >= lunesDe(E.hasta);
  }

  function pintarDia(root, hoy) {
    var f = UI.sel, T = tareas(f), H = hechas(f), host = root.querySelector('#es-dia');
    var mins = T.reduce(function (a, t) { return a + (extra(t) ? 0 : desc(t)[2]); }, 0);
    var cuando = f === hoy ? 'Hoy' : PC.fmt.dia(f, 'larga').replace(/^./, function (x) { return x.toUpperCase(); });
    var tit, sub, pri = null;
    if (bloqueado(f)) { tit = cuando + ': sin estudio'; sub = 'Día libre en el plan.'; }
    else if (!T.length) { tit = cuando + (f < E.desde ? ': nada apuntado' : ': descanso'); sub = f < E.desde ? 'De ese día no hay datos.' : 'No hay nada de estudio.'; }
    else {
      pri = T.filter(function (t) { return 'bwTMVsE'.indexOf(t[0]) >= 0; })[0] || T.filter(function (t) { return !extra(t) && !fijo(t); })[0] || T.filter(function (t) { return !extra(t); })[0] || T[0];
      tit = cuando + ': ' + desc(pri)[0].replace(/^./, function (x) { return x.toLowerCase(); });
      sub = (mins ? minTxt(mins) + (f < E.desde ? '' : ' de mínimo') : (T.every(fijo) ? 'Hecho, según tu parte' : 'Solo si da tiempo')) + (T.length > 1 ? ' · ' + T.length + ' tareas' : '');
    }
    var mn = minimas(f), he = mn.filter(function (i) { return hecho(f, i, H); }).length, nt = pri && typeof pri[1] === 'number' && 'bwTMVl'.indexOf(pri[0]) >= 0 ? tema(pri[1]) : '';
    var h = ['<div class="es-hero"><div class="es-dcab"><button type="button" class="icon-btn es-ant" data-es="dant" aria-label="Día anterior"' + (f <= PRIMERO ? ' disabled' : '') + '>' + PC.icon('flecha') + '</button>' +
      '<p>' + esc(f === hoy ? 'Hoy, ' + PC.fmt.dia(f, 'larga') : cuando) + '</p>' +
      '<button type="button" class="icon-btn" data-es="dsig" aria-label="Día siguiente"' + (f >= ULTIMO ? ' disabled' : '') + '>' + PC.icon('flecha') + '</button></div>' +
      '<h2>' + esc(pri ? corto(desc(pri)[0]) : tit.replace(/^[^:]*: /, '').replace(/^./, function (x) { return x.toUpperCase(); })) + '</h2>' + (nt ? '<small>' + esc(nt) + '</small>' : '') +
      '<p class="es-fic">' + (mins ? minTxt(mins) : esc(sub)) + (mn.length ? ' · ' + (he === mn.length ? '🎉 ¡día completo!' : he + ' de ' + mn.length + ' hechas') : '') + '</p>' +
      (mn.length ? '<div class="es-bar" role="img" aria-label="' + he + ' de ' + mn.length + ' tareas hechas"><i style="width:' + Math.round(100 * he / mn.length) + '%"></i></div>' : '') +
      (he < mn.length && f === hoy ? '<button type="button" class="es-emp" data-es="emp">▶ ' + (he ? 'Seguir con lo siguiente' : 'Empezar') + '</button>' : '') + '</div>'];
    if (T.length) {
      var orden = T.map(function (t, i) { return i; }).sort(function (a, b) { return (extra(T[a]) - extra(T[b])) || (a - b); });
      var sig = orden.filter(function (i) { return !extra(T[i]) && !hecho(f, i, H); })[0], ab = UI.ab == null ? (f === hoy ? sig : null) : UI.ab;
      h.push('<ul class="es-l">' + orden.map(function (i) {
        var t = T[i], d = desc(t), on = hecho(f, i, H), z = desafio(t), op = ab === i, pie = pieTarea(t, f, i, z), det = d[1].replace(/^Desde la página \d+\. /, '');
        return '<li class="es-li es-k-' + clase(t) + (on ? ' on' : '') + (op ? ' ab' : '') + '"><div class="es-fila"><button type="button" class="es-go" data-es="go" data-i="' + i + '" aria-expanded="' + op + '"><span class="es-ic" aria-hidden="true">' + emo(t) + '</span>' +
          '<span class="es-tx"><b>' + esc(corto(d[0])) + '</b><span class="es-fi">' + (d[2] ? '<i>' + d[2] + ' min</i>' : fijo(t) ? '<i>hecho</i>' : '') + (extra(t) ? '<i>si da tiempo</i>' : '') + fichas(t).map(function (x) { return '<i class="f">' + esc(x) + '</i>'; }).join('') + '</span></span></button>' +
          '<button type="button" class="es-t' + (on ? ' on' : '') + '" data-i="' + i + '" data-tit="' + esc(d[0]) + '" data-det="' + esc(d[1]) + '" data-min="' + d[2] + '" aria-pressed="' + on + '" aria-label="' + (on ? 'Hecha: ' : 'Marcar como hecha: ') + esc(corto(d[0])) + '"' + (fijo(t) ? ' disabled' : '') + '><span class="es-c" aria-hidden="true">' + (on ? PC.icon('check', 'sm') : '') + '</span></button></div>' +
          (op ? '<div class="es-mas">' + (det ? '<p>' + esc(det) + '</p>' : '') + (z ? '<p class="es-des">⚡ <b>Desafío</b> ' + esc(z[0]) + ' · <b>' + z[1] + ' preguntas</b> · nivel <b>' + esc(z[2]) + '</b></p>' : '') + pie + '</div>' : '') + '</li>';
      }).join('') + '</ul>');
      h.push('<p class="es-nota">Toca una tarea para abrirla y el círculo para marcarla.</p>');
    }
    var nm = mensajes(f).length, np = f === hoy ? pendientes(hoy).length : 0;
    if (nm || np) h.push('<div class="es-sal">' + (nm ? '<button type="button" data-es="sub" data-k="claude"><span aria-hidden="true">💬</span><b>' + nm + '</b> mensaje' + (nm > 1 ? 's' : '') + ' para Claude</button>' : '') + (np ? '<button type="button" data-es="sub" data-k="voy" data-t="pend"><span aria-hidden="true">😓</span><b>' + np + '</b> pendiente' + (np > 1 ? 's' : '') + '</button>' : '') + '</div>');
    host.innerHTML = h.join('');
  }

  /* simulacros del plan: tamaño del primero y del último «a medida», y fecha del primero de 100 */
  function sims(k) { return DIAS.filter(function (f) { return tareas(f).some(function (t) { return t[0] === 's' && t[2] === k; }); }); }
  function medida(ult) { var v = sims('m'), f = v[ult ? v.length - 1 : 0]; return f ? tareas(f).filter(function (t) { return t[0] === 's'; })[0][1] : 0; }
  function primero100() { return sims('e')[0] || E.hasta; }
  function porCien() {
    var g = {}; Object.keys(E.cien).forEach(function (t) { (g[E.cien[t]] = g[E.cien[t]] || []).push(+t); });
    return Object.keys(g).sort(function (a, b) { return b - a; }).map(function (n) { return '<li><span class="num">' + n + '</span>' + (g[n].length > 1 ? 'Temas ' : 'Tema ') + g[n].join(', ').replace(/, (\d+)$/, ' y $1') + (g[n].length > 1 ? ' (cada uno)' : ': ' + esc(tema(g[n][0]))) + '</li>'; }).join('');
  }

  function pintarCamino(root, hoy) {
    var vistos = 0, ultimo = null;
    Object.keys(E.dias || {}).forEach(function (f) {
      if (f > hoy) return;
      var H = hechas(f);
      tareas(f).forEach(function (t, i) { if (t[0] === 'T' && t[2] === 'f' && H.indexOf(i) >= 0) vistos++; });
    });
    var sl = (E.sem || []).filter(function (s) { return s[0] > lunesDe(hoy) && s[2].length; }).slice(0, 6);
    var fases = (E.fases || []).map(function (x) {
      var dentro = hoy >= x[1] && hoy <= PC.sumarDias(x[2], 6);
      return '<li class="' + (dentro ? 'on' : (hoy > x[2] ? 'ya' : '')) + '"><b>' + FASE[x[0]] + '</b><span class="muted">' + PC.fmt.dia(x[1], 'dm') + ' al ' + PC.fmt.dia(PC.sumarDias(x[2], 6), 'dm') + '</span></li>';
    }).join('');
    var semPas = cuenta(semana(PC.sumarDias(lunesDe(hoy), -7)));
    root.querySelector('#es-camino').innerHTML =
      '<div class="card-h"><div class="ic">' + PC.icon('plan') + '</div><div class="t"><h2>' + esc(faseDe(hoy) || 'Plan de estudio') + ' hasta el examen</h2><small>Examen previsto: ' + esc(E.examen || '') + '.</small></div></div>' +
      '<div class="stats"><div class="stat"><b class="num">' + vistos + '</b><span>temas cerrados: con su test de nivel bajo marcado</span></div>' +
      '<div class="stat"><b class="num">' + (semPas.m ? Math.round(100 * semPas.h / semPas.m) + ' %' : '–') + '</b><span>de lo mínimo hecho la semana pasada</span></div></div>' +
      '<ol class="es-fases">' + fases + '</ol>' +
      (sl.length ? '<details class="acc"><summary>' + PC.icon('plan', 'sm') + 'Próximas semanas' + PC.icon('chev', 'sm chev') + '</summary><div class="in"><ul class="es-prox">' +
        sl.map(function (s) { return '<li><span class="num">' + PC.fmt.dia(s[0], 'dm') + '</span>' + (s[1] === '1' ? 'Temas nuevos: ' : 'Segunda vuelta: ') + s[2].join(', ') + '</li>'; }).join('') + '</ul></div></details>' : '') +
      (E.cien ? '<details class="acc"><summary>' + PC.icon('examen', 'sm') + 'Cuántas preguntas caen de cada tema' + PC.icon('chev', 'sm chev') + '</summary><div class="in"><ul class="es-prox">' + porCien() + '</ul>' +
        '<p class="muted">De 100 preguntas, lo que suele tocar a cada tema. Sale de 5 exámenes con preguntas oficiales y 22 simulacros; lo oficial pesa más. En cada examen cambia algo.</p></div></details>' : '') +
      '<details class="acc why"><summary>' + PC.icon('info', 'sm') + 'Cómo está hecho el plan' + PC.icon('chev', 'sm chev') + '</summary><div class="in"><ul>' +
      '<li>Empieza de cero, por el tema 1. Cada tema: libro por partes, vídeo solo para las dudas (los temas del 27 al 37 no llevan vídeo) y test de nivel bajo uno o dos días después.</li>' +
      '<li><b>Página de ACRAPOL:</b> 3 tests de 50 preguntas por tema, con dos intentos cada uno. El bajo cierra el tema. El medio va unas 4 semanas después; en los últimos temas, en la segunda vuelta. El avanzado, en la segunda vuelta, empezando por los temas que más caen.</li>' +
      '<li>El segundo intento se guarda: solo para repetir un bajo con menos de 5 y para el repaso final, en septiembre.</li>' +
      '<li><b>Desafíos:</b> sin límite, para los repasos. Elige los temas, el nivel y las preguntas que pone cada día: 10 o 20 en el repaso corto y 30 en el largo. Nivel bajo la primera semana del tema, medio hasta el mes y avanzado después. A Claude, el resultado y las capturas de los fallos y las blancas.</li>' +
      '<li>¿Cinco minutos sueltos? Un Desafío de 10 desde el móvil, nivel bajo, de un tema que ya hayas cerrado. Es extra: no cuenta como tarea.</li>' +
      '<li>Cada tema vuelve al día siguiente, a los 3 días, a la semana, a las 2 semanas, al mes, a los 2 meses y a los 4. Puede moverse si coinciden muchos. El test medio cuenta como uno de esos repasos.</li>' +
      '<li><b>Modelos de examen:</b> cuadernillos que prepara Claude con preguntas de otros exámenes. Combinados, un domingo de cada cuatro, en lugar del Desafío. De un solo tema, en las semanas de ajuste, con el que peor lleves, y en la segunda vuelta, con los dos que más caen.</li>' +
      '<li><b>Simulacros a tu medida:</b> el primer domingo de mes, de febrero a julio, solo con temas cerrados. Crecen contigo: de ' + medida(0) + ' preguntas a ' + medida(1) + '. <b>Los de 100,</b> desde el ' + PC.fmt.dia(primero100(), 'dm') + ', con el temario acabado.</li>' +
      '<li><b>Tus tres libros</b> se hacen con los tests de la página y los modelos que pases a Claude. Errores (falladas y blancas), aciertos y gemelas. El de gemelas pregunta lo mismo de otra forma y lleva tres partes: de las falladas, de las blancas y de las acertadas.</li>' +
      '<li><b>Lo acertado también se repasa,</b> para que no se olvide: 5 preguntas cada semana y 30 al mes, la mitad gemelas.</li>' +
      '<li>El documento de ACRAPOL de cada tema sirve para buscar lo que te pregunte un test y no encuentres en el libro.</li>' +
      '<li>Hay tres semanas sin tema nuevo, para ponerte al día.</li>' +
      '<li>En un test, contesta si puedes descartar una opción. Si no descartas ninguna, en blanco.</li>' +
      '<li>Si un día no puedes con todo, haz solo el repaso corto. Si ese día solo hay test, pásalo al colchón del domingo.</li>' +
      '<li>Para librar el domingo por la tarde: el sábado haz lo suyo más el repaso largo y los psicotécnicos del domingo. Queda el resto para el domingo por la mañana.</li>' +
      '<li>Los tests que mande la academia de temas que aún no te tocan, guárdalos para cuando llegues: solo tienen dos intentos.</li>' +
      '</ul><p class="muted">Plan generado el ' + PC.fmt.dia(E.gen, 'dm') + '.</p></div></details>';
  }

  /* ---------------------------------------------------------------- escribe a Claude: el mensaje de cada día, listo para copiar */
  var YO = 'Soy Cristina. ', LETRAS = 'Escribe las letras así: 1a 2c 3- 4b? (el guion es una en blanco y la ? es una duda). También vale una foto de la hoja de respuestas.';
  var PIDE = '\nCorrígelo y explícame los fallos y las blancas.';
  function fechaTxt(f) { return PC.fmt.dia(f, 'larga'); }
  function letras(que) { return YO + que + ', en __ minutos.\nRespuestas: __' + PIDE; }
  function hoja(t) { return { e: 'la hoja de la semana', a: 'la hoja de acertadas', g: 'la hoja de gemelas' }[t[1]]; }
  function msjTarea(t, f) {
    var c = t[0].replace('+', ''), m = c === 'M' || (c === 'T' && t[4] === 'M') || (c === 'Q' && t[6] === 'M');
    if (m) return ['Cuando acabes el modelo de examen', letras('Modelo de examen ' + (c === 'Q' ? delos(t[1]) : t[1] ? 'del tema ' + t[1] : 'del tema __') + ' del ' + fechaTxt(f)), LETRAS];
    if (c === 'T') {
      var n = t[4] === 'D' ? 30 : 50;
      return ['Cuando acabes el ' + (n === 30 ? 'Desafío' : 'test'), YO + (n === 30 ? 'Desafío de 30' : 'Test de nivel ' + NIV[t[2]]) + ' del tema ' + t[1] + (n === 30 ? ', nivel ' + NIV[t[2]] : t[4] === 2 ? ', segundo intento' : ', primer intento') + ', hecho el ' + fechaTxt(f) +
        '.\nBien: __ · Mal: __ · En blanco: __\nDudé en la: __\nTe mando las ' + n + ' corregidas en varios mensajes. No empieces hasta que te diga «ya están todas».' + PIDE,
        'Después, las capturas, hasta 20 por mensaje. Al final, escribe: «Ya están todas».'];
    }
    if (c === 'L') return ['Cuando acabes la hoja', letras(hoja(t).replace(/^la h/, 'H') + ' del ' + fechaTxt(f)), LETRAS];
    if (c === 'E') return ['Cuando acabes la hoja', letras('Hoja de errores del ' + fechaTxt(f)), LETRAS];
    if (c === 's') return ['Cuando acabes el simulacro', letras('Simulacro de ' + t[1] + ' preguntas' + (t[4] ? ' (' + t[4] + ')' : '') + ' del ' + fechaTxt(f)) + '\nDime también en qué temas pierdo más puntos.', LETRAS];
    if (c === 'p' && t[2] !== 'v') return ['Cuando acabes los psicotécnicos', YO + 'Psicotécnicos del ' + fechaTxt(f) + (function (g) { return g ? ' (' + PC.psico.tipo(g).toLowerCase() + '), en ' + (g.m || '__') + ' minutos.\nBien: ' + g.a + ' · Mal: ' + g.x + ' · En blanco: ' + (g.p - g.a - g.x) + ' · Nota: ' + PC.psico.nota(g) : ', en __ minutos.\nBien: __ · Mal: __ · En blanco: __'; })(PC.psico.del(f)) + '\nTe mando las fotos del ejercicio, con mis respuestas y las correctas.\nExplícame cada fallo y dame un truco para ir más rápido.', 'Adjunta las fotos de las hojas.'];
    if (c === 'o' && t[6]) return ['Cuando acabes el test', YO + t[6] + ' hecho el ' + fechaTxt(f) + ', en __ minutos.\nTe mando el PDF con las letras rodeadas.\nCorrígelo en el mismo documento y explícame los fallos y las dudas.', 'Adjunta el PDF marcado.'];
    if (c === 'A') return ['Antes de empezar', YO + 'Hoy, ' + fechaTxt(f) + ', me toca el ajuste de ' + t[1] + ' minutos. Dime qué hago primero: qué tema repito o qué tengo pendiente.', ''];
    return null;
  }
  /* lo que Claude tiene que dar preparado para la semana que empieza el lunes l */
  function encargo(l) {
    var v = [], temas = [];
    semana(l).forEach(function (f) { tareas(f).forEach(function (t) {
      var c = t[0].replace('+', ''), q = '';
      if (c === 'L') q = hoja(t); else if (c === 'E') q = 'la hoja de errores';
      else if (c === 'M' || (c === 'T' && t[4] === 'M')) q = 'el modelo de examen del tema ' + (t[1] || 'que peor llevo');
      else if (c === 'Q' && t[6] === 'M') q = 'el modelo de examen ' + delos(t[1]);
      else if (c === 's') q = 'el simulacro de ' + t[1] + ' preguntas' + (t[4] ? ' (' + t[4] + ')' : '');
      else if (c === 'V' && temas.indexOf(t[1]) < 0) temas.push(t[1]);
      if (q) v.push('· ' + PC.fmt.dia(f) + ': ' + q);
    }); });
    if (temas.length) v.push('· En la hoja, lo que fallé ' + delos(temas));
    return v;
  }
  function msjSemana(f) {
    var l = lunesDe(f), dias = semana(l).filter(function (d) { return d >= E.desde && d <= f; }), c = cuenta(dias), des = [], e = encargo(PC.sumarDias(l, 7)), p = pendientes(PC.sumarDias(f, 1));
    dias.forEach(function (d) { var H = hechas(d); tareas(d).forEach(function (t, i) { var z = desafio(t);
      if (z && t[0] !== 'T' && (!extra(t) || hecho(d, i, H) || resul(d, i).length)) des.push('· ' + PC.fmt.dia(d) + ', ' + z[0] + ', ' + z[1] + ' preguntas, nivel ' + z[2] + ': ' + (resul(d, i).some(function (x) { return x != null; }) || hecho(d, i, H) ? ['bien', 'mal', 'en blanco'].map(function (n, k) { var x = resul(d, i)[k]; return (x == null ? '__' : x) + ' ' + n; }).join(', ') : 'sin hacer')); }); });
    var n = notas().filter(function (x) { return x.f >= l && x.f <= f; }).map(linea);
    return YO + 'Resumen de la semana del ' + PC.fmt.dia(l) + ' al ' + PC.fmt.dia(f) + '.\nTareas hechas: ' + c.h + ' de ' + c.m + '.\nMe falta: ' + (p.map(function (x) { return PC.fmt.dia(x[0]) + ', ' + x[1].replace(/ de \d+: apartados? .*$/, ''); }).join('; ') || 'nada') + '.' +
      PC.marcador.resumen(dias) +
      (n.length ? '\nNotas: ' + n.join(' / ') : '') + PC.psico.semana(l, f) +
      (des.length ? '\n\nMis Desafíos (te mando las capturas de los fallos y las blancas):\n' + des.join('\n') : '') +
      '\n\nPrepárame la semana que viene' + (e.length ? ':\n' + e.join('\n') : ' y dime si cambia algo.');
  }
  function mensajes(f) {
    var v = f < '2026-12-16' ? [] : tareas(f).map(function (t) { return msjTarea(t, f); }).filter(Boolean).sort(function (a, b) { return (b[0] === 'Antes de empezar') - (a[0] === 'Antes de empezar'); });
    if (f >= '2026-12-16' && PC.fecha(f).getDay() === 0 && f < ULTIMO) v.push(['Lo último del domingo: el resumen', msjSemana(f), 'Antes, marca aquí lo que has hecho. Después, añade las capturas de los Desafíos.']);
    return v;
  }
  function retraso(hoy) {
    var p = pendientes(hoy);
    return YO + 'Voy con retraso. Me falta:\n' + (p.map(function (x) { return '· ' + PC.fmt.dia(x[0]) + ': ' + x[1]; }).join('\n') || '· __') + '\nEsta semana tengo libre: __\nRecoloca el plan y dime qué hago primero.';
  }
  /* mensajes sueltos: se piden cuando hacen falta, sin fecha */
  var OTROS = [
    ['Dudas', [
      ['No entiendo algo del libro', 'No entiendo esto del tema __, apartado __: __\nExplícamelo desde cero, con un ejemplo, y hazme 3 preguntas para ver si lo he entendido.'],
      ['No entiendo una corrección', 'De la última corrección no entiendo la pregunta __. Explícamela de otra forma.']]],
    ['Más preguntas', [
      ['De lo que he fallado', 'Dame 20 preguntas de mi Libro de errores, sin las respuestas. Temas: __'],
      ['Lo mismo, preguntado de otra forma', 'Dame 20 preguntas de mi Libro de gemelas que aún no haya hecho, sin las respuestas. Temas: __'],
      ['De lo que ya acerté', 'Dame 20 preguntas de mi Libro de aciertos, sin las respuestas. Temas: __'],
      ['Preguntas rápidas en el chat', 'Hazme 10 preguntas del tema __, de una en una. Corrígeme cada una antes de pasar a la siguiente.'],
      ['Otro modelo de examen', 'Tengo un rato libre. Prepárame otro modelo de examen de 30 preguntas, solo con temas que ya he cerrado.'],
      ['No encuentro la hoja, el modelo o el simulacro', 'No tengo lo que me toca hoy: __. Mándamelo, por favor.']]],
    ['Cómo voy', [
      ['Qué es lo que más fallo', 'Dime en pocas líneas qué es lo que más fallo y qué páginas del libro tengo que releer.'],
      ['Cómo voy en general', 'Dime cómo voy: qué temas llevo bien, cuáles llevo mal y si voy a tiempo.']]],
    ['Tiempo', [
      ['No voy a poder estudiar unos días', 'Del __ al __ no puedo estudiar. Recoloca el plan.'],
      ['Cambia mi tiempo para estudiar', 'Desde el __ puedo estudiar: entre semana, __ al día; sábado, __; domingo, __. Rehaz el plan.'],
      ['La academia ha mandado algo', 'La academia ha mandado esto: __. Dime si cambia algo del plan.']]]];
  function globo(t, x, h, k) {
    return '<li><b>' + esc(t) + '</b><div class="es-glo' + (x.length > 420 ? ' largo' : '') + '" data-es="msj" data-k="' + k + '">' + esc(x).replace(/__/g, '<s>__</s>') + '</div>' + (h ? '<small>' + esc(h) + '</small>' : '') +
      '<button type="button" class="btn sec" data-es="msj" data-k="' + k + '">' + PC.icon('copiar', 'sm') + 'Copiar</button>' + (x.length > 420 ? '<button type="button" class="btn ghost" data-es="entero">Ver el mensaje entero</button>' : '') + '</li>';
  }
  function pintarMensajes(root) {
    var f = UI.sel, v = mensajes(f), host = root.querySelector('#es-msj'), T = tareas(f);
    var des = T.some(function (t) { return desafio(t) && t[0] !== 'T' && !extra(t); }), dom = PC.fecha(f).getDay() === 0;
    UI.msj = v.map(function (m) { return m[1]; });
    var otros = OTROS.map(function (g, i) { return '<section class="card es-msj" data-tab="claude:o' + i + '"><h2>' + esc(g[0]) + '</h2><ul class="es-ms">' + g[1].map(function (m) { UI.msj.push(YO + m[1]); return globo(m[0], YO + m[1], '', UI.msj.length - 1); }).join('') + '</ul></section>'; }).join('');
    host.innerHTML = '<div class="card-h"><div class="es-ic">' + (v.length ? '💬' : '😊') + '</div><div class="t"><h2>' + (v.length ? 'Después, escribe a Claude' : 'Este día no hay que escribir a Claude') + '</h2><small>' +
      esc(PC.fmt.dia(f, 'larga').replace(/^./, function (x) { return x.toUpperCase(); })) + '. ' + (v.length ? 'El mensaje ya está escrito.' : 'Marca lo que hayas hecho y ya está.') + '</small></div></div>' +
      (v.length ? '<ol class="es-pasos"><li>Copia</li><li>Pega en el chat</li><li>Rellena los huecos</li></ol>' : '') +
      (des && !dom ? '<p class="es-ojo">📸 Del Desafío, apunta el resultado en «Hoy» y guarda las capturas de los fallos y las blancas. El domingo sale ya escrito en el mensaje.</p>' : '') +
      (v.length ? '<ul class="es-ms">' + v.map(function (m, i) { return globo(m[0], m[1], m[2], i); }).join('') + '</ul>' : '');
    root.querySelector('#es-otros').innerHTML = otros;
  }
  function pintarMarca(root, hoy) { var h = root.querySelector('#es-marca'), x = PC.marcador.tarjeta(UI.sel, hoy); h.hidden = !x; h.innerHTML = x; }

  function pendientes(hoy) {
    var lista = [], f = PC.sumarDias(hoy, -14);
    if (f < E.desde) f = E.desde;
    for (; f < hoy; f = PC.sumarDias(f, 1)) {
      var T = tareas(f), H = hechas(f);
      minimas(f).forEach(function (i) { if (T[i][0] !== 'q' && !hecho(f, i, H)) lista.push([f, desc(T[i])[0], i]); });
    }
    return lista;
  }

  /* lo mínimo sin marcar de los 14 días anteriores a hoy, sin los repasos cortos (no se recuperan); cada fila lleva a su día */
  function pintarPendiente(root, hoy) {
    var lista = pendientes(hoy);
    var host = root.querySelector('#es-pend');
    host.classList.toggle('hay', !!lista.length);
    host.innerHTML = '<div class="card-h"><div class="es-ic">' + (lista.length ? '😓' : '👏') + '</div><div class="t"><h2>' +
      (lista.length ? 'Te quedan ' + lista.length + ' tarea' + (lista.length > 1 ? 's' : '') + ' de días anteriores' : 'Nada pendiente de días anteriores') +
      '</h2><small>' + (lista.length ? (lista.length > 6 ? 'Estas son las 6 primeras. Avisa a Claude para recolocar el plan.' : 'Toca una para ir a su día y marcarla si ya la hiciste.') : 'Se cuenta desde el ' + PC.fmt.dia(E.desde, 'dm') + ', cuando empezó este plan.') + '</small></div></div>' +
      (lista.length ? '<ul class="es-pl">' + lista.slice(0, 6).map(function (x) {
        return '<li><button type="button" data-ir="' + x[0] + '" data-n="' + x[2] + '"><span class="num">' + esc(PC.fmt.dia(x[0])) + '</span>' + esc(corto(x[1])) + '</button></li>'; }).join('') + '</ul><div class="es-pie"><button type="button" class="btn sec" data-es="retraso">' + PC.icon('copiar', 'sm') + 'Copiar el mensaje de retraso</button><small class="muted">Si llevas dos días o más sin estudiar: pégalo en el chat y di cuánto tiempo tienes.</small></div>' : '');
  }

  /* ---------------------------------------------------------------- mis notas (solo en este móvil) */
  var NV = { f: 'bajo', m: 'medio', a: 'avanzado', s: 'simulacro' }, PESO = E.peso || {};
  var PTOT = Object.keys(PESO).reduce(function (a, k) { return a + PESO[k]; }, 0) || 1;
  function notas() { var v = PC.store.get('estudio-notas', null); return (Array.isArray(v) ? v : []).filter(function (n) { return n && typeof n === 'object' && Number.isInteger(n.id) && !valida(n); }).sort(function (a, b) { return a.f < b.f ? -1 : (a.f > b.f ? 1 : 0); }); }
  function nota(n) { return Math.max(0, (n.a - n.x / 2) * 10 / n.p); }
  function linea(n) { return [n.f, n.t || 'varios', n.n, n.p, n.a, n.x].join(' | ') + ' → ' + PC.fmt.num(nota(n), 2); }
  function quien(n) { return (n.t ? 'Tema ' + n.t : (n.n === 's' ? 'Simulacro' : 'Varios temas')) + (n.n === 's' ? '' : ', ' + NV[n.n]); }
  /* nota estimada: la última de cada tema por lo que ese tema pesa en los exámenes; sin test, el tema cuenta como en blanco (0) */
  function estimada(v) { var u = {}, s = 0; v.forEach(function (n) { if (n.t && n.p >= 30) u[n.t] = nota(n); }); Object.keys(u).forEach(function (t) { s += u[t] * (PESO[t] || 0); }); return s / PTOT; }
  function media(v) { return v.reduce(function (a, n) { return a + nota(n); }, 0) / (v.length || 1); }
  function consejo(n) {
    var c = n.a + n.x, t = [];
    if (c && n.a / c < 1 / 3) t.push('Arriesgar te ha restado: deja en blanco las que no puedas reducir a dos opciones.');
    if (n.n === 'f' && n.p >= 50) t.push(nota(n) < 5 ? 'Relee los apartados de tus fallos y avisa a Claude: se repite en unos días.' : 'Superado: el tema pasa a los repasos.');
    else if (nota(n) < 5) t.push('Mira la justificación de cada fallo y cada blanco.');
    return t.join(' ') || 'Apuntado.';
  }
  function pintarNotas(root, hoy) {
    var v = notas(), host = root.querySelector('#es-notas'), ops = '<option value="0">Varios temas</option>';
    for (var i = 1; i <= 45; i++) ops += '<option value="' + i + '">' + i + ' · ' + esc(tema(i)) + '</option>';
    var con = {}; v.forEach(function (n) { if (n.t && n.p >= 30) con[n.t] = 1; });
    var ult = v.slice(-5), est = estimada(v);
    host.innerHTML = '<div class="card-h"><div class="ic">' + PC.icon('examen') + '</div><div class="t"><h2>' +
      (Object.keys(con).length ? 'Nota estimada hoy: ' + PC.fmt.num(est, 2) : 'Mis notas') + '</h2><small>' +
      (Object.keys(con).length ? (Object.keys(con).length < 45 ? 'Sube con cada tema: los ' + (45 - Object.keys(con).length) + ' sin test cuentan como en blanco.' : 'Con la última nota de cada tema.') : 'Apunta un test de un tema, de 30 preguntas o más, y aquí saldrá tu nota estimada.') + '</small></div></div>' +
      (v.length ? '<div class="stats"><div class="stat"><b class="num">' + PC.fmt.num(media(ult), 2) + '</b><span>' + (ult.length > 1 ? 'media de tus últimos ' + ult.length + ' tests' : 'tu único test') + '</span></div>' +
        '<div class="stat"><b class="num">' + Object.keys(con).length + ' de 45</b><span>temas con test</span></div></div>' : '') +
      '<figure class="chart es-g"' + (v.length > 1 ? '' : ' hidden') + '><figcaption>Nota estimada de examen</figcaption></figure>' +
      '<form class="es-f" id="es-form"><label class="an">Tema<select name="t">' + ops + '</select></label>' +
      '<label>Nivel<select name="n">' + Object.keys(NV).map(function (k) { return '<option value="' + k + '">' + NV[k] + '</option>'; }).join('') + '</select></label>' +
      '<label>Fecha<input name="f" type="date" value="' + (UI.f || hoy) + '" max="' + hoy + '" required></label>' +
      [['p', 'Preguntas', 50], ['a', 'Aciertos', ''], ['x', 'Fallos', '']].map(function (c) {
        return '<label class="te">' + c[1] + '<input name="' + c[0] + '" type="number" inputmode="numeric" min="' + (c[0] === 'p' ? 1 : 0) + '" max="200" step="1" value="' + c[2] + '" required></label>'; }).join('') +
      '<button type="submit" class="btn pri an">Apuntar la nota</button></form><p class="es-av" id="es-av" role="status"></p>' +
      (v.length ? '<details class="acc"' + (UI.abre ? ' open' : '') + ' id="es-todas"><summary>' + PC.icon('lista', 'sm') + 'Todas mis notas' + PC.icon('chev', 'sm chev') + '</summary><div class="in"><ul class="es-nl">' + v.slice().reverse().map(function (n) {
        return '<li><span><b>' + esc(quien(n)) + '</b><small>' + PC.fmt.dia(n.f) + ' · ' + n.a + ' aciertos, ' + n.x + ' fallos, ' + (n.p - n.a - n.x) + ' en blanco</small></span><b class="num">' + PC.fmt.num(nota(n), 2) + '</b>' +
          '<button type="button" class="btn ghost" data-es="borra" data-id="' + n.id + '" aria-label="Borrar ' + esc(quien(n) + ', ' + PC.fmt.dia(n.f)) + '">Borrar</button></li>'; }).join('') + '</ul></div></details>' : '') +
      '<details class="acc why"><summary>' + PC.icon('info', 'sm') + 'Cómo se calcula y copia de seguridad' + PC.icon('chev', 'sm chev') + '</summary><div class="in"><ul>' +
      '<li>Nota de un test: cada fallo quita medio acierto, como en el examen.</li>' +
      '<li>Nota estimada: la última nota de cada tema por lo que pesa ese tema en unas 500 preguntas oficiales. Cuentan los tests de 30 preguntas o más. Si solo llevas tests de nivel bajo, sale más alta de lo real.</li>' +
      '<li>Se guarda solo en este móvil. Cópialas de vez en cuando; si cambias de móvil, pégalas aquí.</li></ul>' +
      '<div class="es-pie"><button type="button" class="btn sec" data-es="ncopia">' + PC.icon('copiar', 'sm') + 'Copiar mis notas</button></div>' +
      '<label class="es-peg">Pegar notas<textarea id="es-peg" rows="3"></textarea></label><button type="button" class="btn sec" data-es="npega">Añadir las pegadas</button></div></details>';
    setTimeout(function () { var a = host.querySelector('#es-av'); if (a && UI.av) a.textContent = UI.av; }, 30);   // así lo anuncia el lector de pantalla
    if (v.length > 1) grafica(host.querySelector('.es-g'), v);
  }
  function grafica(fig, v) {
    var P = []; v.forEach(function (n, i) { if (i === v.length - 1 || v[i + 1].f !== n.f) P.push({ f: n.f, y: estimada(v.slice(0, i + 1)) }); });
    if (P.length < 2 || !fig.clientWidth) { fig.hidden = P.length < 2; if (fig.hidden) return; }
    var mx = Math.max(5, Math.ceil(Math.max.apply(null, P.map(function (p) { return p.y; })))), ctx = PC.chart.base(fig, { h: 190, m: { t: 14, r: 40, b: 28, l: 28 } });
    var fx = PC.chart.tiempo(P[0].f, P[P.length - 1].f, 6, ctx.iw - 6), fy = PC.chart.lineal(0, mx, ctx.ih, 0), ej = [0, mx / 2, mx];
    PC.chart.ejeY(ctx, fy, ej, function (x) { return PC.fmt.num(x); });
    PC.chart.ejeFechas(ctx, fx, P[0].f, P[P.length - 1].f);
    PC.svg('path', { 'class': 'es-li', d: P.map(function (p, i) { return (i ? 'L' : 'M') + fx(p.f).toFixed(1) + ' ' + fy(p.y).toFixed(1); }).join('') }, ctx.g);
    var pts = P.map(function (p) {
      var c = PC.svg('circle', { 'class': 'es-pt', cx: fx(p.f), cy: fy(p.y), r: 4.5 }, ctx.g);
      return { x: fx(p.f), y: fy(p.y), nodo: c, html: '<b>' + PC.fmt.num(p.y, 2) + '</b> el ' + PC.fmt.dia(p.f, 'larga') };
    });
    var u = P[P.length - 1]; PC.svg('text', { 'class': 'es-vl', x: fx(u.f) + 8, y: fy(u.y), 'dominant-baseline': 'middle', text: PC.fmt.num(u.y, 2) }, ctx.g);
    PC.chart.seleccion(ctx, pts);
    PC.chart.etiqueta(ctx, 'Nota estimada de examen: de ' + PC.fmt.num(P[0].y, 2) + ' a ' + PC.fmt.num(u.y, 2) + '.');
    PC.chart.tabla(fig, ['Fecha', 'Nota estimada'], P.map(function (p) { return [PC.fmt.dia(p.f), PC.fmt.num(p.y, 2)]; }));
  }
  function valida(n) {
    if (!/^\d{4}-\d\d-\d\d$/.test(n.f) || PC.iso(PC.fecha(n.f)) !== n.f || n.f > PC.hoyIso() || !NV[n.n] || !(Number.isInteger(n.t) && n.t >= 0 && n.t <= 45)) return 'Revisa el tema, el nivel y la fecha.';
    if (![n.p, n.a, n.x].every(function (k) { return Number.isInteger(k) && k >= 0; }) || n.p < 1 || n.p > 200) return 'Pon preguntas, aciertos y fallos con números enteros.';
    return n.a + n.x > n.p ? 'Aciertos y fallos suman más que las preguntas.' : '';
  }
  function guardar(v) { PC.store.set('estudio-notas', v); }
  function nid(v) { return v.reduce(function (m, n) { return Math.max(m, n.id || 0); }, 0) + 1; }
  function apuntar(fm) {
    var g = function (k) { var e = fm.elements[k].value; return e === '' ? NaN : +e; }, n = { f: fm.elements.f.value, t: g('t'), n: fm.elements.n.value, p: g('p'), a: g('a'), x: g('x') }, e = valida(n), v = notas();
    if (n.n === 's') n.t = 0;                 // un simulacro es de todos los temas
    if (e) return e;
    n.id = nid(v); v.push(n); guardar(v);
    return quien(n) + ': ' + PC.fmt.num(nota(n), 2) + '. ' + consejo(n);
  }
  function pegar(txt) {
    var v = notas(), mas = 0;
    txt.split('\n').forEach(function (l) {
      var m = /(\d{4}-\d\d-\d\d) \| (\d+|varios) \| ([fmas]) \| (\d+) \| (\d+) \| (\d+)/.exec(l); if (!m) return;
      var n = { f: m[1], t: m[2] === 'varios' ? 0 : +m[2], n: m[3], p: +m[4], a: +m[5], x: +m[6] };
      if (n.n === 's') n.t = 0;
      if (valida(n) || v.some(function (o) { return linea(o) === linea(n); })) return;
      n.id = nid(v); v.push(n); mas++;
    });
    if (mas) guardar(v);
    return mas ? 'Notas añadidas: ' + mas + '.' : 'No hay notas nuevas en lo que has pegado.';
  }

  var MENU = [['hoy', '📅', 'Hoy'], ['temario', '📖', 'Temario'], ['campus', '🎓', 'Campus'], ['psico', '🧠', 'Psicos'], ['claude', '💬', 'Claude'], ['voy', '📈', 'Cómo voy']];
  UI.t = { claude: 'dia', voy: 'dias', psico: 'nota' };
  function barra(g, v) { return '<div class="es-tabs" role="group" aria-label="Apartados">' + v.map(function (x) { return '<button type="button" data-es="tab" data-g="' + g + '" data-k="' + x[0] + '" aria-pressed="false"><span aria-hidden="true">' + x[1] + '</span>' + x[2] + '</button>'; }).join('') + '</div>'; }
  function pestanas(root) {
    [].forEach.call(root.querySelectorAll('[data-tab]'), function (d) { var x = d.getAttribute('data-tab').split(':'); d.hidden = UI.t[x[0]] !== x[1]; });
    [].forEach.call(root.querySelectorAll('[data-es="tab"]'), function (b) { b.setAttribute('aria-pressed', String(UI.t[b.getAttribute('data-g')] === b.getAttribute('data-k'))); });
  }
  function arriba(root) { var y = root.querySelector('#es-top').getBoundingClientRect().top + window.pageYOffset - 6; if (window.pageYOffset > y) window.scrollTo(0, y); }
  function vuelve(root) { return function (f, i, ok) {   // del lector a la tarea; ok: parte terminada
    if (f) UI.sel = f; if (ok && f && !hecho(f, i)) { marcar(f, i); PC.toast('✔ Tarea marcada como hecha'); }
    var c = crono(); if (ok && c && c.f === f && c.i === i) PC.store.set('estudio-crono', null);
    UI.ab = ok ? null : i; menu(root, 'hoy'); ira(root, ok ? null : i); }; }
  /* temas empezados: los que ya han salido en el plan y los que ha leído en la web; si no hay ninguno, el primero */
  function llevo(hoy) {
    var v = {}, L = PC.store.get('estudio-leido', null); DIAS.forEach(function (f) { if (f <= hoy) tareas(f).forEach(function (t) { if (t[0].replace('+', '') === 'b') v[t[1]] = 1; }); });
    Object.keys(L && typeof L === 'object' ? L : {}).forEach(function (k) { v[parseInt(k, 10)] = 1; }); v = Object.keys(v).map(Number).filter(function (n) { return n > 0 && n < 46; }).sort(function (a, b) { return a - b; });
    return v.length ? v : [1];
  }
  /* lo de hoy que se hace en el campus */
  function delCampus(hoy) { return tareas(hoy).filter(function (t) { return campus(t) && !extra(t); }).map(function (t) { var z = desafio(t), d = desc(t); return [corto(d[0]), t[0] === 'T' ? d[2] + ' min' : 'Desafío ' + z[0] + ', ' + z[1] + ' preguntas, nivel ' + z[2]]; }); }
  function abreLibro(root, f, i) { var l = libro(tareas(f)[i]); if (!l) return; if (l[1]) PC.temario.via(l[0], l[1], f, i).then(function () { menu(root, 'temario'); window.scrollTo(0, 0); arriba(root); }); else { PC.temario.ver(l[0]); menu(root, 'temario'); } }
  function aMedias(root) { var m = root.querySelector('#es-form'), p = root.querySelector('#es-peg'); return !!(m && (m.elements.a.value || m.elements.x.value || p.value)); }   // una nota a medio escribir
  function menu(root, k) {
    UI.m = k; pintar(root, aMedias(root)); arriba(root);
  }
  function pintar(root, sinNotas) {
    var hoy = PC.hoyIso();
    if (!UI.sel || UI.sel < PRIMERO || UI.sel > ULTIMO) UI.sel = hoy < PRIMERO ? PRIMERO : (hoy > ULTIMO ? ULTIMO : hoy);
    root.querySelector('#vt-estudio').textContent = PC.fmt.dia(hoy, 'larga') + (faseDe(hoy) ? ' · ' + faseDe(hoy) : '');
    UI.m = UI.m || 'hoy';
    [].forEach.call(root.querySelectorAll('[data-sub]'), function (d) { d.hidden = d.getAttribute('data-sub') !== UI.m; });
    [].forEach.call(root.querySelectorAll('[data-es="sub"]'), function (b) { b.setAttribute('aria-pressed', String(b.getAttribute('data-k') === UI.m)); });
    pestanas(root); pintarSemana(root, hoy); pintarDia(root, hoy); pintarMarca(root, hoy); pintarCrono(); pintarMensajes(root); pintarPendiente(root, hoy); if (!sinNotas) pintarNotas(root, hoy); pintarCamino(root, hoy);
    root.querySelector('#es-mosaico').innerHTML = PC.marcador.mosaico(hoy);
    if (UI.m === 'psico') PC.psico.montar(root.querySelector('#es-psico'), hoy, function (o) {
      UI.t.voy = 'notas'; menu(root, 'voy'); var fm = root.querySelector('#es-form'); ['p', 'a', 'x'].forEach(function (k) { fm.elements[k].value = o[k]; });
      fm.scrollIntoView({ block: 'center' }); fm.elements.t.focus({ preventScroll: true }); PC.toast('Elige el tema y toca «Apuntar la nota»');
    }, barra('psico', [['nota', '🧮', 'Mi nota'], ['duda', '🤔', '¿Contesto?'], ['reloj', '⏱️', 'Reloj'], ['hist', '📈', 'Historial']]), function () { pestanas(root); });
    if (UI.m === 'campus') { var hc = root.querySelector('#es-campus'), rc = function () { PC.campus.pintar(hc, delCampus(hoy)); }; PC.campus.montar(hc, rc, { arriba: function () { arriba(root); }, temas: function () { return llevo(PC.hoyIso()); }, nombres: function () { var v = []; for (var n = 1; n < 46; n++) v.push(tema(n)); return v; }, abreTema: function (n) { PC.temario.ver(n); menu(root, 'temario'); window.scrollTo(0, 0); } }); rc(); }
    if (UI.m !== 'temario' || !PC.temario.leyendo()) root.querySelector('#es-raiz').classList.remove('leyendo');
    if (UI.m === 'temario') PC.temario.pintar(root.querySelector('#es-temario'));
    pestanas(root);
  }

  function init(root) {
    var raiz = root.querySelector('#es-raiz');
    PC.marcador.usa({ desde: E.desde, minimas: minimas, hecho: function (f, i) { return hecho(f, i); }, marcar: marcar, lunes: lunesDe, corto: function (f, i) { return corto(desc(tareas(f)[i])[0]); } });
    raiz.innerHTML =
      '<header class="es-ban" id="es-ban"><img src="img/emblema.webp" alt="Emblema del Cuerpo Nacional de Policía" width="42" height="52"><div><b>Escala Básica</b><small>44.ª promoción · camino a la placa</small></div></header>' +
      '<div id="es-top"></div><nav class="es-sub" aria-label="Menú de Estudio">' + MENU.map(function (x) { return '<button type="button" data-es="sub" data-k="' + x[0] + '" aria-pressed="false"><span aria-hidden="true">' + x[1] + '</span>' + x[2] + '</button>'; }).join('') + '</nav>' +
      '<div data-sub="hoy"><section class="card es-semana" aria-label="Semana de estudio"><div class="es-cab"><button type="button" class="icon-btn es-ant" data-es="ant" aria-label="Semana anterior">' + PC.icon('flecha') + '</button>' +
      '<div class="es-cab-t"><b id="es-sem-t"></b><small class="muted" id="es-sem-c"></small></div>' +
      '<button type="button" class="icon-btn" data-es="sig" aria-label="Semana siguiente">' + PC.icon('flecha') + '</button></div>' +
      '<div class="week" id="es-week" role="group" aria-label="Días de la semana"></div>' +
      '<div class="es-ley" role="group" aria-label="Ver solo un tipo de tarea">' + [['li', 'Libro'], ['vi', 'Vídeo'], ['de', 'Repaso'], ['te', 'Test'], ['cl', 'De Claude'], ['ps', 'Psicotécnicos']].map(function (x) { return '<button type="button" data-es="ley" data-k="' + x[0] + '" aria-pressed="false"><i class="es-k-' + x[0] + '"></i>' + x[1] + '</button>'; }).join('') + '</div></section>' +
      '<section class="card es-dia" id="es-dia" aria-live="polite"></section>' +
      '<section class="card es-marca" id="es-marca" aria-label="Cómo ha ido el día"></section>' +
      '</div><div data-sub="temario" id="es-temario" hidden></div><div data-sub="campus" id="es-campus" hidden></div><div data-sub="psico" id="es-psico" hidden></div>' +
      '<div data-sub="claude" hidden>' + barra('claude', [['dia', '📨', 'De hoy'], ['o0', '🙋‍♀️', 'Dudas'], ['o1', '➕', 'Preguntas'], ['o2', '📊', 'Cómo voy'], ['o3', '⏳', 'Tiempo']]) +
      '<section class="card es-msj" id="es-msj" data-tab="claude:dia" aria-label="Escribe a Claude"></section><div id="es-otros"></div></div>' +
      '<div data-sub="voy" hidden>' + barra('voy', [['dias', '🧩', 'Mis días'], ['notas', '📝', 'Notas'], ['pend', '😓', 'Pendiente'], ['camino', '🗺️', 'Camino']]) +
      '<section class="card" id="es-mosaico" data-tab="voy:dias"></section><section class="card es-pend" id="es-pend" data-tab="voy:pend"></section>' +
      '<section class="card es-notas" id="es-notas" data-tab="voy:notas"></section><section class="card es-camino" id="es-camino" data-tab="voy:camino"></section></div>' +
      '<p class="es-cred">Página personal de estudio: no es de la Policía Nacional ni de ACRAPOL. Emblema: «Emblema del Cuerpo Nacional de Policía», de David Ll L, Wikimedia Commons, <a href="https://creativecommons.org/licenses/by-sa/4.0/deed.es" target="_blank" rel="noopener noreferrer">CC BY-SA 4.0</a>.</p>' +
      '<div class="es-cron" id="es-cron" role="timer" hidden></div>';
    PC.temario.montar(root.querySelector('#es-temario'), { arriba: function () { arriba(root); }, vuelve: vuelve(root), sigue: function () { if (UI.via) { var u = UI.via; UI.via = null; abreLibro(root, u[0], u[1]); } else pintar(root, true); },
      temaDeHoy: function () { var h = PC.hoyIso(), q = null; for (var k = 0; k < 14 && !q; k++) tareas(PC.sumarDias(h, k)).forEach(function (t) { var l = libro(t); if (!q && l && t[0] === 'b') q = l[0]; }); return q; } });
    raiz.addEventListener('change', function (e) {
      var b = e.target.closest('[data-res]'); if (!b) return;
      var i = b.getAttribute('data-res'), v = PC.store.get('estudio-des-' + UI.sel, null), w = resul(UI.sel, i).slice(), z = desafio(tareas(UI.sel)[i]);
      if (!v || typeof v !== 'object') v = {};
      [].forEach.call(root.querySelectorAll('[data-res="' + i + '"]'), function (x, k) { w[k] = x.value === '' ? null : Math.max(0, Math.round(+x.value) || 0); });
      if (w[0] != null && w[1] != null && w[2] == null && w[0] + w[1] <= z[1]) w[2] = z[1] - w[0] - w[1];
      v[i] = w; PC.store.set('estudio-des-' + UI.sel, v);
      [].forEach.call(root.querySelectorAll('[data-res="' + i + '"]'), function (x, k) { x.value = w[k] == null ? '' : w[k]; });
      var su = w.reduce(function (a, x) { return a + (x || 0); }, 0);
      PC.toast(su > z[1] ? 'Suman ' + su + ' y el Desafío es de ' + z[1] : 'Apuntado: saldrá en el mensaje del domingo'); pintarMensajes(root);
    });
    raiz.addEventListener('click', function (e) {
      try {
        var b, hoy = PC.hoyIso();
        if ((b = e.target.closest('#es-week button'))) {
          if (UI.sel === b.getAttribute('data-f')) { ira(root, null); return; }
          UI.sel = b.getAttribute('data-f'); UI.ab = null;
        }
        else if ((b = e.target.closest('[data-es="ant"]'))) { UI.sel = PC.sumarDias(lunesDe(UI.sel), -7); UI.ab = null; }
        else if ((b = e.target.closest('[data-es="sig"]'))) { UI.sel = PC.sumarDias(lunesDe(UI.sel), 7); UI.ab = null; }
        else if ((b = e.target.closest('[data-es="dant"]'))) { UI.sel = PC.sumarDias(UI.sel, -1); UI.ab = null; }
        else if ((b = e.target.closest('[data-es="dsig"]'))) { UI.sel = PC.sumarDias(UI.sel, 1); UI.ab = null; }
        else if ((b = e.target.closest('[data-ir]'))) { UI.sel = b.getAttribute('data-ir'); UI.m = 'hoy'; UI.ab = b.hasAttribute('data-n') ? +b.getAttribute('data-n') : null; pintar(root, true); arriba(root); ira(root, b.getAttribute('data-n')); return; }
        else if ((b = e.target.closest('.es-t'))) {
          marcar(UI.sel, +b.getAttribute('data-i')); UI.ab = null;
          var cm = crono(); if (cm && cm.f === UI.sel && cm.i === +b.getAttribute('data-i') && hecho(cm.f, cm.i)) PC.store.set('estudio-crono', null);
          if (minimas(UI.sel).length && minimas(UI.sel).every(function (i) { return hecho(UI.sel, i); })) PC.toast('🎉 ¡Día completo!'); }
        else if ((b = e.target.closest('[data-es="entero"]'))) { var gl = b.parentNode.querySelector('.es-glo').classList.toggle('largo'); b.textContent = gl ? 'Ver el mensaje entero' : 'Ver menos'; return; }
        else if ((b = e.target.closest('[data-es="msj"]'))) {
          PC.copiar(UI.msj[+b.getAttribute('data-k')] || '');
          var bt = b.parentNode.querySelector('.btn'); if (bt) { bt.textContent = 'Copiado ✔ Ahora, pégalo en el chat'; setTimeout(function () { bt.innerHTML = PC.icon('copiar', 'sm') + 'Copiar'; }, 4000); }
          return;
        }
        else if ((b = e.target.closest('[data-es="ley"]'))) { UI.k = UI.k === b.getAttribute('data-k') ? '' : b.getAttribute('data-k'); pintarSemana(root, hoy); return; }
        else if ((b = e.target.closest('[data-es="sub"]'))) {
          var sk = b.getAttribute('data-k'); if (b.getAttribute('data-t')) UI.t[sk] = b.getAttribute('data-t');
          if (UI.m === sk) { if (sk === 'temario') PC.temario.indice(); if (sk === 'campus') { PC.campus.inicio(); root.querySelector('#es-campus').innerHTML = ''; } if (sk === 'hoy') { UI.sel = hoy; UI.ab = null; } if (UI.t[sk]) UI.t[sk] = { claude: 'dia', voy: 'dias', psico: 'nota' }[sk]; menu(root, sk); window.scrollTo({ top: 0, behavior: PC.reduceMotion() ? 'auto' : 'smooth' }); return; }
          if (sk === 'claude') UI.t.claude = 'dia';
          menu(root, sk); return;
        }
        else if ((b = e.target.closest('[data-es="tab"]'))) { UI.t[b.getAttribute('data-g')] = b.getAttribute('data-k'); pestanas(root); if (b.getAttribute('data-k') === 'notas' && !aMedias(root)) pintarNotas(root, hoy); arriba(root); return; }
        else if ((b = e.target.closest('[data-es="leer"]'))) { var li = +b.getAttribute('data-i'); if (!PC.temario.hay()) UI.via = [UI.sel, li]; abreLibro(root, UI.sel, li); return; }
        else if ((b = e.target.closest('[data-es="go"]'))) {
          var gi = +b.getAttribute('data-i'), gt = tareas(UI.sel)[gi];
          if (gt[0].replace('+', '') === 'b' && PC.temario.hay()) { abreLibro(root, UI.sel, gi); return; }
          UI.ab = b.getAttribute('aria-expanded') === 'true' ? -1 : gi; var gy = b.getBoundingClientRect().top; pintar(root, true); var g2 = root.querySelector('.es-go[data-i="' + gi + '"]'); if (g2) window.scrollBy(0, g2.getBoundingClientRect().top - gy); return;
        }
        else if (e.target.closest('[data-es="calc"]')) { PC.psico.fijar({ k: 'psi', f: UI.sel < hoy ? UI.sel : hoy }); menu(root, 'psico'); return; }
        else if ((b = e.target.closest('[data-es="libre"]'))) { libre(+b.getAttribute('data-min'), 'Psicotécnicos, ' + b.getAttribute('data-min') + ' min'); return; }
        else if ((b = e.target.closest('[data-mk]'))) {
          var mk = b.getAttribute('data-mk'), me = PC.marcador.estado(UI.sel), md = PC.marcador.de(UI.sel);
          if (me === mk && !md) { PC.toast('Está todo marcado: el día ya sale como «Todo»'); return; }
          if (me === 'todo' && mk !== 'todo' && !(md && md.a && md.a.length)) { PC.toast('Tienes todas las tareas marcadas. Desmarca arriba las que no hiciste'); return; }
          PC.marcador.poner(UI.sel, me === mk ? '' : mk); if (me !== mk) PC.toast(mk === 'todo' ? '🤩 Tareas marcadas. ¡Día completo!' : 'Apuntado');
          var y0 = b.getBoundingClientRect().top; pintar(root, true); var b2 = root.querySelector('[data-mk="' + mk + '"]'); if (b2) window.scrollBy(0, b2.getBoundingClientRect().top - y0); return;
        }
        else if ((b = e.target.closest('[data-mr]'))) { var mq = PC.marcador.de(UI.sel) || {}; PC.marcador.poner(UI.sel, 'nada', mq.r === b.getAttribute('data-mr') ? '' : b.getAttribute('data-mr')); }
        else if (e.target.closest('[data-mkc]')) { PC.copiar(PC.marcador.mensaje(UI.sel, hoy)); return; }
        else if (e.target.closest('[data-mk5]')) { libre(5, 'Rescate: una página o un Desafío de 10', 1); return; }
        else if (e.target.closest('[data-es="rhecho"]')) { var rc = crono(); PC.store.set('estudio-crono', null); if (rc) { if (PC.marcador.estado(rc.f) !== 'todo') PC.marcador.poner(rc.f, 'poco'); UI.sel = rc.f; } PC.toast('De «No he podido» a «Un poco» 🌱'); }
        else if ((b = e.target.closest('[data-es="ini"]'))) { empieza(UI.sel, +b.getAttribute('data-i')); return; }
        else if (e.target.closest('[data-es="emp"]')) {
          var sg = minimas(UI.sel).filter(function (i) { return !hecho(UI.sel, i); })[0], fi = sg != null; if (!fi) return;
          empieza(UI.sel, sg); UI.ab = sg; pintar(root, true);
          if (tareas(UI.sel)[sg][0] === 'b' && PC.temario.hay()) abreLibro(root, UI.sel, sg); else ira(root, sg);
          return;
        }
        else if (e.target.closest('[data-es="cquita"]')) { PC.store.set('estudio-crono', null); pintarCrono(); return; }
        else if (e.target.closest('[data-es="cpausa"]')) {
          var cr = crono(); if (cr) { if (cr.pausa != null) { cr.fin = Date.now() + cr.pausa; cr.pausa = null; } else cr.pausa = Math.max(1, cr.fin - Date.now()); PC.store.set('estudio-crono', cr); } pintarCrono(); return;
        }
        else if (e.target.closest('[data-es="checho"]')) { var ch = crono(); if (ch) { if (!hecho(ch.f, ch.i)) marcar(ch.f, ch.i); UI.sel = ch.f; PC.toast('Tarea marcada como hecha'); } PC.store.set('estudio-crono', null); }
        else if (e.target.closest('[data-es="retraso"]')) { PC.copiar(retraso(hoy)); return; }
        else if ((b = e.target.closest('[data-es="borra"]'))) {
          if (b.getAttribute('data-ok') !== '1') { b.setAttribute('data-ok', '1'); b.textContent = '¿Seguro?'; b.setAttribute('aria-label', '¿Seguro? Vuelve a tocar para borrar esta nota'); return; }
          UI.abre = true; UI.av = 'Nota borrada.'; guardar(notas().filter(function (n) { return String(n.id) !== b.getAttribute('data-id'); })); pintarNotas(root, hoy); return;
        }
        else if (e.target.closest('[data-es="ncopia"]')) { PC.copiar(notas().map(linea).join('\n') || 'Sin notas'); return; }
        else if (e.target.closest('[data-es="npega"]')) { UI.av = pegar(root.querySelector('#es-peg').value); pintarNotas(root, hoy); return; }
        else return;
        pintar(root, true);
      } catch (x) { if (PC._err) PC._err('cristina · estudio', x); }
    });
    raiz.addEventListener('submit', function (e) {
      if (e.target.id !== 'es-form') return;
      e.preventDefault();
      try {
        var n = notas().length; UI.av = apuntar(e.target);
        if (notas().length > n) { UI.f = notas().slice(-1)[0] && e.target.elements.f.value; pintarNotas(root, PC.hoyIso()); } else root.querySelector('#es-av').textContent = UI.av;
      } catch (x) { if (PC._err) PC._err('cristina · notas', x); }
    });
    pintar(root);
  }

  PC.vista('estudio', { init: init, show: function () {
    var r = document.getElementById('v-estudio'); pintar(r, aMedias(r));
  }, repintar: function () { pintar(document.getElementById('v-estudio')); } });
})();
