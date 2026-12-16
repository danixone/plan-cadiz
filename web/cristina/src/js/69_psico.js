/* Psicotécnicos de Cristina: calculadora, «¿contesto o la dejo?» e historial. Lo usa 70_estudio.js (submenú «Psicotécnicos»).
   Con n opciones, cada fallo resta 1/(n−1) de acierto: nota = (A − F/(n−1)) × 10 / P. Conocimientos es siempre n = 3.
   El historial («estudio-psico») no sale del móvil; «o» son las opciones (los guardados antes no la llevan: eran de 4). */
(function () {
  'use strict';
  var PC = window.PC, esc = PC.esc;
  /* El número de orden se guarda en el historial: lo nuevo, siempre al final. */
  var TIPOS = ['Ómnibus completo', 'Atención', 'Problemas', 'Series numéricas', 'Series de letras', 'Orden alfabético', 'Letras coincidentes', 'Figuras', 'Verbal',
    'Cubos y plegado', 'Figura sobrante', 'Rotación de figuras', 'Relojes', 'Tablas y gráficos', 'Intervalos numéricos', 'Fracciones y decimales', 'Comprensión lectora', 'Memoria lectora', 'Comparar cuadros', 'Órdenes', 'Otro'];
  /* [preguntas, opciones, minutos] de los cuadernillos reales; sin dato, no se toca lo que haya puesto */
  var REAL = { 0: [40, 4, '20 a 28'], 1: [44, 5, '17'], 2: [20, 4, '12 a 18'], 3: [30, 4, '15 a 18'], 4: [30, 4, '15 a 18'], 7: [30, 4, '13'], 9: [30, 5, ''], 10: [38, 5, '15'], 11: [35, 4, '17 o 18'], 12: [35, 4, '10'], 13: [40, 5, '17'], 14: [19, 5, '8'], 15: [30, 4, '8'], 16: [39, 3, '10'], 17: [20, 4, ''], 18: [36, 4, '15'], 19: [60, 5, '12'] };
  var VER = [0, 2, 3, 4, 15, 14, 13, 1, 18, 12, 7, 9, 10, 11, 5, 6, 19, 8, 16, 17, 20];
  var CORTES = [['40.ª', 5.66], ['41.ª', 4.5], ['42.ª', 4.75]];   /* cortes que dieron las academias: no son oficiales */
  var U = { k: 'psi', o: 4, p: 40, a: '', x: '', m: '', d: 1, t: 0 };
  var CH = { psi: [20, 30, 40, 50], con: [30, 50, 100] };
  function op() { return U.k === 'con' ? 3 : val('o') || 4; }
  function resta(o) { return { 2: 'un acierto entero', 3: 'medio acierto', 4: 'un tercio de acierto', 5: 'un cuarto de acierto', 6: 'un quinto de acierto' }[o] || '1/' + (o - 1) + ' de acierto'; }
  function lista() { var v = PC.store.get('estudio-psico', null); return (Array.isArray(v) ? v : []).filter(function (n) { return n && n.p > 0 && n.a >= 0 && n.x >= 0 && n.a + n.x <= n.p && +n.id && TIPOS[n.t]; }).map(function (n) { return { id: +n.id, f: String(n.f), t: +n.t, p: +n.p, a: +n.a, x: +n.x, m: +n.m || 0, o: +n.o > 1 ? +n.o : 4 }; }).sort(function (a, b) { return a.f < b.f ? -1 : a.f > b.f ? 1 : a.id - b.id; }); }
  function nota(a, x, p, o) { return (a - x / (o - 1)) * 10 / p; }   /* sale negativa si los fallos pesan más: no se esconde */
  function N(x, d) { return PC.fmt.num(x, d == null ? 2 : d); }
  function plural(n, u, v) { return n + ' ' + (n === 1 ? u : v); }
  function val(k) { var v = U[k]; return v === '' || v == null ? 0 : +v; }
  function resultado() {
    var p = val('p'), a = val('a'), x = val('x'), o = op(), m = val('m'), b = p - a - x;
    if (!p) return '<p class="ps-av">Pon cuántas preguntas tenía.</p>';
    if (b < 0) return '<p class="ps-av">Aciertos y fallos suman ' + (a + x) + ', y solo hay ' + plural(p, 'pregunta', 'preguntas') + '.</p>';
    if (!a && !x) return '<p class="ps-av">Toca + en aciertos y en fallos, o escribe el número. La nota sale sola.</p>';
    var n = nota(a, x, p, o), c = a + x, pc = a / c, T = [], r = 1 / (o - 1);
    var cara = n >= 7 ? '🤩' : n >= 5 ? '🙂' : n >= 3.5 ? '💪' : '🌱';
    if (x) T.push('📉 ' + (x === 1 ? 'El fallo te ha quitado ' : 'Los ' + x + ' fallos te han quitado ') + '<b>' + N(x * r * 10 / p) + ' puntos</b>. Cada uno resta ' + resta(o) + '.');
    if (b && pc > 1 / o) T.push('⬜ ' + (b === 1 ? 'La pregunta en blanco' : 'Las ' + b + ' en blanco') + ', acertando como en las demás, te habría' + (b === 1 ? '' : 'n') + ' dado <b>+' + N(b * (pc - (1 - pc) * r) * 10 / p) + '</b>.');
    if (n < 5) { var f = Math.ceil(p / 2 + x * r - 1e-9) - a; if (f > 0 && f <= b) T.push('🎯 Para el 5 te ' + (f === 1 ? 'faltaba <b>1 acierto más</b>.' : 'faltaban <b>' + f + ' aciertos más</b>.')); }
    if (m) T.push('⏱️ Has ido a <b>' + Math.round(m * 60 / c) + ' segundos</b> por pregunta contestada' + (b ? '. A ese ritmo, para las ' + p + ' harían falta ' + Math.ceil(m * p / c) + ' minutos.' : '.'));
    T.push(pc >= .85 && b > p * .15 ? '💡 Aciertas mucho y dejas bastantes: <b>arriesga más</b> y no te pares en las largas.' : pc < .6 ? '💡 Fallas bastante: <b>ve más despacio</b> y contesta solo si descartas alguna opción.' : b > p * .25 ? '💡 Te faltó tiempo: da una <b>primera vuelta solo con las fáciles</b>.' : '💡 Buen equilibrio entre arriesgar y dejar en blanco.');
    return '<div class="ps-nota ' + (n >= 5 ? 'ok' : 'no') + '"><span aria-hidden="true">' + cara + '</span><b>' + N(n) + '</b><small>' + plural(a, 'acierto', 'aciertos') + ' · ' + plural(x, 'fallo', 'fallos') + ' · ' + b + ' en blanco<br>Aciertas el ' + Math.round(100 * pc) + ' % de lo que contestas</small></div>' +
      '<div class="ps-regla" role="img" aria-label="Nota ' + N(n) + ' en una escala de 0 a 10"><i style="width:' + Math.max(0, Math.min(100, n * 10)) + '%"></i>' + '<u style="left:50%"></u><em style="left:0">0</em><em style="left:50%">5</em><em style="left:100%">10</em></div>' +
      (U.k === 'psi' && !U.t ? '<p class="ps-cor">Cortes de otros años: ' + CORTES.map(function (q) { return '<span class="' + (n >= q[1] ? 'ok' : 'no') + '">' + (n >= q[1] ? '✔' : '✘') + ' ' + q[0] + ': ' + N(q[1]) + '</span>'; }).join('') + '<small>Los dieron las academias, no son oficiales. El corte lo fija el tribunal cada año.</small></p>' : '') +
      '<ul class="ps-tips">' + T.map(function (t) { return '<li>' + t + '</li>'; }).join('') + '</ul>';
  }
  function duda() {
    var o = U.q || op(), d = U.d = Math.min(U.d, o - 2), q = o - d, e = 1 / q - (1 - 1 / q) / (o - 1), r = resta(o);
    return '<p class="ps-l">Opciones de la pregunta</p><div class="ps-seg ps-chi" role="group" aria-label="Opciones de la pregunta">' + [3, 4, 5].map(function (n) { return '<button type="button" data-ps="do" data-v="' + n + '" aria-pressed="' + (o === n) + '">' + n + '</button>'; }).join('') + '</div>' +
      '<p class="ps-l">¿Cuántas descartas seguro?</p><div class="ps-seg" role="group" aria-label="Opciones que descartas">' + [0, 1, 2, 3].filter(function (k) { return k < o - 1; }).map(function (k) { return '<button type="button" data-ps="d" data-v="' + k + '" aria-pressed="' + (U.d === k) + '">' + (k || 'Ninguna') + '</button>'; }).join('') + '</div>' +
      '<p class="ps-res ' + (e > .001 ? 'ok' : 'me') + '"><b>' + (e > .001 ? '✔ Contesta' : '⬜ Déjala en blanco') + '</b>' + (e > .001 ? 'Te quedan ' + q + ' opciones. De cada ' + q + ' así aciertas 1 de media y, aun restando los fallos, ganas.' : 'A ciegas ni ganas ni pierdes: los fallos (' + r + ' cada uno) se comen lo que aciertes. Mejor gasta ese tiempo en otra.') + '</p>';
  }
  function historial() {
    var v = lista(); if (!v.length) return '<p class="ps-av">Aún no hay ninguno. Calcula una nota y toca «Guardar».</p>';
    var u = v.slice(-8), g = {}; v.forEach(function (n) { (g[n.t] = g[n.t] || []).push(nota(n.a, n.x, n.p, n.o || 4)); });
    var med = Object.keys(g).map(function (k) { return [k, g[k].reduce(function (a, b) { return a + b; }, 0) / g[k].length]; }).sort(function (a, b) { return a[1] - b[1]; });
    return '<div class="ps-cols" role="img" aria-label="Tus últimas notas: ' + u.map(function (n) { return N(nota(n.a, n.x, n.p, n.o || 4)); }).join(', ') + '">' + u.map(function (n) { var y = nota(n.a, n.x, n.p, n.o || 4); return '<span><b>' + N(y, 1) + '</b><i class="' + (y >= 5 ? 'ok' : 'no') + '" style="height:' + Math.max(4, Math.round(y * 9)) + 'px"></i><small>' + PC.fmt.dia(n.f, 'dm') + '</small></span>'; }).join('') + '</div>' +
      (med.length > 1 ? '<p class="ps-res me"><b>Lo que más te cuesta: ' + esc(TIPOS[med[0][0]].toLowerCase()) + '</b>Media de ' + N(med[0][1]) + '. Lo que mejor llevas: ' + esc(TIPOS[med[med.length - 1][0]].toLowerCase()) + ', ' + N(med[med.length - 1][1]) + '.</p>' : '') +
      '<ul class="es-nl">' + v.slice().reverse().map(function (n) { return '<li><span><b>' + esc(TIPOS[n.t]) + '</b><small>' + PC.fmt.dia(n.f) + ' · ' + n.a + ' bien, ' + n.x + ' mal, ' + (n.p - n.a - n.x) + ' en blanco' + ((n.o || 4) !== 4 ? ' · ' + n.o + ' opciones' : '') + (n.m ? ' · ' + n.m + ' min' : '') + '</small></span><b class="num">' + N(nota(n.a, n.x, n.p, n.o || 4)) + '</b><button type="button" class="btn ghost" data-ps="borra" data-id="' + n.id + '" aria-label="Borrar ' + esc(TIPOS[n.t] + ', ' + PC.fmt.dia(n.f)) + '">Borrar</button></li>'; }).join('') + '</ul>' +
      '<button type="button" class="btn sec" data-ps="copia">' + PC.icon('copiar', 'sm') + 'Copiar para Claude</button>';
  }
  function campo(k, t, c) {
    return '<div class="ps-c ' + c + '"><label for="ps-' + k + '">' + t + '</label><div><button type="button" data-ps="mas" data-k="' + k + '" data-v="-1" aria-label="Quitar 1 de ' + t.toLowerCase() + '">−</button><input id="ps-' + k + '" data-ps-in="' + k + '" type="number" inputmode="numeric" min="' + (k === 'o' ? 2 : k === 'p' ? 1 : 0) + '" max="' + (k === 'o' ? 10 : 200) + '" placeholder="0" value="' + esc(String(U[k])) + '"><button type="button" data-ps="mas" data-k="' + k + '" data-v="1" aria-label="Sumar 1 a ' + t.toLowerCase() + '">+</button></div></div>';
  }
  function fichas(k, v, t) {   /* valores de siempre y «Otro», que abre el contador */
    var ot = U['z' + k] || v.indexOf(+U[k]) < 0;
    return '<p class="ps-l">' + t + '</p><div class="ps-seg ps-chi" role="group" aria-label="' + t + '">' + v.map(function (n) { return '<button type="button" data-ps="ch" data-k="' + k + '" data-v="' + n + '" aria-pressed="' + (!ot && +U[k] === n) + '">' + n + '</button>'; }).join('') +
      '<button type="button" data-ps="ch" data-k="' + k + '" data-v="z" aria-pressed="' + ot + '">Otro</button></div>' + (ot ? '<div class="ps-cs uno">' + campo(k, t, '') + '</div>' : '');
  }
  function formula() { var o = op(); return '<b>' + (U.k === 'con' ? 'Siempre 3 opciones. ' : '') + 'Cada fallo resta ' + resta(o) + '.</b> Nota = (aciertos − fallos' + (o > 2 ? ' ÷ ' + (o - 1) : '') + ') × 10 ÷ ' + (val('p') || 'preguntas'); }
  function pintar(h, hoy) {
    var ps = U.k === 'psi', re = ps && REAL[U.t];
    h.innerHTML = (h._bar || '') + '<section class="card ps-calc" data-tab="psico:nota"><div class="card-h"><div class="es-ic">🧮</div><div class="t"><h2>Calculadora de nota</h2><small>Cada examen, con su fórmula.</small></div></div>' +
      '<div class="ps-seg" role="group" aria-label="Tipo de examen"><button type="button" data-ps="k" data-v="psi" aria-pressed="' + ps + '">🧩 Psicotécnico<small>3, 4, 5 opciones…</small></button><button type="button" data-ps="k" data-v="con" aria-pressed="' + !ps + '">📖 Conocimientos<small>3 opciones</small></button></div>' +
      (ps ? '<div class="ps-g una"><label>¿Qué ejercicio es?<select id="ps-t">' + VER.map(function (i) { return '<option value="' + i + '"' + (+U.t === i ? ' selected' : '') + '>' + TIPOS[i] + '</option>'; }).join('') + '</select></label></div>' : '') +
      (re ? '<p class="ps-de">En los cuadernillos: <b>' + (U.t ? re[0] : '40 o 50') + ' preguntas</b>, ' + re[1] + ' opciones' + (re[2] ? ', ' + re[2] + ' min' : '') + '. Si el tuyo es distinto, cámbialo.</p>' : '') +
      fichas('p', CH[U.k], 'Preguntas') + (ps ? fichas('o', [3, 4, 5], 'Opciones') : '') +
      '<p class="ps-fo" id="ps-fo">' + formula() + '</p>' +
      '<div class="ps-cs tres">' + campo('a', 'Aciertos', 'ok') + campo('x', 'Fallos', 'no') + campo('m', 'Mis minutos', '') + '</div>' +
      '<div id="ps-r" aria-live="polite">' + resultado() + '</div>' +
      (ps ? '<div class="ps-g una"><label>Fecha<input id="ps-f" type="date" max="' + hoy + '" value="' + (U.f || hoy) + '"></label></div>' : '') +
      '<div class="ps-bt"><button type="button" class="btn pri" data-ps="' + (ps ? 'guarda' : 'notas') + '">' + (ps ? 'Guardar' : 'Llevar a Mis notas') + '</button><button type="button" class="btn sec" data-ps="limpia">Limpiar</button></div></section>' +
      '<section class="card" data-tab="psico:duda"><div class="card-h"><div class="es-ic">🤔</div><div class="t"><h2>¿Contesto o la dejo?</h2><small>Depende de cuántas opciones puedas tachar.</small></div></div><div id="ps-d">' + duda() + '</div></section>' +
      '<section class="card" data-tab="psico:reloj"><div class="card-h"><div class="es-ic">⏱️</div><div class="t"><h2>Practicar con tiempo</h2><small>Según las academias, los últimos exámenes fueron de 40 preguntas en unos 28 minutos.</small></div></div><div class="ps-seg ps-chi">' + [5, 10, 14, 28].map(function (n) { return '<button type="button" data-es="libre" data-min="' + n + '">▶ ' + n + ' min</button>'; }).join('') + '</div>' +
      '<ol class="ps-tru"><li><b>Primera vuelta:</b> solo las que ves claras.</li><li><b>Si en 30 segundos no arranca,</b> señálala y sigue.</li><li><b>Segunda vuelta:</b> las señaladas, si descartas alguna opción.</li></ol></section>' +
      '<section class="card" data-tab="psico:hist"><div class="card-h"><div class="es-ic">📈</div><div class="t"><h2>Mis psicotécnicos</h2><small>Se guardan solo en este móvil.</small></div></div><div id="ps-h">' + historial() + '</div></section>';
    if (h._tras) h._tras();
  }
  function refresca(h) { h.querySelector('#ps-r').innerHTML = resultado(); h.querySelector('#ps-fo').innerHTML = formula(); }
  function tope(k) { return k === 'o' ? 10 : k === 'a' ? val('p') - val('x') : k === 'x' ? val('p') - val('a') : 200; }
  function montar(h, hoy, alNotas, bar, tras) {
    h._bar = bar; h._tras = tras; pintar(h, hoy); if (h._ps) return; h._ps = 1;
    h.addEventListener('change', function (e) { var k = e.target.getAttribute('data-ps-in'); if (k === 'o' && !(U.o > 1)) { U.o = 4; e.target.value = 4; refresca(h); } if (k && e.target.type === 'number' && U[k] !== '') e.target.value = U[k]; });
    h.addEventListener('input', function (e) { var k = e.target.getAttribute('data-ps-in'); if (!k) return; U[k] = e.target.value === '' ? '' : Math.min(k === 'o' ? 10 : 200, Math.max(k === 'o' && +e.target.value ? 2 : 0, Math.round(+e.target.value) || 0)); refresca(h); });
    h.addEventListener('change', function (e) { if (e.target.id === 'ps-t') { U.t = +e.target.value; var re = REAL[U.t]; if (re) { U.p = re[0]; U.o = re[1]; U.zp = U.zo = false; } pintar(h, PC.hoyIso()); h.querySelector('#ps-t').focus({ preventScroll: true }); } if (e.target.id === 'ps-f') U.f = e.target.value; });
    h.addEventListener('click', function (e) {
      var b = e.target.closest('[data-ps]'), q = PC.hoyIso(); if (!b) return;
      var c = b.getAttribute('data-ps'), v = b.getAttribute('data-v'), k = b.getAttribute('data-k');
      if (c === 'mas') { var n = Math.max(k === 'o' ? 2 : 0, Math.min(Math.max(0, tope(k)), val(k) + +v)); if (n === val(k)) PC.toast(+v < 0 ? (k === 'o' ? 'Como mínimo, 2 opciones' : 'Ya está a cero') : k === 'o' || k === 'p' || k === 'm' ? 'No admite más' : 'Ya están las ' + val('p') + ' preguntas'); U[k] = n; h.querySelector('#ps-' + k).value = n; refresca(h); return; }
      if (c === 'k') { if (U.k !== v) { U.k = v; U.zp = false; if (v === 'con') U.p = 50; else U.p = (REAL[U.t] || [40])[0]; } pintar(h, q); return; }
      if (c === 'ch') { U['z' + k] = v === 'z'; if (v !== 'z') U[k] = +v; pintar(h, q); var w = h.querySelector(v === 'z' ? '#ps-' + k : '[data-ps="ch"][data-k="' + k + '"][data-v="' + v + '"]'); if (w) { w.focus({ preventScroll: true }); if (w.select) w.select(); } return; }
      if (c === 'do') { U.q = +v; h.querySelector('#ps-d').innerHTML = duda(); return; }
      if (c === 'd') { U.d = +v; h.querySelector('#ps-d').innerHTML = duda(); return; }
      if (c === 'limpia') { U.a = U.x = U.m = ''; pintar(h, q); PC.toast('Calculadora a cero'); return; }
      if (c === 'copia') { PC.copiar(texto()); return; }
      if (c === 'borra') {
        if (b.getAttribute('data-ok') !== '1') { b.setAttribute('data-ok', '1'); b.textContent = '¿Seguro?'; return; }
        PC.store.set('estudio-psico', lista().filter(function (x) { return String(x.id) !== b.getAttribute('data-id'); })); h.querySelector('#ps-h').innerHTML = historial(); PC.toast('Borrado'); return;
      }
      if (!val('p') || val('a') + val('x') < 1 || val('a') + val('x') > val('p')) { PC.toast('Pon antes los aciertos y los fallos'); h.querySelector('#ps-a').focus(); return; }
      if (c === 'notas') { alNotas({ p: val('p'), a: val('a'), x: val('x') }); return; }
      if (c === 'guarda') {
        var f = h.querySelector('#ps-f').value || q; if (f > q) { PC.toast('La fecha no puede ser de otro día que aún no ha llegado'); return; }
        var L = lista(), y = { id: L.reduce(function (m, x) { return Math.max(m, x.id); }, 0) + 1, f: f, t: U.t, o: op(), p: val('p'), a: val('a'), x: val('x'), m: val('m') };
        PC.store.set('estudio-psico', L.concat([y])); U.a = U.x = U.m = ''; pintar(h, q); PC.toast('Guardado: ' + N(nota(y.a, y.x, y.p, y.o))); var th = h.querySelector('[data-es="tab"][data-k="hist"]'); if (th) th.click();
      }
    });
  }
  function texto() { return 'Soy Cristina. Mis psicotécnicos:\n' + lista().map(function (n) { return '· ' + PC.fmt.dia(n.f, 'dm') + ', ' + TIPOS[n.t].toLowerCase() + ': ' + n.a + ' bien, ' + n.x + ' mal, ' + (n.p - n.a - n.x) + ' en blanco, de ' + n.p + ' con ' + (n.o || 4) + ' opciones' + (n.m ? ', en ' + n.m + ' minutos' : '') + '. Nota: ' + N(nota(n.a, n.x, n.p, n.o || 4)); }).join('\n') + '\nDime qué tengo que practicar más.'; }
  PC.psico = { montar: montar, del: function (f) { return lista().filter(function (n) { return n.f === f; }).slice(-1)[0] || null; }, tipo: function (n) { return TIPOS[n.t]; }, nota: function (n) { return N(nota(n.a, n.x, n.p, n.o || 4)); },
    semana: function (a, b) { var v = lista().filter(function (n) { return n.f >= a && n.f <= b; }); return v.length ? '\nPsicotécnicos: ' + v.map(function (n) { return PC.fmt.dia(n.f) + ', ' + TIPOS[n.t].toLowerCase() + ', ' + n.a + ' bien, ' + n.x + ' mal y ' + (n.p - n.a - n.x) + ' en blanco de ' + n.p + ' (' + (n.o || 4) + ' opciones) → ' + N(nota(n.a, n.x, n.p, n.o || 4)); }).join('; ') + '.' : ''; }, fijar: function (o) { Object.keys(o).forEach(function (k) { U[k] = o[k]; }); } };
})();
