/* 30_ej_hoy.js · pantalla Hoy: cabecera del día, textos plegados, lista de ejercicios o de tramos, semana. No apunta nada.
   Lo demás entra por los ganchos de PC.EJ (d es PC.EJ.dia(iso); b, un bloque de PC.EJ.bloques). Todos devuelven HTML salvo los dos últimos:
     botonesDia(d)         en la cabecera                    antesLista(d)       plegables entre la cabecera y la lista
     resumenBloque(b, d)   sustituye a la pauta en la fila   panelBloque(b, d)   lo primero dentro de un ejercicio abierto
     detalleBloque(b, iso) lo último dentro del ejercicio    finLista(d)         tarjeta detrás de la lista
     pintado(d)            Hoy acaba de pintarse             abreBloque(id, iso) se ha abierto un ejercicio (null: se ha cerrado)
   PC.EJ.hoy: iso(), pintar(), cabecera(), abrir(id, {fuerza, ir}), ir(elemento), plegable(id, título, html, op), pildoras(b, d). */
(function () {
  'use strict';
  var W = window, PC = W.PC, EJ = PC.EJ, $ = PC.$, $$ = PC.$$, esc = PC.esc, S = { iso: null, ab: null, pl: {} };
  var CHK = '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>';
  function chip(ic, t) { return '<li><span aria-hidden="true">' + ic + '</span>' + esc(t) + '</li>'; }
  /* lo apuntado o, si no hay nada, la pauta y con cuál va seguido */
  function resumen(b, d) {
    var p = EJ.pareja(b, d.st), c = EJ.carga(b, d);
    return EJ.correr('resumenBloque', b, d)[0] || '<i class="p">' + esc(EJ.pauta(b, d)) + '</i>' + (c ? '<i>' + esc(c) + '</i>' : '') + (p ? '<i>superserie con el ' + p.n + '</i>' : '');
  }

  /* un plegable que recuerda si está abierto aunque Hoy se vuelva a pintar */
  function plegable(id, tit, html, op) {
    op = op || {}; var ab = S.pl[id] === undefined ? !!op.abierto : S.pl[id];
    return '<div class="ej-ac' + (op.k ? ' ej-k-' + op.k : '') + (ab ? ' ab' : '') + '" id="ej-pl-' + id + '"><button type="button" data-pl="' + id + '" aria-expanded="' + ab + '" aria-controls="ej-pc-' + id + '">' +
      '<span class="ej-act">' + tit + '<small id="ej-ps-' + id + '">' + (op.sub || '') + '</small></span></button><div id="ej-pc-' + id + '"' + (ab ? '' : ' inert') + '><div><div class="ej-aci">' + html + '</div></div></div></div>';
  }
  function plega(id, ab) {
    var a = $('#ej-pl-' + id); if (!a) return; ab = ab === undefined ? !a.classList.contains('ab') : ab; S.pl[id] = ab;
    a.classList.toggle('ab', ab); a.firstChild.setAttribute('aria-expanded', ab); a.lastChild.inert = !ab;
  }

  /* ---- desplazarse respetando lo que está pegado arriba (menú y reloj) */
  function cabeza() { var an = W.innerWidth >= 900, p = $(an ? '.ej-cab' : '#ej-pega'); return (an ? 10 : 6) + p.getBoundingClientRect().height + 8; }
  function ir(el, op) {
    if (!el) return; op = op || {};
    W.scrollTo({ top: Math.max(0, el.getBoundingClientRect().top + W.scrollY - cabeza() - (op.mas || 0)), behavior: op.ya || PC.reduceMotion() ? 'auto' : 'smooth' });
  }

  function fila(b, d) {
    return '<article class="ej-ex ej-k-' + b.k + '" id="ej-x-' + b.id + '"><div class="ej-fila"><button type="button" class="ej-go" data-go="' + b.id + '" aria-expanded="false" aria-controls="ej-m-' + b.id + '">' +
      '<span class="ej-tx"><b><span class="ej-num">' + b.n + '</span>' + esc(b.nombre) + '</b><span class="ej-pil" id="ej-re-' + b.id + '">' + resumen(b, d) + '</span></span></button>' +
      '<button type="button" class="ej-chk" data-chk="' + b.id + '" aria-pressed="false" aria-label="Marcar hecho: ' + esc(b.nombre) + '"><span class="ej-c">' + CHK + '</span></button></div>' +
      '<div class="ej-mas" id="ej-m-' + b.id + '" inert><div><div class="ej-masi">' + EJ.correr('panelBloque', b, d).join('') + '<p class="ej-ojo">' + esc(b.detalle) + '</p>' + EJ.correr('detalleBloque', b, d.iso).join('') + '</div></div></div></article>';
  }

  /* los tramos que se repiten van en una sola fila: «6 × Trota 3 min» */
  function limpio(t) { return String(t || '').replace(/^(?:Tramo|Recta|Rápido|Bloque) \d+ de \d+(?: · )?/, '').replace(/(?:^| · )techo [^·]*$/, ''); }
  function grupos(P) {
    var o = [], i = 0, n, z, k, x;
    while (i < P.length) {
      n = 1;
      if (P[i + 1]) while (P[i + 2 * n + 1] && P[i + 2 * n].t === P[i].t && P[i + 2 * n + 1].t === P[i + 1].t) n++;
      if (n < 2) { o.push({ i: i, n: 1, l: 1, t: P[i].t, d: limpio(P[i].d) }); i++; continue; }
      z = i + 2 * n; x = { i: i, n: n, l: 2 * n, t: P[i].t, d: [limpio(P[i].d)] };
      if (P[z] && P[z].t === P[i].t) { x.n++; x.l++; }
      x.d.push((x.l % 2 ? 'entre uno y otro, ' : 'después de cada uno, ') + P[i + 1].t.charAt(0).toLowerCase() + P[i + 1].t.slice(1));
      for (k = 1; k < x.n; k++) { z = limpio(P[i + 2 * k].d); if (z && z !== x.d[0]) x.d.push('en el ' + (k + 1) + '.º, ' + z); }
      x.d = x.d.filter(Boolean).join(' · '); o.push(x); i += x.l;
    }
    return o;
  }
  function carrera(d) {
    var N = d.numeros.filter(function (x) { return !/^techo/.test(x.v); });   /* el techo de pulso va en la cabecera */
    return (N.length ? '<dl class="ej-nums ej-k-ca">' + N.map(function (x) { return '<div><dd>' + esc(x.v) + '</dd><dt>' + esc(x.l) + '</dt></div>'; }).join('') + '</dl>' : '') +
      (d.pasos.length ? '<ol class="ej-prev ej-k-ca" id="ej-bl">' + grupos(d.pasos).map(function (g) {
        return '<li data-i="' + g.i + '" data-l="' + g.l + '" data-n="' + g.n + '"><span class="ej-ic" aria-hidden="true">' + (/^Anda/.test(g.t) ? '🚶' : /^Elev/.test(g.t) ? '🦶' : '🏃') + '</span><span>' + (g.n > 1 ? g.n + ' × ' : '') + esc(g.t) + '<small>' + esc(g.d) + '</small><small class="va"></small></span></li>';
      }).join('') + '</ol>' : '<p class="ej-ojo">' + esc(d.sesion) + '</p>');
  }

  function cabecera() {
    var d = EJ.dia(S.iso), n = $('#ej-h-acc'); if (!d || !n) return;
    n.innerHTML = EJ.correr('botonesDia', d).join('') + (S.iso === PC.hoyIso() ? '' : '<button type="button" class="ej-hsec" data-volver>↩ Volver a hoy</button>');
  }
  function semana(d) {
    var s = PC.cal.semana(S.iso), n = 0, h = 0;
    $('#ej-s-t').textContent = d.semana;
    $('#ej-week').innerHTML = s.map(function (c) {
      var x = c && EJ.dia(c.fecha); if (!x) return '<span></span>';
      var m = x.min, al = x.k === 'de' ? 0 : Math.round((m || 60) * .9), ok = EJ.hecha(x.iso) === 'si', ll = m || ok;
      if (x.k !== 'de') { n++; if (ok) h++; }
      return '<button type="button" data-f="' + x.iso + '" class="' + (x.iso === PC.hoyIso() ? 'hoy' : '') + (ok ? ' ok' : '') + '" aria-pressed="' + (x.iso === S.iso) + '" aria-label="' + esc(PC.fmt.dia(x.iso, 'larga') + ': ' + x.titulo + (x.mod ? ', ' + x.mod : '') + (ok ? ', hecha' : '')) + '"><span class="ej-min">' + (x.k === 'de' ? '–' : m ? m + '′' : '&nbsp;') + '</span><span class="ej-pila' + (!ll && al ? ' sd' : '') + ' ej-k-' + x.k + '" style="height:' + al + 'px">' + (ll && al ? '<i class="ej-k-' + x.k + '" style="height:100%"></i>' : '') + '</span><span class="ej-pied">' + PC.fmt.dia(x.iso, 'dow').slice(0, 3) + '<b>' + (+x.iso.slice(8)) + '</b></span></button>';
    }).join('');
    $('#ej-s-n').textContent = h + ' de ' + n + ' hechas';
  }
  function textos(d) {
    var h = '', li = function (t, x) { return x ? '<h3>' + t + '</h3>' + EJ.lista(x) : ''; };
    h += li('Objetivo', EJ.objetivo(d)) + li('Orden', d.prioridad) + li('Nota de la semana', d.nota);
    return h ? plegable('objetivo', d.k === 'de' ? 'Nota de la semana' : 'Cómo va hoy', h, { sub: d.k === 'de' ? '' : d.k === 'fu' ? 'Objetivo, orden y nota' : 'Objetivo y nota de la semana', abierto: d.k === 'fu' && !d.rampa && EJ.bloques(d.st).some(function (b) { return b.modo === 'rampa'; }) }) : '';
  }
  /* pasado el último día cargado: hasta dónde llega el plan y por dónde seguir, nunca una pantalla vacía */
  function sinDia() {
    S.ab = null; $('#ej-h-fecha').textContent = 'Hoy, ' + PC.fmt.dia(PC.hoyIso(), 'larga'); $('#ej-h-tit').textContent = 'Hoy no hay sesión cargada'; $('#ej-h-fi').innerHTML = '';
    $('#ej-h-acc').innerHTML = '<p class="ej-hdato">El calendario llega hasta el ' + PC.fmt.dia(EJ.hasta, 'larga') + '. Lo que viene después está en Plan.</p><a class="ej-emp" href="#plan">📅 Ver el plan</a>';
    $$('#ej-lcard,#ej-sem,#ej-fin').forEach(function (e) { e.hidden = true; }); $('#ej-previo').innerHTML = $('#ej-lado').innerHTML = '';
    $('[data-dia="-1"]').disabled = $('[data-dia="1"]').disabled = true;
  }
  function pintar() {
    var d = EJ.dia(S.iso); if (!d) { S.iso = PC.hoyIso() < EJ.desde ? EJ.desde : PC.hoyIso(); d = EJ.dia(S.iso); }
    if (!d) { sinDia(); return; }
    var hoy = S.iso === PC.hoyIso(); $('#ej-lcard').hidden = $('#ej-sem').hidden = false;
    S.ab = null; $('#ej-v-hoy').classList.toggle('pre', d.k === 'fu' && EJ.hecha(S.iso) === 'no');
    $('#ej-h-fecha').textContent = (hoy ? 'Hoy, ' : '') + PC.fmt.dia(S.iso, 'larga');
    $('#ej-h-tit').innerHTML = esc(d.titulo) + (d.mod ? '<small>' + esc(d.mod.charAt(0).toUpperCase() + d.mod.slice(1)) + '</small>' : '');
    var fi = [];
    if (d.hora) fi.push(chip('🕒', d.hora)); if (d.min) fi.push(chip('⏱', d.min + ' min')); if (d.lugar) fi.push(chip('📍', d.lugar.replace(/^Gimnasio del /, '')));
    $('#ej-h-fi').innerHTML = fi.join('');
    $('[data-dia="-1"]').disabled = !EJ.dia(PC.sumarDias(S.iso, -1)); $('[data-dia="1"]').disabled = !EJ.dia(PC.sumarDias(S.iso, 1));
    cabecera();
    $('#ej-previo').innerHTML = EJ.correr('antesLista', d).join('') + textos(d);
    var h = '', n = '', t = 'La sesión';
    if (d.k === 'fu') {
      var B = EJ.bloques(d.st), g = null; t = 'Ejercicios'; n = B.length + ' en total';
      if (d.calentamiento) h = '<p class="ej-cal"><span aria-hidden="true">🔥</span><span><b>Calentamiento</b>' + esc(d.calentamiento) + '</span></p>';
      B.forEach(function (b) { if (b.k !== g) { g = b.k; h += '<p class="ej-grupo ej-k-' + g + '"><b>' + (g === 'co' ? 'Core' : 'Fuerza') + '</b></p>'; } h += fila(b, d); });
    } else if (d.k === 'de') h = '<p class="ej-vacio">Descanso. No toca nada.</p>';
    else h = carrera(d);
    $('#ej-l-t').textContent = t; $('#ej-l-n').textContent = n; $('#ej-lista').innerHTML = h;
    var f = EJ.correr('finLista', d).join(''), c = $('#ej-fin'); c.innerHTML = f; c.hidden = !f;
    $('#ej-lado').innerHTML = EJ.correr('ladoDia', d).join('');
    semana(d); EJ.correr('pintado', d);
  }
  /* abre un ejercicio y cierra los demás. Con ir, sin animar el plegado: la posición a la que se va es ya la definitiva */
  function abrir(id, op) {
    op = op || {}; var L = $('#ej-lista'); S.ab = S.ab === id && !op.fuerza ? null : id; L.classList.toggle('ya', !!op.ir);
    $('#ej-v-hoy').classList.remove('pre');
    $$('#ej-lista .ej-ex').forEach(function (x) { var on = x.id === 'ej-x-' + S.ab; x.classList.toggle('ab', on); $('.ej-go', x).setAttribute('aria-expanded', on); $('.ej-mas', x).inert = !on; });
    EJ.correr('abreBloque', S.ab, S.iso);
    var a = S.ab && op.ir ? $('#ej-x-' + S.ab) : null; if (!a) return;
    a.classList.remove('ej-foco'); void a.offsetWidth; a.classList.add('ej-foco'); ir(a, { ya: op.ya }); setTimeout(function () { L.classList.remove('ya'); }, 60);
  }
  EJ.hoy = { iso: function () { return S.iso; }, pintar: pintar, cabecera: cabecera, semana: function () { semana(EJ.dia(S.iso)); }, abierto: function () { return S.ab; }, abrir: abrir, ir: ir, cabeza: cabeza, plegable: plegable, plega: plega, pildoras: resumen };

  PC.vista('hoy', {
    init: function (root) {
      S.iso = PC.hoyIso();
      $('#ej-hero').insertAdjacentHTML('afterend', '<div class="ej-previo" id="ej-previo"></div>');
      $('#ej-lcard').insertAdjacentHTML('afterend', '<section class="ej-card ej-fin" id="ej-fin" aria-label="Al acabar" hidden></section>');
      root.addEventListener('click', function (e) {
        var b = e.target.closest('button'); if (!b) return;
        if (b.dataset.dia) { S.iso = PC.sumarDias(S.iso, +b.dataset.dia); pintar(); }
        else if (b.dataset.f) { S.iso = b.dataset.f; pintar(); ir($('#ej-hero')); }
        else if ('volver' in b.dataset) { S.iso = PC.hoyIso(); pintar(); }
        else if (b.dataset.pl) plega(b.dataset.pl);
        else if (b.dataset.go) abrir(b.dataset.go);
      });
    },
    /* qué día se abre: el que pida la dirección; la primera vez, la sesión de otro día que está haciendo hoy, si fue lo último que tocó; al volver de otra pantalla, esa misma si
       era la que miraba, y si no hoy: «Volver a hoy» se respeta. Y sigue abierto el ejercicio que estabas mirando */
    show: function (sub) {
      var ab = S.ab, era = S.iso, c = EJ.enCurso; S.iso = /^\d{4}-\d\d-\d\d$/.test(sub) && EJ.dia(sub) ? sub : (c && (S.ya ? c(era) && era : c())) || PC.hoyIso(); S.ya = 1; pintar();
      if (ab && era === S.iso && $('#ej-x-' + ab)) abrir(ab, { fuerza: 1, ir: 1, ya: 1 });
    },
    repintar: pintar
  });
})();
