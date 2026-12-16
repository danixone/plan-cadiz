/* Tres juegos más del Campus: Flechas, Sopa de letras y Caza la trampa. Los pinta y los cierra 69_juegos.js; aquí solo va cada partida.
   Banco: p = [tema, dato, pista], c = [tema, principio, frase, falso, verdadero] (scripts/juegos.py del taller). Cada partida: {a: aciertos, tot, m: [[tema, pista, dato]] para repasar, listo}. */
(function () {
  'use strict';
  var PC = window.PC, esc = PC.esc, LADO = 10;
  function baraja(a) { a = a.slice(); for (var i = a.length - 1; i > 0; i--) { var k = Math.floor(Math.random() * (i + 1)), x = a[i]; a[i] = a[k]; a[k] = x; } return a; }
  function letras(s) { return s.toUpperCase().replace(/Ñ/g, '~').normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/~/g, 'Ñ'); }
  function bt(z, v, c, d, h, x) { return '<button type="button" data-ju="m" data-z="' + z + '" data-v="' + v + '" class="' + c + '"' + (d ? ' disabled' : '') + (x || '') + '>' + h + '</button>'; }
  function sigue(t) { return '<button type="button" class="btn pri" data-ju="m" data-z="sig">' + t + '</button>'; }
  function aviso(bien, b, x) { return '<div class="ju-x ' + (bien ? 'ok' : 'no') + '" role="status"><b>' + b + '</b>' + (x || '') + '</div>'; }

  /* ---- Flechas: cinco parejas por ronda, tres rondas */
  function choca(x, y) {   /* dos datos que se puedan confundir no salen en la misma ronda */
    var a = letras(x[1]), b = letras(y[1]), n = /\d|^(UN|UNA|DOS|TRES|CUATRO|CINCO|SEIS|SIETE|OCHO|NUEVE|DIEZ|DOCE|CATORCE|QUINCE|VEINTE|TREINTA)\b/; if (a === b) return true;
    if (n.test(a) && n.test(b)) return false;
    return a.split(/[^A-ZÑ]+/).some(function (w) { return w.length > 4 && b.indexOf(w) >= 0; });
  }
  var flechas = {
    i: '🏹', n: 'Flechas', t: 'Une cada dato con lo suyo. Cinco parejas por ronda.', min: 5, r: ['pareja a la primera', 'parejas a la primera'],
    banco: function (d) { return d.p.filter(function (p) { return p[2].length <= 105; }); },
    crea: function (b) {
      var R = [], l = baraja(b); while (R.length < 3) { var r = []; l = l.filter(function (p) { if (r.length < 5 && !r.some(function (q) { return choca(p, q); })) { r.push(p); return false; } return true; }); if (r.length < (R.length ? 4 : 3)) break; R.push(r); }
      var e = { R: R, k: 0, a: 0, m: [], tot: R.reduce(function (n, r) { return n + r.length; }, 0) }; this.ronda(e); return e;
    },
    ronda: function (e) { var n = e.R[e.k].map(function (x, i) { return i; }); e.i = baraja(n); e.d = baraja(n); e.ok = {}; e.f = {}; e.s = null; e.mal = null; },
    html: function (e) {
      var r = e.R[e.k], y = Object.keys(e.ok).length, fin = y === r.length, col = function (z, o) { return '<div>' + o.map(function (v) { var s = e.s && e.s[0] === z && e.s[1] === v, c = e.ok[v] ? 'ok' : s ? 'se' : e.mal && e.mal[z] === v ? 'no' : ''; return bt(z, v, c, e.ok[v], esc(r[v][z === 'i' ? 1 : 2]), ' aria-pressed="' + !!s + '"'); }).join('') + '</div>'; };
      return '<section class="card ju-q"><small class="muted">Ronda ' + (e.k + 1) + ' de ' + e.R.length + '</small><h2>Toca un dato y luego su pareja</h2><div class="fl"><svg aria-hidden="true"></svg>' + col('i', e.i) + col('d', e.d) + '</div>' +
        (fin ? aviso(1, '¡Ronda completa!') + sigue(e.k + 1 < e.R.length ? 'Siguiente ronda ›' : 'Ver el resultado') : '<p class="ps-de" role="status">' + (e.mal ? '✘ Esas dos no van juntas. Prueba otra.' : y ? '✔ ' + y + ' de ' + r.length : 'Da igual por qué lado empieces.') + '</p>') + '</section>';
    },
    pulsa: function (e, z, v) {
      if (z === 'sig') { e.k++; if (e.k >= e.R.length) e.listo = 1; else this.ronda(e); return 1; }
      e.mal = null; if (!e.s || e.s[0] === z) { e.s = e.s && e.s[1] === v ? null : [z, v]; return; }
      var o = e.s[1], p = e.R[e.k], i = z === 'i' ? v : o, d = z === 'd' ? v : o; e.s = null;
      if (o === v) { e.ok[v] = 1; if (!e.f[v]) e.a++; return; }
      e.mal = { i: i, d: d }; [i, d].forEach(function (x) { if (!e.f[x]) { e.f[x] = 1; e.m.push([p[x][0], p[x][2], p[x][1]]); } });
    },
    tras: function (e, h) {
      var f = h.querySelector('.fl'), s = f && f.querySelector('svg'); if (!s) return; var o = f.getBoundingClientRect(), q = function (z, v) { return f.querySelector('[data-z="' + z + '"][data-v="' + v + '"]').getBoundingClientRect(); };
      s.setAttribute('viewBox', '0 0 ' + o.width + ' ' + o.height);
      s.innerHTML = Object.keys(e.ok).map(function (v) { var a = q('i', v), b = q('d', v), x = a.right - o.left, y = a.top + a.height / 2 - o.top, X = b.left - o.left - 2, Y = b.top + b.height / 2 - o.top, g = Math.atan2(Y - y, X - x), k = function (w) { return (X - 9 * Math.cos(g + w)).toFixed(1) + ' ' + (Y - 9 * Math.sin(g + w)).toFixed(1); }; return '<path d="M' + x.toFixed(1) + ' ' + y.toFixed(1) + 'L' + X.toFixed(1) + ' ' + Y.toFixed(1) + 'M' + k(.5) + 'L' + X.toFixed(1) + ' ' + Y.toFixed(1) + 'L' + k(-.5) + '"/>'; }).join('');
    }
  };

  /* ---- Sopa de letras: la palabra no se da, solo su pista */
  var DIR = [[0, 1], [1, 0], [1, 1], [-1, 1]];
  function coloca(W) {
    for (var t = 0; t < 60; t++) {
      var g = [], ok = W.every(function (w) {
        for (var i = 0; i < 160; i++) {
          var d = DIR[Math.floor(Math.random() * 4)], f = Math.floor(Math.random() * LADO), c = Math.floor(Math.random() * LADO), n = w.l.length - 1, F = f + d[0] * n, C = c + d[1] * n, z = [];
          if (F < 0 || F >= LADO || C >= LADO) continue;
          for (var k = 0; k <= n; k++) { var p = (f + d[0] * k) * LADO + c + d[1] * k; if (g[p] && g[p] !== w.l[k]) break; z.push(p); }
          if (z.length <= n) continue; z.forEach(function (p, k) { g[p] = w.l[k]; }); w.z = z; return true;
        } return false;
      });
      if (ok) { for (var i = 0; i < LADO * LADO; i++) g[i] = g[i] || 'EAOSRNIDLCTUMPBGV'[Math.floor(Math.random() * 17)]; return g; }
    }
    return null;
  }
  function tramo(a, b) {
    var f = Math.floor(b / LADO) - Math.floor(a / LADO), c = b % LADO - a % LADO, n = Math.max(Math.abs(f), Math.abs(c)), z = []; if (!n || (f && c && Math.abs(f) !== Math.abs(c))) return [a];
    for (var k = 0; k <= n; k++) z.push(a + k * (f / n * LADO + c / n)); return z;
  }
  var sopa = {
    i: '🔎', n: 'Sopa de letras', t: 'Lee la pista, piensa la palabra y búscala.', min: 5, r: ['palabra sin ayuda', 'palabras sin ayuda'],
    banco: function (d) { return d.p.filter(function (p) { return /^[A-ZÑ]{4,10}$/.test(letras(p[1])); }); },
    crea: function (b) {
      var v = {}, W, g; for (var t = 0; t < 20 && !g; t++) { v = {}; W = baraja(b).filter(function (p) { var l = letras(p[1]); if (v[l]) return false; v[l] = 1; return true; }).slice(0, 5).map(function (p) { return { p: p, l: letras(p[1]) }; }).sort(function (x, y) { return y.l.length - x.l.length; }); g = coloca(W); }
      return { W: W, g: g, a: 0, m: [], tot: W.length, s: null };
    },
    html: function (e) {
      var c = {}; e.W.forEach(function (w) { if (w.f) w.z.forEach(function (p) { c[p] = w.f; }); else if (w.y) c[w.z[0]] = 'pi'; }); if (e.s != null) c[e.s] = 'se'; var q = e.W.filter(function (w) { return !w.f; }).length;
      return '<section class="card ju-q"><h2>Cinco pistas, cinco palabras</h2><div class="so" role="group" aria-label="Sopa de letras de ' + LADO + ' por ' + LADO + '">' + e.g.map(function (l, i) { return bt('l', i, c[i] || '', 0, l, i === (e.s || 0) ? '' : ' tabindex="-1"'); }).join('') + '</div>' +
        (q ? '<p class="ps-de" role="status">' + (e.no ? '✘ Ahí no hay ninguna de las cinco.' : 'Arrastra el dedo por encima, o toca la primera letra y la última.') + '</p>' : aviso(1, '¡Sopa terminada!') + sigue('Ver el resultado')) +
        '<ol class="so-p">' + e.W.map(function (w, i) { return '<li class="' + (w.f ? 'ya' : '') + '"><span><small>Tema ' + w.p[0] + ' · ' + w.l.length + ' letras</small>' + esc(w.p[2]) + (w.f ? ' <b>' + esc(w.p[1]) + '</b>' : '') + '</span>' + (w.f ? '' : bt('y', i, '', 0, w.y ? 'Verla' : 'Pista', ' aria-label="' + (w.y ? 'Ver la palabra ' : 'Pista para la palabra ') + (i + 1) + '"')) + '</li>'; }).join('') + '</ol></section>';
    },
    prueba: function (e, a, b) {
      var z = tramo(a, b).join(), w = e.W.filter(function (w) { return !w.f && (w.z.join() === z || w.z.slice().reverse().join() === z); })[0]; e.s = null; e.no = !w; if (w) { w.f = 'ok'; if (!w.y) e.a++; }
    },
    pulsa: function (e, z, v) {
      if (z === 'sig') { e.listo = 1; return 1; }
      if (z === 'y') { var w = e.W[v]; e.no = 0; if (w.y) w.f = 'vi'; else { w.y = 1; e.m.push([w.p[0], w.p[2], w.p[1]]); } return; }   /* primero enseña dónde empieza; la segunda vez, la palabra */
      if (e.s == null) { e.s = v; e.no = 0; } else if (e.s === v) e.s = null; else this.prueba(e, e.s, v);
    },
    tras: function (e, h, pinta) {
      var g = h.querySelector('.so'), B = g && g.children, de = null, en = null, yo = this; if (!g) return;
      function casilla(ev) { var r = g.getBoundingClientRect(), c = Math.floor((ev.clientX - r.left) / r.width * LADO), f = Math.floor((ev.clientY - r.top) / r.height * LADO); return c < 0 || f < 0 || c >= LADO || f >= LADO ? null : f * LADO + c; }
      function marca(si) { if (de != null && en != null) tramo(de, en).forEach(function (p) { B[p].classList.toggle('se', si); }); }
      g.onpointerdown = function (ev) { de = en = casilla(ev); };
      g.onpointermove = function (ev) { if (de == null) return; var c = casilla(ev); if (c == null || c === en) return; marca(false); en = c; marca(true); };
      g.onpointerup = g.onpointercancel = function (ev) { var a = de, b = en; marca(false); de = en = null; if (ev.type === 'pointerup' && a != null && b !== a) { yo.arr = Date.now(); yo.prueba(e, a, b); pinta(); } };
    }
  };

  /* ---- Caza la trampa: una frase casi verdadera; hay que tocar lo que falla */
  function trozos(c) { var i = c[2].indexOf(c[3]), n = function (s) { return s.split(/\s+/).filter(Boolean); }, a = n(c[2].slice(0, i)), m = n(c[3]), f = c[2].slice(i + c[3].length), p = /^[^\s]*/.exec(f)[0]; return { w: a.concat(m, n(f.slice(p.length))), p: p, d: a.length, h: a.length + m.length }; }
  var caza = {
    i: '🪤', n: 'Caza la trampa', t: 'La frase parece buena, pero le han cambiado algo. Toca lo que falla.', min: 4, r: ['trampa cazada', 'trampas cazadas'],
    banco: function (d) { return d.c; },
    crea: function (b) { var l = baraja(b).slice(0, 8); return { l: l, k: 0, a: 0, m: [], tot: l.length, r: null }; },
    html: function (e) {
      var c = e.l[e.k], t = trozos(c), r = e.r, b = r != null && r >= t.d && r < t.h;
      return '<section class="card ju-q"><small class="muted">Tema ' + c[0] + '</small><h2>' + esc(c[1]) + '</h2><p class="ca">' + t.w.map(function (w, i) { var mal = i >= t.d && i < t.h; return bt('w', i, r == null ? '' : mal ? 'no' : i === r ? 'se' : '', r != null, esc(w) + (i === t.h - 1 ? esc(t.p) : '')) + (r != null && i === t.h - 1 ? ' <ins>' + esc(c[4]) + '</ins>' : ''); }).join(' ') + '</p>' +
        (r == null ? '<p class="ps-de">Toca la palabra que no es verdad.</p>' : aviso(b, b ? '¡Trampa cazada!' : 'Se te ha escapado', '<p>No es «' + esc(c[3]) + '», es <b>«' + esc(c[4]) + '»</b>.</p>') + sigue(e.k + 1 < e.l.length ? 'Siguiente ›' : 'Ver el resultado')) + '</section>';
    },
    pulsa: function (e, z, v) {
      if (z === 'sig') { e.k++; e.r = null; if (e.k >= e.l.length) e.listo = 1; return 1; } if (e.r != null) return;
      var c = e.l[e.k], t = trozos(c); e.r = v; if (v >= t.d && v < t.h) e.a++; else e.m.push([c[0], c[1], 'No es «' + c[3] + '», es «' + c[4] + '»']);
    }
  };
  PC.mini = { tr: caza, fl: flechas, so: sopa };
})();
