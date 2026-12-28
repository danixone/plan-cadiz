/* 30_figura.js · la figura en 3D de un ejercicio, común a la página de Daniel y a la de Cristina.
   PC.figura(F, {perezosa: 1}) devuelve su HTML; PC.figura.mini(F, href), las dos posturas en pequeño, con enlace.
     F = {vistas: [{nombre: 'De lado', ancho, alto, fotos: [inicio, final], mov: 1, nota}, …], musculos: {principales: […], ayudan: […]}, rotulos: ['Inicio', 'Final'], comparar: 1}
   La primera vista es la que mejor enseña el músculo principal: en el móvil se ve esa, a todo el ancho, y un botón lleva a la otra; en ancho, las dos.
   Dos botones, uno por postura, y «Ver el movimiento». Con «mov» hay un vídeo corto y sin sonido por tema, al lado de las fotos (lado_inicio.webp:
   lado_claro.mp4 y lado_oscuro.mp4, con el fondo de la tarjeta), que se mueve solo mientras está a la vista y se pide al ir a verlo. Sin él, o si
   no se puede poner, el botón pasa de una foto a la otra tres veces, sin fundirlas: a medio fundir se verían dos cuerpos. Con «comparar» son dos posturas sueltas («Base» y «Más difícil», «Vale» y «Nula»): los dos botones y nada que se mueva.
   Los toques los atiende el documento: puede haber varias figuras en pantalla y pintarse cuando sea. */
