/* 70_ej_voy.js · Cómo voy: tres cifras y cuatro gráficas (peso, medidas, carga por ejercicio y tests), solo con lo apuntado (PC.EJ.reg, 60_ej_registro.js).
   Registra la vista «marcas», que comparten las dos pantallas: #marcas es Cómo voy; #marcas/registro[/peso|medidas|cargas|tests[/ejercicio]], Registro.
   Cada gráfica lleva una sola unidad: una báscula, una medida, un ejercicio con su forma de contar el peso. Lo que no se puede comparar no se une con la línea. */
(function () {
  'use strict';
  var W = window, DOC = document, PC = W.PC, EJ = PC.EJ, R = EJ.reg, $ = PC.$, esc = PC.esc, coma = EJ.coma;
  var G = { bascula: '', medida: '', ej: '', uni: '' }, donde = '';
  function unicos(a) { return a.filter(function (x, i) { return a.indexOf(x) === i; }); }

  /* ---- las tres cifras */
  function cifras() {
    var h = PC.hoyIso(), d = EJ.dia(h), f = d && d.fase, c = [], B, g, e;
    var s = (PC.cal.semana(h) || []).map(function (q) { return q && EJ.dia(q.fecha); }).filter(function (q) { return q && q.k !== 'de'; });
    if (s.length) c.push(['fu', s.filter(function (q) { return EJ.hecha(q.iso) === 'si'; }).length + ' de ' + s.length, 'sesiones de esta semana']);
    if (d && d.k === 'fu') { B = EJ.bloques(d.st); g = EJ.leer(h).ej; c.push(['co', B.filter(function (b) { return (g[b.id] || {}).hecho; }).length + ' de ' + B.length, 'ejercicios de hoy']); }
    else if (d && d.k === 'de') c.push(['co', 'Descanso', 'hoy', 1]);
    else if (d) { e = EJ.hecha(h); c.push(['co', e === 'si' ? 'Hecha' : e === 'medias' ? 'A medias' : d.min ? d.min + ' min' : 'Sin hacer', d.k === 'ca' ? 'carrera de hoy' : 'test de hoy', 1]); }
    if (f && f.n) c.push(['ca', f.n + ' de ' + f.de, 'semana ' + (f.bloque ? 'del ' + f.bloque : 'de ' + f.nombre)]);
    else if (f && f.descarga) c.push(['ca', 'Descarga', 'semana del ' + (f.bloque || 'plan'), 1]);
    $('#ej-g-cif').hidden = !c.length;
    $('#ej-g-cif').innerHTML = '<h2 class="vh-oculto">Esta semana</h2><dl class="ej-stats">' + c.map(function (x) { return '<div class="ej-k-' + x[0] + '"><dt>' + esc(x[2]) + '</dt><dd' + (x[3] ? ' class="tx"' : '') + '>' + esc(x[1]) + '</dd></div>'; }).join('') + '</dl>';
  }

  /* ---- la gráfica */
  /* cifras redondas que cubren los valores: de a en a, con «min» como salto más pequeño */
  function escala(v, min) {
    var a = Math.min.apply(0, v), b = Math.max.apply(0, v), s, p, r, m = [], i;
    if (b - a < min) { a -= min; b += min; } else { s = b - a; a -= s * .12; b += s * .08; }
    s = (b - a) / 3; p = Math.pow(10, Math.floor(Math.log(s) / Math.LN10)); r = s / p; s = Math.max(min, (r > 5 ? 10 : r > 2 ? 5 : r > 1 ? 2 : 1) * p);
    a = Math.max(0, Math.floor(a / s) * s); b = Math.ceil(b / s) * s;
    for (i = 0; a + i * s <= b + s / 9; i++) m.push(Math.round((a + i * s) * 100) / 100);
    return m;
  }
  /* o: {pts: [{f, v, h, no}], de más viejo a más nuevo; fondo: [{f, v}], puntos sueltos pequeños; min, salto; nom, qué es}. «no»: se ve, pero fuera de la línea */
  function grafica(id, o) {
    var F = $('#' + id + ' .chart'), L = o.pts.filter(function (p) { return !p.no; }), T = o.pts.concat(o.fondo || []), fs = T.map(function (p) { return p.f; }).sort(), f0 = fs[0], f1 = fs[fs.length - 1];
    var m = escala(T.map(function (p) { return p.v; }), o.min), l = Math.max.apply(0, m.map(function (x) { return coma(x).length; })) * 7 + 12;
    var c = PC.chart.base(F, { h: 180, m: { t: 14, r: 6, b: 26, l: l }, label: o.nom }), y = PC.chart.lineal(m[0], m[m.length - 1], c.ih, 0);
    var x = f0 === f1 ? function () { return c.iw / 2; } : PC.chart.tiempo(f0, f1, 9, c.iw - 9), d, P, n = o.pts.length, ys = function (p) { return y(p.v).toFixed(1); }, xs = function (p) { return x(p.f).toFixed(1); };
    PC.chart.ejeY(c, y, m, coma);
    if (L.length > 1) {
      d = L.map(function (p, i) { return (i ? 'L' : 'M') + xs(p) + ' ' + ys(p); }).join('');
      PC.svg('path', { 'class': 'ej-ga', d: d + 'L' + xs(L[L.length - 1]) + ' ' + c.ih + 'L' + xs(L[0]) + ' ' + c.ih + 'Z' }, c.g); PC.svg('path', { 'class': 'ej-gl', d: d }, c.g);
    }
    (o.fondo || []).forEach(function (p) { PC.svg('circle', { 'class': 'ej-gf', cx: xs(p), cy: ys(p), r: 2.5 }, c.g); });
    P = o.pts.map(function (p) { return { x: x(p.f), nodo: PC.svg('circle', { 'class': 'ej-gp' + (p.no ? ' no' : ''), cx: xs(p), cy: ys(p), r: 5.5 }, c.g), html: p.h }; });
    (f0 === f1 ? [[f0, 'middle']] : [[f0, 'start'], [f1, 'end']]).forEach(function (q) { PC.svg('text', { x: q[1] === 'middle' ? c.iw / 2 : q[1] === 'end' ? c.iw : 0, y: c.ih + 19, 'text-anchor': q[1], text: R.corto(q[0]) }, c.g); });
    if (n > 4) { d = o.pts[Math.floor(n / 2)]; if (x(d.f) > 70 && x(d.f) < c.iw - 70) PC.svg('text', { x: x(d.f), y: c.ih + 19, 'text-anchor': 'middle', text: R.corto(d.f) }, c.g); }
    PC.chart.seleccion(c, P);
  }
  function chips(c, ops, v, nom) { return ops.length < 2 ? '' : '<div class="ej-chips" role="group" aria-label="' + nom + '">' + ops.map(function (o) { return '<button type="button" data-g="' + c + '" data-v="' + esc(o[0]) + '" aria-pressed="' + (o[0] === v) + '">' + esc(o[1]) + '</button>'; }).join('') + '</div>'; }
  function vacio(t, b, ruta) { return '<div class="ej-vacio"><p>' + t + '</p><a class="ej-btn" href="#marcas/registro/' + ruta + '">' + b + '</a></div>'; }
  /* una tarjeta: título, selectores y la gráfica o la frase con su botón */
  function tarjeta(id, tit, sel, o, nada, pie) {
    var hay = o && o.pts.length;
    $('#' + id).innerHTML = '<h2>' + tit + '</h2>' + (sel || '') + (hay ? '<figure class="chart"><p class="pick" aria-live="polite"></p><div class="chart-c"></div></figure>' : nada) + (pie || '');
    if (hay) grafica(id, o);
  }
  function dato(v, uni, resto) { return '<b>' + esc(v) + '</b> ' + esc(uni) + '<small>' + esc(resto) + '</small>'; }

  function gPeso() {
    var a = R.peso(), b = unicos(a.map(function (x) { return x.bascula || 'casa'; })), s = {}, pts, fondo = [];
    if (b.indexOf(G.bascula) < 0) G.bascula = b[0] || '';
    a.filter(function (x) { return (x.bascula || 'casa') === G.bascula; }).forEach(function (x) { var l = PC.lunes(x.f); (s[l] = s[l] || []).push(x); });
    pts = Object.keys(s).sort().map(function (l) {
      var q = s[l], n = q.length, v = 0, dd = 0; q.forEach(function (x) { v += +x.kg; dd += PC.dias(l, x.f); if (n > 1) fondo.push({ f: x.f, v: +x.kg }); });
      v = Math.round(v / n * 10) / 10;
      return { f: PC.sumarDias(l, Math.round(dd / n)), v: v, h: dato(coma(v), 'kg', n > 1 ? 'media de ' + n + ' pesadas, semana del ' + R.corto(l) : 'una pesada, el ' + R.corto(q[0].f)) };
    });
    tarjeta('ej-g-peso', 'Peso', chips('bascula', b.map(function (k) { return [k, R.BASC[k] || k]; }), G.bascula, 'Qué báscula'), { pts: pts, fondo: fondo, min: 0.5, nom: 'Peso en kilos, media de cada semana' }, vacio('Aquí verás la media de cada semana.', '⚖️ Apuntar el peso', 'peso'),
      fondo.length ? '<p class="ej-sub">La línea es la media de cada semana. Los puntos pequeños, cada pesada.</p>' : '');
  }
  function gMedidas() {
    var a = R.medidas(), hay = R.MED.filter(function (m) { return a.some(function (x) { return R.num(x.cm[m[0]]) > 0; }); }), k = hay.filter(function (m) { return m[0] === G.medida; })[0] || hay[0] || ['', ''];
    G.medida = k[0];
    tarjeta('ej-g-medidas', 'Medidas', chips('medida', hay, k[0], 'Qué medida'), { min: 0.5, nom: k[1] + ' en centímetros', pts: a.filter(function (x) { return R.num(x.cm[k[0]]) > 0; }).reverse().map(function (x) { var v = R.num(x.cm[k[0]]); return { f: x.f, v: v, h: dato(coma(v), 'cm', k[1].toLowerCase() + ', el ' + R.corto(x.f)) }; }) },
      vacio('Aquí verás cómo cambia cada medida.', '📏 Apuntar medidas', 'medidas'));
  }
  function gCarga() {
    var a = R.cargas(), ids = unicos(a.map(function (x) { return x.ej; })), us, u, pts = [], sel = '', sin, seg;
    if (ids.indexOf(G.ej) < 0) { G.ej = ids[0] || ''; G.uni = ''; }
    a = a.filter(function (x) { return x.ej === G.ej; });
    us = unicos(a.reduce(function (o, x) { return o.concat(x.series.map(function (s) { return s.u || ''; })); }, [])).filter(function (k) { return EJ.UNI[k]; });
    u = us.indexOf(G.uni) < 0 ? us[0] : G.uni; G.uni = u; sin = u === 'cuerpo'; seg = R.tiempo(G.ej);
    function vale(s) { return R.num(sin ? s.seg || s.r : s.p) || 0; }
    a.reverse().forEach(function (x) {
      var q = null; x.series.forEach(function (s) { if (s.u === u && vale(s) > 0 && (!q || vale(s) > vale(q) || (vale(s) === vale(q) && !sin && s.r > q.r))) q = s; });
      if (q) pts.push({ f: x.h || x.f, v: vale(q), h: (u === 'placa' ? 'placa ' : '') + dato(coma(vale(q)), sin ? seg ? 'segundos' : 'repeticiones' : u === 'placa' ? '' : EJ.UNI[u], ['el ' + R.corto(x.h || x.f), R.serie(sin ? { rir: q.rir } : { r: q.r, seg: q.seg, seg2: q.seg2, rir: q.rir })].filter(Boolean).join(' · ')) });
    });
    if (ids.length) sel = '<label class="ej-campo">Ejercicio<select id="ej-g-ej">' + ids.map(function (id) { return [id, R.nombre(id)]; }).sort(function (x, y) { return x[1].localeCompare(y[1], 'es'); }).map(function (x) { return '<option value="' + esc(x[0]) + '"' + (x[0] === G.ej ? ' selected' : '') + '>' + esc(x[1]) + '</option>'; }).join('') + '</select></label>' + chips('uni', us.map(function (k) { return [k, EJ.UNI[k]]; }), u, 'Cómo se cuenta el peso');
    tarjeta('ej-g-carga', 'Carga', sel, { pts: pts, min: sin && seg ? 5 : 1, nom: 'Lo máximo de cada día en ' + R.nombre(G.ej) }, vacio('Aquí verás lo máximo de cada día en cada máquina.', '🏋️ Apuntar una serie', 'cargas'));
  }
  function gTests() {
    var a = R.pruebas(), h = PC.hoyIso(), v = {}, pr = R.tests().filter(function (x) { return x.f >= h; })[0], pts = [], c, pie = '', nada;
    a.filter(function (x) { return x.tipo === 'base'; }).reverse().forEach(function (x) {
      var b = R.base(x); if (b.v !== null) pts.push({ f: x.f, v: b.v, no: !b.vale || b.sinBanda, h: dato(coma(b.v), 'metros por pulsación', (x.test ? x.test + ', ' : '') + 'el ' + R.corto(x.f) + (b.por === 'cuenta' ? '' : ' · ' + b.por)) });
    });
    c = a.filter(function (x) { if (x.tipo === 'base' || v[x.ej]) return false; v[x.ej] = 1; return true; });
    if (pts.some(function (p) { return p.no; })) pie = '<p class="ej-sub">Los puntos grises, con el borde a rayas, no cuentan. Toca uno y verás por qué.</p>';
    if (c.length) pie += '<details class="ej-det"' + (pts.length ? '' : ' open') + '><summary>Pruebas de carga (' + c.length + ')</summary><ul class="ej-cp">' + c.map(function (x) { return '<li><b>' + esc(R.nombre(x.ej)) + '</b><span>' + esc(R.prueba(x)) + '</span><time datetime="' + (x.h || x.f) + '">' + R.corto(x.h || x.f) + '</time></li>'; }).join('') + '</ul></details>';
    nada = pr ? pr.f === h ? 'Hoy toca el test de base ' + pr.t + '.' : 'El próximo test de base, ' + pr.t + ', es el <span class="nw">' + R.corto(pr.f) + '</span>.' : 'Aquí verás los metros por pulsación de cada test de base.';
    tarjeta('ej-g-tests', 'Tests', '', { pts: pts, min: 0.2, nom: 'Test de base, en metros por pulsación' }, c.length ? '<p class="ej-sub">' + nada + '</p>' : vacio(nada, '⏱️ Apuntar un test', 'tests'), pie);
  }
  function pinta() { cifras(); [gPeso, gMedidas, gCarga, gTests].forEach(function (f) { try { f(); } catch (e) { PC._err('voy', e); } }); }
  function seVe() { var v = $('#ej-v-voy'); return v && !v.hidden && !$('#v-marcas').hidden; }

  PC.vista('marcas', {
    init: function (root) {
      root.addEventListener('click', function (ev) { var b = ev.target.closest('[data-g]'), c, v; if (!b) return; c = b.getAttribute('data-g'); v = b.getAttribute('data-v'); G[c] = v; pinta(); b = $('#v-marcas [data-g="' + c + '"][aria-pressed="true"]'); if (b) b.focus({ preventScroll: true }); });
      root.addEventListener('change', function (ev) { if (ev.target.id === 'ej-g-ej') { G.ej = ev.target.value; G.uni = ''; gCarga(); $('#ej-g-ej').focus({ preventScroll: true }); } });
    },
    show: function (sub, r) {
      var reg = r.partes[0] === 'registro';
      $('#ej-v-registro').hidden = !reg; $('#ej-v-voy').hidden = reg;
      if (reg) R.pintar(r); else pinta();
      if (donde !== (reg ? 'registro' : 'voy')) W.scrollTo(0, 0);
      return true;
    },
    resize: function () { if (seVe()) pinta(); },
    repintar: function () { if (seVe()) pinta(); }
  });
  /* dónde estabas antes: la página solo sube arriba al cambiar de pantalla */
  DOC.addEventListener('pc:vista', function (ev) { var r = ev.detail; donde = r.vista !== 'marcas' ? '' : r.partes[0] === 'registro' ? 'registro' : 'voy'; });
  DOC.addEventListener('ej:cambio', function () { if (seVe()) pinta(); });
})();
