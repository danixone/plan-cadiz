/* 70_estudio.js · pestaña «Estudio» de la web de Cristina. La lleva la sesión del estudio (web/cristina/doc/integracion-estudio.md, §5).
   · El plan sale de PC.D.estudio (datos/cristina/estudio.json), que genera el pipeline de la oposición y es PÚBLICO:
     solo temas, tareas y minutos. Nada de horas, trabajo, sueño, salud ni lugares.
   · Lo que marca Cristina se guarda solo en este móvil (PC.store «estudio-AAAA-MM-DD» → índices de tareas hechas).
     «Copiar para el tutor» lo convierte en el parte diario que pega en el chat del estudio.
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
    if (c === 'b') return ['Tema ' + t[1] + ', parte ' + t[2] + ' de ' + t[3] + (/[ay]/.test(t[5]) ? ': apartados ' : ': apartado ') + t[5], 'Libro de temas, desde la página ' + t[6] + '. Lee un apartado, cierra el libro y cuenta en voz alta lo que recuerdas; después compruébalo. Pon ? en lo que no entiendas.', t[4], 'editar'];
    if (c === 'w') return t[3] ? ['Tema ' + t[1] + ': lo que te falta de la clase', 'Primero los trozos que tienes con ?; después, lo que no habías visto. A 1,25x.', t[2], 'video'] :
      ['Tema ' + t[1] + ': vídeo de dudas', 'Solo los trozos de la clase que tienes con ?, a 1,25x. Al acabar, explícalos sin mirar.', t[2], 'video'];
    /* dos plataformas distintas: la página de ACRAPOL (3 tests de 50 por tema, 2 intentos) y Desafíos (10, 20 o 30 preguntas, sin límite) */
    var CUAD = 'Cuadernillo que te prepara el tutor con preguntas de otros exámenes: 30 preguntas en 15 minutos, sin libro. ';
    if (c === 'M') return ['Modelo de examen del tema ' + (t[1] || 'que peor lleves') + ', ' + t[2] + ' preguntas', CUAD + 'Mándale las letras y lee su corrección.', t[3], 'examen'];
    if (c === 'T') {
      if (t[4] === 'M') return ['Modelo de examen del tema ' + t[1] + ', 30 preguntas', CUAD + 'Cierra el tema sin gastar tu segundo intento de la página. Antes, 5 min de hoja en blanco. Mándale las letras y lee su corrección.', t[3], 'examen'];
      if (t[4] === 'D') return ['Desafío de 30 del tema ' + t[1] + ', nivel ' + NIV[t[2]], 'En Desafíos, para cerrar el tema sin gastar tu segundo intento de la página. 5 min de hoja en blanco, 15 de test y el resto, leer la justificación de cada fallo y cada blanco. Captura las 30 corregidas para el tutor.', t[3], 'examen'];
      var ini = t[4] === 2 ? 'En la página de ACRAPOL, segundo y último intento. Antes, relee lo que fallaste. ' : 'En la página de ACRAPOL, primer intento. ';
      return ['Test de nivel ' + NIV[t[2]] + ' del tema ' + t[1] + ', 50 preguntas', ini + (t[2] === 'f' ? '5 min de hoja en blanco, 25 de test' : '25 min de test') + ' y el resto, leer la justificación de cada fallo y cada blanco. Captura las 50 corregidas para el tutor.', t[3], 'examen'];
    }
    if (c === 'q') {
      if (t[4]) return ['Repaso corto: acaba de corregir el test del tema ' + t[4], 'Primero, los fallos y blancos que te quedaron. Después, ' + (t[1].length ? 'el Desafío' : t[3] ? '5 min sin mirar sobre lo último del tema ' + t[3] : 'cuéntate los que más te costaron') + '.', t[2], 'temporizador'];
      return ['Repaso corto' + (t[3] ? ' de lo último del tema ' + t[3] : '') + (t[1].length ? (t[3] ? ' y ' : ' ') + delos(t[1]) : ''),
        t[1].length && !t[3] ? '10 min de Desafío y 5 de leer los fallos.' : 'Primero 5 min sin mirar: escribe lo que recuerdas' + (t[3] ? ' del tema ' + t[3] : '') + '. Después, ' + (t[1].length ? 'el Desafío' : 'mira en el libro lo que te faltó') + '.', t[2], 'temporizador'];
    }
    if (c === 'Q' && t[6] === 'M') return ['Modelo de examen combinado ' + delos(t[1]), CUAD + 'Hace de repaso largo. Mándale las letras y lee su corrección.', t[2], 'examen'];
    if (c === 'Q') return ['Repaso largo ' + delos(t[1]), (t[1].length > 1 ? 'Hoja en blanco del que peor lleves' : 'Hoja en blanco') + ', 5 min. Después, el Desafío y sus fallos.', t[2], 'lista'];
    if (c === 'L') return t[1] === 'a' ? ['Test de tus acertadas', '30 preguntas que ya acertaste: 15 de tu Libro de aciertos y 15 gemelas, que preguntan lo mismo de otra forma. Sin mirar el solucionario. Manda las letras al tutor: la que falles pasa al Libro de errores.', t[2], 'examen'] :
      t[1] === 'g' ? ['Preguntas gemelas', 'Las de tu Libro de gemelas que aún no has hecho, por este orden: de las falladas, de las blancas y de las acertadas. Manda las letras al tutor.', t[2], 'examen'] :
      ['Test de tus libros', (t[2] > 15 ? 30 : 20) + ' preguntas que te prepara el tutor: ' + (t[2] > 15 ? '22 de fallos y blancas y 8' : '15 de fallos y blancas y 5') + ' de acertadas. Una semana, las mismas preguntas; la siguiente, sus gemelas. Mándale las letras. Si aún no hay, un Desafío de 10 de tu último tema, nivel bajo.', t[2], 'examen'];
    if (c === 'A') return ['Ajuste: ponte al día', 'Por este orden: repetir un test bajo con menos de 5 (antes, relee lo que fallaste), o recuperar algo pendiente.', t[1], 'reloj'];
    if (c === 'V') return ['Segunda vuelta del tema ' + t[1], tema(t[1]) + '. Lo marcado con placa, los trucos y su bloque del Libro de errores. Los 10 últimos minutos, el Desafío.', t[2], 'lista'];
    if (c === 'C') return ['Corrección del simulacro', 'Manda las letras al tutor y lee su corrección: fallos, blancos y dudas.', t[1] || 60, 'lista'];
    if (c === 'E') return ['Libro de errores', 'Un bloque sin mirar el solucionario, empezando por lo que has fallado más de una vez.', t[1], 'lista'];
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
    if (c === 's' && t[2] === 'm') return ['Simulacro a tu medida, ' + t[1] + ' preguntas', 'Lo prepara el tutor con los temas que ya has cerrado: cada uno, con las preguntas que le tocan en un examen de 100. Tienes ' + Math.round(t[1] / 2) + ' minutos, seguidos y con ? en las dudas.', t[3], 'examen'];
    if (c === 's') return ['Simulacro de 100 preguntas' + (t[4] ? ': ' + t[4] : ''), (/oficial/.test(t[4] || '') ? 'Un examen oficial de verdad.' : 'Un simulacro completo de la promoción anterior.') + ' Pídeselo al tutor. 50 minutos, con ? en las dudas.', 60, 'examen'];
    if (c === 'k') return ['Colchón', 'Lo que no salió esta semana. Si vas al día, el Desafío, y el resto, libre.', 60, 'descanso'];
    if (c === 'R') return ({ s: ['Repaso de la semana', 'Relee tus esquemas de lo visto.', 30], e: ['Repaso de esquemas', 'Los de los últimos temas.', 45],
      l: ['Libro de errores', 'El bloque más antiguo sin repasar.', 60], c: ['Corrección del simulacro', 'Fallos, blancos y dudas.', 60] })[t[1]].concat('lista');
    return [c, '', 0, 'info'];
  }
  function extra(t) { return t[0].charAt(0) === '+'; }
  function fijo(t) { return t[0] === 'h'; }   /* «h»: ya hecho, apuntado por el tutor con el parte diario */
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
    var l = lunesDe(UI.sel), S = semanaDe(UI.sel), dias = semana(l), c = cuenta(dias);
    root.querySelector('#es-sem-t').textContent = 'Del ' + PC.fmt.dia(l, 'dm') + ' al ' + PC.fmt.dia(dias[6], 'dm') + (S ? ' · ' + FASE[S[1]] : '');
    root.querySelector('#es-sem-c').textContent = c.m ? c.h + ' de ' + c.m + ' tareas hechas' : 'sin tareas';
    root.querySelector('#es-week').innerHTML = dias.map(function (f, i) {
      var m = minimas(f), H = hechas(f), cls = [], ok = m.length && m.every(function (x) { return hecho(f, x, H); });
      if (f === hoy) cls.push('today'); else if (!m.length) cls.push('rest'); else if (ok) cls.push('done'); else if (f < hoy) cls.push('miss');
      var lab = PC.fmt.dia(f, 'larga') + (bloqueado(f) ? ', sin estudio' : (m.length ? ', ' + m.length + ' tareas' : ', descanso')) + (ok ? ', hecho' : '');
      return '<button type="button" class="' + cls.join(' ') + '" data-f="' + f + '" aria-pressed="' + (f === UI.sel) + '"' + (f === hoy ? ' aria-current="date"' : '') +
        ' aria-label="' + esc(lab) + '"><span aria-hidden="true">' + LETRA[i] + '</span><b aria-hidden="true">' + (+f.slice(8)) + '</b>' +
        PC.icon(ok ? 'check' : (m.length ? 'examen' : 'descanso')) + '</button>';
    }).join('');
    root.querySelector('[data-es="ant"]').disabled = l <= lunesDe(PRIMERO);
    root.querySelector('[data-es="sig"]').disabled = l >= lunesDe(E.hasta);
  }

  function pintarDia(root, hoy) {
    var f = UI.sel, T = tareas(f), H = hechas(f), host = root.querySelector('#es-dia');
    var mins = T.reduce(function (a, t) { return a + (extra(t) ? 0 : desc(t)[2]); }, 0);
    var cuando = f === hoy ? 'Hoy' : PC.fmt.dia(f, 'larga').replace(/^./, function (x) { return x.toUpperCase(); });
    var tit, sub;
    if (bloqueado(f)) { tit = cuando + ': sin estudio'; sub = 'Día libre en el plan.'; }
    else if (!T.length) { tit = cuando + (f < E.desde ? ': nada apuntado' : ': descanso'); sub = f < E.desde ? 'De ese día no hay datos.' : 'No hay nada de estudio.'; }
    else {
      var pri = T.filter(function (t) { return 'bwTMVsE'.indexOf(t[0]) >= 0; })[0] || T.filter(function (t) { return !extra(t) && !fijo(t); })[0] || T.filter(function (t) { return !extra(t); })[0] || T[0];
      tit = cuando + ': ' + desc(pri)[0].replace(/^./, function (x) { return x.toLowerCase(); });
      sub = (mins ? minTxt(mins) + (f < E.desde ? '' : ' de mínimo') : (T.every(fijo) ? 'Hecho, según tu parte' : 'Solo si da tiempo')) + (T.length > 1 ? ' · ' + T.length + ' tareas' : '');
    }
    var h = ['<div class="es-dcab"><button type="button" class="icon-btn es-ant" data-es="dant" aria-label="Día anterior"' + (f <= PRIMERO ? ' disabled' : '') + '>' + PC.icon('flecha') + '</button>' +
      '<div class="card-h"><div class="t"><h2>' + esc(tit) + '</h2><small>' + esc(sub) + '</small></div></div>' +
      '<button type="button" class="icon-btn" data-es="dsig" aria-label="Día siguiente"' + (f >= ULTIMO ? ' disabled' : '') + '>' + PC.icon('flecha') + '</button></div>'];
    if (T.length) {
      var orden = T.map(function (t, i) { return i; }).sort(function (a, b) { return (extra(T[a]) - extra(T[b])) || (a - b); });
      h.push('<ul class="es-l">' + orden.map(function (i) {
        var t = T[i], d = desc(t), on = hecho(f, i, H), z = desafio(t);
        return '<li><button type="button" class="es-t' + (on ? ' on' : '') + '" data-i="' + i + '" aria-pressed="' + on + '">' +
          '<span class="es-c" aria-hidden="true">' + (on ? PC.icon('check', 'sm') : '') + '</span>' +
          '<span class="es-tx"><b>' + esc(d[0]) + '</b><small>' + esc(d[1]) + '</small>' + (z ? '<span class="es-des"><b>Desafío</b> ' + esc(z[0]) + ' · <b>' + z[1] + ' preguntas</b> · nivel <b>' + esc(z[2]) + '</b></span>' : '') + '</span>' +
          '<span class="es-m">' + (d[2] ? '<span class="num">' + d[2] + ' min</span>' : (fijo(t) ? '<span class="chip ok">hecho</span>' : '')) + (extra(t) ? '<span class="chip sup">si da tiempo</span>' : '') + '</span></button></li>';
      }).join('') + '</ul>');
      h.push('<div class="es-pie"><button type="button" class="btn sec" data-es="copiar">' + PC.icon('copiar', 'sm') + 'Copiar para el tutor</button>' +
        '<small class="muted">Lo que marcas se queda en este móvil.</small></div>');
    }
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
      '<li><b>Desafíos:</b> sin límite, para los repasos. Elige los temas, el nivel y las preguntas que pone cada día: 10 o 20 en el repaso corto y 30 en el largo. Nivel bajo la primera semana del tema, medio hasta el mes y avanzado después. Al tutor, el resultado y las capturas de los fallos y las blancas.</li>' +
      '<li>¿Cinco minutos sueltos? Un Desafío de 10 desde el móvil, nivel bajo, de un tema que ya hayas cerrado. Es extra: no cuenta como tarea.</li>' +
      '<li>Cada tema vuelve al día siguiente, a los 3 días, a la semana, a las 2 semanas, al mes, a los 2 meses y a los 4. Puede moverse si coinciden muchos. El test medio cuenta como uno de esos repasos.</li>' +
      '<li><b>Modelos de examen:</b> cuadernillos que prepara el tutor con preguntas de otros exámenes. Combinados, un domingo de cada cuatro, en lugar del Desafío. De un solo tema, en las semanas de ajuste, con el que peor lleves, y en la segunda vuelta, con los dos que más caen.</li>' +
      '<li><b>Simulacros a tu medida:</b> el primer domingo de mes, de febrero a julio, solo con temas cerrados. Crecen contigo: de ' + medida(0) + ' preguntas a ' + medida(1) + '. <b>Los de 100,</b> desde el ' + PC.fmt.dia(primero100(), 'dm') + ', con el temario acabado.</li>' +
      '<li><b>Tus tres libros</b> se hacen con los tests de la página y los modelos que pases al tutor. Errores (falladas y blancas), aciertos y gemelas. El de gemelas pregunta lo mismo de otra forma y lleva tres partes: de las falladas, de las blancas y de las acertadas.</li>' +
      '<li><b>Lo acertado también se repasa,</b> para que no se olvide: 5 preguntas cada semana y 30 al mes, la mitad gemelas.</li>' +
      '<li>El documento de ACRAPOL de cada tema sirve para buscar lo que te pregunte un test y no encuentres en el libro.</li>' +
      '<li>Hay tres semanas sin tema nuevo, para ponerte al día.</li>' +
      '<li>En un test, contesta si puedes descartar una opción. Si no descartas ninguna, en blanco.</li>' +
      '<li>Si un día no puedes con todo, haz solo el repaso corto. Si ese día solo hay test, pásalo al colchón del domingo.</li>' +
      '<li>Para librar el domingo por la tarde: el sábado haz lo suyo más el repaso largo y los psicotécnicos del domingo. Queda el resto para el domingo por la mañana.</li>' +
      '<li>Los tests que mande la academia de temas que aún no te tocan, guárdalos para cuando llegues: solo tienen dos intentos.</li>' +
      '</ul><p class="muted">Plan generado el ' + PC.fmt.dia(E.gen, 'dm') + '.</p></div></details>';
  }

  function parte(f) {
    var T = tareas(f), H = hechas(f), si = [], no = [];
    T.forEach(function (t, i) { var d = desc(t)[0] + (extra(t) ? ' (si da tiempo)' : ''); (hecho(f, i, H) ? si : no).push(d); });
    var c = cuenta(semana(lunesDe(f))), p = pendientes(f);
    return 'Estudio, ' + PC.fmt.dia(f) + '\nHecho: ' + (si.join('; ') || 'nada') + '\nSin hacer: ' + (no.join('; ') || 'nada') +
      '\nSemana: ' + c.h + ' de ' + c.m + ' tareas mínimas.' +
      '\nPendiente de días anteriores: ' + (p.map(function (x) { return PC.fmt.dia(x[0], 'dm') + ', ' + x[1]; }).join('; ') || 'nada') + '.' +
      notas().filter(function (n) { return n.f === f; }).map(function (n) { return '\nNota: ' + linea(n); }).join('');
  }

  function pendientes(hoy) {
    var lista = [], f = PC.sumarDias(hoy, -14);
    if (f < E.desde) f = E.desde;
    for (; f < hoy; f = PC.sumarDias(f, 1)) {
      var T = tareas(f), H = hechas(f);
      minimas(f).forEach(function (i) { if (T[i][0] !== 'q' && !hecho(f, i, H)) lista.push([f, desc(T[i])[0]]); });
    }
    return lista;
  }

  /* lo mínimo sin marcar de los 14 días anteriores a hoy, sin los repasos cortos (no se recuperan); cada fila lleva a su día */
  function pintarPendiente(root, hoy) {
    var lista = pendientes(hoy);
    var host = root.querySelector('#es-pend');
    host.innerHTML = '<div class="card-h"><div class="ic">' + PC.icon(lista.length ? 'alerta' : 'check') + '</div><div class="t"><h2>' +
      (lista.length ? 'Te quedan ' + lista.length + ' tarea' + (lista.length > 1 ? 's' : '') + ' de días anteriores' : 'Nada pendiente de días anteriores') +
      '</h2><small>' + (lista.length ? (lista.length > 6 ? 'Estas son las 6 primeras. Avisa al tutor para recolocar el plan.' : 'Toca una para ir a su día y marcarla si ya la hiciste.') : 'Se cuenta desde el ' + PC.fmt.dia(E.desde, 'dm') + ', cuando empezó este plan.') + '</small></div></div>' +
      (lista.length ? '<ul class="es-pl">' + lista.slice(0, 6).map(function (x) {
        return '<li><button type="button" data-ir="' + x[0] + '"><span class="num">' + esc(PC.fmt.dia(x[0])) + '</span>' + esc(x[1]) + '</button></li>'; }).join('') + '</ul>' : '');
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
    if (n.n === 'f' && n.p >= 50) t.push(nota(n) < 5 ? 'Relee los apartados de tus fallos y avisa al tutor: se repite en unos días.' : 'Superado: el tema pasa a los repasos.');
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

  function pintar(root, sinNotas) {
    var hoy = PC.hoyIso();
    if (!UI.sel || UI.sel < PRIMERO || UI.sel > ULTIMO) UI.sel = hoy < PRIMERO ? PRIMERO : (hoy > ULTIMO ? ULTIMO : hoy);
    root.querySelector('#vt-estudio').textContent = PC.fmt.dia(hoy, 'larga') + (faseDe(hoy) ? ' · ' + faseDe(hoy) : '');
    pintarSemana(root, hoy); pintarDia(root, hoy); pintarPendiente(root, hoy); if (!sinNotas) pintarNotas(root, hoy); pintarCamino(root, hoy);
  }

  function init(root) {
    var raiz = root.querySelector('#es-raiz');
    raiz.innerHTML =
      '<section class="card es-semana" aria-label="Semana de estudio"><div class="es-cab"><button type="button" class="icon-btn es-ant" data-es="ant" aria-label="Semana anterior">' + PC.icon('flecha') + '</button>' +
      '<div class="es-cab-t"><b id="es-sem-t"></b><small class="muted" id="es-sem-c"></small></div>' +
      '<button type="button" class="icon-btn" data-es="sig" aria-label="Semana siguiente">' + PC.icon('flecha') + '</button></div>' +
      '<div class="week" id="es-week" role="group" aria-label="Días de la semana"></div></section>' +
      '<section class="card es-dia" id="es-dia" aria-live="polite"></section>' +
      '<section class="card es-pend" id="es-pend"></section>' +
      '<section class="card es-notas" id="es-notas"></section>' +
      '<section class="card es-camino" id="es-camino"></section>';
    raiz.addEventListener('click', function (e) {
      try {
        var b, hoy = PC.hoyIso();
        if ((b = e.target.closest('#es-week button'))) { UI.sel = b.getAttribute('data-f'); }
        else if ((b = e.target.closest('[data-es="ant"]'))) { UI.sel = PC.sumarDias(lunesDe(UI.sel), -7); }
        else if ((b = e.target.closest('[data-es="sig"]'))) { UI.sel = PC.sumarDias(lunesDe(UI.sel), 7); }
        else if ((b = e.target.closest('[data-es="dant"]'))) { UI.sel = PC.sumarDias(UI.sel, -1); }
        else if ((b = e.target.closest('[data-es="dsig"]'))) { UI.sel = PC.sumarDias(UI.sel, 1); }
        else if ((b = e.target.closest('[data-ir]'))) { UI.sel = b.getAttribute('data-ir'); try { root.querySelector('#es-dia').scrollIntoView({ block: 'start', behavior: PC.reduceMotion() ? 'auto' : 'smooth' }); } catch (x) {} }
        else if ((b = e.target.closest('.es-t'))) { marcar(UI.sel, +b.getAttribute('data-i')); }
        else if ((b = e.target.closest('[data-es="copiar"]'))) { PC.copiar(parte(UI.sel)); return; }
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
    var r = document.getElementById('v-estudio'), m = r.querySelector('#es-form'), p = r.querySelector('#es-peg');
    pintar(r, !!(m && (m.elements.a.value || m.elements.x.value || p.value)));     // sin perder una nota a medio escribir
  }, repintar: function () { pintar(document.getElementById('v-estudio')); } });
})();
