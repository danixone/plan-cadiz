/* El Libro de temas en la web, apartado a apartado. Los archivos (docs/cristina/temario) van cifrados porque la página es pública:
   se abren con un código que no está escrito en ninguna parte de la web (68_llave.js). Los genera herramientas/temario_web.py. */
(function () {
  'use strict';
  var PC = window.PC, esc = PC.esc, Q = PC.llave, hay = Q.hay, X = null, IND = null, TM = {};
  var S = { v: 'tema', t: 0, s: '', k: 0, via: null, busca: '', abre: false };
  function indice() { return IND ? Promise.resolve(IND) : Q.abre('indice.bin').then(function (d) { IND = d.temas; return IND; }); }
  function tema(n) { return TM[n] ? Promise.resolve(TM[n]) : indice().then(function (I) { return Q.abre('t' + ('0' + n).slice(-2) + '.bin', I[n - 1].v); }).then(function (t) { TM[n] = t; return t; }); }
  function leidos() { var v = PC.store.get('estudio-leido', null); return v && typeof v === 'object' && !Array.isArray(v) ? v : {}; }
  function leer(id, si) { var v = leidos(); if (si) v[id] = v[id] || PC.hoyIso(); else delete v[id]; PC.store.set('estudio-leido', v); }
  function num(n) { var L = leidos(), s = IND[n - 1].s; return s.filter(function (x) { return L[x[0]]; }).length; }
  function tam() { var z = +PC.store.get('estudio-letra', 17); return z >= 14 && z <= 24 ? z : 17; }

  function puerta(h, mal) { Q.puerta(h, 'lb-cod', 'Tu temario, en el móvil', 'Escribe el código. Mientras lees no se cierra; si sales, a los 5 minutos lo vuelve a pedir.', mal); }
  function error(h, e) {
    if (e && e.message === 'clave') { Q.cierra(); puerta(h, 'El código ha cambiado. Escríbelo otra vez.'); return; }
    Q.error(h, e, '<button type="button" class="btn pri" data-lb="otra">Probar otra vez</button>');
  }
  /* al caducar la llave: fuera de la memoria y de la pantalla. Se queda el sitio (S), para volver al mismo apartado */
  Q.alCerrar(function () {
    IND = null; TM = {}; var h = document.getElementById('es-temario'), l = document.querySelector('.lb-lupa'); if (!h || !X) return;
    document.getElementById('es-raiz').classList.remove('leyendo'); if (l) l.remove();
    if (h.hidden) h.innerHTML = ''; else puerta(h, 'Han pasado 5 minutos sin usarlo.');
  });
  function espera(h) { h.innerHTML = '<section class="card"><p class="lb-esp"><span aria-hidden="true">📖</span> Abriendo el libro…</p></section>'; }

  /* índice: el tema elegido con sus apartados y, plegado, el buscador con los 45 */
  function lista() {
    var q = S.busca.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, ''), n = function (x) { return x.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, ''); };
    if (q.length < 2) {
      var b = ''; return '<div class="lb-45">' + IND.map(function (t) { var k = num(t.n), c = t.b !== b ? '<h3>' + esc(t.b) + '</h3>' : ''; b = t.b;
        return c + '<button type="button" data-lb="tema" data-n="' + t.n + '" class="' + (k === t.s.length ? 'ya' : k ? 'me' : '') + '"' + (t.n === S.t ? ' aria-current="true"' : '') + ' aria-label="Tema ' + t.n + ': ' + esc(t.t) + '"><b>' + t.n + '</b></button>'; }).join('') + '</div>';
    }
    var r = []; IND.forEach(function (t) { if (n(t.t).indexOf(q) >= 0) r.push('<li><button type="button" data-lb="tema" data-n="' + t.n + '"><b>' + t.n + '</b><span>' + esc(t.t) + '</span></button></li>'); t.s.forEach(function (s) { if (n(s[1]).indexOf(q) >= 0) r.push('<li><button type="button" data-lb="sec" data-n="' + t.n + '" data-s="' + s[0] + '"><b>' + s[0] + '</b><span>' + esc(s[1]) + '</span></button></li>'); }); });
    return r.length ? '<ul class="lb-ul">' + r.slice(0, 25).join('') + '</ul>' : '<p class="ps-av">Nada con «' + esc(S.busca) + '» en los títulos. Prueba con otra palabra.</p>';
  }
  function pintaTema(h) {
    var t = IND[S.t - 1], L = leidos(), k = num(S.t), ult = PC.store.get('estudio-ultimo', null), u = ult && IND[ult.t - 1] && IND[ult.t - 1].s.filter(function (s) { return s[0] === ult.s; })[0];
    h.innerHTML = (u ? '<button type="button" class="lb-seguir" data-lb="sec" data-n="' + ult.t + '" data-s="' + ult.s + '"><span aria-hidden="true">🔖</span><span><small>Sigue donde lo dejaste</small><b>' + ult.s + ' · ' + esc(u[1]) + '</b></span></button>' : '') +
      '<section class="card lb-tema"><div class="es-hero"><div class="es-dcab"><button type="button" class="icon-btn es-ant" data-lb="mas" data-v="-1" aria-label="Tema anterior"' + (S.t < 2 ? ' disabled' : '') + '>' + PC.icon('flecha') + '</button><p>' + esc(t.b) + '</p><button type="button" class="icon-btn" data-lb="mas" data-v="1" aria-label="Tema siguiente"' + (S.t > 44 ? ' disabled' : '') + '>' + PC.icon('flecha') + '</button></div>' +
      '<h2>Tema ' + t.n + '</h2><small>' + esc(t.t) + '</small><p class="es-fic">' + (k ? k + ' de ' + t.s.length + ' apartados leídos' : t.s.length + ' apartados') + '</p><div class="es-bar" role="img" aria-label="' + k + ' de ' + t.s.length + ' leídos"><i style="width:' + Math.round(100 * k / t.s.length) + '%"></i></div></div>' +
      '<ul class="lb-ul">' + t.s.map(function (s) { return '<li><button type="button" data-lb="sec" data-n="' + t.n + '" data-s="' + s[0] + '"' + (L[s[0]] ? ' class="ya"' : '') + '><b>' + s[0] + '</b><span>' + esc(s[1]) + '</span>' + (L[s[0]] ? '<i aria-label="leído">✔</i>' : '') + '</button></li>'; }).join('') +
      '<li><button type="button" class="rep" data-lb="sec" data-n="' + t.n + '" data-s="R"><b>⚡</b><span>Repaso exprés del tema</span></button></li></ul></section>' +
      '<section class="card"><details class="acc"' + (S.abre ? ' open' : '') + ' id="lb-ab"><summary>' + PC.icon('lista', 'sm') + 'Cambiar de tema o buscar' + PC.icon('chev', 'sm chev') + '</summary><div class="in"><input id="lb-q" type="search" placeholder="Busca en los títulos: nacionalidad, habeas…" aria-label="Buscar en los títulos" value="' + esc(S.busca) + '"><div id="lb-r">' + lista() + '</div><p class="muted lb-ley">Verde, tema leído; amarillo, a medias.</p></div></details></section>';
  }
  /* parte un apartado por sus subtítulos, en trozos de una o dos pantallas: no hay que deslizar tanto */
  function trozos(x) {
    var d = document.createElement('div'), v = [[]], w = 0; d.innerHTML = x;
    [].forEach.call(d.children, function (e) {
      var c = e.cloneNode(true), g = c.querySelectorAll('svg'), l; [].forEach.call(g, function (q) { q.remove(); }); l = c.textContent.length + 450 * g.length + 60;
      var u = v[v.length - 1], a = u[u.length - 1], pega = a && (a.tagName === 'H4' || /intro|dospuntos/.test(a.className) || /:\s*$/.test(a.textContent.slice(-3)));
      if (u.length && !pega && (w + l > 1500 || (e.tagName === 'H4' && w > 800))) { v.push([]); w = 0; }
      v[v.length - 1].push(e); w += l;
    });
    if (v.length > 1 && w < 420) { var z = v.pop(); v[v.length - 1] = v[v.length - 1].concat(z); }
    return v.map(function (b) { return b.map(function (e) { return e.outerHTML; }).join(''); });
  }
  function pintaLee(h, T) {
    var i = S.via ? S.via.ids.indexOf(S.s) : -1, ids = S.via ? S.via.ids : T.s.map(function (s) { return s.id; }).concat('R'), p = S.via ? i : ids.indexOf(S.s), s = T.s.filter(function (x) { return x.id === S.s; })[0], fin = p === ids.length - 1;
    var tz = S.s === 'R' ? [''] : trozos(s.h); if (S.k === 'fin') S.k = tz.length - 1; S.k = Math.min(S.k, tz.length - 1);
    var ultimo = S.k === tz.length - 1, ant = S.k > 0 ? '<button type="button" class="btn sec" data-lb="tz" data-v="-1">‹ Atrás</button>' : p > 0 ? '<button type="button" class="btn sec" data-lb="va" data-s="' + ids[p - 1] + '" data-fin="1">‹ ' + (ids[p - 1] === 'R' ? 'Repaso' : ids[p - 1]) + '</button>' : '';
    var cu = S.s === 'R' ? '<div class="repaso"><div class="repaso-tit">Repaso exprés del Tema ' + T.n + '</div><ol>' + T.r.map(function (x) { return '<li>' + x + '</li>'; }).join('') + '</ol></div>'
      : S.k ? '<p class="lb-vie">' + s.id + ' · ' + esc(s.t) + '</p>' + tz[S.k] : (s.id === T.s[0].id && T.e ? '<div class="entrada">' + T.e + '</div>' : '') + (s.b ? '<div class="bloque-tit">' + esc(s.b) + '</div>' : '') + '<h2 class="sec"><span class="secnum">' + s.id + '</span>' + esc(s.t) + '</h2>' + (s.g ? '<p class="gancho">' + s.g + '</p>' : '') + tz[0];
    h.innerHTML = '<div class="lb-cab"><button type="button" data-lb="cierra" aria-label="Volver al índice del tema">✕</button><div><b>Tema ' + T.n + (S.s === 'R' ? ' · Repaso' : ' · ' + S.s) + (tz.length > 1 ? ' <small>' + (S.k + 1) + ' de ' + tz.length + '</small>' : '') + '</b><span class="lb-pts" role="img" aria-label="Apartado ' + (p + 1) + ' de ' + ids.length + '">' + ids.map(function (x, k) { return '<i class="' + (k < p ? 'ya' : k === p ? 'on' : '') + '"></i>'; }).join('') + '</span></div><button type="button" data-lb="letra" data-v="-1" aria-label="Letra más pequeña">A−</button><button type="button" data-lb="letra" data-v="1" aria-label="Letra más grande">A+</button></div>' +
      '<article class="lb" style="font-size:' + tam() + 'px" lang="es">' + cu + '</article>' +
      '<section class="card lb-fin">' + (ultimo ? '<p><b>' + (S.s === 'R' ? '⚡ Tápalo y dilo tú.' : '🗣️ Apartado acabado. Cuéntalo en voz alta sin mirar.') + '</b></p>' : '') + '<div class="lb-nav">' + ant +
      (!ultimo ? '<button type="button" class="btn pri" data-lb="tz" data-v="1">Sigue ›</button>' : fin ? '<button type="button" class="btn pri" data-lb="fin">' + (S.via ? '✔ Parte terminada' : '✔ Tema terminado') + '</button>' : '<button type="button" class="btn pri" data-lb="va" data-s="' + ids[p + 1] + '" data-ok="1">Leído. Sigue: ' + (ids[p + 1] === 'R' ? 'repaso' : ids[p + 1]) + ' ›</button>') + '</div>' +
      (S.s === 'R' ? '' : '<button type="button" class="btn ghost" data-lb="duda">🙋‍♀️ No lo entiendo: copiar la pregunta para Claude</button>') + '</section>';
    [].forEach.call(h.querySelectorAll('.lb .fig-svg'), function (f) { f.setAttribute('role', 'button'); f.setAttribute('tabindex', '0'); f.setAttribute('aria-label', 'Ampliar la figura'); f.setAttribute('data-lb', 'fig'); });
    if (S.s !== 'R') PC.store.set('estudio-ultimo', { t: T.n, s: S.s, k: S.k });
  }
  function pintar(h, arriba) {
    if (!hay()) { if (!h.querySelector('#lb-cod')) puerta(h); return; }
    var pn = S, sube = function () { if (arriba) X.arriba(); };
    if (!IND || (S.v === 'lee' && !TM[S.t])) espera(h);
    (S.v === 'lee' ? tema(S.t) : indice()).then(function (d) {
      if (!S.t) S.t = X.temaDeHoy() || 1;
      if (S.v === 'lee') pintaLee(h, d); else pintaTema(h);
      document.getElementById('es-raiz').classList.toggle('leyendo', S.v === 'lee');
      sube();
    }).catch(function (e) { error(h, e); });
  }
  /* abre una parte del plan: «1.1 a 1.3», «1.4 y 1.5» o «1.8» */
  function via(n, txt, f, i) {
    S.t = n; S.v = 'lee'; S.via = null; S.k = 0; S.s = (String(txt).match(/\d+\.\d+/) || [n + '.1'])[0];
    if (!hay()) return Promise.resolve();
    return indice().then(function (I) {
      var todo = I[n - 1].s.map(function (s) { return s[0]; }), m = String(txt).match(/\d+\.\d+/g) || [], a = todo.indexOf(m[0]), b = todo.indexOf(m[m.length - 1]);
      if (a < 0 || b < a) { S.s = todo[0]; return; }
      var ids = todo.slice(a, b + 1), L = leidos(), falta = ids.filter(function (x) { return !L[x]; })[0];
      S.via = { ids: ids, f: f, i: i }; S.s = falta || ids[0]; var uu = PC.store.get('estudio-ultimo', null); if (falta && uu && uu.s === S.s) S.k = uu.k || 0;
    }).catch(function () {});
  }
  function lupa(svg) {
    var d = document.createElement('div'); d.className = 'lb-lupa'; d.setAttribute('role', 'dialog'); d.setAttribute('aria-modal', 'true'); d.setAttribute('aria-label', 'Figura ampliada');
    d.innerHTML = '<button type="button" aria-label="Cerrar la figura">✕ Cerrar</button><div>' + svg.outerHTML + '</div>';
    var vuelve = document.activeElement, cierra = function () { d.remove(); document.removeEventListener('keydown', te); if (vuelve && vuelve.focus) vuelve.focus({ preventScroll: true }); }, te = function (e) { if (e.key === 'Escape') cierra(); };
    d.addEventListener('click', function (e) { if (e.target.closest('button') || e.target === d) cierra(); }); document.addEventListener('keydown', te);
    document.body.appendChild(d); d.querySelector('button').focus();
  }
  function montar(h, x) {
    X = x; if (h._lb) return; h._lb = 1;
    h.setAttribute('data-llave', ''); Q.escucha(h, 'lb-cod', function () { PC.toast('📖 Temario abierto'); if (S.v === 'lee' && S.t && x.sigue) x.sigue(); else pintar(h, true); });
    h.addEventListener('input', function (e) { if (e.target.id === 'lb-q') { S.busca = e.target.value; h.querySelector('#lb-r').innerHTML = lista(); } });
    h.addEventListener('keydown', function (e) { if ((e.key === 'Enter' || e.key === ' ') && e.target.matches('[data-lb="fig"]')) { e.preventDefault(); e.target.click(); } });
    h.addEventListener('click', function (e) {
      if (e.target.closest('#lb-ab > summary')) { S.abre = !h.querySelector('#lb-ab').open; return; }
      var b = e.target.closest('[data-lb]'); if (!b) return; var c = b.getAttribute('data-lb'), n = +b.getAttribute('data-n'), s = b.getAttribute('data-s');
      if (c === 'otra') pintar(h, true);
      else if (c === 'tema') { S.v = 'tema'; S.t = n; S.abre = false; S.busca = ''; pintar(h, true); }
      else if (c === 'mas') { S.t = Math.max(1, Math.min(45, S.t + +b.getAttribute('data-v'))); pintar(h); }
      else if (c === 'sec') { var uu = PC.store.get('estudio-ultimo', null); S.v = 'lee'; S.t = n; S.s = s; S.k = b.classList.contains('lb-seguir') && uu ? uu.k || 0 : 0; S.via = null; pintar(h, true); }
      else if (c === 'tz') { S.k += +b.getAttribute('data-v'); pintar(h, true); }
      else if (c === 'va') { if (b.getAttribute('data-ok') && S.s !== 'R') leer(S.s, true); S.s = s; S.k = b.getAttribute('data-fin') ? 'fin' : 0; pintar(h, true); }
      else if (c === 'cierra') { S.v = 'tema'; var v = S.via; S.via = null; if (v) x.vuelve(v.f, v.i, false); else pintar(h, true); }
      else if (c === 'fin') { if (S.s !== 'R') leer(S.s, true); var w = S.via; S.v = 'tema'; S.via = null; if (w) x.vuelve(w.f, w.i, true); else { PC.toast('✔ Tema ' + S.t + ' leído'); pintar(h, true); } }
      else if (c === 'letra') { var z = Math.max(14, Math.min(24, tam() + +b.getAttribute('data-v'))); if (z === tam()) PC.toast('No hay más tamaños'); PC.store.set('estudio-letra', z); h.querySelector('.lb').style.fontSize = z + 'px'; }
      else if (c === 'duda') PC.copiar('Soy Cristina. No entiendo esto del tema ' + S.t + ', apartado ' + S.s + ' (' + (IND[S.t - 1].s.filter(function (q) { return q[0] === S.s; })[0] || ['', ''])[1] + '): __\nExplícamelo desde cero, con un ejemplo, y hazme 3 preguntas para ver si lo he entendido.');
      else if (c === 'fig') { var g = b.querySelector('svg'); if (g) lupa(g); }
    });
  }
  PC.temario = { montar: montar, pintar: pintar, via: via, leyendo: function () { return S.v === 'lee' && !!IND; }, hay: hay, ver: function (n, s) { S.t = n; S.via = null; S.v = s ? 'lee' : 'tema'; S.s = s || ''; }, indice: function () { S.v = 'tema'; S.via = null; } };
})();
