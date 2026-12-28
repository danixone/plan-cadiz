/* 30_ej_hoy.js (prototipo) · pantalla Hoy */
(function () {
  'use strict';
  var PC = window.PC, EJ = PC.EJ, $ = PC.$, esc = PC.esc, S = { iso: null };
  function chip(ic, t) { return '<li><span aria-hidden="true">' + ic + '</span>' + esc(t) + '</li>'; }
  function pauta(b) { return b.modo === 'rampa' ? 'rampa × ' + b.reps : b.series + ' × ' + b.reps; }
  function fila(b) {
    return '<article class="ej-ex ej-k-' + b.k + '" id="ej-x-' + b.id + '"><div class="ej-fila"><button type="button" class="ej-go" data-go="' + b.id + '" aria-expanded="false" aria-controls="ej-m-' + b.id + '">' +
      '<span class="ej-tx"><b><span class="ej-num">' + b.n + '</span>' + esc(b.nombre) + '</b><span class="ej-pil" id="ej-re-' + b.id + '"><i class="p">' + esc(pauta(b)) + '</i></span></span></button></div>' +
      '<div class="ej-mas" id="ej-m-' + b.id + '" inert><div><div class="ej-masi"><p class="ej-ojo">' + esc(b.detalle) + '</p>' + EJ.correr('detalleBloque', b, S.iso).join('') + '</div></div></div></article>';
  }
  function pintar() {
    var d = EJ.dia(S.iso), hoy = S.iso === PC.hoyIso(); if (!d) { S.iso = PC.hoyIso() < EJ.desde ? EJ.desde : PC.hoyIso(); d = EJ.dia(S.iso); }
    if (!d) return;
    $('#ej-v-hoy').classList.toggle('pre', d.k === 'fu');
    $('#ej-h-fecha').textContent = (hoy ? 'Hoy, ' : '') + PC.fmt.dia(S.iso, 'larga');
    $('#ej-h-tit').textContent = d.titulo;
    var fi = [];
    if (d.hora) fi.push(chip('🕒', d.hora)); if (d.min) fi.push(chip('⏱', d.min + ' min')); if (d.techo) fi.push(chip('❤️', 'techo ' + d.techo)); if (d.lugar) fi.push(chip('📍', d.lugar));
    $('#ej-h-fi').innerHTML = fi.join('');
    $('[data-dia="-1"]').disabled = !EJ.dia(PC.sumarDias(S.iso, -1)); $('[data-dia="1"]').disabled = !EJ.dia(PC.sumarDias(S.iso, 1));
    $('#ej-h-acc').innerHTML = hoy ? EJ.correr('botonesDia', d).join('') : '';
    var h = '', n = '', t = 'La sesión';
    if (d.k === 'fu') {
      var B = EJ.bloques(d.st), g = null; t = 'Ejercicios'; n = B.length + ' en total';
      B.forEach(function (b) { if (b.k !== g) { g = b.k; h += '<p class="ej-grupo ej-k-' + g + '"><b>' + (g === 'co' ? 'Core' : 'Fuerza') + '</b></p>'; } h += fila(b); });
    } else if (d.k === 'de') h = '<p class="ej-vacio">Descanso. No toca nada.</p>';
    else h = (d.pasos.length ? '<ol class="ej-prev">' + d.pasos.map(function (p) { return '<li class="ej-k-ca"><span>' + esc(p.t) + '<small>' + esc(p.d || '') + '</small></span></li>'; }).join('') + '</ol>' : '<p>' + esc(d.sesion) + '</p>');
    $('#ej-l-t').textContent = t; $('#ej-l-n').textContent = n; $('#ej-lista').innerHTML = h;
    $('#ej-lado').innerHTML = (d.objetivo ? '<section class="ej-card"><h2>' + (d.k === 'fu' ? 'Cómo va hoy' : 'Objetivo') + '</h2><p>' + esc(d.objetivo) + '</p></section>' : '') +
      (d.k === 'fu' ? '<section class="ej-card"><h2>Calentamiento</h2><p>' + esc(d.calentamiento) + '</p><p>' + esc(d.prioridad) + '</p></section>' : '');
    var s = PC.cal.semana(S.iso);
    $('#ej-s-t').textContent = d.semana; $('#ej-s-nota').textContent = d.nota;
    $('#ej-week').innerHTML = s.map(function (c) {
      if (!c) return '<span></span>';
      var x = EJ.dia(c.fecha), m = x.min, al = x.k === 'de' ? 0 : Math.round((m || 60) * .9);
      return '<button type="button" data-f="' + x.iso + '" class="' + (x.iso === PC.hoyIso() ? 'hoy' : '') + '" aria-pressed="' + (x.iso === S.iso) + '" aria-label="' + esc(PC.fmt.dia(x.iso, 'larga') + ': ' + x.titulo) + '"><span class="ej-min">' + (x.k === 'de' ? '–' : m ? m + '′' : '?') + '</span><span class="ej-pila' + (!m && al ? ' sd' : '') + ' ej-k-' + x.k + '" style="height:' + al + 'px">' + (m ? '<i class="ej-k-' + x.k + '" style="height:100%"></i>' : '') + '</span><span class="ej-pied">' + PC.fmt.dia(x.iso, 'dow').slice(0, 3) + '<b>' + (+x.iso.slice(8)) + '</b></span></button>';
    }).join('');
  }
  PC.vista('hoy', {
    init: function (root) {
      S.iso = PC.hoyIso();
      root.addEventListener('click', function (e) {
        var b = e.target.closest('button'); if (!b) return;
        if (b.dataset.dia) { S.iso = PC.sumarDias(S.iso, +b.dataset.dia); pintar(); }
        else if (b.dataset.f) { S.iso = b.dataset.f; pintar(); }
        else if (b.dataset.go) { var x = b.closest('.ej-ex'), ab = x.classList.toggle('ab'); $('#ej-v-hoy').classList.remove('pre'); b.setAttribute('aria-expanded', ab); $('.ej-mas', x).inert = !ab; }
      });
    },
    show: function (sub) { S.iso = /^\d{4}-\d\d-\d\d$/.test(sub) && EJ.dia(sub) ? sub : PC.hoyIso(); pintar(); },
    repintar: pintar
  });
  /* de prueba: un botón puesto por gancho, para comprobar que Hoy no se edita */
  EJ.gancho('botonesDia', function (d) { return d.k === 'de' ? '' : '<button type="button" class="ej-emp" data-emp>▶ Empezar</button>'; });
  EJ.gancho('detalleBloque', function (b) { return b.ficha ? '<a class="ej-btn" href="#tecnica/ej/' + b.ficha + '">Ver la técnica</a>' : ''; });
})();
