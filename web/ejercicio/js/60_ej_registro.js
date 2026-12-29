/* 60_ej_registro.js · Registro: peso, medidas, cargas y tests que apunta Daniel, y la copia de seguridad. Todo se queda en el móvil.
   Claves: pc-ej-peso [{f, kg, bascula, t}] · pc-ej-medidas [{f, cm: {…}, t}] · pc-ej-tests [{f, tipo: 'carga' | 'base', …, t}] · las series van en pc-ej-dia-FECHA,
   con la forma que explica 20_ej_base.js · pc-ej-anterior: lo que había antes del último «Pegar» (no entra en la copia).
   Si la página trae PC.D.registro (lo que ya guardó el entrenador, con su propio formato), se junta con lo del móvil sin repetir: una fila por fecha y cosa.
   Si no coinciden, gana el móvil solo si se apuntó después de guardarse. Desde aquí nunca se borra lo guardado.
   PC.EJ.reg: MED, nombre(id), tiempo(id), peso(), medidas(), cargas(id), pruebas(), base(test), serie(s), pintar(ruta). Las listas van de la más nueva a la más vieja. */
(function () {
  'use strict';
  var W = window, DOC = document, PC = W.PC, EJ = PC.EJ, $ = PC.$, $$ = PC.$$, esc = PC.esc, coma = EJ.coma, FE = /^\d{4}-\d\d-\d\d$/;
  var BASC = { casa: 'La de casa', dietista: 'La del dietista', otra: 'Otra' };
  var MED = [['ombligo', 'Ombligo'], ['abdomenBajo', 'Abdomen bajo'], ['cuello', 'Cuello'], ['cintura', 'Cintura'], ['abdomen', 'Abdomen'], ['cadera', 'Cadera'], ['pecho', 'Pecho'], ['brazo', 'Brazo'], ['muslo', 'Muslo']];
  var TABS = { peso: ['me', 'peso'], medidas: ['co', 'medidas'], cargas: ['fu', 'cargas'], tests: ['ca', 'tests'] };
  var S = { tab: 'peso', B: null, dia: '', ej: '', tt: '', todo: false, filas: [], cp: { v: '' } };

  /* ------------------------------------------------------------------ números, fechas y nombres */
  function num(v) {
    if (typeof v === 'number') return isFinite(v) ? v : null;
    v = String(v === null || v === undefined ? '' : v).replace(/\s/g, '').replace(',', '.');
    return /^\d+(\.\d*)?$/.test(v) ? parseFloat(v) : null;
  }
  /* «3.250» metros son tres mil doscientos cincuenta, no tres y pico */
  function entero(v) { v = String(v === null || v === undefined ? '' : v).replace(/\s/g, ''); v = num(/^\d{1,3}(\.\d{3})+$/.test(v) ? v.replace(/\./g, '') : v); return v === null ? null : Math.round(v); }
  function miles(n) { return String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, '.'); }
  /* «28-12»; con el año solo si han pasado más de once meses */
  /* el día en que lo hizo. x.f es el día del plan, la clave con la que se guarda, se corrige y se borra; x.h solo está si la sesión pasó a otro día */
  function real(x) { return x.h || x.f; }
  function corto(f) { return PC.fmt.dia(f, 'dm') + (PC.dias(f, PC.hoyIso()) > 330 ? '-' + f.slice(2, 4) : ''); }
  function obj(x) { return !!x && typeof x === 'object'; }
  var CAT = null;
  function catalogo() {
    if (CAT) return CAT; CAT = {};
    var P = PC.D.plan || {};
    Object.keys((P.sesionesTipo || {}).gimnasio || {}).forEach(function (st) {
      EJ.bloques(st).forEach(function (b) { if (!CAT[b.id]) CAT[b.id] = { n: b.nombre, s: b.modo === 'tiempo', l: b.porLado }; });
    });
    (P.tecnicaGimnasio || []).concat((P.plan2027 || {}).fichasEnEspera || []).forEach(function (f) { if (!CAT[f.id]) CAT[f.id] = { n: f.nombre }; });
    return CAT;
  }
  function nombre(id) { return (catalogo()[id] || {}).n || id; }
  function tiempo(id) { return !!(catalogo()[id] || {}).s; }
  function deSesion(f) { var d = EJ.dia(f); return d && d.st ? EJ.bloques(d.st) : []; }
  function bloque(f, id) { return deSesion(f).filter(function (b) { return b.id === id; })[0] || null; }

  /* ------------------------------------------------------------------ lo apuntado: el móvil y lo que ya está guardado en la página */
  function lista(k) { var a = PC.store.get('ej-' + k, null); return Array.isArray(a) ? a.filter(function (x) { return obj(x) && FE.test(x.f); }) : []; }
  function guardado(k) { var a = (PC.D.registro || {})[k]; return Array.isArray(a) ? a.filter(function (x) { return obj(x) && FE.test(x.f); }) : []; }
  function sello() { var s = (PC.D.registro || {}).sellado || (PC.D.fuente || {}).construido || '', t = Date.parse(FE.test(s) ? s + 'T00:00:00' : s); return isNaN(t) ? 0 : t; }
  function firma(x) {
    if (Array.isArray(x)) return '[' + x.map(firma).join() + ']';
    if (!obj(x)) return JSON.stringify(x);
    return '{' + Object.keys(x).sort().filter(function (k) { return k !== 't' && k !== 'o' && x[k] !== null && x[k] !== undefined && x[k] !== ''; }).map(function (k) { return k + ':' + firma(x[k]); }).join() + '}';
  }
  /* todo lo que dice a está igual en b (b puede traer más, como lo que calcula el entrenador) */
  function cabe(a, b) { return Object.keys(a).every(function (k) { return k === 't' || k === 'o' || a[k] === null || a[k] === undefined || a[k] === '' || firma(a[k]) === firma(b[k]); }); }
  function orden(m) { return Object.keys(m).map(function (k) { return m[k]; }).sort(function (a, b) { var p = real(a), q = real(b); return p < q ? 1 : p > q ? -1 : (b.t || 0) - (a.t || 0); }); }
  var CLAVE = {
    peso: function (x) { return x.f + (x.bascula || 'casa'); },
    medidas: function (x) { return x.f; },
    tests: function (x) { return x.f + x.tipo + (x.tipo === 'base' ? x.test : x.ej); }
  };
  /* o: 'm', del móvil (se puede borrar); 'a', ya guardado en la página */
  function junta(k, archivo) {
    var s = sello(), m = {}, cl = CLAVE[k];
    archivo.forEach(function (x) { m[cl(x)] = Object.assign({}, x, { o: 'a' }); });
    lista(k).forEach(function (x) {
      var c = cl(x), y = m[c], gana = (x.t || 0) >= (y && y.o === 'm' ? y.t || 0 : s), z = x;
      if (y && y.o === 'a') {
        if (cabe(x, y)) return;
        if (k === 'medidas') z = { f: x.f, t: x.t, cm: gana ? Object.assign({}, y.cm, x.cm) : Object.assign({}, x.cm, y.cm) };
        else if (!gana) return;
        if (cabe(z, y)) return;
      } else if (y && !gana) return;
      m[c] = Object.assign({}, z, { o: 'm' });
    });
    return orden(m);
  }
  function peso() { return junta('peso', guardado('peso')).filter(function (x) { return num(x.kg) > 0; }); }
  function medidas() { return junta('medidas', guardado('medidas')).filter(function (x) { return obj(x.cm); }); }

  /* las series: en la página van con las unidades del registro privado; aquí, con las de EJ.UNI */
  var DE = { kg: 'barra', 'kg-lado': 'lado', 'kg-mano': 'mano', 'kg-disco': 'disco' }, A = { barra: 'kg', lado: 'kg-lado', mano: 'kg-mano', disco: 'kg-disco' };
  function serieDe(s, id) { var z = { p: s.p, u: DE[s.u] || s.u, rir: s.rir }; z[tiempo(id) ? 'seg' : 'r'] = s.r; return z; }
  function sig(s) { return [EJ.peso(s), s.r || '', s.seg || '', s.seg2 || '', s.rir === 0 || s.rir ? s.rir : ''].join('|'); }
  /* las series de un día y una máquina en dos sitios que las llevan con su hora (el móvil y una copia). La hora identifica la serie, nunca su puesto en la lista:
     la misma es una sola y, si no dice igual, vale la que se corrigió después; las demás entran todas, por orden de hora */
  function juntaSeries(a, b) {
    var o = a.slice(), u = {};
    function busca(y, igual) { for (var i = 0; i < a.length; i++) if (!u[i] && (a[i].t || 0) === (y.t || 0) && (!igual || sig(a[i]) === sig(y))) return i; return -1; }
    b.map(function (y) { var i = busca(y, 1); if (i >= 0) u[i] = 1; return i < 0 ? y : null; }).forEach(function (y) {
      if (!y) return; var i = y.t ? busca(y) : -1; if (i < 0) { o.push(y); return; }
      u[i] = 1; if ((y.c || 0) > (a[i].c || 0)) o[i] = y;
    });
    return o.map(function (x, i) { return [x, i]; }).sort(function (x, y) { return (x[0].t || 0) - (y[0].t || 0) || x[1] - y[1]; }).map(function (x) { return x[0]; });
  }
  /* con lo ya guardado en la página, que no lleva hora: se casan las que dicen lo mismo. Si queda una suelta en cada lado y la del móvil es de antes de guardarse,
     es la misma corregida: vale la guardada, salvo que en el móvil se corrigiera después. Lo apuntado más tarde se añade */
  function conGuardado(q, y, s) {
    var o = y.slice(), libre = y.map(function (n, i) { return i; }), mas = [];
    q.filter(function (x) {
      for (var i = 0; i < libre.length; i++) if (sig(y[libre[i]]) === sig(x)) { libre.splice(i, 1); return false; }
      return true;
    }).forEach(function (x) {
      if ((x.t || 0) >= s || !libre.length) { mas.push(x); return; }
      var i = libre.shift(); if ((x.c || 0) >= s) o[i] = x;
    });
    return o.concat(mas);
  }
  function cargas(id) {
    var s = sello(), m = {};
    guardado('cargas').forEach(function (x) {
      m[x.f + x.ej] = { f: x.f, h: x.hecha, ej: x.ej, sesion: x.sesion, asiento: x.asiento, nota: x.nota, o: 'a', series: (x.series || []).filter(obj).map(function (q) { return serieDe(q, x.ej); }) };
    });
    PC.store.claves('ej-dia-').forEach(function (k) {
      var f = k.slice(-10), dd = FE.test(f) ? EJ.leer(f) : {}, g = dd.ej || {}, h = dd.en && dd.en !== f ? dd.en : undefined;
      Object.keys(g).forEach(function (ej) {
        var q = ((g[ej] || {}).series || []).filter(obj), y = m[f + ej], z; if (!q.length) return;
        if (!y) { m[f + ej] = { f: f, h: h, ej: ej, o: 'm', series: q }; return; }
        y.h = h || y.h; z = conGuardado(q, y.series, s);
        if (z.map(sig).join() !== y.series.map(sig).join()) y.o = 'm';
        y.series = z;
      });
    });
    return orden(m).filter(function (x) { return x.series.length && (!id || x.ej === id); });
  }
  /* las pruebas apuntadas y, sin apuntarlas, la última serie de cada máquina en un día de prueba en rampa (o: 'd') */
  function pruebas() {
    var m = {}, cl = CLAVE.tests;
    cargas().forEach(function (x) {
      var b = bloque(x.f, x.ej), s = x.series[x.series.length - 1], z;
      if (!b || b.modo !== 'rampa' || !s.r) return;
      z = { f: x.f, h: x.h, tipo: 'carga', ej: x.ej, p: s.p, u: s.u, r: s.r, rir: s.rir, masDe5: s.rir >= 5, o: 'd' }; m[cl(z)] = z;
    });
    junta('tests', guardado('pruebas').map(function (x) { return x.tipo === 'base' ? x : Object.assign({}, x, { u: DE[x.u] || x.u, h: x.hecha }); })).forEach(function (x) { m[cl(x)] = x; });
    return orden(m);
  }

  /* ---- el test de base: metros por pulsación, y cuándo cuenta (los números, de la regla del plan) */
  var RT = (EJ.reglas.filter(function (r) { return r.id === 'test-base'; })[0] || {}).texto || '', RG = /pulso medio entre (\d+) y (\d+)/.exec(RT) || [0, 141, 144];
  function base(x) {
    var m = num(x.metros), c = num(x.fcMedia), v = m && c ? Math.round(m / c * 100) / 100 : null;
    return { v: v, vale: v !== null && c >= +RG[1] && c <= +RG[2], pulso: c, sinBanda: x.banda !== true,
      por: v === null ? 'faltan los metros o el pulso' : c < +RG[1] || c > +RG[2] ? 'no cuenta: el pulso medio tiene que quedar entre ' + RG[1] + ' y ' + RG[2] : x.banda === true ? 'cuenta' : x.banda === false ? 'sin banda solo cuenta si tienes medida la diferencia con la muñeca' : 'falta decir si llevabas la banda' };
  }
  function tests() { var D = ((PC.D.derivados || {}).ej || {}).dias || {}; return Object.keys(D).filter(function (f) { return D[f].test; }).sort().map(function (f) { return { f: f, t: D[f].test }; }); }

  /* una serie en una línea: peso × repeticiones (o segundos, y los del otro lado) · las que quedaban */
  function reserva(r) { return r === null || r === undefined || r === '' ? '' : r >= 5 ? 'quedan\u00a05\u00a0o\u00a0más' : +r === 1 ? 'queda\u00a01' : 'quedan\u00a0' + r; }
  function serie(s) {
    var p = EJ.peso(s), c = s.seg ? coma(s.seg) + ' s' + (s.seg2 ? ' y ' + coma(s.seg2) + ' s' : '') : s.r ? coma(s.r) + (p ? '' : ' rep.') : '', q = reserva(s.rir);
    return (p && c ? p + ' × ' + c : p || c) + (q ? ' · ' + q : '');
  }

  /* ------------------------------------------------------------------ guardar */
  function noCabe() { EJ.aviso('No se ha podido guardar en este móvil'); }
  /* mete x en su lista en lugar de lo que hubiera con la misma clave; devuelve lo que había (null si nada) */
  function mete(k, x) {
    var c = CLAVE[k](x), v = null, a = lista(k).filter(function (y) { if (CLAVE[k](y) !== c) return true; v = y; return false; });
    a.push(x); if (!PC.store.set('ej-' + k, a)) noCabe(); return v;
  }
  function saca(k, x) { var c = CLAVE[k](x); PC.store.set('ej-' + k, lista(k).filter(function (y) { return CLAVE[k](y) !== c; })); }
  /* el ejercicio en la sesión de ese día, si le toca */
  function enSesion(f, id) { var d = EJ.dia(f), b = d && d.st && EJ.bloques(d.st).filter(function (x) { return x.id === id; })[0]; return b ? { b: b, d: d } : null; }
  /* ese día, con esa máquina, toca la prueba de cargas */
  function esPrueba() { var q = S.tab === 'cargas' && enSesion(S.B.f, S.B.ej); return !!q && q.b.modo === 'rampa'; }
  /* cambia lo de una máquina un día y devuelve cómo deshacerlo. Lo que se apunta de un día pasado ya está hecho; lo de hoy, o lo de una sesión que ha pasado a hoy, cuando lo está en Hoy: con sus series o con la de prueba. Sin series, no está hecho */
  function cambiaEj(f, id, fn) {
    var ant = null, pasado = (EJ.leer(f).en || f) < PC.hoyIso(), q = enSesion(f, id);
    EJ.guardar(f, function (g) {
      var e = g.ej[id], n, era; if (e) ant = JSON.stringify(e); e = g.ej[id] = e || {}; era = q && (e.series || []).length > 0 && EJ.acabada(q.b, q.d, e.series); fn(e); n = (e.series || []).length;
      if (!n) delete e.series; if (pasado) { if (n) e.hecho = true; else delete e.hecho; } else if (n && q && EJ.acabada(q.b, q.d, e.series)) e.hecho = true; else if (era || !n) delete e.hecho; if (!Object.keys(e).length) delete g.ej[id];
    });
    return function () { EJ.guardar(f, function (g) { if (ant) g.ej[id] = JSON.parse(ant); else delete g.ej[id]; }); };
  }

  /* ------------------------------------------------------------------ el formulario */
  function fecha() { return '<label class="ej-campo an">Fecha<input type="date" id="ej-r-f" value="' + S.B.f + '" max="' + PC.hoyIso() + '"></label>'; }
  function chips(c, ops, nom) {
    return '<div class="ej-chips" role="group" aria-label="' + nom + '">' + ops.map(function (o) { return '<button type="button" data-ra="op" data-rc="' + c + '" data-rv="' + o[0] + '" aria-pressed="' + (String(S.B[c]) === String(o[0])) + '">' + esc(o[1]) + '</button>'; }).join('') + '</div>';
  }
  /* una fila con − número + */
  function fila(c, nom, sub, o) {
    o = o || {}; var id = 'ej-r-' + c, v = S.B[c] === null || S.B[c] === undefined ? '' : coma(S.B[c]), b = function (s, t) { return '<button type="button" data-ra="paso" data-rc="' + c + '" data-rv="' + s + '" aria-label="' + (s < 0 ? 'Menos: ' : 'Más: ') + nom + '">' + t + '</button>'; };
    return '<div class="ej-st" data-campo="' + c + '"><label for="' + id + '">' + nom + (sub ? '<small>' + esc(sub) + '</small>' : '') + '</label><div class="c">' + b(-1, '−') +
      '<span class="ej-nu"><input id="' + id + '" type="text" inputmode="' + (o.dec ? 'decimal' : 'numeric') + '" autocomplete="off" data-rin="' + c + '" value="' + v + '" placeholder="–">' + (o.uni ? '<i>' + o.uni + '</i>' : '') + '</span>' + b(1, '+') + '</div>' +
      (o.mas ? '<div class="ej-rap" role="group" aria-label="Sumar al peso">' + o.mas.map(function (n) { return '<button type="button" data-ra="suma" data-rc="' + c + '" data-rv="' + n + '" aria-label="Sumar ' + coma(n) + ' kilos">+' + coma(n) + '</button>'; }).join('') + '</div>' : '') + '</div>';
  }
  function filaRir() {
    return EJ.reserva('ej-r-rirl', S.B.rir, esPrueba() ? 'hace falta en la de prueba' : 'las que te quedaban', function (n) { return 'data-ra="rir" data-rv="' + n + '"'; });
  }
  function campo(c, nom, o) {
    o = o || {}; var v = S.B[c];
    return '<label class="ej-campo' + (o.an ? ' an' : '') + '">' + nom + '<input type="' + (o.tipo || 'text') + '"' + (o.tipo ? '' : ' inputmode="' + (o.modo || 'numeric') + '"') + ' autocomplete="off" id="ej-r-' + c + '" data-rin="' + c + '" value="' + esc(v === null || v === undefined ? '' : typeof v === 'number' ? coma(v) : v) + '"' + (o.ph ? ' placeholder="' + o.ph + '"' : '') + '></label>';
  }
  function selEj() {
    var h = '', hoy = {}, B = S.B, op = function (id, n) { return '<option value="' + esc(id) + '"' + (id === B.ej ? ' selected' : '') + '>' + esc(n) + '</option>'; }, s = deSesion(B.f), C = catalogo();
    if (s.length) h += '<optgroup label="' + esc('Sesión del ' + corto(B.f)) + '">' + s.map(function (b) { hoy[b.id] = 1; return op(b.id, b.nombre); }).join('') + '</optgroup>';
    h += '<optgroup label="' + (s.length ? 'Los demás' : 'Ejercicios') + '">' + Object.keys(C).filter(function (id) { return !hoy[id]; }).sort(function (a, b) { return C[a].n.localeCompare(C[b].n, 'es'); }).map(function (id) { return op(id, C[id].n); }).join('') + '</optgroup>';
    return '<label class="ej-campo an">Ejercicio<select id="ej-r-ej">' + h + '</select></label>';
  }
  /* la unidad que recuerda la máquina; si no, la de la última vez; si tampoco, la misma de partida que en Hoy */
  function unidad(id) {
    var u = EJ.ajuste(id).u, c = cargas(id)[0];
    return u || (c && c.series[c.series.length - 1].u) || EJ.unidad(id);
  }
  function selUni() {
    return '<label class="ej-campo an">Cómo se cuenta el peso<select id="ej-r-u">' + (S.B.u ? '' : '<option value="" selected>Elige…</option>') + Object.keys(EJ.UNI).map(function (u) { return '<option value="' + u + '"' + (u === S.B.u ? ' selected' : '') + '>' + esc(u === 'placa' ? 'lo que marca la placa' : EJ.UNI[u]) + '</option>'; }).join('') + '</select></label>';
  }
  function filasSerie() {
    var B = S.B, u = B.u, id = B.ej, h = selUni();
    if (u && u !== 'cuerpo') h += u === 'placa' ? fila('p', 'Placa', 'lo que marca', { dec: 1 }) : fila('p', 'Peso', EJ.UNI[u], { dec: 1, uni: 'kg', mas: [2.5, 5, 10] });
    h += tiempo(id) ? fila('seg', 'Segundos', catalogo()[id].l ? 'un lado' : 'los que has aguantado') + (catalogo()[id].l ? fila('seg2', 'Segundos', 'el otro lado') : '') : fila('r', 'Repeticiones', catalogo()[id] && catalogo()[id].l ? 'por ' + catalogo()[id].l : 'las que has hecho');
    return h + filaRir();
  }
  var viejo = EJ.viejo;

  function nuevo() {
    var h = PC.hoyIso(), t = S.tab, B = S.B = { f: h }; S.dia = h;
    if (t === 'peso') { B.bascula = (peso()[0] || {}).bascula || 'casa'; if (!BASC[B.bascula]) B.bascula = 'otra'; rellena(); }
    else if (t === 'medidas') rellena();
    else if (t === 'cargas') { B.ej = S.ej || (deSesion(h)[0] || {}).id || Object.keys(catalogo())[0]; rellena(); }
    else { B.tt = S.tt || (tests().some(function (x) { return x.f === h; }) ? 'base' : 'carga'); if (B.tt === 'base') B.f = tocaTest(h).f; B.ej = S.ej || (deSesion(h)[0] || {}).id || Object.keys(catalogo())[0]; rellena(); }
  }
  /* el test que se va a apuntar, con su fecha: el de ese día; si no, el último que pasó y no está apuntado; si están todos, el siguiente */
  function tocaTest(f) {
    var y = tests(), ya = {}, x; pruebas().forEach(function (z) { if (z.tipo === 'base') ya[z.test] = 1; });
    x = y.filter(function (z) { return z.f === f; })[0] || y.filter(function (z) { return z.f < f && !ya[z.t]; }).pop() || y.filter(function (z) { return z.f > f; })[0] || y[y.length - 1] || {};
    var h = x.f && EJ.leer(x.f).en || x.f; return { t: x.t || '', f: h < f ? h : f };
  }
  /* lo que ya hay de esa fecha o, si no, lo último: así se corrige apuntando otra vez */
  function rellena() {
    var B = S.B, x, y;
    if (S.tab === 'peso') {
      y = peso().filter(function (z) { return (z.bascula || 'casa') === B.bascula; }); x = y.filter(function (z) { return z.f === B.f; })[0];
      B.kg = (x || y[0] || {}).kg || null; B.sub = x ? 'ese día apuntaste ' + coma(x.kg) : y[0] ? 'el último, ' + coma(y[0].kg) : 'toca el número y escríbelo';
    } else if (S.tab === 'medidas') {
      x = medidas().filter(function (z) { return z.f === B.f; })[0]; MED.forEach(function (m) { B[m[0]] = x ? num(x.cm[m[0]]) : null; });
    } else if (S.tab === 'cargas' || B.tt === 'carga') {
      y = cargas(B.ej); x = y.filter(function (z) { return z.f === B.f; })[0] || y[0]; x = x ? x.series[x.series.length - 1] : {};
      B.u = unidad(B.ej); B.p = x.u === B.u && x.p !== undefined ? num(x.p) : null; B.r = num(x.r) || (bloque(B.f, B.ej) || {}).repsMin || null; B.seg = null; B.seg2 = null; B.rir = null;
    } else {
      if (!B.test) B.test = tocaTest(B.f).t;
      x = pruebas().filter(function (z) { return z.tipo === 'base' && z.f === B.f && z.test === B.test; })[0] || {};
      ['metros', 'metros10a', 'metros10b', 'fcMedia', 'hora', 'viento', 'sueno'].forEach(function (k) { B[k] = x[k] === undefined || x[k] === '' ? null : x[k]; }); B.banda = x.banda === undefined ? null : x.banda;
    }
  }
  function resultado() { var b = base({ metros: metros(), fcMedia: entero(S.B.fcMedia), banda: S.B.banda }); return b.v === null ? 'Con los metros y el pulso medio sale el resultado.' : '<b>' + coma(b.v) + '</b> metros por pulsación' + (S.B.banda === null && b.vale ? '' : '<small>' + esc(b.por.charAt(0).toUpperCase() + b.por.slice(1)) + '</small>'); }
  function metros() { var a = entero(S.B.metros10a), b = entero(S.B.metros10b), m = entero(S.B.metros); return m || (a && b ? a + b : null); }

  function pinta() {
    var B = S.B, t = S.tab, F = $('#ej-r-form'), h = '', x, y, z;
    if (t === 'peso') h = '<h2>Peso</h2><p class="ej-sub">Al levantarte, siempre en la misma báscula.</p><div class="ej-f">' + fecha() + chips('bascula', Object.keys(BASC).map(function (k) { return [k, BASC[k]]; }), 'Qué báscula') + fila('kg', 'Peso', B.sub, { dec: 1, uni: 'kg' }) + boton('Apuntar el peso') + '</div>';
    else if (t === 'medidas') {
      z = function (m) { return campo(m[0], m[1], { modo: 'decimal', ph: 'cm' }); };
      h = '<h2>Medidas con la cinta</h2><p class="ej-sub">En centímetros. El abdomen bajo, 4 cm por debajo del ombligo. Deja en blanco lo que no midas.</p><div class="ej-f">' + fecha() + '<div class="ej-campos">' + MED.slice(0, 3).map(z).join('') + '</div>' +
        '<details class="ej-det"' + (MED.slice(3).some(function (m) { return B[m[0]]; }) ? ' open' : '') + '><summary>Más medidas</summary><div class="ej-campos">' + MED.slice(3).map(z).join('') + '</div></details>' + boton('Apuntar las medidas') + '</div>';
    } else if (t === 'cargas') {
      x = viejo(B.f); y = (EJ.leer(B.f).ej[B.ej] || {}).series || [];
      z = PC.store.claves('ses-').map(function (k) { return k.slice(-10); }).filter(function (f) { return FE.test(f) && f !== B.f && viejo(f) && !Object.keys(EJ.leer(f).ej).length; }).slice(-4);
      h = '<h2>Series de una máquina</h2><p class="ej-sub">Las que apuntas en Hoy entran aquí solas. Desde aquí apuntas las de otro día.</p><div class="ej-f">' +
        (z.length ? '<div class="ej-viejo"><b>Con texto de la web anterior</b><div class="ej-chips">' + z.map(function (f) { return '<button type="button" data-ra="fecha" data-rv="' + f + '">' + corto(f) + '</button>'; }).join('') + '</div></div>' : '') + fecha() +
        (x ? '<div class="ej-viejo"><b>Lo que escribiste ese día en la web anterior</b><p>' + esc(x) + '</p></div>' : '') + selEj() +
        (y.length ? '<div class="ej-ya-s"><ol class="ej-hist">' + y.map(function (s, i) { return '<li><b>' + (i + 1) + '</b>' + esc(serie(s)) + '</li>'; }).join('') + '</ol><button type="button" class="ej-lk" data-ra="ultima">Borrar la última</button></div>' : '') +
        filasSerie() + boton('Apuntar la serie ' + (y.length + 1)) + '</div>';
    } else {
      h = '<h2>Test</h2><div class="ej-f">' + chips('tt', [['carga', 'Prueba de carga'], ['base', 'Test de base']], 'Qué test');
      if (B.tt === 'carga') h += '<p class="ej-sub">La última serie de la prueba. En los días de prueba sale sola de lo que apuntas en Hoy.</p>' + selEj() + fecha() + filasSerie() + boton('Apuntar la prueba');
      else {
        y = tests(); x = y.filter(function (q) { return q.f >= PC.hoyIso(); })[0];
        h += '<p class="ej-sub">20 min de trote en la pista' + (x ? x.f === PC.hoyIso() ? '. Hoy toca el ' + x.t : '. El próximo es el ' + x.t + ', el <span class="nw">' + corto(x.f) + '</span>' : '') + '.</p>' + (y.length ? chips('test', y.map(function (q) { return [q.t, q.t]; }), 'Cuál') : '') + fecha() +
          '<div class="ej-campos">' + campo('metros', 'Metros en 20 min', { ph: 'm' }) + campo('fcMedia', 'Pulso medio', { ph: 'ppm' }) + campo('metros10a', '10 primeros min', { ph: 'm' }) + campo('metros10b', '10 últimos min', { ph: 'm' }) + '</div>' +
          '<div class="ej-campo">Banda de pecho' + chips('banda', [[true, 'Con banda'], [false, 'Sin banda']], 'Banda de pecho') + '</div>' +
          '<div class="ej-campos">' + campo('hora', 'Hora', { tipo: 'time' }) + campo('sueno', 'Sueño', { modo: 'text', ph: 'horas' }) + campo('viento', 'Viento', { an: 1, modo: 'text' }) + '</div>' +
          '<p class="ej-res" id="ej-r-res" aria-live="polite">' + resultado() + '</p>' + boton('Apuntar el test');
      }
      h += '</div>';
    }
    F.className = 'ej-card ej-k-' + TABS[t][0]; F.innerHTML = h;
    $$('#ej-r-tabs button').forEach(function (b) { b.setAttribute('aria-pressed', b.getAttribute('data-reg') === t); });
  }
  function boton(t) { return '<button type="button" class="ej-btn ll an" data-ra="apunta">' + t + '</button>'; }
  function mal(c, txt) { var e = $('#v-marcas .ej-st[data-campo="' + c + '"]') || $('#ej-r-' + c); if (e) { e.classList.add('mal'); setTimeout(function () { e.classList.remove('mal'); }, 2500); } EJ.aviso(txt); }

  function apunta() {
    var B = S.B, t = S.tab, f = B.f, x, v, q, n = 0, k = t;
    if (!FE.test(f || '') || f > PC.hoyIso()) return EJ.aviso('Pon una fecha que no sea posterior a hoy');
    if (t === 'cargas' || B.tt === 'carga') return apuntaSerie(t === 'tests');
    if (t === 'peso') { if (!(B.kg >= 30 && B.kg <= 250)) return mal('kg', B.kg ? 'Revisa el peso: ' + coma(B.kg) + ' kg' : 'Falta el peso'); x = { f: f, kg: Math.round(B.kg * 100) / 100, bascula: B.bascula }; }
    else if (t === 'medidas') { x = { f: f, cm: {} }; MED.forEach(function (m) { v = num(B[m[0]]); if (v > 0) { x.cm[m[0]] = v; n++; if (!q && (v < 15 || v > 200)) q = m; } }); if (q) return mal(q[0], 'Revisa ' + q[1].toLowerCase() + ': ' + coma(x.cm[q[0]]) + ' cm'); if (!n) return EJ.aviso('Falta al menos una medida'); }
    else {
      v = entero(B.fcMedia); if (!metros()) return mal('metros', 'Faltan los metros de los 20 min'); if (metros() < 1000 || metros() > 8000) return mal('metros', 'Revisa los metros: ' + miles(metros())); if (!(v >= 60 && v <= 220)) return mal('fcMedia', v ? 'Revisa el pulso medio' : 'Falta el pulso medio');
      x = { f: f, tipo: 'base', test: B.test || '', metros: metros(), metros10a: entero(B.metros10a), metros10b: entero(B.metros10b), fcMedia: v, banda: B.banda, hora: B.hora || '', viento: (B.viento || '').trim(), sueno: String(B.sueno || '').trim() };
    }
    x.t = PC.ahora(); v = mete(k, x); hecho(v ? 'Cambiado' : 'Apuntado', function () { if (v) mete(k, v); else saca(k, x); });
  }
  function apuntaSerie(prueba) {
    var B = S.B, id = B.ej, s = { u: B.u, t: PC.ahora() }, v;
    if (!B.u) return mal('u', 'Elige cómo se cuenta el peso');
    if (B.u !== 'cuerpo') { if (!(B.p > 0)) return mal('p', B.u === 'placa' ? 'Falta la placa' : 'Falta el peso'); s.p = B.p; }
    if (tiempo(id)) { if (!(B.seg > 0)) return mal('seg', 'Faltan los segundos'); s.seg = B.seg; if (B.seg2 > 0) s.seg2 = B.seg2; }
    else { if (!(B.r > 0)) return mal('r', 'Faltan las repeticiones'); s.r = Math.round(B.r); }
    if (B.rir !== null) s.rir = B.rir;
    v = EJ.raro(s); if (v) return mal(v[0], v[1]);
    if (B.u === 'barra' && EJ.ajuste(id).barra) s.b = EJ.ajuste(id).barra;
    if (!EJ.ajuste(id).u) EJ.ajustar(id, { u: B.u });
    if (prueba) {
      v = { f: B.f, tipo: 'carga', ej: id, p: B.u === 'cuerpo' ? 0 : B.p, u: B.u, r: s.r || s.seg, rir: B.rir, masDe5: B.rir >= 5, indice: null, trabajo: null, t: s.t };
      var ant = mete('tests', v); return hecho(ant ? 'Prueba cambiada' : 'Prueba apuntada', function () { if (ant) mete('tests', ant); else saca('tests', v); });
    }
    hecho(esPrueba() && s.rir == null ? 'Serie apuntada. En la de prueba, marca cuántas te quedaban' : 'Serie apuntada', cambiaEj(B.f, id, function (e) { e.series = (e.series || []).concat([s]); }), true);
  }
  function hecho(txt, deshacer, serie) {
    var t = S.tab;
    if (serie) { S.B.rir = null; S.B.seg = S.B.seg2 = null; } else rellena();
    pinta(); pintaLista(); PC.vibrar(12);
    EJ.aviso(txt, { accion: 'Deshacer', alPulsar: function () { deshacer(); if (S.tab === t) { if (!serie) rellena(); pinta(); } pintaLista(); } });
  }

  /* ------------------------------------------------------------------ lo apuntado */
  function filas() {
    if (S.tab === 'peso') return peso().map(function (x) { return { x: x, t: coma(x.kg) + ' kg', s: BASC[x.bascula] || x.bascula || '' }; });
    if (S.tab === 'medidas') return medidas().map(function (x) { return { x: x, t: MED.filter(function (m) { return num(x.cm[m[0]]) > 0; }).map(function (m) { return m[1].toLowerCase() + ' ' + coma(x.cm[m[0]]); }).join(' · ') + ' cm', s: '' }; });
    if (S.tab === 'cargas') return cargas().map(function (x) { return { x: x, t: nombre(x.ej), l: x.series.map(serie) }; });
    return pruebas().map(function (x) {
      if (x.tipo !== 'base') return { x: x, t: nombre(x.ej), l: [prueba(x)], s: x.o === 'd' ? 'De la sesión de ese día' : '' };
      var b = base(x); return { x: x, t: (x.test ? x.test + ' · ' : '') + (b.v === null ? 'sin resultado' : coma(b.v) + ' metros por pulsación'), l: [miles(num(x.metros) || 0) + ' m · pulso ' + (b.pulso || '–') + (x.banda === true ? ' · con banda' : x.banda === false ? ' · sin banda' : '')], s: b.por === 'cuenta' ? '' : b.por.charAt(0).toUpperCase() + b.por.slice(1) };
    });
  }
  function prueba(x) { var z = { p: x.p, u: x.u, rir: x.masDe5 ? 5 : x.rir }; z[tiempo(x.ej) ? 'seg' : 'r'] = x.r; return serie(z); }
  function pintaLista() {
    var a = S.filas = filas(), v = S.todo ? a : a.slice(0, 8);
    $('#ej-r-lista').innerHTML = '<h2>Apuntado · ' + TABS[S.tab][1] + '</h2>' + (a.length ? '<ul class="ej-nl">' + v.map(function (r, i) {
      return '<li><time datetime="' + real(r.x) + '">' + corto(real(r.x)) + '</time><span>' + esc(r.t) + (r.l || []).map(function (l) { return '<small>' + esc(l) + '</small>'; }).join('') + (r.s ? '<small class="no">' + esc(r.s) + '</small>' : '') + '</span>' +
        (r.x.o === 'm' ? '<button type="button" data-ra="borra" data-rv="' + i + '" aria-label="Borrar lo del ' + corto(real(r.x)) + ': ' + esc(r.t) + '">Borrar</button>' : r.x.o === 'a' ? '<i class="ej-tag gr">guardado</i>' : '') + '</li>';
    }).join('') + '</ul>' + (a.length > v.length ? '<button type="button" class="ej-lk" data-ra="todo">Ver los ' + a.length + '</button>' : '') : '<p class="ej-vacio">Todavía no hay nada apuntado.</p>') +
      '<button type="button" class="ej-btn an" data-ra="entrenador">📋 Copiar para el entrenador</button>';
  }
  function borra(i) {
    var x = (S.filas[i] || {}).x, k = S.tab, v; if (!x) return;
    if (k === 'cargas') hecho('Borrado', cambiaEj(x.f, x.ej, function (e) { e.series = []; }), true);
    else { v = lista(k).filter(function (y) { return CLAVE[k](y) === CLAVE[k](x); })[0]; saca(k, x); hecho('Borrado', function () { if (v) mete(k, v); }); }
  }

  /* ------------------------------------------------------------------ para el entrenador: lo que el móvil tiene y la página aún no, con el formato del registro privado */
  function paraEntrenador() {
    var mio = function (x) { return x.o !== 'a'; }, nada = function (v) { return v === undefined || v === '' ? null : v; }, o = { v: 1 }, L = [];
    function linea(t, a, f) { if (a.length) L.push('', t + ':', a.map(function (x) { return corto(real(x)) + ' · ' + f(x); }).join('\n')); }
    var p = peso().filter(mio), m = medidas().filter(mio), c = cargas().filter(mio), q = pruebas().filter(mio);
    o.peso = p.map(function (x) { return { f: x.f, kg: x.kg, bascula: x.bascula }; });
    o.medidas = m.map(function (x) { return { f: x.f, cm: x.cm }; });
    o.cargas = c.map(function (x) {
      var d = EJ.dia(x.f), n = [x.nota].concat(x.series.map(function (s, i) { return [s.b ? 'serie ' + (i + 1) + ', barra: ' + s.b : '', s.seg2 ? 'serie ' + (i + 1) + ', el otro lado ' + s.seg2 + ' s' : ''].filter(Boolean).join('; '); })).filter(Boolean).join('; ');
      return { f: x.f, hecha: x.h, sesion: x.sesion || (d && d.st) || '', ej: x.ej, asiento: x.asiento || EJ.ajuste(x.ej).asiento || '', nota: n, series: x.series.map(function (s) { return { p: s.u === 'cuerpo' ? 0 : nada(s.p), u: A[s.u] || nada(s.u), r: nada(s.seg || s.r), rir: nada(s.rir) }; }) };
    });
    o.pruebas = q.map(function (x) {
      if (x.tipo === 'base') return { f: x.f, tipo: 'base', test: x.test, metros: nada(x.metros), metros10a: nada(x.metros10a), metros10b: nada(x.metros10b), fcMedia: nada(x.fcMedia), banda: nada(x.banda), metrosPorPulsacion: base(x).v, hora: x.hora || '', viento: x.viento || '', sueno: x.sueno || '' };
      return { f: x.f, hecha: x.h, tipo: 'carga', ej: x.ej, p: x.u === 'cuerpo' ? 0 : nada(x.p), u: A[x.u] || nada(x.u), r: nada(x.r), rir: nada(x.rir), masDe5: !!x.masDe5, indice: nada(x.indice), trabajo: nada(x.trabajo) };
    });
    linea('Peso', p, function (x) { return coma(x.kg) + ' kg · ' + (BASC[x.bascula] || x.bascula || ''); });
    linea('Medidas (cm)', m, function (x) { return MED.filter(function (k) { return x.cm[k[0]]; }).map(function (k) { return k[1].toLowerCase() + ' ' + coma(x.cm[k[0]]); }).join(' · '); });
    linea('Cargas', c, function (x) { return nombre(x.ej) + ' · ' + x.series.map(serie).join(' | '); });
    linea('Tests', q, function (x) { var b; if (x.tipo !== 'base') return nombre(x.ej) + ' · ' + prueba(x); b = base(x); return (x.test || 'Test de base') + ' · ' + (b.v === null ? '' : coma(b.v) + ' metros por pulsación · ') + b.por; });
    return L.length ? 'PRIVADO: solo a la carpeta privada, nunca al repositorio.\nRegistro de Daniel, copiado el ' + corto(PC.hoyIso()) + ' (lo que aún no está guardado).\n' + L.join('\n') + '\n\nregistro.json:\n' + JSON.stringify(o) : '';
  }

  /* ------------------------------------------------------------------ copia de seguridad: todas las claves pc- tal cual */
  /* no se copian ni se pegan: lo de antes del último «Pegar» y lo que está a medias (descanso, plancha y serie sin guardar) */
  var ANT = 'pc-ej-anterior', FUERA = /^pc-ej-(anterior|crono|plancha|borrador)$/, LS = null; try { LS = W.localStorage; } catch (e) {}
  function copiaTodo() {
    var o = {}, i, k;
    for (i = 0; LS && i < LS.length; i++) { k = LS.key(i); if (k && k.slice(0, 3) === 'pc-' && !FUERA.test(k)) o[k] = LS.getItem(k); }
    return JSON.stringify({ formato: 'plan-cadiz-copia', v: 1, fecha: new Date(PC.ahora()).toISOString(), claves: o });
  }
  function json(t) { try { return JSON.parse(t); } catch (e) { return undefined; } }
  /* chat: 1, un día que ha escrito el entrenador con las series que él le contó por el chat. Son las mismas que haya apuntado él en la página, con otra hora:
     en una máquina que tenga series en los dos sitios valen las suyas, no se suman */
  function mezclaDia(a, b) {
    var g = Object.assign({}, b, a); g.ini = a.ini || b.ini || null; g.fin = a.fin || b.fin || null; g.ca = a.ca && (a.ca.est === 'fin' || !b.ca || b.ca.est !== 'fin') ? a.ca : b.ca || null;
    g.antes = Object.assign({}, b.antes, a.antes); g.fue = Object.assign({}, b.fue, a.fue); g.ej = Object.assign({}, a.ej);
    Object.keys(b.ej || {}).forEach(function (id) {
      var x = g.ej[id] || {}, y = b.ej[id] || {}, p = (x.series || []).filter(obj), q = (y.series || []).filter(obj), s = p.length && q.length && !!a.chat !== !!b.chat ? (a.chat ? q : p) : juntaSeries(p, q);
      g.ej[id] = Object.assign({}, y, x); if (s.length) g.ej[id].series = s;
    });
    if (a.ini || a.fin || a.ca || Object.keys(a.ej || {}).some(function (id) { var x = a.ej[id] || {}; return x.hecho || (x.series || []).length; })) ['en', 'luego'].forEach(function (k) { if (!(k in a)) delete g[k]; });   /* el día en que la hizo y si la apuntó de memoria: lo que diga el móvil */
    if (!(a.chat && b.chat)) delete g.chat;
    return g;
  }
  /* cómo queda una clave que ya existe con otro valor: el texto nuevo, o null si no se sabe juntar */
  function mezcla(k, a, b) {
    var x = json(a), y = json(b), l = /^pc-ej-(peso|medidas|tests)$/.exec(k), m = {};
    if (l && Array.isArray(x) && Array.isArray(y)) {
      x.concat(y).filter(function (z) { return obj(z) && FE.test(z.f); }).forEach(function (z) { var c = CLAVE[l[1]](z); if (!m[c] || (z.t || 0) > (m[c].t || 0)) m[c] = z; });
      return JSON.stringify(orden(m).reverse());
    }
    if (/^pc-ej-dia-/.test(k) && obj(x) && obj(y) && x.v === 1 && y.v === 1) return JSON.stringify(mezclaDia(EJ.nombres(k.slice(10), x), EJ.nombres(k.slice(10), y)));
    if (k === 'pc-ej-toca' && obj(x) && obj(y)) { Object.keys(x).concat(Object.keys(y)).forEach(function (f) { m[f] = Object.assign({}, x[f], y[f]); }); return JSON.stringify(m); }   /* los pesos que le dice el entrenador: valen los últimos que manda */
    if (k === 'pc-ej-ajustes' && obj(x) && obj(y)) { Object.keys(y).concat(Object.keys(x)).forEach(function (id) { m[id] = Object.assign({}, y[id], x[id]); }); return JSON.stringify(m); }
    return null;
  }
  /* un día o una lista con otra forma rompería las demás pantallas: no se pega */
  function bienHecho(k, v) {
    var x = json(v), d = /^pc-ej-dia-(.*)$/.exec(k);
    if (/^pc-ej-(peso|medidas|tests)$/.test(k)) return Array.isArray(x);
    if (k === 'pc-ej-toca') return obj(x) && Object.keys(x).every(function (f) { return FE.test(f) && obj(x[f]) && Object.keys(x[f]).every(function (i) { return EJ.tocaBien(x[f][i]); }); });
    return !d || (FE.test(d[1]) && obj(x) && x.v === 1 && obj(x.ej) && obj(x.antes) && obj(x.fue) && Object.keys(x.ej).every(function (i) { var e = x.ej[i]; return obj(e) && (e.series === undefined || (Array.isArray(e.series) && e.series.every(obj))); }));
  }
  /* mira lo pegado sin escribir nada: {nu, mz, di: [[clave, valor]], ig} o el motivo por el que no vale */
  function analiza(t) {
    var j, o = { nu: [], mz: [], di: [], ig: 0 }, no = 'Eso no es una copia de esta web. Pega el texto entero, desde la primera llave hasta la última.', mala = false;
    j = json(String(t).slice(t.indexOf('{'), t.lastIndexOf('}') + 1));
    if (!obj(j) || j.formato !== 'plan-cadiz-copia' || !obj(j.claves)) return no;
    if (j.v !== 1) return 'Esa copia es de otra versión de la web y no la sé leer.';
    o.f = FE.test(String(j.fecha).slice(0, 10)) ? String(j.fecha).slice(0, 10) : '';
    Object.keys(j.claves).forEach(function (k) {
      var v = j.claves[k], a, z;
      if (k.slice(0, 3) !== 'pc-' || typeof v !== 'string' || (!FUERA.test(k) && !bienHecho(k, v))) { mala = true; return; }
      if (FUERA.test(k)) return;
      if (k === 'pc-ej-toca') o.toca = Object.keys(json(v)).sort();
      a = LS.getItem(k); if (a === null) return o.nu.push([k, v]); if (a === v) return o.ig++;
      z = mezcla(k, a, v); if (z === null) return o.di.push([k, v]);
      if (firma(json(z)) === firma(json(a)) && z.length === a.length) o.ig++; else o.mz.push([k, z]);
    });
    return mala ? 'Esa copia trae cosas que no son de esta web. No he tocado nada.' : o;
  }
  function avisaCambios(ks) {
    ks.forEach(function (k) { var m = /^pc-ej-dia-(.+)$/.exec(k); if (m) { try { DOC.dispatchEvent(new CustomEvent('ej:cambio', { detail: m[1] })); } catch (e) {} } });
    nuevo(); pinta(); pintaLista(); pintaCopia();
  }
  function pega() {
    var a = analiza(S.cp.txt), C, v = {}; if (typeof a === 'string') return EJ.aviso(a); /* se mira otra vez: puede haber apuntado algo desde que lo revisó */
    C = a.nu.concat(a.mz, S.cp.todas ? a.di : []);
    if (!C.length) { S.cp = { v: '' }; pintaCopia(); return EJ.aviso('No había nada nuevo'); }
    C.forEach(function (c) { v[c[0]] = [LS.getItem(c[0]), c[1]]; });
    try { LS.setItem(ANT, JSON.stringify({ v: 1, t: PC.ahora(), claves: v })); } catch (e) { return EJ.aviso('No queda sitio para guardar lo de antes: no he pegado nada', { ms: 5000 }); }
    try { C.forEach(function (c) { LS.setItem(c[0], c[1]); }); } catch (e) { vuelve(); return EJ.aviso('No cabe entera: lo he dejado como estaba', { ms: 5000 }); }
    S.cp = { v: '' }; avisaCambios(Object.keys(v)); EJ.aviso(v['pc-ej-toca'] ? 'Pegado. Los pesos salen en Hoy y en Plan' : 'Pegado');
  }
  /* devuelve cada clave a lo de antes, menos las que hayan cambiado después de pegar */
  function vuelve() {
    var x = json(LS.getItem(ANT) || ''), n = 0, c = obj(x) && obj(x.claves) ? x.claves : {};
    Object.keys(c).forEach(function (k) {
      var a = LS.getItem(k); if (k.slice(0, 3) !== 'pc-' || (a !== c[k][1] && a !== c[k][0])) { n++; return; }
      if (c[k][0] === null) LS.removeItem(k); else LS.setItem(k, c[k][0]);
    });
    LS.removeItem(ANT); avisaCambios(Object.keys(c)); return n;
  }
  function pintaCopia() {
    var c = S.cp, h = '<h2>Copia de seguridad</h2>', a = c.an, n = function (x, uno, mas) { return !x ? '' : '<li><b>' + x + '</b> ' + (x === 1 ? uno : mas) + '</li>'; }, b = function (r, t, k) { return '<button type="button" class="ej-btn' + (k || '') + '" data-ra="' + r + '">' + t + '</button>'; };
    if (c.v === 'pega') h += (c.mal ? '<p class="ej-ojo">' + esc(c.mal) + '</p>' : '') + '<label class="ej-campo an">Pega aquí lo que copiaste con «Copiar todo» o el bloque que te mande el entrenador<textarea id="ej-r-peg" spellcheck="false" autocomplete="off"></textarea></label><div class="ej-fila2">' + b('mira', 'Revisar', ' pri') + b('nada', 'Cancelar') + '</div>';
    else if (c.v === 'mira' && !a.nu.length && !a.mz.length && !a.di.length) h += '<p class="ej-sub">' + (a.f ? 'Copia del ' + corto(a.f) + '. ' : '') + 'Ya tienes todo lo que trae: no hay nada que pegar.</p>' + b('nada', 'Listo', ' an');
    else if (c.v === 'mira') h += '<p class="ej-sub">' + (a.f ? 'Copia del ' + corto(a.f) + '. ' : '') + 'Todavía no he tocado nada:</p><ul class="ej-rec">' + n(a.nu.length, 'cosa nueva, que se añade', 'cosas nuevas, que se añaden') + n(a.mz.length, 'que se junta con lo tuyo', 'que se juntan con lo tuyo') + n(a.ig, 'igual', 'iguales') + n(a.di.length, 'distinta: se queda la tuya', 'distintas: se quedan las tuyas') + (a.toca ? '<li>Con lo que te toca el ' + a.toca.map(corto).join(', el ').replace(/, (?=[^,]*$)/, ' y ') + '</li>' : '') + '</ul>' +
      (a.di.length ? '<button type="button" class="ej-casilla" data-ra="todas" aria-pressed="' + !!c.todas + '">Cambiar también ' + (a.di.length === 1 ? 'la distinta' : 'las distintas') + ' por lo de la copia</button>' : '') + '<div class="ej-fila2">' + b('pega', 'Pegar', ' pri') + b('nada', 'Cancelar') + '</div>';
    else if (c.v === 'texto') h += '<label class="ej-campo an">El móvil no me deja copiarlo. Mantén pulsado, «Seleccionar todo» y «Copiar»<textarea id="ej-r-txt" readonly>' + esc(c.t) + '</textarea></label>' + b('nada', 'Listo', ' an');
    else if (!LS) h += '<p class="ej-ojo">Este navegador no deja guardar: lo que apuntes se pierde al cerrar la página.</p>';
    else h += '<p class="ej-sub">Lo apuntado se queda en este móvil. Copia todo para guardarlo o pasarlo a otro. En «Pegar» entra también el bloque que te mande el entrenador, con los pesos de cada día.</p><div class="ej-fila2">' + b('copia', '📦 Copiar todo', ' pri') + b('pegar', '📥 Pegar') + '</div>';
    if (LS && LS.getItem(ANT) && !c.v) h += b('deshace', '↩ Deshacer el último pegado', ' an');
    $('#ej-r-copia').innerHTML = h;
  }
  function copia(t) {
    PC.copiar(t).then(function (ok) { if (ok) return; S.cp = { v: 'texto', t: t }; pintaCopia(); var e = $('#ej-r-txt'); if (e) { e.scrollIntoView({ block: 'center' }); e.focus(); e.select(); } });
  }

  /* ------------------------------------------------------------------ toques */
  function paso(c, s, suma) {
    var B = S.B, e = $('#ej-r-' + c), v = B[c], q;
    if (v === null && !suma && (c === 'kg' || c === 'p')) { e.focus(); return; }
    q = suma || (c === 'kg' ? 0.1 : c === 'p' ? EJ.salto(B.ej, B.u) : c === 'r' ? 1 : 5);
    B[c] = Math.max(0, Math.round(((v || 0) + s * q) * 100) / 100); e.value = coma(B[c]); PC.vibrar(8);
  }
  function pulsa(ev) {
    var b = ev.target.closest('button'), r = b && b.getAttribute('data-ra'), t = b && b.getAttribute('data-reg'), v = b && b.getAttribute('data-rv'), c = b && b.getAttribute('data-rc'), e; if (!b) return;
    if (t) { if (t === S.tab) return; S.tab = t; S.todo = false; nuevo(); pinta(); pintaLista(); try { W.history.replaceState(null, '', '#marcas/registro/' + t); } catch (x) {} return; }
    if (r === 'apunta') apunta();
    else if (r === 'paso') paso(c, +v);
    else if (r === 'suma') paso(c, 1, +v);
    else if (r === 'rir') S.B.rir = EJ.tocaReserva(b, +v);
    else if (r === 'op') {
      v = v === 'true' ? true : v === 'false' ? false : v; S.B[c] = c === 'banda' && S.B[c] === v ? null : v;
      if (c === 'tt') { S.tt = v; S.B.test = ''; if (v === 'base') S.B.f = tocaTest(PC.hoyIso()).f; } if (c === 'test') tests().forEach(function (x) { if (x.t === v && x.f <= PC.hoyIso()) S.B.f = x.f; }); if (c !== 'banda') rellena(); pinta(); e = $('#v-marcas [data-rc="' + c + '"][data-rv="' + v + '"]'); if (e) e.focus({ preventScroll: true });
    }
    else if (r === 'fecha') { S.B.f = v; rellena(); pinta(); }
    else if (r === 'borra') borra(+v);
    else if (r === 'ultima') hecho('Serie borrada', cambiaEj(S.B.f, S.B.ej, function (e) { e.series.pop(); }), true);
    else if (r === 'todo') { S.todo = true; pintaLista(); }
    else if (r === 'entrenador') { v = paraEntrenador(); if (v) copia(v); else EJ.aviso('No hay nada nuevo que copiar'); }
    else if (r === 'copia') copia(copiaTodo());
    else if (r === 'pegar') { S.cp = { v: 'pega' }; pintaCopia(); $('#ej-r-peg').focus(); }
    else if (r === 'mira') { v = $('#ej-r-peg').value; e = v.trim() ? analiza(v) : 'Pega primero el texto.'; S.cp = typeof e === 'string' ? { v: 'pega', mal: e } : { v: 'mira', an: e, txt: v }; pintaCopia(); if (S.cp.mal) $('#ej-r-peg').value = v; }
    else if (r === 'todas') { S.cp.todas = !S.cp.todas; b.setAttribute('aria-pressed', S.cp.todas); }
    else if (r === 'pega') pega();
    else if (r === 'nada') { S.cp = { v: '' }; pintaCopia(); }
    else if (r === 'deshace') { v = vuelve(); EJ.aviso(v ? 'Deshecho, menos lo que has cambiado después' : 'Deshecho'); }
  }
  function escribe(ev) {
    var e = ev.target, c = e.getAttribute('data-rin'), B = S.B; if (!c) return;
    B[c] = /^(hora|viento|sueno|metros|metros10a|metros10b|fcMedia)$/.test(c) ? e.value : num(e.value);
    if ($('#ej-r-res')) $('#ej-r-res').innerHTML = resultado();
  }
  function cambia(ev) {
    var e = ev.target, B = S.B, v;
    if (e.id === 'ej-r-f') { if (!FE.test(e.value) || e.value > PC.hoyIso()) { v = e.value > PC.hoyIso() && FE.test(e.value); e.value = B.f; return EJ.aviso(v ? 'Esa fecha aún no ha llegado' : 'Falta la fecha', { ms: 4000 }); } B.f = e.value; if (S.tab === 'tests' && B.tt === 'base') B.test = ''; rellena(); pinta(); }
    else if (e.id === 'ej-r-ej') { B.ej = S.ej = e.value; rellena(); pinta(); }
    else if (e.id === 'ej-r-u') { B.u = e.value; B.p = null; pinta(); }
  }
  /* la llama 70_ej_voy.js cada vez que se enseña Registro. Vuelve a donde estaba, con lo escrito, si es el mismo día */
  function pintar(r) {
    var t = r.partes[1], id = r.partes[2], R = $('#ej-v-registro');
    if (!R._ej) { R._ej = true; R.addEventListener('click', pulsa); R.addEventListener('input', escribe); R.addEventListener('change', cambia); }
    if (!S.B || S.dia !== PC.hoyIso() || (TABS[t] && t !== S.tab) || id) { if (TABS[t]) S.tab = t; if (id && catalogo()[id]) S.ej = id; S.todo = false; nuevo(); }
    pinta(); pintaLista(); pintaCopia();
  }
  DOC.addEventListener('ej:cambio', function () { var R = $('#ej-v-registro'); if (R && R._ej && !R.hidden && S.tab !== 'peso' && S.tab !== 'medidas') pintaLista(); });

  EJ.reg = { MED: MED, BASC: BASC, nombre: nombre, tiempo: tiempo, peso: peso, medidas: medidas, cargas: cargas, pruebas: pruebas, base: base, tests: tests, serie: serie, prueba: prueba, num: num, corto: corto, pintar: pintar };
})();
