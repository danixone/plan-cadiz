/* 20_ej_base.js · base de la página de Daniel (PC.EJ). Lee el día y la sesión, guarda lo apuntado (claves pc-ej-…),
   marca el menú y ofrece los ganchos con los que los demás módulos añaden cosas a Hoy sin editarlo. No pinta pantallas. */
(function () {
  'use strict';
  var W = window, DOC = document, PC = W.PC;
  var P = PC.D.plan, DER = (PC.D.derivados || {}).ej || {}, DIAS = DER.dias || {};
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
      var id = b.ej || 'bloque-' + b.clave, r = b.reps || '', m = /^(\d+)(?:-(\d+))?/.exec(r), q = par[b.clave];
      return { n: i + 1, clave: b.clave, id: id, nombre: b.ejercicio, k: CORE[id] ? 'co' : 'fu',
        modo: b.series === 'rampa' ? 'rampa' : / s( |$)/.test(r) ? 'tiempo' : m ? 'fijo' : 'libre',
        series: b.series === 'rampa' ? null : b.series, reps: r, repsMin: m ? +m[1] : null, repsMax: m ? +(m[2] || m[1]) : null,
        porLado: (/ por (lado|pierna)$/.exec(r) || [])[1] || '', descansoS: q ? (q.primero ? null : q.s) : seg(b.descanso), par: q ? q.con : null, detalle: b.detalle || '' };
    });
  }
  /* cuántas series: las de la plantilla, salvo que el objetivo de ese día diga otra cosa («la plancha lateral, una vez por lado») */
  function nSeries(b, d) { return (d && d.nser && d.nser[b.clave]) || b.series || 1; }
  /* el peso que le dice el entrenador para un ejercicio de un día: {p, u, r, n} (p, null si no lleva peso; r, «12-15» si no son las de la plantilla; n, una nota) o null.
     Llega pegando en Registro el bloque que él manda por el chat (pc-ej-toca: {fecha: {id: {…}}}): nunca está en el repositorio */
  function toca(iso, id) { var x = ((PC.store.get('ej-toca', null) || {})[iso] || {})[id]; return tocaBien(x) ? { p: x.p || null, u: x.u, r: x.r ? String(x.r) : '', n: x.n || '' } : null; }
  /* un peso siempre con su unidad y unas repeticiones que se entienden («8», «12-15» o «40 s»): con otra cosa no se pega ni se enseña */
  function tocaBien(x) {
    return !!x && typeof x === 'object' && !!(x.p || x.r) && (x.p == null || (typeof x.p === 'number' && x.p > 0 && x.u !== 'cuerpo' && !!UNI[x.u])) && (!x.r || /^\d+(-\d+)?( s)?$/.test(x.r)) && (!x.n || typeof x.n === 'string');
  }
  /* las repeticiones de ese día: las que le ha dicho el entrenador o las de la plantilla, con su «por lado» */
  function reps(b, d) { var x = d && b.modo !== 'rampa' && toca(d.iso, b.id); return x && x.r ? x.r + (b.porLado ? ' por ' + b.porLado : '') : b.reps; }
  /* de «12-15», [12, 15]; de «40 s», [40, 40] */
  function margen(b, d) { var m = /^(\d+)(?:-(\d+))?/.exec(reps(b, d)); return m ? [+m[1], +(m[2] || m[1])] : [b.repsMin || 0, b.repsMax || 0]; }
  /* la pauta de un ejercicio, la misma en Hoy, en Plan y en Técnica: «3 × 8-12»; en la prueba de cargas, «hasta 5 × 10» (el tope sale del objetivo de ese día) */
  function pauta(b, d) {
    var R = d && d.rampa, n = nSeries(b, d), r = reps(b, d);
    return b.modo === 'rampa' ? (R && R.max ? 'hasta ' + R.max : 'subiendo') + ' × ' + r : b.modo === 'libre' && r === b.reps ? n + (n === 1 ? ' serie, ' : ' series, ') + r : n + ' × ' + r;
  }
  /* «placa 32» o «12,5 kg por lado», o vacío si ese día no se lo ha dicho */
  function carga(b, d) { var x = d && b.modo !== 'rampa' && toca(d.iso, b.id); return x ? peso(x) : ''; }
  /* el otro ejercicio de la superserie, o null */
  function pareja(b, st) { return b.par ? bloques(st).filter(function (x) { return x.clave === b.par; })[0] || null : null; }
  function fase(t) {
    var a = String(t || '').split(' · '), u = a[a.length - 1], m = /^semana (\d+) de (\d+)$/.exec(u);
    return { fase: a[0] || '', nombre: a[1] || '', bloque: a.length > 3 ? a[2] : '', n: m ? +m[1] : null, de: m ? +m[2] : null, descarga: u === 'descarga', texto: a.slice(1).join(' · ') };
  }
  function dia(iso) {
    var c = iso >= DESDE ? PC.cal.dia(iso) : null; if (!c) return null;
    var d = c.plan || {}, f = DIAS[iso] || {}, p = d.sesionTipo ? plantilla(d.sesionTipo) : null, s = c.sesion || '';
    var m = /^(.+?)(?: \d+ min| \(|: | a \d)/.exec(s), t = p ? p.corto : c.tipo === 'descanso' ? 'Descanso' : m ? m[1] : s;
    var mod = p ? /^[^,·]+, ([^·]+?)(?: ·|$)/.exec(s) : null;   /* «prueba de cargas», «descarga» */
    return { iso: iso, k: TIPO[c.tipo] || 'de', st: d.sesionTipo || null, titulo: t + (f.test ? ' ' + f.test : ''), mod: mod ? mod[1] : '', detalle: p ? p.detalle : '', sesion: s, objetivo: c.objetivo || '',
      hora: c.hora || '', lugar: c.lugar || (p && p.lugar) || '', min: p ? p.min : f.min || null, trote: f.trote || null, techo: f.techo || null, forma: f.forma || null, cond: f.cond || '',
      numeros: f.numeros || [], pasos: f.pasos || [], rampa: f.rampa || null, deja: f.deja || null, nser: f.series || null, notas: f.notas || null, calentamiento: p ? p.calentamiento : '', prioridad: p ? p.prioridad : '',
      nota: c.semanaNota || '', semana: c.semanaTitulo || '', fase: fase(c.semanaTitulo), estado: c.estado, hist: c.hist || [] };
  }
  /* el último día cargado en el calendario */
  var hasta = ''; (P.calendario || []).forEach(function (s) { (s.dias || []).forEach(function (c) { if (c.fecha > hasta) hasta = c.fecha; }); });
  var porId = {};
  (P.tecnicaGimnasio || []).concat((P.plan2027 || {}).fichasEnEspera || []).forEach(function (f) { porId[f.id] = f; });

  /* ---- lo apuntado de un día */
  var CL = 'ej-dia-';
  /* el 28-12-2026 el press de pecho del lunes salía con el nombre de otra máquina: lo que apuntara con él es de este */
  function nombres(iso, g) { var e = g.ej, a = 'press-inclinado-maquina', b = 'press-pecho-maquina'; if (iso === '2026-12-28' && e && e[a] && !e[b]) { e[b] = e[a]; delete e[a]; } return g; }
  function leer(iso) {
    var g = PC.store.get(CL + iso, null);
    if (!g || g.v !== 1) return { v: 1, ini: null, fin: null, ej: {}, ca: null, antes: {}, fue: {} };
    nombres(iso, g);
    /* la pasó a un día que ya se fue y no apuntó nada (ni una serie ni los números de la carrera): vuelve a ser la de su fecha */
    var f = g.fue || {};
    if (g.en && g.en < PC.hoyIso() && !g.ca && !(f.min || f.ritmo || f.fcm || f.fcx) && !Object.keys(g.ej).some(function (k) { return g.ej[k].hecho || (g.ej[k].series || []).length; })) { delete g.en; delete g.luego; g.ini = null; }
    return g;
  }
  function guardar(iso, fn) {
    var g = leer(iso); fn(g); PC.store.set(CL + iso, g);
    try { DOC.dispatchEvent(new CustomEvent('ej:cambio', { detail: iso })); } catch (e) {}
    return g;
  }

  /* ---- la forma de lo guardado en pc-ej-dia-FECHA (lo escriben 35_ej_sesion.js y, para las series, 60_ej_registro.js):
     ini, fin   hora de empezar y de acabar la sesión (ms)
     en         el día en que hace de verdad la sesión de otro día («Hacerla hoy»); la clave sigue siendo el día del plan. luego: 1 si la apunta ya hecha, de memoria:
                sin descansos ni duración. chat: 1 si las series las ha escrito el entrenador con lo que él le contó por el chat (al pegar, no se suman a las suyas)
     ej[id]     {series: [serie…], hecho: true}. Una serie es {p, u, b, r, rir, seg, seg2, t, c}: p, peso o lo que marca la placa (en sus máquinas, kilos); u, unidad (ver UNI); b, qué barra;
                r, repeticiones; rir, las que quedaban (5 = «5 o más»); seg, segundos de una plancha (seg2, el otro lado); t, cuándo se apuntó (la identifica); c, cuándo
                se corrigió. Lo que no se apunta no está
     ca         la carrera: {f: texto de la sesión, est: 'va'|'fin', i, t, pa, ac, tr, sal, ok, mano}. est 'fin' y ok: hecha entera; ac, segundos en total; tr, de trote;
                mano: marcada a mano, sin reloj; hueco: el último tramo con tiempo pasó con la página parada (al cerrarla se pregunta); duda: el reloj acabó con la página
                parada y no ha dicho si la hizo entera; corto: dijo que no; corta: hizo la versión que el día da para las piernas cargadas, o sin lo rápido que aún no tocaba, y cuenta como hecha;
                resto: se cerró sola otro día, a falta de tocar «Hecho» en el último paso, el que no lleva tiempo
     antes      {sueno (min), sintomas: ninguno|encima|debajo, talon: nada|dolor, cintillo: nada|noto|molesta, andar, elevaciones, saltitos: bien|duele}. Es de la mañana en que
                la hace: una sesión que pasa a otro día lee y escribe el de ese día
     fue        {min, ritmo ('m:ss'), fcm, fcx, sobre (min por encima del techo), con: banda|muneca, cintillo, talon, molestias: no|si, donde, nota}
     pc-ej-ajustes: {id: {u, barra, asiento, salto}}, lo que se recuerda de cada máquina */
  var UNI = { placa: 'placa', lado: 'kg por lado', barra: 'kg con la barra', mano: 'kg por mano', disco: 'kg en discos', lastre: 'kg de lastre', cuerpo: 'sin peso' };
  function coma(n) { return String(Math.round(n * 100) / 100).replace('.', ','); }
  /* «placa N», «N kg por lado», «N kg con la barra»; vacío si no lleva peso */
  function peso(s) { return !s || s.p == null || s.u === 'cuerpo' ? '' : s.u === 'placa' ? 'placa ' + coma(s.p) : coma(s.p) + ' ' + (UNI[s.u] || 'kg'); }
  function ajuste(id) { return (PC.store.get('ej-ajustes', {}) || {})[id] || {}; }
  /* cómo se cuenta el peso de cada ejercicio mientras él no lo cambie en «Máquina»; lo que no está aquí va por placas */
  var DEF = { lado: 'press-pecho-maquina press-militar curl-scott sentadilla-palanca sentadilla-hack', barra: 'peso-muerto-rumano press-banca hip-thrust peso-muerto-hexagonal', mano: 'elevaciones-laterales curl-inclinado press-inclinado-mancuernas bulgara',
    disco: 'remo-t gemelo-sentado crunch-maquina', cuerpo: 'rodillas-silla talon-una-pierna crunch-inverso crunch-declinado dominadas-lastradas fondos piernas-colgado plancha-frontal plancha-lateral sissy extension-lumbar' };
  function unidad(id) {
    var u = ajuste(id).u; if (u) return u;
    for (var k in DEF) if ((' ' + DEF[k] + ' ').indexOf(' ' + id + ' ') >= 0) return k;
    return 'placa';
  }
  function ajustar(id, o) {
    var a = PC.store.get('ej-ajustes', {}) || {}, x = a[id] = a[id] || {};
    Object.keys(o).forEach(function (k) { if (o[k] === '' || o[k] == null) delete x[k]; else x[k] = o[k]; });
    PC.store.set('ej-ajustes', a); return x;
  }
  /* las series de una máquina en todos los días, de la más antigua a la más nueva: [{f, h, series}]. f, el día del plan (la clave con la que se guarda); h, el día en que las hizo:
     solo se distinguen en una sesión que pasó a otro día. «Antes de» esta sesión se mira por el día en que se hace */
  function cargas(id) {
    return PC.store.claves(CL).map(function (k) { var f = k.slice(-10), g = leer(f), e = g.ej[id]; return { f: f, h: g.en || f, series: (e && e.series) || [] }; })
      .filter(function (x) { return x.series.length; }).sort(function (a, b) { return a.h < b.h ? -1 : a.h > b.h ? 1 : 0; });
  }
  /* cuánto suman los botones − y + mientras él no lo escriba en «Máquina». Las placas marcan kilos y no van de una en una: la menor diferencia entre las que ha apuntado en esa máquina */
  function salto(id, u) {
    var s = ajuste(id).salto, v = [], q = 0; u = u || unidad(id);
    if (s || u !== 'placa') return s || (u === 'mano' ? 1 : 2.5);
    cargas(id).forEach(function (x) { x.series.forEach(function (y) { if (y.u === 'placa' && y.p > 0) v.push(y.p); }); });
    v.sort(function (a, b) { return a - b; }).forEach(function (x, i) { var d = i ? Math.round((x - v[i - 1]) * 100) / 100 : 0; if (d > 0 && (!q || d < q)) q = d; });
    return q || 1;
  }
  function ultima(id, antes) { var q = antes && (leer(antes).en || antes), a = cargas(id).filter(function (x) { return !q || x.h < q; }); return a.length ? a[a.length - 1] : null; }
  /* un número imposible es un dedo mal puesto: [campo, aviso] o null */
  function raro(s) {
    if (s.p > (s.u === 'placa' ? 200 : 400)) return ['p', (s.u === 'placa' ? 'Revisa la placa: ' : 'Revisa el peso: ') + coma(s.p)];
    if (s.r > 100) return ['r', 'Revisa las repeticiones: ' + coma(s.r)];
    return s.seg > 900 ? ['seg', 'Revisa los segundos: ' + coma(s.seg)] : s.seg2 > 900 ? ['seg2', 'Revisa los segundos: ' + coma(s.seg2)] : null;
  }
  /* lo que escribió ese día en la página del examen (pc-ses-FECHA); solo se lee */
  function viejo(iso) { var x = (PC.store.get('ses-' + iso, null) || {}).fue || {}; return [x.pesos, x.nota].filter(function (t) { return typeof t === 'string' && t.trim(); }).join('\n').trim(); }
  /* lo que dice el historial de la sesión de ese día: 'si', 'no' o '' si no hay nada. Las salidas con Cristina van aparte: no dan por hecha la suya */
  function registrada(d) {
    var h = d.k === 'de' ? [] : (d.hist || []).filter(function (x) { return d.k === 'fu' ? x.arr === 'dominadas' : x.arr !== 'dominadas' && (!/^correr con cristina/i.test(x.resumen) || /cristina/i.test(d.sesion)); });
    return !h.length ? '' : h.some(function (x) { return x.hecho !== false; }) ? 'si' : 'no';
  }
  /* 'si', 'medias' o 'no'. Manda el «hecha» del historial. Si el historial dice que no, o aún no dice nada, manda el móvil: pudo hacerla después de que se apuntara la falta */
  function hecha(iso) {
    var d = dia(iso), g = leer(iso); if (!d || d.k === 'de') return 'no';
    if (registrada(d) === 'si') return 'si';
    if (d.k === 'fu') {
      var B = bloques(d.st), n = B.filter(function (b) { return (g.ej[b.id] || {}).hecho; }).length;
      if (n && n === B.length) return 'si';
      if (n || B.some(function (b) { return ((g.ej[b.id] || {}).series || []).length; })) return 'medias';
    } else if (g.ca && g.ca.est === 'fin') return g.ca.ok || g.ca.corta ? 'si' : 'medias';
    else if (g.ca) return 'medias';
    else if (g.fue.min) return 'si';
    return 'no';
  }

  /* ---- texto largo → lista: una frase por línea; si la frase lleva «rótulo: a; b», el rótulo en negrita y cada parte en la suya. No quita ni cambia palabras */
  function cortar(t, c) {
    var out = [], n = 0, a = 0, i, x;
    for (i = 0; i < t.length; i++) {
      x = t.charAt(i);
      if (x === '(') n++; else if (x === ')') n--;
      else if (x === c && !n && t.charAt(i + 1) === ' ' && (c !== '.' || /[A-ZÁÉÍÓÚÑ¿¡«\d]/.test(t.charAt(i + 2)))) { out.push(t.slice(a, i + 1)); a = i + 2; }
    }
    out.push(t.slice(a)); return out;
  }
  function lis(L) { return '<ul>' + L.map(function (x) { return '<li>' + PC.esc(x) + '</li>'; }).join('') + '</ul>'; }
  function lista(t) {
    return '<ul class="ej-pu">' + cortar(String(t || '').trim(), '.').map(function (f) {
      var m = /^([^:;.]{3,95}:) (.+)$/.exec(f), r = m ? m[2] : f, p = cortar(r, ';'), a = m ? '<b>' + PC.esc(m[1]) + '</b> ' : '';
      if (p.length > 1 && m) return '<li>' + a + lis(p) + '</li>';
      if (p.length > 1 && f.length > 200) return '<li>' + PC.esc(p[0]) + lis(p.slice(1)) + '</li>';
      return '<li>' + a + PC.esc(r) + '</li>';
    }).join('') + '</ul>';
  }

  /* el objetivo sin las frases que ya salen en el aviso de arriba */
  function objetivo(d) { var t = d.objetivo || ''; cortar(d.cond || '', '.').forEach(function (f) { if (f) t = t.replace(f, ''); }); return t.replace(/ {2,}/g, ' ').trim(); }

  /* el campo de la reserva, en Hoy y en Registro: seis botones, de 0 a «5+». i, id para el rótulo; v, la marcada o null; at(n), los atributos de cada botón */
  function reserva(i, v, sub, at) {
    return '<div class="ej-st ej-rir" data-campo="rir"><span class="l" id="' + i + '">En reserva<small>' + sub + '</small></span><div role="group" aria-labelledby="' + i + '">' + [0, 1, 2, 3, 4, 5].map(function (n) {
      return '<button type="button" ' + at(n) + ' aria-pressed="' + (v != null && Math.min(5, v) === n) + '"' + (n > 4 ? ' aria-label="5 o más"' : '') + '>' + (n > 4 ? '5+' : n) + '</button>'; }).join('') + '</div></div>';
  }
  /* de un toque; tocar la marcada la quita. Devuelve el valor que queda */
  function tocaReserva(b, n) {
    var v = b.getAttribute('aria-pressed') === 'true' ? null : n;
    PC.$$('button', b.parentNode).forEach(function (o) { o.setAttribute('aria-pressed', v !== null && o === b); }); PC.vibrar(8); return v;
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

  PC.EJ = { desde: DESDE, hasta: hasta, dia: dia, plantilla: plantilla, bloques: bloques, nSeries: nSeries, pauta: pauta, reps: reps, margen: margen, toca: toca, tocaBien: tocaBien, carga: carga, pareja: pareja, fase: fase, cortar: cortar, lista: lista, objetivo: objetivo, raro: raro, reserva: reserva, tocaReserva: tocaReserva, ficha: function (id) { return porId[id] || null; }, reglas: (P.plan2027 || {}).reglas || [],
    leer: leer, nombres: nombres, guardar: guardar, gancho: gancho, correr: correr, aviso: aviso,
    UNI: UNI, peso: peso, coma: coma, ajuste: ajuste, ajustar: ajustar, unidad: unidad, salto: salto, cargas: cargas, ultima: ultima, viejo: viejo, registrada: registrada, hecha: hecha };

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