(function () {
  'use strict';
  var W = window, DOC = document, PC = W.PC, esc = PC.esc, raf = 0, quien = null, ojo = null, MED = {}, YA = {};
  function vistas(F) { return ((F || {}).vistas || []).filter(function (x) { return (x.fotos || []).length > 1; }); }
  function rot(F) { return F.rotulos || ['Inicio', 'Final']; }
  function botones(d, l, ayuda) {
    return '<div class="ej-tvis" role="group" aria-label="' + ayuda + '">' + l.map(function (x, i) { return '<button type="button" data-' + d + '="' + i + '" aria-pressed="' + !i + '">' + esc(x) + '</button>'; }).join('') + '</div>';
  }
  /* la leyenda de los colores: rojo, el que manda; violeta, los que ayudan */
  function musculos(mu) {
    var f = function (l, c) { return (l || []).map(function (x) { return '<li' + (c ? ' class="p"' : '') + '>' + esc(x) + '</li>'; }).join(''); }, h = mu ? f(mu.principales, 1) + f(mu.ayudan) : '';
    return h && '<ul class="ej-mus" aria-label="Músculos">' + h + '</ul>';
  }
  PC.figura = function (F, op) {
    var v = vistas(F), R, z = op && op.perezosa ? ' loading="lazy"' : ''; if (!v.length) return ''; R = rot(F);
    if (!F.comparar) v.forEach(function (x) { if (x.mov) MED[x.fotos[0]] = x.fotos[0].replace(/_[^_]*$/, ''); });
    return '<div class="ej-tfigs">' + (v.length > 1 ? botones('vis', v.map(function (x) { return x.nombre; }), 'Desde dónde se ve') : '') + '<div class="ej-vistas">' + v.map(function (x, i) {
      return '<figure' + (i ? '' : ' class="on"') + '><div class="ej-vista" role="img" aria-label="' + esc(x.nombre) + '"' + (x.ancho ? ' style="aspect-ratio:' + x.ancho + '/' + x.alto + '"' : '') + '>' +
        x.fotos.map(function (s, n) { return '<img src="' + esc(s) + '" alt="" decoding="async"' + z + ' style="opacity:' + (n ? 0 : 1) + '">'; }).join('') + '</div><figcaption>' + esc(x.nombre) + '</figcaption>' + (x.nota ? '<p class="ej-fnota">' + esc(x.nota) + '</p>' : '') + '</figure>';
    }).join('') + '</div>' + botones('pos', R, 'Qué postura') + (F.comparar ? '' : '<button type="button" class="ej-mov" data-mov>▶ Ver el movimiento</button>') + musculos(F.musculos) + '</div>';
  };
  PC.figura.mini = function (F, href) {
    var v = vistas(F)[0]; if (!v) return '';
    return '<a class="ej-fmini" href="' + esc(href) + '">' + rot(F).map(function (r, i) { return '<span><img src="' + esc(v.fotos[i ? v.fotos.length - 1 : 0]) + '" alt="" loading="lazy" decoding="async"><small>' + esc(r) + '</small></span>'; }).join('') + '</a>';
  };
  function marca(b, l) { l.forEach(function (x) { x.setAttribute('aria-pressed', x === b); }); }
  /* las fotos sueltas. v: de 0 (la primera) a 1 (la última) */
  function mover(c, v) {
    PC.$$('.ej-vista', c).forEach(function (x) { x.classList.remove('anda'); var m = PC.$$('img', x), p = Math.round(v * (m.length - 1)); m.forEach(function (y, i) { y.style.opacity = +(i === p); }); });
  }
  function oscuro(x) { return +(W.getComputedStyle(x).backgroundColor.match(/\d+/) || [255])[0] < 128; }
  /* el vídeo de una vista, ya en marcha; null si no lo tiene o no se puede poner (sin red; en ahorro de batería, el iPhone pide un toque) */
  function pide(x) {
    var u = MED[PC.$('img', x).getAttribute('src')]; if (!u) return Promise.resolve(null);
    u += oscuro(x) ? '_oscuro.mp4' : '_claro.mp4';
    YA[u] = YA[u] || W.fetch(u).then(function (r) { if (!r.ok) throw r.status; return r.blob(); }).then(function (b) { return URL.createObjectURL(new Blob([b], { type: 'video/mp4' })); });
    return YA[u].then(function (s) {
      var v = PC.$('video', x);
      if (!v) { v = DOC.createElement('video'); v.muted = v.loop = v.playsInline = true; ['muted', 'playsinline', 'disablepictureinpicture'].forEach(function (a) { v.setAttribute(a, ''); }); v.tabIndex = -1; x.appendChild(v); }
      if (v.src !== s) { x.classList.remove('anda'); v.src = s; }
      return v.play().then(function () { return v; });
    }, function (e) { delete YA[u]; throw e; }).catch(function () { return null; });
  }
  function para() {
    W.cancelAnimationFrame(raf); if (!quien) return; var b = PC.$('[data-mov]', quien); PC.$$('video', quien).forEach(function (v) { v.pause(); }); quien = null; if (b) b.textContent = '▶ Ver el movimiento';
  }
  /* sola: arranca al verse, sin que nadie la toque. Entonces, si el vídeo no se puede poner, se queda en las fotos */
  function anda(c, sola) {
    var P = PC.$$('[data-pos]', c), q = +(P[0].getAttribute('aria-pressed') === 'true'); para();
    if (PC.reduceMotion() && !PC.$$('.ej-vista', c).some(function (x) { return MED[PC.$('img', x).getAttribute('src')]; })) { mover(c, q); marca(P[q], P); return; }
    quien = c; PC.$('[data-mov]', c).textContent = '⏸ Parar';
    var V = PC.$$('.ej-vista', c).filter(function (x) { return x.offsetWidth; }), yo = c._vez = (c._vez || 0) + 1;
    Promise.all(V.map(pide)).then(function (T) {
      T.forEach(function (v, i) { if (v && (quien !== c || !V[i].offsetWidth)) v.pause(); });   /* mientras bajaba, la paró, cambió de ángulo o se fue */
      if (quien !== c || c._vez !== yo) return;
      if (T.every(Boolean)) { marca(null, P); T.forEach(function (v, i) { if (T.length > 1) v.currentTime = 0; V[i].classList.add('anda'); }); return; }
      if (sola) { para(); c._quieta = 1; return; }
      var t0 = null;   /* las dos fotos: 0,9 s de ida y 0,9 de vuelta, tres veces */
      raf = W.requestAnimationFrame(function f(t) {
        if (quien !== c) return; if (!c.isConnected) { para(); return; }
        t0 = t0 === null ? t : t0; var p = (t - t0) / 900, k = p % 2; if (p < 6) { k = k < 1 ? k : 2 - k; mover(c, k); marca(P[Math.round(k)], P); raf = W.requestAnimationFrame(f); return; }
        mover(c, 0); para(); marca(P[0], P);
      });
    });
  }
  DOC.addEventListener('click', function (ev) {
    var b = ev.target.closest && ev.target.closest('.ej-tfigs [data-vis],.ej-tfigs [data-pos],.ej-tfigs [data-mov]'), c = b && b.closest('.ej-tfigs'), va = c && quien === c; if (!c) return;
    if (b.dataset.vis) { marca(b, PC.$$('[data-vis]', c)); PC.$$('.ej-vistas figure', c).forEach(function (x, i) { x.classList.toggle('on', i === +b.dataset.vis); }); if (va) anda(c); return; }
    c._quieta = va || !!b.dataset.pos;   /* la paró él: no arranca sola otra vez */
    if (b.dataset.pos) { if (va) para(); mover(c, +b.dataset.pos); marca(b, PC.$$('[data-pos]', c)); }
    else if (va) para(); else anda(c);
  });
  /* la que tiene vídeo se mueve sola mientras se ve; de una en una */
  function mira(l) {
    if (quien && !quien.isConnected) quien = null;
    l.forEach(function (e) { var c = e.target.closest('.ej-tfigs'); if (!c) return; c._ve = e.intersectionRatio >= .5; if (!c._ve && quien === c) para(); });
    if (!quien) PC.$$('.ej-tfigs').some(function (c) { return c._ve && !c._quieta && (anda(c, 1), 1); });
  }
  DOC.addEventListener('load', function (ev) {
    var i = ev.target, c = i.tagName === 'IMG' && i.closest('.ej-tfigs'); if (!c || c._ojo || !MED[i.getAttribute('src')] || PC.reduceMotion() || !W.IntersectionObserver) return;
    c._ojo = 1; ojo = ojo || new W.IntersectionObserver(mira, { threshold: [0, .5] }); ojo.observe(PC.$('.ej-vistas', c));
  }, true);
  /* el fondo va dentro del vídeo: al cambiar de tema, el otro */
  function tema() { if (quien) anda(quien, 1); else PC.$$('.ej-tfigs .anda').forEach(function (x) { var c = x.closest('.ej-tfigs'), P = PC.$$('[data-pos]', c); mover(c, 0); marca(P[0], P); }); }
  /* al volver a la página, el iPhone deja los vídeos parados */
  DOC.addEventListener('visibilitychange', function () { if (!DOC.hidden && quien) anda(quien, 1); });
  if (W.MutationObserver) new W.MutationObserver(tema).observe(DOC.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
  try { W.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', tema); } catch (e) {}
  /* sin red no queda un marco vacío */
  DOC.addEventListener('error', function (ev) { var c = ev.target.tagName === 'IMG' && ev.target.closest('.ej-tfigs,.ej-fmini'); if (c) c.hidden = true; }, true);
})();
