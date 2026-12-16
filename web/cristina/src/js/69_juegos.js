/* Juegos del Campus. El banco (temario/juegos.bin) sale de preguntas propias y va cifrado con una llave que no caduca (68_llave.js).
   «estudio-juego» {r: récords, f: {id: aciertos que le faltan para salir de «Mis fallos»}} no sale del móvil. */
(function () {
  'use strict';
  var PC = window.PC, esc = PC.esc, Q = PC.llave, B = null, M = null, O = { temas: function () { return [1]; } }, H = null, reloj = 0;
  var CAT = ['Policía', 'Oficial de Policía', 'Subinspector', 'Inspector', 'Inspector Jefe', 'Comisario', 'Comisario Principal'], SEG = 90;
  var J = { v: 'menu', t: 'llevo' };
  function dat() { var v = PC.store.get('estudio-juego', null); v = v && typeof v === 'object' ? v : {}; return { r: v.r || {}, f: v.f || {}, t: v.t || {}, s: v.s || {}, w: v.w || {} }; }
  function baraja(a) { a = a.slice(); for (var i = a.length - 1; i > 0; i--) { var k = Math.floor(Math.random() * (i + 1)), x = a[i]; a[i] = a[k]; a[k] = x; } return a; }
  function temas() { return J.t === 'llevo' ? O.temas() : J.t === 'todos' ? null : [+J.t]; }
  function banco(rapido) { var t = temas(); return B.filter(function (q) { return (!t || t.indexOf(q[1]) >= 0) && (!rapido || (!q[6] && q[2].length <= 170)); }); }
  function mini(k) { var t = temas(); return PC.mini[k].banco(M).filter(function (x) { return !t || t.indexOf(x[0]) >= 0; }); }
  function fallos() { var f = dat().f; return B.filter(function (q) { return f[q[0]]; }); }
  function apunta(q, bien) {   /* un fallo vuelve hasta acertarlo dos veces */
    var d = dat(), n = d.f[q[0]]; if (!bien) d.f[q[0]] = 2; else if (n > 1) d.f[q[0]] = n - 1; else delete d.f[q[0]];
    PC.store.set('estudio-juego', d);
  }
  function record(k, n) { var d = dat(), a = d.r[k] || 0; if (n > a) { d.r[k] = n; PC.store.set('estudio-juego', d); } return n > a; }
  function s(n, a, b) { return n + ' ' + (n === 1 ? a : b); }

  function menu() {
    var d = dat(), L = O.temas(), n = banco().length, f = fallos().length, g = function (k, i, t, x, off) { return '<button type="button" class="cp-l ju" data-ju="' + k + '"' + (off ? ' disabled' : '') + '><span aria-hidden="true">' + i + '</span><b>' + t + '</b><small>' + x + '</small></button>'; };
    function ju(k) { var m = PC.mini[k], b = mini(k), off = b.length < m.min, x = m.nota && m.nota(b) ? m.nota(b) : d.r[k] ? 'Récord: ' + s(d.r[k], m.r[0], m.r[1]) : ''; return g(k, m.i, m.n, off ? (b.length ? 'Aún hay poco' : 'Aún no hay nada') + ' de ' + (J.t === 'llevo' ? 'tus temas' : 'ese tema') + '.' : m.t + (x ? '<br><em>' + x + '</em>' : ''), off).replace('cp-l ju', k === 'id' ? 'cp-l ju anc' : 'cp-l ju'); }
    return '<section class="card"><div class="card-h"><div class="es-ic">🎮</div><div class="t"><h2>Juegos</h2><small>Partidas de 2 a 5 minutos. Lo que falles vuelve hasta que te lo sepas.</small></div></div>' +
      '<div class="ps-g una"><label>¿Con qué temas?<select id="ju-t"><option value="llevo">Los que llevo: ' + (L.length > 6 ? L.length + ' temas' : L.join(', ')) + '</option><option value="todos">Todos, aunque no los haya visto</option>' + PC.juegos.nombres().map(function (t, i) { return '<option value="' + (i + 1) + '">Tema ' + (i + 1) + (t ? '. ' + esc(t.length > 46 ? t.slice(0, 44) + '…' : t) : '') + '</option>'; }).join('') + '</select></label></div>' +
      '<p class="ps-de">' + s(n, 'pregunta', 'preguntas') + ' con esta elección.' + (n < 20 ? ' Son pocas y se repetirán: está bien para afianzar.' : '') + '</p><div class="cp-g dos">' +
      ju('id') +
      g('asc', '🚨', 'Ascenso', '3 vidas. Cada 3 aciertos, subes de categoría.' + (d.r.asc ? '<br><em>Récord: ' + CAT[Math.min(6, Math.floor(d.r.asc / 3))] + '</em>' : '')) +
      g('cr', '⏱️', 'Contrarreloj', SEG + ' segundos. ¿Es esa la respuesta? Sí o no.' + (d.r.cr ? '<br><em>Récord: ' + s(d.r.cr, 'acierto', 'aciertos') + '</em>' : '')) +
      ['tr', 'fl', 'so', 'cg'].map(ju).join('') +
      '</div><button type="button" class="ju-f" data-ju="mf"' + (f ? '' : ' disabled') + '><span aria-hidden="true">🔁</span><span><b>Mis fallos' + (f ? ': ' + f : '') + '</b><small>' + (f ? 'Acierta cada una dos veces y desaparece.' : 'Aquí irán las que falles jugando.') + '</small></span></button></section>';
  }
  function nueva() {
    if (!J.p.length) J.p = baraja(J.base); J.q = J.p.pop(); J.r = null; J.n++;
    J.o = baraja([0, 1, 2]); if (J.v === 'cr') J.u = Math.random() < .5 ? J.q[4] : (J.q[4] + 1 + Math.floor(Math.random() * 2)) % 3;
  }
  function empieza(v) {
    if (PC.mini[v]) { J.v = v; J.e = PC.mini[v].crea(mini(v)); return; }
    var b = v === 'mf' ? fallos() : banco(v === 'cr'); if (!b.length) { PC.toast('Con ese tema no hay preguntas para este juego'); return; }
    J.v = v; J.base = b; J.p = baraja(b); J.n = 0; J.a = 0; J.vi = 3; J.ms = SEG * 1000; J.m = []; J.tot = Math.min(10, b.length); nueva();
  }
  function finMini() { var e = J.e; J.fi = PC.mini[J.v].fin ? PC.mini[J.v].fin(e) : null; J.de = J.v; J.a = e.a; J.tot = e.tot; J.m = e.m; J.rec = record(J.v, e.a); J.v = 'fin'; }
  function fin() { J.rec = J.v === 'mf' ? false : record(J.v, J.a); J.de = J.v; J.v = 'fin'; }
  function cabeza() {
    var m = PC.mini[J.v]; if (m) return '<div class="ju-cab"><button type="button" data-ju="sal" aria-label="Salir de la partida">✕</button><div><b>' + m.n + '</b><small>' + (m.cab ? m.cab(J.e) : s(J.e.a, m.r[0], m.r[1])) + '</small></div><span class="ju-vi" aria-hidden="true">' + m.i + '</span></div>';
    var c = Math.min(6, Math.floor(J.a / 3));
    return '<div class="ju-cab"><button type="button" data-ju="sal" aria-label="Salir de la partida">✕</button>' + (J.v === 'asc' ? '<div><b>' + CAT[c] + '</b><span class="ju-pt" role="img" aria-label="' + (J.a % 3) + ' de 3 aciertos para ascender">' + [0, 1, 2].map(function (i) { return '<i class="' + (i < J.a % 3 ? 'ya' : '') + '"></i>'; }).join('') + '</span></div><span class="ju-vi" role="img" aria-label="' + s(J.vi, 'vida', 'vidas') + '">' + '❤️'.repeat(J.vi) + '🤍'.repeat(3 - J.vi) + '</span>'
      : J.v === 'cr' ? '<div><b>' + s(J.a, 'acierto', 'aciertos') + '</b><span class="es-bar"><i id="ju-b" style="width:' + J.ms / SEG / 10 + '%"></i></span></div><span class="ju-vi num" id="ju-s">' + Math.ceil(J.ms / 1000) + '</span>'
        : '<div><b>Mis fallos</b><small>' + J.n + ' de ' + J.tot + '</small></div><span class="ju-vi num">' + J.a + ' ✔</span>') + '</div>';
  }
  function partida() {
    var q = J.q, r = J.r, sn = J.v === 'cr';
    return cabeza() + '<section class="card ju-q"><small class="muted">Tema ' + q[1] + '</small><h2>' + esc(q[2]) + '</h2>' +
      (sn ? '<p class="ju-u' + (r == null ? '' : J.u === q[4] ? ' ok' : ' no') + '">' + esc(q[3][J.u]) + '</p>' + (r == null ? '<p class="ps-l">¿Es esta la respuesta?</p><div class="ju-sn"><button type="button" class="si" data-ju="sn" data-v="1">✔ Sí</button><button type="button" class="nn" data-ju="sn" data-v="0">✘ No</button></div>' : '')
        : '<div class="ju-o">' + J.o.map(function (k, i) { var c = r == null ? '' : k === q[4] ? 'ok' : k === r ? 'no' : 'fu'; return '<button type="button" data-ju="o" data-v="' + k + '" class="' + c + '"' + (r == null ? '' : ' disabled') + '><b>' + (c === 'ok' ? '✔' : c === 'no' ? '✘' : 'abc'[i]) + '</b><span>' + esc(q[3][k]) + '</span></button>'; }).join('') + '</div>') +
      (r == null ? '' : '<div class="ju-x ' + (J.bien ? 'ok' : 'no') + '" role="status"><b>' + (J.bien ? (J.sube ? '🎖️ ¡Asciendes a ' + CAT[Math.min(6, J.a / 3)] + '!' : '¡Bien!') : 'Esta vuelve otro día') + '</b>' + (sn ? '<p><b>Era:</b> ' + esc(q[3][q[4]]) + '</p>' : '') + '<p>' + esc(q[5]) + '</p></div><button type="button" class="btn pri" data-ju="sig">' + (acaba() ? 'Ver el resultado' : 'Siguiente ›') + '</button>') + '</section>';
  }
  function acaba() { return J.v === 'asc' ? !J.vi || J.a >= 18 : J.v === 'mf' ? J.n >= J.tot : J.ms <= 0; }
  function final() {
    var c = Math.min(6, Math.floor(J.a / 3)), k = J.de, m = J.m, x = PC.mini[k], y = x && J.fi;
    return '<section class="card ju-fin"><span aria-hidden="true">' + (x ? (J.a === J.tot ? '🏆' : x.i) : k === 'asc' ? (c > 5 ? '🏆' : '🎖️') : k === 'cr' ? '⏱️' : '🔁') + '</span><h2>' + (y ? y[0] : x ? J.a + ' de ' + J.tot + ' ' + x.r[1] : k === 'asc' ? (c ? 'Has llegado a ' + CAT[c] : 'Te quedas de Policía') : k === 'cr' ? s(J.a, 'acierto', 'aciertos') + ' en ' + SEG + ' segundos' : J.a + ' de ' + J.tot + ' bien') + '</h2><p>' +
      (J.rec && !y && (k === 'cr' || J.a > 2) ? '🌟 <b>¡Récord nuevo!</b> ' : '') + (y ? y[1] : x ? (m.length ? 'Abajo tienes ' + (m.length === 1 ? 'la que se te ha resistido.' : 'las que se te han resistido.') : 'Sin un solo fallo.') : k === 'asc' ? s(J.a, 'acierto', 'aciertos') + ' y ' + s(m.length, 'fallo', 'fallos') + '.' : k === 'mf' ? (fallos().length ? 'Te quedan ' + fallos().length + ' en la lista.' : '¡Lista vacía!') : m.length ? s(m.length, 'fallo', 'fallos') + ', que ya están en tu lista.' : 'Sin un solo fallo.') + '</p>' +
      '<div class="ps-bt"><button type="button" class="btn pri" data-ju="' + (k === 'mf' && !fallos().length ? 'menu' : k) + '">' + (k === 'mf' && !fallos().length ? 'Volver' : 'Otra partida') + '</button><button type="button" class="btn sec" data-ju="menu">Elegir juego</button></div></section>' +
      (m.length ? '<section class="card"><div class="card-h"><div class="es-ic">📌</div><div class="t"><h2>Quédate con esto</h2></div></div><ul class="ju-l">' + m.map(function (q) { return x ? '<li><small>Tema ' + q[0] + ' · ' + esc(q[1]) + '</small><b>' + esc(q[2]) + '</b></li>' : '<li><small>Tema ' + q[1] + ' · ' + esc(q[2]) + '</small><b>' + esc(q[3][q[4]]) + '</b></li>'; }).join('') + '</ul></section>' : '');
  }
  function responde(bien, r) {
    J.r = r; J.bien = bien; J.sube = false; apunta(J.q, bien);
    if (bien) { J.a++; J.sube = J.v === 'asc' && J.a % 3 === 0; } else { if (J.m.indexOf(J.q) < 0) J.m.push(J.q); if (J.v === 'asc') J.vi--; }
  }
  function tic() {
    if (J.v !== 'cr' || !H || document.hidden || !H.getClientRects().length || !H.querySelector('#ju-b')) { J.ta = 0; return; }   /* fuera de la vista o leyendo la corrección, el reloj se para */
    var a = Date.now(); if (J.r == null && J.ta) J.ms -= Math.min(600, a - J.ta); J.ta = a;
    H.querySelector('#ju-b').style.width = Math.max(0, J.ms / SEG / 10) + '%'; H.querySelector('#ju-s').textContent = Math.max(0, Math.ceil(J.ms / 1000));
    if (J.ms <= 0 && J.r == null) { fin(); pintar(H); }
  }
  function pintar(h, mal) {
    H = h; if (!reloj) reloj = setInterval(tic, 200);
    if (!Q.hayJuego()) { if (!h.querySelector('#ju-cod')) Q.puerta(h, 'ju-cod', 'Tus juegos', 'Escribe el código del temario. Aquí solo lo pide esta vez.', mal); return; }
    if (!B) {
      h.innerHTML = '<section class="card"><p class="lb-esp"><span aria-hidden="true">🎮</span> Preparando la partida…</p></section>';
      Q.juego('juegos.bin').then(function (d) { B = d.q; M = { p: d.p || [], c: d.c || [], w: d.w || [] }; pintar(H); }).catch(function (e) { if (e && e.message === 'clave') { Q.sinJuego(); pintar(h, 'El código ha cambiado. Escríbelo otra vez.'); } else Q.error(h, e, '<button type="button" class="btn pri" data-ju="menu">Probar otra vez</button>'); });
      return;
    }
    h.innerHTML = J.v === 'menu' ? menu() : J.v === 'fin' ? final() : PC.mini[J.v] ? cabeza() + PC.mini[J.v].html(J.e) : partida();
    if (PC.mini[J.v] && PC.mini[J.v].tras) PC.mini[J.v].tras(J.e, h, function () { pintar(H); });
    var t = h.querySelector('#ju-t'); if (t) t.value = J.t;
  }
  function montar(h, o) {
    document.addEventListener('keydown', function (e) { var k = e.key === 'Backspace' ? 27 : e.key.length === 1 ? 'QWERTYUIOPASDFGHJKLÑZXCVBNM'.indexOf(e.key.toUpperCase()) : -1; if (k < 0 || J.v !== 'cg' || !H || !H.getClientRects().length || e.metaKey || e.ctrlKey) return; PC.mini.cg.pulsa(J.e, 'k', k); if (J.e.listo) finMini(); pintar(H); e.preventDefault(); });
    O = o; Q.escucha(h, 'ju-cod', function () { pintar(H); });
    window.addEventListener('resize', function () { if (H && PC.mini[J.v] && J.v === 'fl' && H.querySelector('.fl')) PC.mini.fl.tras(J.e, H); });
    h.addEventListener('change', function (e) { if (e.target.id === 'ju-t') { J.t = e.target.value; pintar(H); h.querySelector('#ju-t').focus({ preventScroll: true }); } });
    h.addEventListener('click', function (e) {
      var b = e.target.closest('[data-ju]'); if (!b) return; var c = b.getAttribute('data-ju'), v = +b.getAttribute('data-v');
      if (c === 'm') {
        var m = PC.mini[J.v], z = b.getAttribute('data-z'), q = '[data-z="' + z + '"][data-v="' + v + '"]'; if (z === 'l' && e.detail && Date.now() - (m.arr || 0) < 350) return;   /* el clic que sobra al soltar el dedo */
        var r = m.pulsa(J.e, z, v); if (J.e.listo) finMini(); pintar(H); if (r) o.arriba();
        var n = h.querySelector('[data-z="sig"]') || h.querySelector(q + ':not(:disabled)'); if (n) { n.focus({ preventScroll: true }); if (z !== 'l' && n.getBoundingClientRect().bottom > window.innerHeight - 70) n.scrollIntoView({ block: 'center', behavior: PC.reduceMotion() ? 'auto' : 'smooth' }); } return;
      }
      if (c === 'asc' || c === 'cr' || c === 'mf' || PC.mini[c]) empieza(c);
      else if (c === 'menu' || c === 'sal') J.v = 'menu';
      else if (c === 'o' && J.r == null) responde(v === J.q[4], v);
      else if (c === 'sn' && J.r == null) { responde((J.u === J.q[4]) === !!v, v); if (J.bien) nueva(); }
      else if (c === 'sig') { if (acaba()) fin(); else nueva(); }
      pintar(H); if (c !== 'o' && c !== 'sn') o.arriba(); var f = J.r != null && h.querySelector('[data-ju="sig"]'); if (f) { f.focus({ preventScroll: true }); if (f.getBoundingClientRect().bottom > window.innerHeight - 70) f.scrollIntoView({ block: 'center', behavior: PC.reduceMotion() ? 'auto' : 'smooth' }); }
    });
  }
  PC.juegos = { tema: function () { return J.t; }, partida: function () { return J.e; }, dat: dat, guarda: function (d) { PC.store.set('estudio-juego', d); }, pintar: pintar, montar: montar, nombres: function () { return O.nombres ? O.nombres() : []; } };
})();
