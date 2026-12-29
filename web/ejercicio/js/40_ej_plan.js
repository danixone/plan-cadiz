/* 40_ej_plan.js · pantalla Plan: dónde estás, calendario por semanas, hoja de cada día, semana tipo, reglas y pendientes.
   Rutas: #plan · #plan/AAAA-MM-DD (hoja del día) · #plan/calendario · #plan/semana · #plan/reglas · #plan/reglas/<id> · #plan/pendientes.
   Todo sale de plan (calendario, plan2027, estructuraSemanal, pendientes), de derivados.ej y del historial. Solo escribe pc-ej-pend. */
(function () {
  'use strict';
  var DOC = document, PC = window.PC, EJ = PC.EJ, $ = PC.$, esc = PC.esc;
  var P = PC.D.plan, H = PC.D.historial || {}, P27 = P.plan2027 || {}, DD = ((PC.D.derivados || {}).ej || {}).dias || {};
  var ICO = { fu: '🏋️', ca: '🏃', me: '⏱️', de: '🌙' }, TIPO = { fuerza: 'fu', carrera: 'ca', control: 'me', descanso: 'de' };
  var EST = { si: ['✓', 'Hecho'], no: ['✕', 'No hecho'], mo: ['✓', 'Apuntado en este móvil'], md: ['◐', 'A medias, en este móvil'], sr: ['', 'Sin registrar'] };
  var RI = { fases: ['🧭', 'me'], carrera: ['🏃', 'ca'], paradas: ['🛑', 'ro'], puertas: ['🚦', 'ca'], 'test-base': ['⏱️', 'me'], 'gimnasio-progresion': ['📈', 'fu'], 'prueba-cargas': ['🏋️', 'fu'],
    abdomen: ['🧱', 'co'], grasa: ['⚖️', 'me'], 'comidas-gimnasio': ['🍽️', 'co'], 'correr-con-cristina': ['👟', 'ca'], apuntar: ['📝', 'me'] };
  var S = [], hojaDe = null, sucio = false, root = null;

  var cortar = EJ.cortar, lista = EJ.lista;
  function mayus(t) { return t.charAt(0).toUpperCase() + t.slice(1); }
  /* título y resto: corta en el primer «: » o «. » fuera de paréntesis que deje un título de más de «min» letras */
  function partir(t, min) {
    var i = [cortar(t, ':')[0], cortar(t, '.')[0]].filter(function (x) { return x.length < t.length && x.length > min; }).sort(function (a, b) { return a.length - b.length; })[0];
    return i ? [i.slice(0, -1), mayus(t.slice(i.length + 1))] : [t.replace(/\.$/, ''), ''];
  }

  /* ---- días y semanas. EJ.dia solo conoce plan.calendario: los de semanasSiguientes se componen aquí con la misma forma */
  function componer(c, s) {
    var d = EJ.dia(c.fecha); if (d) return d;
    var f = DD[c.fecha] || {}, p = c.sesionTipo ? EJ.plantilla(c.sesionTipo) : null, x = c.sesion || '', m = /^(.+?)(?: \d+ min| \(|: | a \d)/.exec(x);
    return { iso: c.fecha, k: TIPO[c.tipo] || 'de', st: c.sesionTipo || null, titulo: (p ? p.corto : c.tipo === 'descanso' ? 'Descanso' : m ? m[1] : x) + (f.test ? ' ' + f.test : ''), detalle: p ? p.detalle : '', sesion: x, objetivo: c.objetivo || '',
      hora: c.hora || '', lugar: c.lugar || (p && p.lugar) || '', min: p ? p.min : f.min || null, trote: f.trote || null, techo: f.techo || null, cond: f.cond || '', numeros: f.numeros || [], pasos: f.pasos || [], rampa: f.rampa || null, deja: f.deja || null, nser: f.series || null,
      calentamiento: p ? p.calentamiento : '', prioridad: p ? p.prioridad : '', semana: s.titulo, hist: [], prev: true };
  }
  function semanas() {
    var out = [], ya = {};
    function mete(s, prev) {
      var D = (s.dias || []).filter(function (c) { return c.fecha >= EJ.desde && !ya[c.fecha]; }), r = String(s.semana || '').split('/');
      if (!D.length) return;
      D.forEach(function (c) { ya[c.fecha] = 1; });
      out.push({ ini: r[0], fin: r[1] || D[D.length - 1].fecha, nota: s.nota || '', titulo: s.titulo || '', f: EJ.fase(s.titulo), nf: numFase(s.titulo), prev: prev, dias: D.map(function (c) { return componer(c, s); }) });
    }
    (P.calendario || []).forEach(function (s) { mete(s, false); });
    (P27.semanasSiguientes || []).forEach(function (s) { mete(s, true); });
    return out;
  }
  function numFase(t) { var m = /Fase (\d+)/.exec(t || ''); return m ? +m[1] : null; }
  function dia(iso) { for (var i = 0; i < S.length; i++) for (var j = 0; j < S[i].dias.length; j++) if (S[i].dias[j].iso === iso) return S[i].dias[j]; return null; }
  function actual() { var h = PC.hoyIso(); return S.filter(function (s) { return s.ini <= h && h <= s.fin; })[0] || null; }
  /* en fuerza el plan distingue «Torso A, prueba de cargas» de «Torso A, descarga»: manda ese nombre */
  function icono(d) { return (DD[d.iso] || {}).test ? ICO.me : ICO[d.k]; }
  function corto(d) { return d.k === 'fu' && d.sesion ? d.sesion.split(' · ')[0] : d.titulo; }
  /* manda el «hecha» del historial; si dice que no o aún no está, lo apuntado en el móvil (EJ.hecha) */
  function estado(d) {
    var m = EJ.registrada(d), h; if (m === 'si' || d.k === 'de') return m;
    h = EJ.hecha(d.iso);
    return h === 'si' ? 'mo' : h === 'medias' ? 'md' : m || (d.iso < PC.hoyIso() ? 'sr' : '');
  }

  /* ---- dónde estás: las fases salen del texto de la regla «fases»; si cambia de forma, de los títulos de las semanas */
  function regla(id) { return EJ.reglas.filter(function (r) { return r.id === id; })[0] || null; }
  function fases() {
    var t = (regla('fases') || {}).texto || '', rx = /Fase (\d+) · ([^,:.]+)(?:, del (\d+-\d+) al (\d+-\d+))?(, [^:.]+)?: ([^.]+)\./g, m, out = [], v = {};
    while ((m = rx.exec(t))) out.push({ n: +m[1], t: m[2] + (m[5] || ''), r: m[3] ? 'del ' + m[3] + ' al ' + m[4] : '', d: mayus(m[6]) });
    if (out.length < 2) { out = []; S.forEach(function (s) { if (s.nf !== null && !v[s.nf]) { v[s.nf] = 1; out.push({ n: s.nf, t: s.f.nombre, r: '', d: '' }); } }); }
    return out;
  }
  function pintarFases() {
    var a = actual(), hoy = PC.hoyIso();
    $('#ej-p-fl').innerHTML = fases().map(function (f) {
      /* terminada, solo si tenía semanas escritas y han pasado todas */
      var W = S.filter(function (s) { return s.nf === f.n; }), i = W.indexOf(a), ya = W.length && W[W.length - 1].fin < hoy, donde;
      if (i < 0) return '<li data-n="' + f.n + '"' + (ya ? ' class="ya"' : '') + '><b>' + esc(f.t) + '</b><span>' + esc(ya ? 'Terminada' + (f.r ? ' · ' + f.r : '') : mayus(f.r || f.d)) + '</span></li>';
      donde = a.titulo.split(' · ').slice(2).join(' · ');
      return '<li class="on" data-n="' + f.n + '" aria-current="step"><b>' + esc(f.t) + '</b><span>Ahora · ' + esc(donde) + '</span>' +
        '<div class="ej-tram" role="img" aria-label="Semana ' + (i + 1) + ' de ' + W.length + ' de esta fase">' + W.map(function (s, j) { return '<i class="' + (j <= i ? 'on' : '') + (j && s.f.bloque !== W[j - 1].f.bloque ? ' co' : '') + '"></i>'; }).join('') + '</div>' +
        '<p>' + esc(f.d) + (f.d ? '.' : '') + '</p>' + (regla('fases') ? '<a href="#plan/reglas/fases">Qué hace falta para pasar</a>' : '') + '</li>';
    }).join('');
  }

  /* ---- calendario */
  function fila(d) {
    var e = estado(d), E = EST[e], hoy = d.iso === PC.hoyIso(), larga = mayus(PC.fmt.dia(d.iso, 'larga')), dd = larga.split(' ');
    return '<li><a class="ej-pf ej-k-' + d.k + (e ? ' ' + e : '') + '" href="#plan/' + d.iso + '" data-f="' + d.iso + '" aria-label="' + esc(larga + (hoy ? ', hoy' : '') + ': ' + corto(d) + (d.min ? ', ' + d.min + ' minutos' : '') + (E ? '. ' + E[1] : '')) + '">' +
      '<span class="ej-ic" aria-hidden="true">' + icono(d) + '</span><span class="ej-pt"><small>' + esc(dd[0] + ' ' + dd[1]) + (hoy ? '<span class="ej-tag">hoy</span>' : '') + (e === 'sr' ? '<span class="ej-tag gr">sin registrar</span>' : '') + '</small><b>' + esc(corto(d)) + '</b></span>' +
      (d.min ? '<span class="ej-pm">' + d.min + ' min</span>' : '') + (E && E[0] ? '<span class="ej-pe ' + e + '" aria-hidden="true">' + E[0] + '</span>' : '') + '</a></li>';
  }
  function semanaHtml(s) {
    var act = s === actual(), T = 0, n = 0, m = 0, v = 0, t = s.f.descarga ? 'Descarga' : s.f.n ? 'Semana ' + s.f.n + ' de ' + s.f.de : s.titulo;
    s.dias.forEach(function (d) { var e = estado(d); T += d.trote || 0; if (d.k !== 'de') m++; if (e) v++; if (e === 'si' || e === 'mo') n++; });
    return '<details class="ej-ps' + (act ? ' act' : '') + (s.prev ? ' prev' : '') + '" data-s="' + s.ini + '"' + (act ? ' open' : '') + '><summary><span class="ej-pt"><b>' + esc(t) + (act ? '<span class="ej-tag">ahora</span>' : '') + (s.prev ? '<span class="ej-tag gr">prevista</span>' : '') + '</b>' +
      '<small>' + esc(PC.fmt.dia(s.ini, 'dm') + ' al ' + PC.fmt.dia(s.fin, 'dm') + (v ? ' · ' + n + ' de ' + m + (m === 1 ? ' hecha' : ' hechas') : T ? ' · ' + T + ' min de trote' : '')) + '</small></span>' +
      '<span class="ej-pmi" aria-hidden="true">' + s.dias.map(function (d) { var e = estado(d); return '<i class="ej-k-' + d.k + (e ? ' ' + e : '') + '"></i>'; }).join('') + '</span></summary>' +
      '<div>' + (s.nota ? lista(s.nota) : '') + '<ul class="ej-tipo">' + s.dias.map(fila).join('') + '</ul></div></details>';
  }
  function grupos(L) {
    var g = null, prev = false;
    return L.map(function (s) {
      var k = [s.f.fase, s.f.nombre, s.f.bloque].filter(Boolean).join(' · '), h = '';
      if (k !== g) { g = k; h = '<h3 class="ej-pg">' + esc(k) + '</h3>'; }
      if (s.prev && !prev) { prev = true; h += '<p class="ej-sub ej-psu">Previstas: ya están escritas, pero se mueven si no se cumple el criterio de una fase.</p>'; }
      return h + semanaHtml(s);
    }).join('');
  }
  function pintarCalendario() {
    var hoy = PC.hoyIso(), A = S.filter(function (s) { return s.fin < hoy; }), B = S.filter(function (s) { return s.fin >= hoy; });
    $('#ej-p-sem').innerHTML = (A.length ? '<details class="ej-pan"' + (B.length ? '' : ' open') + '><summary>Semanas anteriores · ' + A.length + '</summary><div>' + grupos(A) + '</div></details>' : '') + grupos(B);
  }

  /* ---- hoja de un día */
  function chip(ic, t, c) { return '<li' + (c ? ' class="' + c + '"' : '') + '>' + (ic ? '<span aria-hidden="true">' + ic + '</span>' : '') + esc(t) + '</li>'; }
  function des(t, h) { return '<details class="ej-pac"><summary>' + esc(t) + '</summary><div>' + h + '</div></details>'; }
  function registroHtml(d) {
    var ya = /^m[od]$/.test(estado(d));   /* la hizo después de que se apuntara la falta: manda el móvil */
    return (d.hist || []).map(function (h) {
      var A = H[h.arr] || [], x = A[h.i]; if (!x || x.fecha !== d.iso) x = A.filter(function (y) { return y.fecha === d.iso; })[0];
      if (!x) return '';
      var no = x.hecho === false, r = x.resultado || {}, D = []; if (no && ya) return '';
      function dato(v, l) { if (v !== undefined && v !== null && v !== '' && typeof v !== 'object') D.push('<div><dt>' + l + '</dt><dd>' + esc(String(v).split(' (')[0]) + '</dd></div>'); }
      if (!no) {
        dato(r.duracion, 'tiempo'); dato(r.tiempo, 'tiempo'); dato(typeof r.km === 'number' ? PC.fmt.num(r.km) + ' km' : r.km, 'distancia'); dato(r.ritmo, 'ritmo');
        dato(r.fcMedia, 'pulso medio'); dato(r.fcMax, 'pulso máximo');
      }
      return '<section class="ej-pr ' + (no ? 'no' : 'si') + '"><h4>' + (no ? '✕ No hecho' : '✓ Hecho') + '</h4>' + (x.sesion && x.sesion !== d.sesion ? '<p><b>' + esc(x.sesion) + '</b></p>' : '') +
        (x.resumen ? '<p>' + esc(x.resumen) + '</p>' : '') + (D.length ? '<dl class="ej-pd">' + D.join('') + '</dl>' : '') + (!no && Array.isArray(r.tiemposS) ? '<p><b>Cada serie:</b> ' + esc(r.tiemposS.map(function (t) { return PC.fmt.t(t, 1); }).join(' · ')) + '</p>' : '') + (x.motivo ? lista(x.motivo) : '') + (x.valoracion ? '<p class="ej-pro">Valoración</p>' + lista(x.valoracion) : '') + '</section>';
    }).join('');
  }
  function ejercicios(d) {
    var B = EJ.bloques(d.st), g = null; if (!B.length) return '';
    return '<section><h4>Ejercicios · ' + B.length + '</h4><ol class="ej-pel">' + B.map(function (b) {
      var h = '<span class="ej-num">' + b.n + '</span><b>' + esc(b.nombre) + '</b><i>' + esc([EJ.pauta(b, d), EJ.carga(b, d)].filter(Boolean).join(' · ')) + '</i>', r = b.k !== g ? '<li class="ej-pgr ej-k-' + b.k + '">' + (b.k === 'co' ? 'Core' : 'Fuerza') + '</li>' : '';
      g = b.k;
      return r + '<li class="ej-k-' + b.k + '">' + (b.id.indexOf('bloque-') ? '<a href="#tecnica/ej/' + esc(b.id) + '" aria-label="' + esc(b.nombre) + ': ver la técnica">' + h + '</a>' : '<span>' + h + '</span>') + '</li>';
    }).join('') + '</ol></section>';
  }
  function hojaHtml(d) {
    var e = estado(d), c = [], enHoy = !!EJ.dia(d.iso);
    if (d.iso === PC.hoyIso()) c.push(chip('', 'Hoy', 'hoy'));
    if (e === 'mo' || e === 'md' || e === 'sr') c.push(chip(EST[e][0], EST[e][1], e));
    if (d.prev) c.push(chip('', 'Prevista'));
    if (d.hora) c.push(chip('🕒', d.hora)); if (d.min) c.push(chip('⏱', d.min + ' min')); if (d.techo && !d.numeros.some(function (n) { return /^techo/.test(n.v); })) c.push(chip('❤️', 'techo ' + d.techo)); if (d.lugar) c.push(chip('📍', d.lugar));
    var sub = d.k === 'fu' ? mayus(d.detalle) : d.k === 'de' ? '' : d.sesion;
    return '<header><h3><span aria-hidden="true">' + icono(d) + '</span> ' + esc(corto(d)) + '</h3>' + (sub ? '<p>' + esc(sub) + '</p>' : '') + (c.length ? '<ul class="ej-pch">' + c.join('') + '</ul>' : '') + '</header>' + registroHtml(d) +
      (d.k === 'de' && !(d.hist || []).length ? '<p class="ej-psu">' + esc(d.sesion || 'Descanso') + '. No toca nada.</p>' : '') +
      (d.cond ? '<p class="ej-cond"><span aria-hidden="true">⚠️</span><span>' + esc(d.cond) + '</span></p>' : '') + (d.k !== 'fu' && d.numeros.length ? '<dl class="ej-pd ej-pdn">' + d.numeros.map(function (n) { return '<div><dt>' + esc(n.l) + '</dt><dd>' + esc(n.v) + '</dd></div>'; }).join('') + '</dl>' : '') +
      (d.objetivo ? '<section><h4>' + (d.k === 'fu' ? 'Cómo va' : 'Objetivo') + '</h4>' + lista(EJ.objetivo(d)) + '</section>' : '') + (d.st ? ejercicios(d) : '') +
      (d.pasos.length ? des('Paso a paso · ' + d.pasos.length, '<ol class="ej-ppa">' + d.pasos.map(function (p) { return '<li><b>' + esc(p.t) + '</b>' + (p.d ? '<small>' + esc(p.d) + '</small>' : '') + '</li>'; }).join('') + '</ol>') : '') +
      (d.calentamiento ? des('Calentamiento y si falta tiempo', lista(d.calentamiento) + (d.prioridad ? lista(d.prioridad) : '')) : '') +
      (enHoy ? '<a class="ej-btn pri an" href="#hoy/' + d.iso + '">Abrir en Hoy</a>' : '');
  }
  function abrir(iso) {
    var d = dia(iso); if (!d) return false;
    var a = $('.ej-pf[data-f="' + iso + '"]', root), x = a;
    while (x && x !== root) { if (x.tagName === 'DETAILS') x.open = true; x = x.parentNode; }
    if (a) { var r = a.getBoundingClientRect(); if (r.top < 90 || r.bottom > window.innerHeight) a.scrollIntoView({ block: 'center' }); a.focus({ preventScroll: true }); }
    PC.sheet.abrir(mayus(PC.fmt.dia(iso, 'larga')), PC.el('div', { 'class': 'ej-ph ej-k-' + d.k }, hojaHtml(d)), { alCerrar: function () {
      hojaDe = null; if (location.hash === '#plan/' + iso) try { history.replaceState(null, '', '#plan'); } catch (e) {}
    } });
    hojaDe = iso; return true;
  }
  function cerrarHoja() { if (hojaDe) { hojaDe = null; PC.sheet.cerrar(true); } }

  /* ---- semana tipo y reglas */
  function pintarTipo() {
    $('#ej-p-tl').innerHTML = (P.estructuraSemanal || []).map(function (d) {
      var k = TIPO[d.tipo] || 'de', p = partir(d.contenido || '', 14), t = [p[1], d.nota].filter(Boolean);
      var h = '<span class="ej-ic" aria-hidden="true">' + ICO[k] + '</span><span class="ej-pt"><small>' + esc(d.dia + (d.hora ? ' · ' + d.hora : '')) + '</small><b>' + esc(p[0]) + '</b></span>';
      return '<li>' + (t.length ? '<details class="ej-pf ej-k-' + k + '"><summary>' + h + '</summary><div>' + t.map(function (x) { return '<p>' + esc(x) + '</p>'; }).join('') + '</div></details>' : '<div class="ej-pf ej-k-' + k + '">' + h + '</div>') + '</li>';
    }).join('');
  }
  function pintarReglas() {
    $('#ej-p-rn').textContent = EJ.reglas.length;
    $('#ej-p-rl').innerHTML = EJ.reglas.map(function (r) {
      var i = RI[r.id] || ['📌', 'de'];
      return '<details class="ej-pac ej-k-' + i[1] + '" data-ancla="reglas/' + esc(r.id) + '"><summary><span aria-hidden="true">' + i[0] + '</span>' + esc(r.titulo) + '</summary><div>' + lista(r.texto) + '</div></details>';
    }).join('');
  }

  /* ---- pendientes: lo marcado en la web anterior (pc-pend) se lee y no se toca; los cambios van en pc-ej-pend y mandan. Lo de antes del plan nuevo con fecha de cierre no sale */
  function pendientes() {
    var g = PC.store.get('ej-pend', null), m = g && g.v === 1 && g.m || {};
    return PC.web.pendientes().filter(function (p) { return !(p.hasta && p.desde < EJ.desde); }).map(function (p) { if (p.id in m) p.marcado = !!m[p.id]; return p; })
      .sort(function (a, b) { return (a.marcado - b.marcado) || (a._i - b._i); });
  }
  function marcar(b) {
    var id = b.getAttribute('data-pend'), si = b.getAttribute('aria-checked') !== 'true', g = PC.store.get('ej-pend', null);
    if (!g || g.v !== 1) g = { v: 1, m: {} };
    g.m[id] = si ? 1 : 0; PC.store.set('ej-pend', g);
    b.setAttribute('aria-checked', si); b.parentNode.classList.toggle('on', si); contar();
    try { DOC.dispatchEvent(new CustomEvent('ej:pendientes')); } catch (e) {}
  }
  function contar() {
    var n = pendientes().filter(function (p) { return !p.marcado; }).length;
    $('#ej-p-pn').textContent = n; $('#ej-p-in').textContent = n || ''; $('#ej-p-in').hidden = !n;
  }
  function pintarPendientes() {
    var L = pendientes();
    $('#ej-p-pl').innerHTML = L.length ? L.map(function (p) {
      var t = partir(p.texto, 25), b = '<b>' + esc(t[0]) + '</b>', h = p.hasta ? '<small>hasta el ' + PC.fmt.dia(p.hasta, 'dm') + '</small>' : '';
      return '<li' + (p.marcado ? ' class="on"' : '') + '><button type="button" class="ej-chk" role="checkbox" aria-checked="' + p.marcado + '" data-pend="' + esc(p.id) + '" aria-label="' + esc(t[0]) + '"><span class="ej-c">' + PC.icon('check', 'sm') + '</span></button>' +
        (t[1] ? '<details><summary><span>' + b + h + '</span></summary><p>' + esc(t[1]) + '</p></details>' : '<div>' + b + h + '</div>') + '</li>';
    }).join('') : '<li class="ej-psu">No queda nada pendiente.</li>';
    contar();
  }

  function pintar() {
    sucio = false; S = semanas();
    [pintarFases, pintarCalendario, pintarTipo, pintarReglas, pintarPendientes].forEach(function (f) { try { f(); } catch (e) { PC._err('plan', e); } });
  }
  EJ.pendientes = pendientes;
  /* en Hoy, solo cuántos quedan */
  EJ.gancho('ladoDia', function (d) {
    var n = d.iso === PC.hoyIso() ? pendientes().filter(function (p) { return !p.marcado; }).length : 0;
    return n ? '<a class="ej-pend" href="#plan/pendientes"><span aria-hidden="true">📌</span><b>' + n + (n === 1 ? ' pendiente' : ' pendientes') + '</b><span aria-hidden="true">›</span></a>' : '';
  });
  DOC.addEventListener('ej:cambio', function () { sucio = true; });
  DOC.addEventListener('pc:vista', function (e) { if (e.detail.vista !== 'plan') cerrarHoja(); });
  PC.vista('plan', {
    init: function (r) {
      root = r; pintar();
      r.addEventListener('click', function (e) { var b = e.target.closest('[data-pend]'); if (b) marcar(b); });
    },
    show: function (sub) {
      if (sucio) pintar();
      if (/^\d{4}-\d\d-\d\d$/.test(sub)) return abrir(sub);
      cerrarHoja();
      var m = /^reglas\/([\w-]+)$/.exec(sub || ''), x = m && $('[data-ancla="' + sub + '"]', root);
      if (x) x.open = true;
      return false;
    },
    repintar: pintar
  });
})();
