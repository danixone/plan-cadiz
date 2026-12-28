/* 20_ej_base.js · base de la página de Daniel (PC.EJ). Lee el día y la sesión, guarda lo apuntado (claves pc-ej-…),
   marca el menú y ofrece los ganchos con los que los demás módulos añaden cosas a Hoy sin editarlo. No pinta pantallas. */
(function () {
  'use strict';
  var W = window, DOC = document, PC = W.PC;
  var P = PC.D.plan, DER = (PC.D.derivados || {}).ej || {}, DIAS = DER.dias || {}, SINF = DER.sinFicha || {};
  var GIM = (P.sesionesTipo || {}).gimnasio || {}, DESDE = DER.desde || '9999-99-99';
  var CORE = {};
  'rodillas-silla pallof plancha-frontal crunch-inverso lenador crunch-declinado piernas-colgado crunch-maquina plancha-lateral'.split(' ').forEach(function (x) { CORE[x] = 1; });
  var TIPO = { fuerza: 'fu', carrera: 'ca', control: 'me', descanso: 'de' };

  function seg(t) {
    var m = /^(\d+):(\d\d)$/.exec(t || ''); if (m) return +m[1] * 60 + +m[2];
    m = /^(\d+) (min|s)$/.exec(t || ''); return m ? +m[1] * (m[2] === 'min' ? 60 : 1) : null;
  }
  /* «torsoA0», «torsoAT» y «torsoAD» heredan el título de «torsoA». La duración no se hereda: si falta, es null */
  function plantilla(st) {
    var p = GIM[st]; if (!p) return null;
    var t = p.titulo || (GIM[st.replace(/[0TD]$/, '')] || {}).titulo || st, i = t.indexOf(':');
    return { st: st, titulo: t, corto: i > 0 ? t.slice(0, i) : t, detalle: i > 0 ? t.slice(i + 1).trim() : '', min: p.duracionMin || null,
      calentamiento: p.calentamiento || '', prioridad: p.prioridad || '', lugar: p.lugar || '' };
  }
  function bloques(st) {
    var p = GIM[st]; if (!p) return [];
    var par = {};
    ((p.superseries || {}).pares || []).forEach(function (x) {
      var c = x.par.split(' + ');
      c.forEach(function (k, i) { par[k] = { con: c[1 - i], primero: i === 0, s: seg(x.descanso) }; });
    });
    return (p.bloques || []).map(function (b, i) {
      var id = b.ej || SINF[b.ejercicio] || 'bloque-' + b.clave, r = b.reps || '', m = /^(\d+)(?:-(\d+))?/.exec(r), q = par[b.clave];
      return { n: i + 1, clave: b.clave, id: id, nombre: b.ejercicio, ficha: b.ej || null, k: CORE[id] ? 'co' : 'fu',
        modo: b.series === 'rampa' ? 'rampa' : / s( |$)/.test(r) ? 'tiempo' : m ? 'fijo' : 'libre',
        series: b.series === 'rampa' ? null : b.series, reps: r, repsMin: m ? +m[1] : null, repsMax: m ? +(m[2] || m[1]) : null,
        porLado: / por (lado|pierna)$/.test(r), descansoS: q ? (q.primero ? null : q.s) : seg(b.descanso), par: q ? q.con : null, detalle: b.detalle || '' };
    });
  }
  function fase(t) {
    var a = String(t || '').split(' · '), u = a[a.length - 1], m = /^semana (\d+) de (\d+)$/.exec(u);
    return { fase: a[0] || '', nombre: a[1] || '', bloque: a.length > 3 ? a[2] : '', n: m ? +m[1] : null, de: m ? +m[2] : null, descarga: u === 'descarga', texto: a.slice(1).join(' · ') };
  }
  function dia(iso) {
    var c = iso >= DESDE ? PC.cal.dia(iso) : null; if (!c) return null;
    var d = c.plan || {}, f = DIAS[iso] || {}, p = d.sesionTipo ? plantilla(d.sesionTipo) : null, s = c.sesion || '';
    var m = /^(.+?)(?: \d+ min| \(|: | a \d)/.exec(s), t = p ? p.corto : c.tipo === 'descanso' ? 'Descanso' : m ? m[1] : s;
    return { iso: iso, k: TIPO[c.tipo] || 'de', st: d.sesionTipo || null, titulo: t + (f.test ? ' ' + f.test : ''), detalle: p ? p.detalle : '', sesion: s, objetivo: c.objetivo || '',
      hora: c.hora || '', lugar: c.lugar || (p && p.lugar) || '', min: p ? p.min : f.min || null, trote: f.trote || null, techo: f.techo || null, forma: f.forma || null,
      numeros: f.numeros || [], pasos: f.pasos || [], rampa: f.rampa || null, calentamiento: p ? p.calentamiento : '', prioridad: p ? p.prioridad : '',
      nota: c.semanaNota || '', semana: c.semanaTitulo || '', fase: fase(c.semanaTitulo), estado: c.estado, hist: c.hist || [] };
  }
  var porId = {};
  (P.tecnicaGimnasio || []).concat((P.plan2027 || {}).fichasEnEspera || []).forEach(function (f) { porId[f.id] = f; });

  /* ---- lo apuntado de un día */
  var CL = 'ej-dia-';
  function leer(iso) {
    var g = PC.store.get(CL + iso, null);
    return g && g.v === 1 ? g : { v: 1, ini: null, fin: null, ej: {}, ca: null, antes: {}, fue: {} };
  }
  function guardar(iso, fn) {
    var g = leer(iso); fn(g); PC.store.set(CL + iso, g);
    try { DOC.dispatchEvent(new CustomEvent('ej:cambio', { detail: iso })); } catch (e) {}
    return g;
  }

  /* ---- ganchos: gancho(nombre, fn) apunta la función; correr(nombre, …) devuelve la lista de lo que devuelven */
  var G = {};
  function gancho(nombre, fn) { (G[nombre] = G[nombre] || []).push(fn); }
  function correr(nombre) {
    var a = [].slice.call(arguments, 1);
    return (G[nombre] || []).map(function (f) { try { return f.apply(null, a); } catch (e) { PC._err('EJ.' + nombre, e); return null; } }).filter(function (x) { return x !== null && x !== undefined && x !== ''; });
  }

  /* ---- aviso con botón (PC.toast no admite botones) */
  var avT = null;
  function aviso(txt, op) {
    op = op || {};
    var e = PC.$('#ej-toast'); if (!e) { PC.toast(txt); return; }
    e.innerHTML = '<span>' + PC.esc(txt) + '</span>' + (op.accion ? '<button type="button">' + PC.esc(op.accion) + '</button>' : '');
    e.classList.toggle('ac', !!op.accion);
    if (op.accion) e.querySelector('button').onclick = function () { e.classList.remove('on'); op.alPulsar && op.alPulsar(); };
    e.classList.add('on'); clearTimeout(avT); avT = setTimeout(function () { e.classList.remove('on'); }, op.ms || (op.accion ? 6000 : 2200));
  }

  PC.EJ = { desde: DESDE, dia: dia, plantilla: plantilla, bloques: bloques, fase: fase, ficha: function (id) { return porId[id] || null; }, reglas: (P.plan2027 || {}).reglas || [],
    leer: leer, guardar: guardar, gancho: gancho, correr: correr, aviso: aviso };

  /* ---- menú: se marca con pc:vista y apaga las entradas cuya vista no tiene módulo */
  var ORDEN = ['hoy', 'plan', 'tecnica', 'registro', 'voy'];
  DOC.addEventListener('pc:vista', function (ev) {
    var r = ev.detail, act = r.vista === 'marcas' ? (r.partes[0] === 'registro' ? 'registro' : 'voy') : r.vista, m = PC.$('#ej-menu'); if (!m) return;
    PC.$$('a', m).forEach(function (a) {
      var ir = a.getAttribute('data-ir'), v = ir === 'registro' || ir === 'voy' ? 'marcas' : ir;
      if (ir === act) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current');
      if (PC._reg[v]) a.removeAttribute('aria-disabled'); else a.setAttribute('aria-disabled', 'true');
    });
    m.style.setProperty('--i', Math.max(0, ORDEN.indexOf(act)));
  });
  var fs = PC.$('#ej-fase'), hoyD = dia(PC.hoyIso());
  if (fs) fs.textContent = hoyD ? hoyD.fase.texto : '';
})();
