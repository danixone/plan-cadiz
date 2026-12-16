/* Sorpresa (pedida el 16-12-2026): cinco toques en el emblema de «Escala Básica». Del emblema sale un círculo que llena la pantalla; la muñeca se
   cambia la ropa de calle por el uniforme, se pone la gorra y saluda. Al cerrar, el círculo vuelve al emblema.
   El dibujo (img/muneca.svg) y el movimiento con la frase de cada día (img/muneca.js) van aparte, sin nombres, y solo se cargan al descubrirla. */
(function () {
  'use strict';
  var PC = window.PC, svgTxt = null, n = 0, ult = 0, caja = null, vuelve = null;
  function quieta() { return matchMedia('(prefers-reduced-motion:reduce)').matches; }
  function circulo(sale) {   /* tres círculos seguidos desde el emblema: rojo, amarillo y la escena */
    var im = document.querySelector('#es-ban img'), r = im && im.getBoundingClientRect(), w = innerWidth, h = innerHeight, x = r && r.width ? r.left + r.width / 2 : w / 2, y = r && r.width ? r.top + r.height / 2 : h / 2;
    var R = Math.ceil(Math.hypot(Math.max(x, w - x), Math.max(y, h - y))) + 4, K = ['circle(0px at ' + x + 'px ' + y + 'px)', 'circle(' + R + 'px at ' + x + 'px ' + y + 'px)'].map(function (c) { return { clipPath: c }; }), u;
    if (sale) K.reverse();
    [].forEach.call(caja.children, function (e, i) { u = e.animate(K, { duration: quieta() ? 1 : sale ? 480 : 750, delay: quieta() ? 0 : (sale ? 2 - i : i) * 90, easing: 'cubic-bezier(.6,0,.3,1)', fill: 'both' }); if (sale && i) return; if (sale) caja.fin = u; });
  }
  function cierra() {
    if (!caja || caja.fin) return; var c = caja; circulo(true); document.removeEventListener('keydown', tecla);
    c.fin.onfinish = function () { c.remove(); if (caja === c) caja = null; if (vuelve && vuelve.isConnected) vuelve.focus({ preventScroll: true }); };
  }
  function tecla(e) { if (e.key === 'Escape') cierra(); }
  function corre() {
    var yo = caja, s = yo.querySelector('svg'), t0 = performance.now(), dicho = false, q = quieta(), vez = yo.vez = (yo.vez || 0) + 1;
    yo.classList.remove('ya');
    (function f() {
      if (caja !== yo || yo.vez !== vez) return;
      var t = q ? 7.4 : (performance.now() - t0) / 1000; PC.muneca.pose(s, t);
      if (!dicho && t >= PC.muneca.FIN) { dicho = true; yo.classList.add('ya'); if (!q) PC.muneca.confeti(yo.querySelector('canvas')); }
      if (!q) requestAnimationFrame(f);
    })();
  }
  function abre() {
    if (caja) return; vuelve = document.activeElement;
    (svgTxt ? Promise.resolve(svgTxt) : new Promise(function (si, no) { var e = document.createElement('script'); e.src = 'img/muneca.js'; e.onload = si; e.onerror = no; document.head.append(e); }).then(function () { return fetch('img/muneca.svg'); }).then(function (r) { if (!r.ok) throw 0; return r.text(); })).then(function (x) {
      if (caja) return; svgTxt = x; caja = document.createElement('div'); caja.className = 'sorp'; caja.setAttribute('role', 'dialog'); caja.setAttribute('aria-modal', 'true'); caja.setAttribute('aria-label', 'Sorpresa');
      caja.innerHTML = '<i></i><i></i><div class="sorp-sf"><canvas aria-hidden="true"></canvas><div class="sorp-sm"><h2>PROMOCIÓN 44</h2><b>¡A por la plaza, Cristina!</b><p>' + PC.esc(PC.muneca.frase(PC.hoyIso())) + '</p></div>' + x + '<div class="sorp-sb"><button type="button" data-s="1">Otra vez</button><button type="button" data-s="0">¡A estudiar!</button></div></div>';
      caja.addEventListener('click', function (e) { var b = e.target.closest('[data-s]'); if (b) { if (b.dataset.s === '1') corre(); else cierra(); } });
      document.body.append(caja); document.addEventListener('keydown', tecla); circulo(false); caja.querySelector('[data-s="0"]').focus({ preventScroll: true }); corre();
    }).catch(function () { n = 0; });
  }
  document.addEventListener('click', function (e) {
    var im = e.target.closest && e.target.closest('#es-ban img'); if (!im) return;
    var h = Date.now(); n = h - ult < 1500 ? n + 1 : 1; ult = h;
    if (im.animate) im.animate([{ transform: 'scale(1)' }, { transform: 'scale(' + (1 + n * .05) + ') rotate(' + (n % 2 ? 1 : -1) * n * 2 + 'deg)' }, { transform: 'scale(1)' }], 180);
    if (n >= 5) { n = 0; abre(); }
  });
  PC.sorpresa = { abre: abre };
})();
