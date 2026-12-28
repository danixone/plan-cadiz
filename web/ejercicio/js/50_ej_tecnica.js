/* 50_ej_tecnica.js · pestaña Técnica de la página de Daniel.
   Rutas: #tecnica (la sesión de hoy o la próxima) · #tecnica/torsoA, /piernaA, /torsoB · #tecnica/ej/<id> (la ficha).
   Todo sale de plan.tecnicaGimnasio, plan.sesionesTipo.gimnasio, plan.plan2027.fichasEnEspera y el calendario. Lo que falta no se pinta.
   Sin fotos desde el 28-12-2026 (decisión de Daniel): la única imagen de un ejercicio es su figura en 3D; mientras no la tenga, texto y vídeo.
   Huecos sin datos todavía, y por eso invisibles:
     EJ.VIDEOS[id]  = {url: 'https://…', canal, idioma: 'es', 'en' u otro texto, nota}  (48_ej_videos.js)
     EJ.FIGURAS[id] = {ancho, alto, vistas: [{nombre: 'De lado', fotos: [inicio, …, final]}, {nombre: 'De frente', fotos: […], ancho, alto}]}
       La primera vista es la que mejor enseña el músculo principal: sale la primera en el móvil, donde se ve una a todo el ancho, y en el mosaico.
     EJ.FIGURAS[id].musculos = {principales: […], ayudan: […]}: los que van pintados en la figura (49_ej_figuras.js, que se escribe solo)
   Gancho que ofrece: EJ.gancho('fichaTecnica', function ({id, nombre, ficha, bloque, iso}) → HTML), que sale debajo de la pauta. */
