/* 30_figura.js · la figura en 3D de un ejercicio, común a la página de Daniel y a la de Cristina.
   PC.figura(F, {perezosa: 1}) devuelve su HTML; PC.figura.mini(F, href), las dos posturas en pequeño, con enlace.
     F = {vistas: [{nombre: 'De lado', ancho, alto, fotos: [inicio, final]}, …], musculos: {principales: […], ayudan: […]}, rotulos: ['Inicio', 'Final'], comparar: 1}
   La primera vista es la que mejor enseña el músculo principal: en el móvil se ve esa, a todo el ancho, y un botón lleva a la otra; en ancho, las dos.
   Es un movimiento: deslizador de una postura a la otra y «Ver el movimiento». Con «comparar» son dos posturas sueltas
   («Base» y «Más difícil», «Vale» y «Nula»): dos botones y nada que se mueva.
   Los toques los atiende el documento: puede haber varias figuras en pantalla y pintarse cuando sea. */
(function () {
  'use strict';
  var W = window, DOC = document, PC = W.PC, esc = PC.esc, raf = 0;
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
    return '<div class="ej-tfigs">' + (v.length > 1 ? botones('vis', v.map(function (x) { return x.nombre; }), 'Desde dónde se ve') : '') + '<div class="ej-vistas">' + v.map(function (x, i) {
      return '<figure' + (i ? '' : ' class="on"') + '><div class="ej-vista" role="img" aria-label="' + esc(x.nombre) + '"' + (x.ancho ? ' style="aspect-ratio:' + x.ancho + '/' + x.alto + '"' : '') + '>' +
        x.fotos.map(function (s, n) { return '<img src="' + esc(s) + '" alt="" decoding="async"' + z + ' style="opacity:' + (n ? 0 : 1) + '">'; }).join('') + '</div><figcaption>' + esc(x.nombre) + '</figcaption></figure>';
    }).join('') + '</div>' + (F.comparar ? botones('pos', R, 'Qué postura') : '<div class="ej-des"><span>' + esc(R[0]) + '</span><input class="ej-rg" type="range" min="0" max="100" step="1" value="0" aria-label="Movimiento, de ' + esc(R[0].toLowerCase()) + ' a ' + esc(R[1].toLowerCase()) + '"><span>' + esc(R[1]) + '</span></div>' +
      '<button type="button" class="ej-mov" data-mov>▶ Ver el movimiento</button>') + musculos(F.musculos) + '</div>';
  };
  PC.figura.mini = function (F, href) {
    var v = vistas(F)[0]; if (!v) return '';
    return '<a class="ej-fmini" href="' + esc(href) + '">' + rot(F).map(function (r, i) { return '<span><img src="' + esc(v.fotos[i ? v.fotos.length - 1 : 0]) + '" alt="" loading="lazy" decoding="async"><small>' + esc(r) + '</small></span>'; }).join('') + '</a>';
  };
  function marca(b, l) { l.forEach(function (x) { x.setAttribute('aria-pressed', x === b); }); }
  /* v: de 0 (la primera postura) a 100 (la última). Con dos imágenes se funden; con más, se enseña la que toca */
  function mover(c, v) {
    var r = PC.$('.ej-rg', c); if (r) { r.value = v; r.style.setProperty('--pos', v); }
    PC.$$('.ej-vista', c).forEach(function (x) {
      var m = PC.$$('img', x), n = m.length - 1, p = v / 100 * n; if (n > 1) p = Math.round(p);
      m.forEach(function (y, i) { y.style.opacity = Math.max(0, 1 - Math.abs(p - i)); });
    });
  }
  function para() { W.cancelAnimationFrame(raf); }
  function movimiento(c) {
    para(); if (PC.reduceMotion()) { mover(c, +PC.$('.ej-rg', c).value ? 0 : 100); return; }
    var t0 = null;
    raf = W.requestAnimationFrame(function f(t) { if (!c.isConnected) return; t0 = t0 === null ? t : t0; var p = (t - t0) / 2600; mover(c, p >= 1 ? 0 : 100 * (p < .5 ? p * 2 : 2 - p * 2)); if (p < 1) raf = W.requestAnimationFrame(f); });
  }
  DOC.addEventListener('click', function (ev) {
    var b = ev.target.closest && ev.target.closest('.ej-tfigs [data-vis],.ej-tfigs [data-pos],.ej-tfigs [data-mov]'), c = b && b.closest('.ej-tfigs'); if (!c) return;
    if (b.dataset.vis) { marca(b, PC.$$('[data-vis]', c)); PC.$$('.ej-vistas figure', c).forEach(function (x, i) { x.classList.toggle('on', i === +b.dataset.vis); }); }
    else if (b.dataset.pos) { marca(b, PC.$$('[data-pos]', c)); mover(c, 100 * b.dataset.pos); }
    else movimiento(c);
  });
  DOC.addEventListener('input', function (ev) { var c = ev.target.classList.contains('ej-rg') && ev.target.closest('.ej-tfigs'); if (c) { para(); mover(c, +ev.target.value); } });
  /* sin red no queda un marco vacío */
  DOC.addEventListener('error', function (ev) { var c = ev.target.tagName === 'IMG' && ev.target.closest('.ej-tfigs,.ej-fmini'); if (c) c.hidden = true; }, true);
})();
