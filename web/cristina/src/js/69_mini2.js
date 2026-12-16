/* Dos juegos más, con memoria en el móvil (dentro de «estudio-juego»):
   ¡Identifícate! (tarjetas con repaso espaciado; t = {tarjeta: [caja 0-5, día en que vuelve]}) y Crucigrama (s = {temas elegidos: partida a medias}; w = las palabras que ya han salido). Se enchufan en 69_juegos.js como los de 69_mini.js. */
(function () {
  'use strict';
  var PC = window.PC, esc = PC.esc, VUELVE = [1, 1, 3, 7, 15, 30];
  function baraja(a) { a = a.slice(); for (var i = a.length - 1; i > 0; i--) { var k = Math.floor(Math.random() * (i + 1)), x = a[i]; a[i] = a[k]; a[k] = x; } return a; }
  function bt(z, v, c, h, x) { return '<button type="button" data-ju="m" data-z="' + z + '" data-v="' + v + '" class="' + c + '"' + (x || '') + '>' + h + '</button>'; }
  function dia() { return Math.round(Date.parse(PC.hoyIso()) / 864e5); }
  function s(n, a, b) { return n + ' ' + (n === 1 ? a : b); }

  /* ---- ¡Identifícate! */
  function clave(p) { return p[0] + '·' + p[1].toLowerCase(); }
  function tocan(b) { var t = PC.juegos.dat().t, d = dia(); return b.filter(function (p) { var x = t[clave(p)]; return x && x[1] <= d; }); }
  var ident = {
    i: '🕵️', n: '¡Identifícate!', t: 'Lee la ficha tapada, di quién es y gírala.', min: 5, r: ['a la primera', 'a la primera'],
    banco: function (d) { return d.p; },
    nota: function (b) { var n = tocan(b).length; return n ? s(n, 'ficha vuelve', 'fichas vuelven') + ' hoy' : ''; },
    cab: function (e) { return 'Ficha ' + Math.min(e.k + 1, e.l.length) + ' de ' + e.l.length; },
    crea: function (b) {
      var t = PC.juegos.dat().t, a = baraja(tocan(b)).sort(function (x, y) { return t[clave(x)][0] - t[clave(y)][0]; }), n = baraja(b.filter(function (p) { return !t[clave(p)]; })), r = baraja(b.filter(function (p) { return t[clave(p)] && a.indexOf(p) < 0; }));
      var e = { l: a.concat(n, r).slice(0, 10), k: 0, a: 0, m: [], v: 0 }; e.tot = e.l.length; this.saca(e); return e;
    },
    saca: function (e) {   /* a partir de la segunda caja, una de cada dos veces al revés: se ve el dato y hay que definirlo */
      var p = e.l[e.k], x = PC.juegos.dat().t[clave(p)], o = [], r = [], pri = true; e.v = 0; e.h = 0; e.c = x ? x[0] : 0; e.al = e.c > 1 && !/\d|^(un|una|dos|tres|cuatro|cinco|seis|siete|ocho|nueve|diez|doce|catorce|quince|veinte|treinta)\b/i.test(p[1]) && Math.random() < .5;
      p[1].split('').forEach(function (c, i) { if (!/[\wÀ-ÿ%]/.test(c)) { pri = true; return; } (pri ? o : r).push(i); pri = false; }); e.o = o.concat(baraja(r));
    },
    html: function (e) {
      var p = e.l[e.k], ve = e.o.slice(0, e.h), q = e.o.length, tapa = '<p class="fi-l" role="img" aria-label="Respuesta tapada, ' + s(q, 'letra', 'letras') + '">' + p[1].split(/( )/).map(function (w, i, W) { var d = W.slice(0, i).join('').length; return w === ' ' ? ' ' : '<span>' + w.split('').map(function (c, j) { return e.o.indexOf(d + j) < 0 ? esc(c) : '<i>' + (ve.indexOf(d + j) >= 0 ? esc(c.toUpperCase()) : '') + '</i>'; }).join('') + '</span>'; }).join('') + '</p>';
      return '<section class="card ju-q fi' + (e.v ? ' gi' : '') + '"><p class="fi-c"><b>' + (e.v ? '✔ Identificado' : e.al ? '🕵️ ¿Quién es y qué hace?' : '🕵️ Sin identificar') + '</b><small>Tema ' + p[0] + '</small></p>' +
        (e.v ? '<h2 class="fi-n">' + esc(p[1]) + '</h2><p class="fi-p">' + esc(p[2]) + '</p>' : e.al ? '<h2 class="fi-n">' + esc(p[1]) + '</h2><p class="ps-de">Dilo con tus palabras, mejor en voz alta, y gira la ficha.</p>' : '<p class="fi-p">' + esc(p[2]) + '</p>' + tapa) +
        '<p class="fi-x" role="img" aria-label="Caja ' + e.c + ' de 5">' + [1, 2, 3, 4, 5].map(function (n) { return '<i class="' + (n <= e.c ? 'ya' : '') + '"></i>'; }).join('') + '</p>' +
        (e.v ? '<p class="ps-l">¿La sabías antes de girar?</p><div class="ju-sn">' + bt('si', 0, 'si', '✔ Sí') + bt('no', 0, 'nn', '✘ No') + '</div>'
          : '<div class="ps-bt">' + bt('gira', 0, 'btn pri', 'Girar la ficha') + (e.al || e.h >= q - 1 ? '' : bt('le', 0, 'btn sec', 'Destapar una letra')) + '</div>') + '</section>';
    },
    pulsa: function (e, z) {
      if (z === 'le') { e.h++; return; } if (z === 'gira') { e.v = 1; return; }
      var p = e.l[e.k], d = PC.juegos.dat(), re = e.k >= e.tot, c = z === 'no' ? 0 : e.h || re ? Math.max(1, e.c) : Math.min(5, e.c + 1);   /* con letras destapadas, no sube de caja */
      d.t[clave(p)] = [c, dia() + VUELVE[c]]; PC.juegos.guarda(d);
      if (z === 'si' && !re && !e.h) e.a++; if (z === 'no' && !re) { e.m.push([p[0], p[2], p[1]]); e.l.push(p); }   /* la fallada sale otra vez al final */
      e.k++; if (e.k >= e.l.length) e.listo = 1; else this.saca(e); return 1;
    },
    fin: function (e) { return [e.a + ' de ' + e.tot + ' a la primera', e.m.length ? (e.m.length === 1 ? 'La que no sabías vuelve' : 'Las ' + e.m.length + ' que no sabías vuelven') + ' mañana. Las demás, cada vez más tarde.' : 'Todas identificadas. Volverán dentro de unos días, justo antes de que se te olviden.']; }
  };

  /* ---- Crucigrama, como los de las revistas: se arma solo con las palabras de sus temas. s = la partida a medias */
  var LET = 'QWERTYUIOPASDFGHJKLÑZXCVBNM', MC = 11, MF = 13, MP = 16;   /* columnas, filas y palabras como mucho */
  function letras(x) { return x.toUpperCase().replace(/Ñ/g, '~').normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/~/g, 'Ñ'); }
  function cl(p) { return p[0] + '·' + letras(p[1]); }
  function nuevas(b) { var w = PC.juegos.dat().w; return b.filter(function (p) { return !w[cl(p)]; }); }
  /* primero las palabras que aún no han salido; las vistas solo rellenan */
  function arma(b) {
    var nu = nuevas(b), vi = b.filter(function (p) { return nu.indexOf(p) < 0; }), mejor = null, t0 = Date.now();
    for (var t = 0; t < 60 && (t < 4 || Date.now() - t0 < 350); t++) {
      var v = {}, g = {}, D = [], x0 = 0, x1 = -1, y0 = 0, y1 = 0, cr = 0, l = baraja(nu).slice(0, 48).concat(baraja(vi).slice(0, nu.length > 40 ? 0 : 40)).filter(function (p) { var k = letras(p[1]); if (v[k] || k.length > MC) return false; v[k] = 1; return true; });
      var pon = function (p, f, c, h) { var k = letras(p[1]); for (var i = 0; i < k.length; i++) { var y = f + (h ? 0 : i), x = c + (h ? i : 0), q = g[y + ',' + x] = g[y + ',' + x] || { l: k[i], y: y, x: x }; q[h ? 'h' : 'v'] = 1; x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); } D.push({ p: p, l: k, f: f, c: c, h: h }); };
      var pr = l.slice(0, 8).sort(function (a, b) { return b[1].length - a[1].length; })[0]; pon(pr, 0, 0, true); l.splice(l.indexOf(pr), 1);
      for (var w = 0; w < 3; w++) l = l.filter(function (p) {
        if (D.length >= MP) return true; var k = letras(p[1]), n = k.length, S = null;
        Object.keys(g).forEach(function (z) { var e = g[z]; if (e.h && e.v) return; for (var i = 0; i < n; i++) if (e.l === k[i]) {
          var h = !e.h, f = e.y - (h ? 0 : i), c = e.x - (h ? i : 0), q = function (u, o) { return g[(f + (h ? o : u)) + ',' + (c + (h ? u : o))]; }, m = 0, ok = true;
          if (Math.max(x1, c + (h ? n - 1 : 0)) - Math.min(x0, c) >= MC || Math.max(y1, f + (h ? 0 : n - 1)) - Math.min(y0, f) >= MF || q(-1, 0) || q(n, 0)) continue;
          for (var u = 0; u < n && ok; u++) { var y = q(u, 0); if (y) { if (y.l !== k[u] || y[h ? 'h' : 'v']) ok = false; m++; } else if (q(u, 1) || q(u, -1)) ok = false; }
          if (ok && (!S || m > S.m || (m === S.m && Math.random() < .3))) S = { m: m, f: f, c: c, h: h };
        } });
        if (!S) return true; pon(p, S.f, S.c, S.h); cr += S.m; return false;
      });
      var nota = D.length * 10 + cr; if (!mejor || nota > mejor.nota) { mejor = { nota: nota, D: D, x: x0, y: y0, c: x1 - x0 + 1, f: y1 - y0 + 1 }; if (D.length >= MP) break; }
    }
    var m = mejor, W = m.D.map(function (d) { var z = []; for (var i = 0; i < d.l.length; i++) z.push((d.f - m.y + (d.h ? 0 : i)) * m.c + d.c - m.x + (d.h ? i : 0)); return { p: d.p, l: d.l, z: z, h: d.h ? 1 : 0 }; }).sort(function (a, b) { return a.z[0] - b.z[0]; }), n = 0, u = -1;
    W.forEach(function (w) { if (w.z[0] !== u) { n++; u = w.z[0]; } w.n = n; }); return { c: m.c, f: m.f, W: W, u: {} };
  }
  var cruci = {
    i: '✏️', n: 'Crucigrama', t: 'Como los de las revistas, con frases de tu libro. Cada uno trae palabras nuevas.', min: 12, r: ['palabra sin ayuda', 'palabras sin ayuda'],
    banco: function (d) { return d.w || []; },
    nota: function (b) { var n = nuevas(b).length; return (PC.juegos.dat().s[PC.juegos.tema()] ? 'Tienes uno a medias · ' : '') + (n ? 'Quedan ' + n + ' palabras nuevas' : 'Ya han salido todas: toca repasar'); },
    cab: function (e) { return e.x.W.filter(function (w) { return w.ok; }).length + ' de ' + e.x.W.length + ' palabras'; },
    crea: function (b) { var e = { b: b, t: PC.juegos.tema() }; this.abre(e, PC.juegos.dat().s[e.t] || arma(b)); return e; },
    abre: function (e, x) { e.x = x; e.tot = x.W.length; e.a = 0; e.m = []; this.va(e, 0); this.guarda(e); },
    guarda: function (e) { var d = PC.juegos.dat(); d.s[e.t] = e.x; PC.juegos.guarda(d); },
    fin: function (e) { var n = nuevas(e.b).length; return [e.a + ' de ' + e.tot + ' sin ayuda', (e.m.length ? 'Abajo tienes las que has destapado. ' : '¡Sin una sola pista! ') + (n ? 'De lo que has elegido quedan ' + n + ' palabras nuevas.' : 'Ya han salido todas las palabras de lo que has elegido.')]; },
    va: function (e, i) { var W = e.x.W, n = W.length; for (var k = 0; k < n && W[i].ok; k++) i = (i + 1) % n; e.i = i; e.c = W[i].z.filter(function (z) { return !e.x.u[z]; })[0]; if (e.c == null) e.c = W[i].z[0]; },
    fija: function (e, z) { return e.x.W.some(function (w) { return w.ok && w.z.indexOf(z) >= 0; }); },
    html: function (e) {
      var x = e.x, W = x.W, a = W[e.i], C = [], yo = this, lista = function (h, t) { return '<h3>' + t + '</h3><ol class="so-p">' + W.map(function (w, i) { return w.h !== h ? '' : '<li class="' + (w.ok ? 'ya' : i === e.i ? 'on' : '') + '">' + bt('w', i, '', '<b>' + w.n + '.</b> ' + esc(w.p[2]) + ' <small>' + w.l.length + ' letras' + (w.ok ? ' · ' + esc(w.p[1]) : '') + '</small>') + '</li>'; }).join('') + '</ol>'; };
      W.forEach(function (w) { var mal = !w.ok && w.z.every(function (z) { return x.u[z]; }); w.z.forEach(function (z, k) { var c = C[z] = C[z] || { k: {} }; if (!k) c.n = w.n; if (w.ok) c.k.ok = 1; if (mal) c.k.no = 1; if (w === a) c.k.ve = 1; }); });
      C[e.c].k.se = 1; var h = ''; for (var i = 0; i < x.c * x.f; i++) h += C[i] ? bt('l', i, Object.keys(C[i].k).join(' '), (C[i].n ? '<small>' + C[i].n + '</small>' : '') + (x.u[i] || ''), ' aria-label="Fila ' + (Math.floor(i / x.c) + 1) + ', columna ' + (i % x.c + 1) + ': ' + (x.u[i] || 'vacía') + '"' + (i === e.c ? '' : ' tabindex="-1"')) : '<i></i>';
      var mal = !a.ok && a.z.every(function (z) { return x.u[z]; });
      return '<section class="card ju-q"><div class="cr" style="--c:' + x.c + '" role="group" aria-label="Crucigrama">' + h + '</div><p class="cr-p' + (mal ? ' no' : '') + '" role="status"><b>' + a.n + (a.h ? ' horizontal →' : ' vertical ↓') + '</b> ' + esc(a.p[2]) + (mal ? ' <em>Hay alguna letra mal.</em>' : '') + '</p>' +
        '<div class="cr-t">' + LET.split('').map(function (k, i) { return bt('k', i, '', k); }).join('') + bt('k', 27, '', '⌫', ' aria-label="Borrar"') + '</div><div class="ps-bt">' + bt('pi', 0, 'btn sec', '💡 Destapar una letra') + bt('otro', 0, 'btn sec', e.se ? '¿Seguro? Toca otra vez' : 'Empezar otro') + '</div>' + lista(1, 'Horizontales →') + lista(0, 'Verticales ↓') + '</section>';
    },
    pon: function (e, l) {
      var x = e.x, a = x.W[e.i], c = e.c, yo = this, hecha = false; x.u[c] = l;
      x.W.forEach(function (w) { if (!w.ok && w.z.map(function (z) { return x.u[z] || ''; }).join('') === w.l) { w.ok = 1; hecha = true; } });
      if (x.W.every(function (w) { return w.ok; })) { e.listo = 1; x.W.forEach(function (w) { if (w.y) e.m.push([w.p[0], w.p[2], w.p[1]]); else e.a++; }); var d = PC.juegos.dat(); x.W.forEach(function (w) { d.w[cl(w.p)] = 1; }); delete d.s[e.t]; PC.juegos.guarda(d); return; }
      if (a.ok) this.va(e, e.i); else { var s = a.z.slice(a.z.indexOf(c) + 1).filter(function (z) { return !yo.fija(e, z); }); e.c = s.filter(function (z) { return !x.u[z]; })[0] || s[0] || c; } this.guarda(e);
    },
    pulsa: function (e, z, v) {
      var x = e.x, W = x.W, se = e.se; e.se = 0; if (z === 'w') { var t = W[v]; e.i = v; e.c = t.z.filter(function (q) { return !x.u[q]; })[0]; if (e.c == null) e.c = t.z[0]; return t.ok ? 0 : 1; }
      if (z === 'l') { var l = W.map(function (w, i) { return i; }).filter(function (i) { return W[i].z.indexOf(v) >= 0; }); e.i = e.c === v && l.length > 1 ? l[0] === e.i ? l[1] : l[0] : l.indexOf(e.i) >= 0 ? e.i : l[0]; e.c = v; return; }
      if (z === 'otro') { if (se) this.abre(e, arma(e.b)); else e.se = 1; return; }
      if (z === 'pi') { var w = W[e.i]; if (w.ok) return; if (x.u[e.c] === w.l[w.z.indexOf(e.c)]) e.c = w.z.filter(function (q, k) { return x.u[q] !== w.l[k]; })[0]; w.y = 1; this.pon(e, w.l[w.z.indexOf(e.c)]); return; }
      if (v < 27) { if (!this.fija(e, e.c)) this.pon(e, LET[v]); return; }
      var a = W[e.i], k = a.z.indexOf(e.c); if ((!x.u[e.c] || this.fija(e, e.c)) && k > 0) e.c = a.z[k - 1]; if (!this.fija(e, e.c)) { delete x.u[e.c]; this.guarda(e); }
    }
  };
  PC.mini.id = ident; PC.mini.cg = cruci;
})();