(function () {
  'use strict';
  var W = window, DOC = document, PC = W.PC, EJ = PC.EJ, $ = PC.$, esc = PC.esc, P = PC.D.plan, GIM = (P.sesionesTipo || {}).gimnasio || {};
  var ICO = { torsoA: '💪', piernaA: '🦵', torsoB: '🏋️' }, ESP = 'espera', S = { ses: null, en: null, viejo: null, de: null, y: 0, ult: null, irA: null }, DIAS = {}, raf = 0;
  EJ.VIDEOS = EJ.VIDEOS || {}; EJ.FIGURAS = EJ.FIGURAS || {};
  /* la miniatura del mosaico: la posición final de la última vista (tres cuartos) */
  function mini(id) { var F = EJ.FIGURAS[id] || {}, v = (F.vistas || [])[0], l = v && v.fotos || []; return F.mini || l[l.length - 1] || ''; }

  /* ---- las listas: una por sesión y, detrás, las fichas que ninguna sesión usa */
  var SES = Object.keys(GIM).filter(function (k) { return GIM[k].titulo; }), LIS = {}, REG = {};
  function pon(lis, id, nombre, f, b) {
    var l = LIS[lis] = LIS[lis] || [], e = { id: id, nombre: nombre, f: f, b: b, lis: lis, i: l.length, k: b ? b.k : 'de' };
    l.push(e); REG[id] = REG[id] || e;
  }
  SES.forEach(function (s) { EJ.bloques(s).forEach(function (b) { pon(s, b.id, b.nombre, EJ.ficha(b.id), b); }); });
  ((P.plan2027 || {}).fichasEnEspera || []).concat(P.tecnicaGimnasio || []).forEach(function (f) { if (!REG[f.id]) pon(ESP, f.id, f.nombre, f, null); });
  /* un ejercicio puede estar en dos sesiones: manda la que se está mirando */
  function busca(id) { return (LIS[S.ses] || []).filter(function (e) { return e.id === id; })[0] || REG[id] || null; }
  function corto(s) { var p = EJ.plantilla(s); return p ? p.corto : 'Técnica'; }
  function min1(t) { return t.charAt(0).toLowerCase() + t.slice(1); }
  function may1(t) { return t.charAt(0).toUpperCase() + t.slice(1); }

  /* ---- el día de cada sesión: el de esta semana; si esta semana no toca, el siguiente del calendario (mira seis semanas) */
  function sesDe(iso) { var d = EJ.dia(iso); return d && d.st ? SES.filter(function (x) { return d.st.indexOf(x) === 0; })[0] : null; }
  function dias() {
    var o = {}, f = PC.lunes(PC.hoyIso()), i, s;
    for (i = 0; i < 42 && Object.keys(o).length < SES.length; i++, f = PC.sumarDias(f, 1)) { s = sesDe(f); if (s && !o[s]) o[s] = { iso: f, st: EJ.dia(f).st }; }
    return o;
  }
  function proxima() { for (var i = 0, f = PC.hoyIso(), s; i < 42; i++, f = PC.sumarDias(f, 1)) { s = sesDe(f); if (s) return s; } return SES[0]; }
  function cuando(iso) {
    var h = PC.hoyIso(), t = PC.fmt.dia(iso, 'larga');
    return iso === h ? 'hoy' : PC.lunes(iso) === PC.lunes(h) ? t.split(' de ')[0] : t;
  }
  function etiqueta(iso) { return '<span class="ej-tag' + (iso === PC.hoyIso() ? '' : ' gr') + '">' + esc(may1(cuando(iso))) + '</span>'; }

  /* ---- mosaico */
  function loseta(e, an) {
    var f = e.f || {}, m = mini(e.id), t = (f.como || [])[0] || (e.b || {}).detalle || '';
    return '<a class="ej-tile ej-k-' + e.k + (an === true ? ' an' : '') + '" href="#tecnica/ej/' + esc(e.id) + '" data-tile="' + esc(e.id) + '">' +
      (m ? '<span class="ej-tfoto"><img src="' + esc(m) + '" alt="" loading="lazy" decoding="async"></span>' : '') +
      '<b><span class="ej-num">' + (e.i + 1) + '</span><span>' + esc(e.nombre) + '</span></b>' + (m || !t ? '' : '<small>' + esc(t) + '</small>') + '</a>';
  }
  /* en un grupo impar, la primera tarjeta sin figura que abra fila la ocupa entera: así no queda un hueco al lado */
  function grupo(k, l) {
    var i = l.length % 2 ? l.map(function (e, j) { return j % 2 === 0 && !mini(e.id); }).indexOf(true) : -1;
    return l.length ? '<p class="ej-grupo ej-k-' + k + '"><b>' + (k === 'co' ? 'Core' : 'Fuerza') + '</b></p>' + l.map(function (e, j) { return loseta(e, j === i); }).join('') : '';
  }
  function pintarIndice() {
    var s = S.ses, p = EJ.plantilla(s), d = DIAS[s], firma = s + PC.hoyIso();
    PC.$$('#ej-t-tabs button').forEach(function (b) { b.setAttribute('aria-pressed', b.dataset.ses === s); });
    if (S.pintado === firma) return;
    S.pintado = firma;
    $('#ej-t-tit').innerHTML = esc(corto(s)) + (d ? ' ' + etiqueta(d.iso) : '');
    $('#ej-t-sub').textContent = (p && p.detalle ? may1(p.detalle) + '. ' : '') + 'Toca un ejercicio para ver cómo se hace.';
    $('#ej-tiles').innerHTML = ['fu', 'co'].map(function (k) { return grupo(k, (LIS[s] || []).filter(function (e) { return e.k === k; })); }).join('');
  }

  /* ---- ficha */
  function pildoras(e, d) {
    var B = d ? EJ.bloques(d.st) : [], b = B.filter(function (x) { return x.id === e.id; })[0]; if (!b) return '';
    var par = b.par && B.filter(function (x) { return x.clave === b.par; })[0], s = b.descansoS;
    return '<div class="ej-pil">' + etiqueta(d.iso) + '<i class="p">' + esc(EJ.pauta(b, EJ.dia(d.iso))) + '</i>' + (s ? '<i>descanso ' + (s % 60 ? PC.fmt.t(s) : s / 60 + ' min') + '</i>' : '') +
      (par ? '<i>en pareja con ' + esc(min1(par.nombre)) + '</i>' : '') + '</div>';
  }
  function lista(c, l) { return '<ol class="' + c + '"><li>' + l.map(esc).join('</li><li>') + '</li></ol>'; }
  function tarjeta(t, h, c) { return '<section class="ej-card' + (c ? ' ' + c : '') + '"><h2>' + t + '</h2>' + h + '</section>'; }
  function video(id) {
    var v = EJ.VIDEOS[id]; if (!v || !/^https:\/\//.test(v.url || '')) return '';
    var i = { es: 'español', en: 'inglés' }[v.idioma] || v.idioma, t = [v.canal, i ? 'en ' + i : ''].filter(Boolean).join(' · ');
    return '<p class="ej-tvid"><a class="ej-btn" href="' + esc(v.url) + '" target="_blank" rel="noopener noreferrer">▶ Ver vídeo</a>' + (t ? '<small>' + esc(t) + '</small>' : '') + (v.nota ? '<span>' + esc(v.nota) + '</span>' : '') + '</p>';
  }
  function figuras(id) {
    var F = EJ.FIGURAS[id] || {}, v = (F.vistas || []).filter(function (x) { return (x.fotos || []).length > 1; }); if (!v.length) return '';
    return '<div class="ej-tfigs">' + (v.length > 1 ? '<div class="ej-chips ej-tvis" role="group" aria-label="Desde dónde se ve">' + v.map(function (x, i) { return '<button type="button" data-vis="' + i + '" aria-pressed="' + !i + '">' + esc(x.nombre) + '</button>'; }).join('') + '</div>' : '') + '<div class="ej-vistas">' + v.map(function (x, i) {
      var an = x.ancho || F.ancho, al = x.alto || F.alto;
      return '<figure' + (i ? '' : ' class="on"') + '><div class="ej-vista" role="img" aria-label="' + esc(x.nombre) + '"' + (an ? ' style="aspect-ratio:' + an + '/' + al + '"' : '') + '>' +
        x.fotos.map(function (s) { return '<img src="' + esc(s) + '" alt="" decoding="async">'; }).join('') + '</div><figcaption>' + esc(x.nombre) + '</figcaption></figure>';
    }).join('') + '</div><div class="ej-des"><span>Inicio</span><input class="ej-rg" id="ej-t-rg" type="range" min="0" max="100" step="1" value="0" aria-label="Movimiento, de inicio a final"><span>Final</span></div>' +
      '<button type="button" class="ej-btn" data-mov>▶ Ver el movimiento</button>' + musculos(F.musculos) + '</div>';
  }
  /* la leyenda de los colores: rojo, el que manda; violeta, los que ayudan */
  function musculos(mu) {
    var f = function (l, c) { return (l || []).map(function (x) { return '<li' + (c ? ' class="p"' : '') + '>' + esc(x) + '</li>'; }).join(''); }, h = mu ? f(mu.principales, 1) + f(mu.ayudan) : '';
    return h && '<ul class="ej-mus" aria-label="Músculos">' + h + '</ul>';
  }
  function cambiaVista(b) {
    PC.$$('#ej-t-ficha [data-vis]').forEach(function (x) { x.setAttribute('aria-pressed', x === b); });
    PC.$$('#ej-t-ficha .ej-vistas figure').forEach(function (x, i) { x.classList.toggle('on', i === +b.dataset.vis); });
  }
  /* v: de 0 (inicio) a 100 (final). Con dos imágenes se funden; con más, se enseña la que toca */
  function mover(v) {
    var r = $('#ej-t-rg'); if (!r) return;
    r.value = v; r.style.setProperty('--pos', v);
    PC.$$('#ej-t-ficha .ej-vista').forEach(function (c) {
      var m = PC.$$('img', c), n = m.length - 1, p = v / 100 * n; if (n > 1) p = Math.round(p);
      m.forEach(function (x, i) { x.style.opacity = Math.max(0, 1 - Math.abs(p - i)); });
    });
  }
  function movimiento() {
    W.cancelAnimationFrame(raf); if (PC.reduceMotion()) { mover(+$('#ej-t-rg').value ? 0 : 100); return; }
    var t0 = null;
    raf = W.requestAnimationFrame(function f(t) { t0 = t0 === null ? t : t0; var p = (t - t0) / 2600; mover(p >= 1 ? 0 : 100 * (p < .5 ? p * 2 : 2 - p * 2)); if (p < 1) raf = W.requestAnimationFrame(f); });
  }
  function pintarFicha(e) {
    var f = e.f || {}, l = LIS[e.lis], n = l.length, d = DIAS[e.lis], a = l[(e.i + n - 1) % n], z = l[(e.i + 1) % n], esp = e.lis === ESP, v = S.de && S.de.split('/');
    var volver = v ? [S.de, v[0] === '#plan' ? 'Plan' : v[0] !== '#marcas' ? 'Hoy' : v[1] === 'registro' ? 'Registro' : 'Cómo voy'] : ['#tecnica' + (esp ? '' : '/' + e.lis), esp ? 'Técnica' : corto(e.lis)];
    function otra(x, t, c) { return n < 2 ? '' : '<a class="ej-rb ' + c + '" data-rep href="#tecnica/ej/' + esc(x.id) + '" aria-label="' + t + ': ' + esc(x.nombre) + '">' + PC.icon('chev') + '</a>'; }
    var F = $('#ej-t-ficha'); F.className = 'ej-tcol ej-k-' + e.k;
    F.innerHTML = '<div class="ej-fnav"><a class="ej-btn" href="' + esc(volver[0]) + '">‹ ' + esc(volver[1]) + '</a><span>' + (e.i + 1) + ' de ' + n + '</span>' + otra(a, 'Anterior', 'ant') + otra(z, 'Siguiente', 'sig') + '</div>' +
      '<div class="ej-fgrid"><section class="ej-card ej-ffig"><h2 id="ej-t-nom" tabindex="-1">' + esc(e.nombre) + '</h2>' +
        (esp ? '<div class="ej-pil"><span class="ej-tag gr">Para más adelante</span></div>' : pildoras(e, d)) + figuras(e.id) +
        EJ.correr('fichaTecnica', { id: e.id, nombre: e.nombre, ficha: e.f, bloque: e.b, iso: d ? d.iso : null }).join('') + video(e.id) +
        ((f.marcas || []).length ? '<h3 class="ej-th">Antes de empezar</h3><ul class="ej-aj"><li>' + f.marcas.map(function (t) { var p = t.indexOf(':'); return p > 0 ? '<b>' + esc(t.slice(0, p + 1)) + '</b>' + esc(t.slice(p + 1)) : esc(t); }).join('</li><li>') + '</li></ul>' : '') +
      '</section><div class="ej-tcol">' +
        ((f.como || []).length ? tarjeta('Cómo se hace', lista('ej-claves', f.como)) : e.b && e.b.detalle ? tarjeta('Cómo se hace', '<ul class="ej-frases"><li>' + e.b.detalle.replace(/\. (?=[A-ZÁÉÍÓÚÑ])/g, '.\n').split('\n').map(esc).join('</li><li>') + '</li></ul>') : '') +
        ((f.ojo || []).length ? tarjeta('Ojo con esto', '<ul><li>' + f.ojo.map(esc).join('</li><li>') + '</li></ul>', 'ej-err') : '') +
        (d && !esp ? '<a class="ej-tir" href="#hoy/' + d.iso + '" data-ira="' + esc(e.id) + '">' + (d.iso === PC.hoyIso() ? 'Ir a este ejercicio en Hoy' : 'Ver la sesión del ' + esc(cuando(d.iso))) + '</a>' : '') +
      '</div></div>';
    mover(0);
  }

  /* ---- de dónde se viene: el botón de volver lleva ahí (Hoy, Plan…) y el mosaico recupera su sitio */
  W.addEventListener('hashchange', function (ev) { S.viejo = '#' + ((String(ev.oldURL || '').split('#')[1]) || 'hoy'); });
  /* al ir a Hoy desde una ficha, ese ejercicio queda abierto y señalado */
  DOC.addEventListener('pc:vista', function (ev) {
    var id = S.irA; S.irA = null; if (!id || ev.detail.vista !== 'hoy' || !DOC.getElementById('ej-x-' + id)) return;
    EJ.hoy.abrir(id, { fuerza: 1, ir: 1, ya: 1 });
  });

  function mostrar(sub, fuerza) {
    var m = /^ej\/([a-z0-9-]+)$/i.exec(sub || ''), v = S.viejo, e = m && busca(m[1]), deFicha = /^#tecnica\/ej\//.test(v || ''), dentro = /^#tecnica(\/|$)/.test(v || '');
    S.viejo = null; W.cancelAnimationFrame(raf); DIAS = dias();
    if (e) {
      if (v && !dentro) S.de = v; else if (v && !deFicha) S.de = null;
      if (dentro && S.en === 'ind') S.y = W.scrollY;
      if (e.lis !== ESP) S.ses = e.lis;
      S.ult = e.id; pintarFicha(e);
    } else {
      if (SES.indexOf(sub) >= 0) S.ses = sub; else if (!S.ses || !dentro && !fuerza) S.ses = proxima();
      S.de = null; pintarIndice();
    }
    $('#ej-t-ind').hidden = !!e; $('#ej-t-ficha').hidden = !e;
    if (e) { if (!fuerza) W.scrollTo(0, 0); if (v) $('#ej-t-nom').focus({ preventScroll: true }); }
    else if (deFicha && S.en === 'ficha') {
      var t = $('[data-tile="' + S.ult + '"]'), dt = t && t.closest('details'); if (dt) dt.open = true;
      W.scrollTo(0, S.y); if (t) t.focus({ preventScroll: true });
    } else if (!dentro && !fuerza) W.scrollTo(0, 0);
    S.en = e ? 'ficha' : 'ind';
    return true;
  }

  PC.vista('tecnica', {
    init: function (root) {
      var es = LIS[ESP] || [];
      $('#ej-t-tabs').innerHTML = SES.map(function (s) { return '<button type="button" data-ses="' + s + '" aria-pressed="false"><span aria-hidden="true">' + (ICO[s] || '🏋️') + '</span>' + esc(corto(s)) + '</button>'; }).join('');
      $('#ej-t-esp').hidden = !es.length; $('#ej-t-espn').textContent = es.length + (es.length === 1 ? ' ejercicio que ahora no está' : ' ejercicios que ahora no están') + ' en tus sesiones';
      $('#ej-t-espl').innerHTML = es.map(function (e) { return loseta(e); }).join('');
      root.addEventListener('click', function (ev) {
        var b = ev.target.closest('[data-ses],[data-rep],[data-ira],[data-mov],[data-vis]'); if (!b) return;
        if (b.dataset.ses) W.location.replace('#tecnica/' + b.dataset.ses);   /* sin llenar el historial: atrás sale de Técnica */
        else if ('rep' in b.dataset) { ev.preventDefault(); W.location.replace(b.getAttribute('href')); }
        else if (b.dataset.ira) S.irA = b.dataset.ira;
        else if (b.dataset.vis) cambiaVista(b);
        else movimiento();
      });
      root.addEventListener('input', function (ev) { if (ev.target.id === 'ej-t-rg') { W.cancelAnimationFrame(raf); mover(+ev.target.value); } });
      /* sin red no queda un marco vacío */
      root.addEventListener('error', function (ev) { var c = ev.target.tagName === 'IMG' && ev.target.closest('.ej-tfoto,.ej-tfigs'); if (c) c.hidden = true; }, true);
    },
    show: function (sub) { return mostrar(sub); },
    repintar: function () { S.pintado = null; if (PC.vistaActual() === 'tecnica') mostrar(PC.ruta().sub, true); }
  });
})();
