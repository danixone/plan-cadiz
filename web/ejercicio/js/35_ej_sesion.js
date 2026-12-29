/* 35_ej_sesion.js · la sesión en marcha, dentro de Hoy (entra por los ganchos de 30_ej_hoy.js): series, descanso, plancha, carrera por tramos,
   «Antes de empezar», «Cómo fue» y la copia para el entrenador. Todo se guarda al momento en el móvil; la forma está en 20_ej_base.js.
   Claves propias: pc-ej-crono (descanso en marcha), pc-ej-plancha (plancha en marcha), pc-ej-borrador (la serie a medio escribir).
   Los relojes guardan la hora, no los segundos: siguen aunque se recargue la página. */
(function () {
  'use strict';
  var W = window, DOC = document, PC = W.PC, EJ = PC.EJ, H = EJ.hoy, $ = PC.$, $$ = PC.$$, esc = PC.esc, ms = PC.fmt.t, coma = EJ.coma, get = PC.store.get, set = PC.store.set;
  var BOR = get('ej-borrador', null) || {}, CR = get('ej-crono', null), PL = get('ej-plancha', null), RUN = null, ED = {}, sonado = false, ultG = 0, ultC = 0, ANT = null;

  function num(x) { if (x === '' || x == null) return null; var v = parseFloat(String(x).replace(',', '.')); return isFinite(v) && v >= 0 ? v : null; }
  function hoy() { return PC.hoyIso(); }
  /* ¿se hace hoy? La de hoy o la de otro día que ha pasado a hoy (g.en). ¿Y ahora? Si la apunta ya hecha (g.luego), no: ni descansos, ni pitidos, ni duración */
  function esHoy(iso, g) { return iso === hoy() || (g || EJ.leer(iso)).en === hoy(); }
  /* la que adelantó y cerró otro día no está en marcha cuando llega su fecha: lo que toque ahí es corregirla, y sigue siendo del día en que la hizo */
  function vivo(iso, g) { g = g || EJ.leer(iso); return diaDe(iso, g) === hoy() && !g.luego && !contada(EJ.dia(iso), g); }
  /* la contó por el chat y ya consta en el historial, y en el móvil no hay nada apuntado (aunque tocara «Empezar»): lo que escriba es de memoria */
  function consta(d) { return !!d && EJ.registrada(d) === 'si'; }
  function contada(d, g) { return consta(d) && d.k === 'fu' && !algo(d, g); }
  function deMemoria(d, g) { if (contada(d, g)) { g.luego = 1; g.ini = g.fin = null; } }
  /* lo de antes de empezar es del día en que la hace: el sueño y los síntomas de hoy, no los del día en que tocaba. La que adelantó y dejó a medias, cuando llega su fecha, ya es de su fecha */
  function diaDe(iso, g) { g = g || EJ.leer(iso); return g.en && (iso !== hoy() || g.fin || g.luego || EJ.hecha(iso) === 'si') ? g.en : iso; }
  function antesDe(iso, g) { var q = diaDe(iso, g); return q === iso ? g.antes : EJ.leer(q).antes; }
  /* aún no ha llegado. La que adelantó otro día y ya tiene algo apuntado no es futura: se ve, se corrige y se copia */
  function futuro(iso) { return iso > hoy() && !esHoy(iso) && EJ.hecha(iso) === 'no'; }
  function despierta() { PC.audio.desbloquear(); if (!PC.wake.activo()) PC.wake.pedir(); }
  /* los pitidos dependen del ajuste de sonido, que pudo quedar apagado en la página anterior */
  function oye() { if (!PC.audio.activo()) EJ.aviso('El sonido está apagado', { accion: 'Encender', alPulsar: function () { PC.audio.poner(true); PC.audio.pitido(1); } }); }
  /* dos pitidos y vibración; donde el navegador no deja vibrar (iPhone), un destello */
  function avisa() { PC.audio.pitido(2); if (!PC.vibrar([200, 100, 200])) PC.destello(); }
  function mayus(t) { return t.charAt(0).toUpperCase() + t.slice(1); }
  function bloque(d, id) { return EJ.bloques(d.st).filter(function (b) { return b.id === id; })[0]; }
  function serie(g, id) { return (g.ej[id] || {}).series || []; }
  function hecho(g, id) { return !!(g.ej[id] || {}).hecho; }
  function algo(d, g) { return EJ.bloques(d.st).some(function (b) { return hecho(g, b.id) || serie(g, b.id).length; }); }
  function falta1(d, g) { return EJ.bloques(d.st).filter(function (b) { return !hecho(g, b.id); })[0]; }
  function boton(at, txt, c) { return '<button type="button" class="ej-btn' + (c ? ' ' + c : '') + '" ' + at + '>' + txt + '</button>'; }

  /* ============ máquinas: unidad, barra, asiento y salto, recordados por ejercicio ============ */
  var NOMU = { placa: 'Placa', lado: 'Por lado', barra: 'Barra', mano: 'Por mano', disco: 'Discos', lastre: 'Lastre', cuerpo: 'Sin peso' };
  var SUB = { placa: 'lo que marca', lado: 'kg por lado', barra: 'kg en total, con la barra', mano: 'kg por mano', disco: 'kg en discos', lastre: 'kg de lastre' };
  var unidad = EJ.unidad, salto = EJ.salto;
  /* «asiento 4» si solo hay un número; si escribe más («hombreras 3, rodillos 2»), tal cual */
  function asiento(a) { return !a.asiento ? '' : /^\d+$/.test(a.asiento) ? 'asiento ' + a.asiento : a.asiento; }
  function txtMaq(id) { return esc([NOMU[unidad(id)], asiento(EJ.ajuste(id))].filter(Boolean).join(' · ')); }
  function htmlMaq(id) {
    var a = EJ.ajuste(id), u = unidad(id), c = function (k, l, v, dec, an) { return '<label class="ej-campo' + (an ? ' an' : '') + '">' + l + '<input type="text" autocomplete="off" data-aj="' + k + '" data-e="' + id + '" value="' + esc(v) + '"' + (dec ? ' inputmode="decimal"' : '') + '></label>'; };
    return '<p>Cómo cuentas el peso</p><div class="ej-chips" role="group" aria-label="Cómo cuentas el peso">' + Object.keys(NOMU).map(function (k) {
      return '<button type="button" data-u="' + k + '" data-e="' + id + '" aria-pressed="' + (k === u) + '">' + NOMU[k] + '</button>'; }).join('') + '</div><div class="ej-campos">' +
      c('asiento', 'Asiento, hombreras, rodillos…', a.asiento || '', 0, 1) + c('salto', 'Salto de − y +', coma(salto(id)), 1) + (u === 'barra' ? c('barra', 'Qué barra', a.barra || '') : '') + '</div>';
  }

  /* ============ series ============ */
  /* la serie a medio escribir. Empieza como la anterior; si es la primera, con lo que toca: el peso que le ha dicho el entrenador y las repeticiones, si son una cifra.
     a: [peso, repeticiones] que puso la página sola. Si el entrenador manda otros, se cambian; lo que haya escrito él, no */
  function borr(iso, b) {
    if (BOR.f !== iso) BOR = { f: iso, e: {} };
    var S = serie(EJ.leer(iso), b.id), u = S[S.length - 1], x = BOR.e[b.id], cifra = function (m) { return b.modo !== 'tiempo' && m[0] && m[0] === m[1] ? m[0] : ''; }, t, n, a;
    if (u) return x || (BOR.e[b.id] = { p: u.p != null ? u.p : '', r: u.r || '', rir: null, s1: '', s2: '' });
    t = b.modo === 'rampa' ? null : EJ.toca(iso, b.id); n = [t && t.p && t.u === unidad(b.id) ? t.p : '', cifra(EJ.margen(b, EJ.dia(iso)))];
    x = x || (BOR.e[b.id] = { p: '', r: n[1], rir: null, s1: '', s2: '', a: n }); a = x.a || ['', cifra([b.repsMin, b.repsMax])];
    if (x.p === '' || x.p === a[0]) x.p = n[0];
    if (x.r === a[1]) x.r = n[1];
    x.a = n; return x;
  }
  /* lo que toca hoy con esa máquina, dicho por el entrenador (EJ.toca). Si él la cuenta de otra forma, un botón la cambia */
  function htmlToca(b, d) {
    var t = b.modo === 'rampa' ? null : EJ.toca(d.iso, b.id), p = t && EJ.carga(b, d); if (!t || !(p || t.n)) return '';
    return '<div class="ej-ult"><span><b>' + (esHoy(d.iso) ? 'Lo que te toca hoy' : futuro(d.iso) ? 'Lo que te toca' : 'Lo que te tocaba') + '</b>' + esc((p ? p + ' × ' : '') + EJ.reps(b, d)) + (t.n ? '<small class="pr">' + esc(t.n) + '</small>' : '') + '</span>' +
      (p && !futuro(d.iso) && t.u !== unidad(b.id) ? boton('data-toca="' + b.id + '"', 'Usar') : '') + '</div>';
  }
  function guardaB() { set('ej-borrador', BOR); }
  function rirT(r) { return r >= 5 ? '5 o más' : String(r); }
  /* qué toca después de la serie n, con los límites del objetivo de ESE día (d.rampa). Sin límites entendidos no se sugiere nada */
  function juicio(R, s, n) {
    if (!R || !s) return null;
    if (s.rir != null && s.rir <= R.para) return { fin: true, t: 'Serie de prueba: para aquí', a: 'esa era la serie de prueba' };
    if (n >= R.max) return { fin: true, t: 'Tope de ' + R.max + ' series: para aquí', a: R.max + ' series, el tope' };
    if (s.rir == null) return null;
    return { t: R.dos && s.rir >= R.dos ? 'Sube dos escalones' : R.uno && s.rir >= 3 ? 'Sube un escalón' + (R.diez && s.rir >= 5 && s.u !== 'placa' && s.u !== 'mano' ? ', o dos si te sobraban 10' : '') : 'Sube de peso' };
  }
  EJ.acabada = acabada;
  function acabada(b, d, S) { return b.modo === 'rampa' ? !!(juicio(d.rampa, S[S.length - 1], S.length) || {}).fin : S.length >= EJ.nSeries(b, d); }
  /* la prueba de cargas apuntada de memoria a la que le falta la reserva de la última serie: sin ella no hay cuenta */
  function sinReserva(b, d, g) { var S = serie(g, b.id), u = S[S.length - 1]; return b.modo === 'rampa' && !!d.rampa && !!u && u.rir == null; }
  function pide(d, b, n) {
    EJ.aviso('Falta la reserva de la última serie: ' + b.nombre + (n > 1 ? ' y ' + (n - 1) + ' más' : ''), { accion: 'Marcarla', alPulsar: function () {
      var S = serie(EJ.leer(d.iso), b.id); if (H.iso() !== d.iso || !S.length) return; corrige(b, d, S.length - 1); repinta(b, d); H.abrir(b.id, { fuerza: 1, ir: 1 }); } });
  }
  /* pone una serie ya guardada en las casillas, para corregirla */
  function corrige(b, d, n) {
    var x = serie(EJ.leer(d.iso), b.id)[n]; ED = { id: b.id, n: n }; borr(d.iso, b);
    BOR.e[b.id] = { p: x.p != null ? x.p : '', r: x.r || '', rir: x.rir != null ? x.rir : null, s1: x.seg || '', s2: x.seg2 || '' };
    if (x.u && x.u !== unidad(b.id)) { EJ.ajustar(b.id, { u: x.u }); maq(b.id); }
  }
  /* ese día, con ese ejercicio, fue la prueba de cargas */
  function fuePrueba(f, id) { var x = EJ.dia(f), b = x && x.st && bloque(x, id); return !!b && b.modo === 'rampa'; }
  function corto(b, s, sinU) {
    if (s.seg != null) return s.seg + (s.seg2 != null ? ' + ' + s.seg2 : '') + ' s';
    return (EJ.peso(s) ? (s.u === 'placa' && !sinU ? 'placa ' : '') + coma(s.p) + (s.u === 'placa' || sinU ? '' : ' kg') + ' × ' : '') + s.r + (s.rir != null ? ' · ' + (s.rir >= 5 ? '5+' : s.rir) : '');
  }
  function largo(b, s) {
    if (s.seg != null) return corto(b, s) + (s.seg2 != null ? ' (un lado y otro)' : '');
    return (EJ.peso(s) ? EJ.peso(s) + ' × ' : '') + s.r + (EJ.peso(s) ? '' : ' repeticiones') + (b.porLado ? ' por ' + b.porLado : '') + (s.rir != null ? ', ' + rirT(s.rir) + ' en reserva' : '');
  }

  function st(id, c, lab, sub, val, o) {
    var i = 'ej-i-' + id + '-' + c;
    return '<div class="ej-st" data-campo="' + c + '"><label for="' + i + '">' + lab + (sub ? '<small>' + sub + '</small>' : '') + '</label>' +
      '<div class="c"><button type="button" data-st="-1" data-e="' + id + '" data-c="' + c + '" aria-label="Menos: ' + lab + '">−</button>' +
      '<span class="ej-nu"><input id="' + i + '" type="text" inputmode="' + (o.dec ? 'decimal' : 'numeric') + '" autocomplete="off" data-in="' + c + '" data-e="' + id + '" value="' + esc(val) + '" placeholder="' + esc(o.ph || '–') + '">' + (o.uni ? '<i aria-hidden="true">' + o.uni + '</i>' : '') + '</span>' +
      '<button type="button" data-st="1" data-e="' + id + '" data-c="' + c + '" aria-label="Más: ' + lab + '">+</button></div>' +
      (o.rap ? '<div class="ej-rap" role="group" aria-label="Sumar al peso">' + o.rap.map(function (v) { return '<button type="button" data-suma="' + v + '" data-e="' + id + '" data-c="' + c + '">+' + coma(v) + '</button>'; }).join('') + '</div>' : '') + '</div>';
  }
  function mas(id) { var q = salto(id); return unidad(id) === 'placa' ? [q, 2 * q, 3 * q] : [q, 2 * q, 4 * q]; }
  /* con qué peso se empieza la rampa, dicho por el objetivo del día: en la prueba, muy fácil; en las cortas, el último que usó */
  function primera(d) {
    var t = d.objetivo;
    return /la primera, muy fácil \(que sobren 5 o más\)/.test(t) ? '; la primera, muy fácil: que sobren 5 o más' : /una serie de 10 con el último peso que usaste/.test(t) ? '; la primera, con el último peso que usaste' : '';
  }
  function htmlSeries(b, d, nuevo) {
    var iso = d.iso, vi = vivo(iso), S = serie(EJ.leer(iso), b.id), n = S.length, id = b.id, R = b.modo === 'rampa' ? d.rampa : null, tope = b.modo === 'rampa' ? R && R.max : EJ.nSeries(b, d), deja = d.deja && d.deja[b.clave];
    var ed = ED.id === id && S[ED.n] ? ED.n : -1, fin = acabada(b, d, S) && ed < 0, x = borr(iso, b), u = unidad(id), h, i, j = juicio(R, S[n - 1], n), ul = EJ.ultima(id, iso);
    var tit = ed >= 0 ? 'Corregir la serie ' + (ed + 1) : fin ? (R ? 'Prueba hecha' : 'Series hechas') : 'Serie ' + (n + 1);
    h = '<p class="ej-ser-t"><b>' + tit + '</b>' + (fin || ed >= 0 || !tope ? '' : 'de ' + tope + (R ? ' como mucho' : ''));
    if (tope) { h += '<span class="ej-dots" aria-hidden="true">'; for (i = 0; i < Math.max(tope, n); i++) h += '<i class="' + (i < n ? 'on' : i === n && !fin ? 'act' : '') + '"></i>'; h += '</span>'; }
    h += '</p>';
    var una = S.every(function (s) { return s.u === S[0].u; }), conR = S.some(function (s) { return s.rir != null; });
    if (n) h += '<p class="ej-hcap">' + (b.modo === 'tiempo' ? 'Segundos' : mayus((una && EJ.peso(S[0]) ? (S[0].u === 'placa' ? 'placa' : EJ.UNI[S[0].u]) + ' × ' : '') + 'repeticiones') + (conR ? ' · en reserva' : '')) + '. Toca una para corregirla.</p><ul class="ej-hist">' + S.map(function (s, k) {
      return '<li' + (nuevo && k === n - 1 ? ' class="nu"' : '') + '><button type="button" data-ed="' + k + '" data-e="' + id + '" aria-pressed="' + (k === ed) + '"><b>' + (k + 1) + '</b>' + esc(corto(b, s, una)) + '</button></li>'; }).join('') + '</ul>';
    /* el peso de la prueba no es el de hoy: se enseña, se dice y no se ofrece con un toque */
    var tc = !fin && ed < 0 && htmlToca(b, d), pr = ul && !R && fuePrueba(ul.f, id), con = ul && b.modo !== 'tiempo' && EJ.peso(ul.series[ul.series.length - 1]);
    if (tc) h += tc;
    if (!n && ul) h += '<div class="ej-ult"><span><b>' + (pr ? 'La prueba, el ' : 'La última vez, el ') + PC.fmt.dia(ul.h, 'dm') + '</b>' + esc(ul.series.map(function (s) { return corto(b, s); }).join(' | ')) + (ul.series[0].u && !/^(cuerpo|placa)$/.test(ul.series[0].u) ? ' <small>' + EJ.UNI[ul.series[0].u] + '</small>' : '') +
      (pr && con && !tc ? '<small class="pr">' + esc((/El peso te lo digo yo con tu prueba: [^.]*\./.exec(d.objetivo) || [(esHoy(d.iso) ? 'Hoy' : 'Ese día') + ', el peso con el que te queden ' + (deja || 3) + '.'])[0]) + '</small>' : '') + '</span>' + (con && !pr && !tc ? boton('data-usar="' + id + '"', 'Usar') : '') + '</div>';
    if (!R && !fin && ed < 0 && deja != null) h += '<p class="ej-sig">' + (esHoy(d.iso) ? 'Hoy, deja ' : 'Ese día tocaba dejar ') + deja + ' en reserva' + (!n && tope > 1 && b.modo === 'fijo' && u !== 'cuerpo' ? ', con el mismo peso en las ' + tope + ' series' : '') + '.</p>';
    var sinR = ed < 0 && !vi && sinReserva(b, d, EJ.leer(iso)) ? '<p class="ej-sig">' + (fin ? 'Falta la reserva: toca la última serie y marca cuántas te quedaban.' : '¿La última fue la de prueba? Tócala y marca cuántas te quedaban.') + '</p>' : '';
    if (R && !vi && !fin && ed < 0) h += n ? sinR : '<p class="ej-sig">Apúntalas en el orden en que las hiciste. En la última, la de prueba, marca cuántas te quedaban.</p>';
    else if (R && ed < 0) {
      /* cuándo se corta la serie sale en todas, no solo antes de la primera: es lo que se decide con el peso en las manos */
      var co = !fin && /[Cc]orta(?: cada serie(?: de la rampa)?)? cuando te queden (\d+), aunque no llegues a (\d+)/.exec(d.objetivo);
      h += '<p class="ej-sig' + (fin ? ' ok' : '') + '">' + (n ? (j ? (fin ? '✔ ' : 'Te quedaban ' + rirT(S[n - 1].rir) + '. ') + j.t + '.' : '') : 'Series de ' + esc(b.reps) + ' subiendo' + primera(d) + '.' + (co ? '' : ' Para cuando te queden ' + R.para + ' o menos.')) + (co ? ' Corta la serie cuando te queden ' + co[1] + ', aunque no llegues a ' + co[2] + '.' : '') + '</p>';
    }
    if (fin) return h + sinR;
    if (b.modo === 'tiempo' && ed < 0 && !x.mano && vi) {
      var seg = b.porLado && x.s1 !== '' ? 2 : 1, va = PL && PL.id === id && PL.f === iso;
      return h + '<div class="ej-plan' + (va ? ' en' : '') + '" id="ej-pl"><b id="ej-pl-t">0:00</b><p id="ej-pl-p">' + (va ? 'Toca aquí para parar.' : (b.porLado ? (seg === 1 ? 'Un lado. ' : 'Ahora, el otro lado. ') : '') + mayus(esc(EJ.reps(b, d))) + '. Tienes 5 s para colocarte.') + '</p>' + boton('data-plancha="' + id + '"', va ? '■ Parar' : '▶ Empezar', 'll an') + '</div>' +
        boton('data-mano="' + id + '"', 'Escribir los segundos', 'an');
    }
    h += '<div class="ej-sts">';
    if (b.modo === 'tiempo') h += st(id, 's1', 'Segundos', b.porLado ? 'un lado' : '', x.s1, { uni: 's' }) + (b.porLado ? st(id, 's2', 'Segundos', 'el otro lado', x.s2, { uni: 's' }) : '');
    else h += (u === 'cuerpo' ? '' : st(id, 'p', u === 'placa' ? 'Placa' : 'Peso', SUB[u], x.p === '' ? '' : coma(num(x.p) === null ? 0 : num(x.p)), { dec: 1, uni: u === 'placa' ? '' : 'kg', rap: mas(id) })) +
      st(id, 'r', 'Repeticiones', b.porLado ? 'por ' + b.porLado : '', x.r, { ph: b.reps && b.modo === 'fijo' ? EJ.reps(b, d).replace(/ .*/, '') : '–' }) +
      EJ.reserva('ej-i-' + id + '-rir', x.rir, R ? (vi ? 'las que te quedaban' : 'solo en la de prueba') : 'las que te quedaban, si quieres', function (n) { return 'data-rir="' + n + '" data-e="' + id + '"'; });
    h += '</div>';
    if (ed >= 0) return h + boton('data-guardar="' + id + '"', 'Guardar el cambio', 'll an') + '<div class="ej-fila2">' + boton('data-borrar="' + id + '"', 'Borrar la serie', 'ro') + boton('data-cancela="' + id + '"', 'Cancelar') + '</div>';
    i = vi ? descanso(b, d) : 0;
    return h + boton('data-guardar="' + id + '"', 'Guardar serie ' + (n + 1) + (i ? ' · descansar ' + minutos(i) : ''), 'll an');
  }
  function minutos(s) { return s % 60 ? ms(s) : s / 60 + ' min'; }
  /* segundos de descanso después de este ejercicio. En una superserie, del primero al segundo no se descansa */
  function descanso(b, d) {
    var p = pareja(b, d); if (b.descansoS != null || !p) return b.descansoS || 0;
    return hecho(EJ.leer(d.iso), p.id) ? p.descansoS || 0 : 0;
  }
  function pareja(b, d) { return EJ.pareja(b, d.st); }
  /* lo siguiente: la pareja de la superserie, este mismo si no está acabado o el primero que falte */
  function tras(b, d, g) {
    var p = pareja(b, d), B = EJ.bloques(d.st), i = b.n - 1;
    if (p && !hecho(g, p.id)) return p;
    if (!hecho(g, b.id)) return b;
    return B.slice(i + 1).concat(B.slice(0, i)).filter(function (x) { return !hecho(g, x.id); })[0] || null;
  }
  function panel(b, d) {
    var par = pareja(b, d), nt = d.notas && d.notas[b.clave], sp = (nt ? '<p class="ej-par"><span aria-hidden="true">📌</span><span>' + esc(nt) + '</span></p>' : '') + (par ? '<p class="ej-par"><span aria-hidden="true">🔗</span><span>Superserie con el ' + par.n + ', ' + esc(par.nombre.charAt(0).toLowerCase() + par.nombre.slice(1)) + ': sin descanso del uno al otro; después, ' + minutos(b.descansoS || par.descansoS || 60) + '.</span></p>' : '');
    var s = b.descansoS || (par || {}).descansoS, otra = EJ.correr('detalleBloque', b, d.iso).join(''), a = '';
    if (b.id.indexOf('bloque-') && PC._reg.tecnica && !/#tecnica\/|visor/.test(otra)) a += '<a class="ej-btn" href="#tecnica/ej/' + b.id + '">🎬 Técnica</a>';
    if (futuro(d.iso)) { var u = EJ.ultima(b.id, d.iso); return (a ? '<div class="ej-acc">' + a + '</div>' : '') + sp + htmlToca(b, d) + (u ? '<div class="ej-ult"><span><b>La última vez, el ' + PC.fmt.dia(u.h, 'dm') + '</b>' + esc(u.series.map(function (s) { return largo(b, s); }).join(' | ')) + '</span></div>' : ''); }
    var g = EJ.leer(d.iso); if (g.luego && !g.fin && esHoy(d.iso, g) && !consta(d)) a += boton('data-ahora', '▶ La hago ahora'); else if (s && vivo(d.iso, g)) a += boton('data-crono="' + s + '"', '⏱ Descanso ' + minutos(s));
    return (a ? '<div class="ej-acc">' + a + '</div>' : '') + sp + '<div class="ej-ser" id="ej-s-' + b.id + '">' + htmlSeries(b, d) + '</div>' + (b.modo === 'tiempo' ? '' : H.plegable('m-' + b.id, '⚙️ Máquina y posición', '<div id="ej-mq-' + b.id + '">' + htmlMaq(b.id) + '</div>', { sub: txtMaq(b.id) }));
  }
  function resumen(b, d) {
    var g = EJ.leer(d.iso), S = serie(g, b.id), n = S.length, on = hecho(g, b.id), s = S[n - 1];
    if (!n && !on) return null;
    if (!n) return '<i class="r">✔ sin apuntar</i>';
    return '<i class="r">' + (on ? '✔ ' : '') + (on && (b.modo === 'rampa' || n === 1) ? '' : n + (n === 1 ? ' serie · ' : ' series · ')) + esc(corto(b, s)) + '</i>';
  }
  function repinta(b, d, nuevo) {
    var c = $('#ej-s-' + b.id); if (c) c.innerHTML = htmlSeries(b, d, nuevo);
    marcas(d);
  }
  /* lo que cambia en las filas, la cabecera y la semana, sin volver a pintar los paneles */
  function marcas(d) {
    var g = EJ.leer(d.iso), B = EJ.bloques(d.st), n = 0, fut = futuro(d.iso);
    B.forEach(function (b) {
      var a = $('#ej-x-' + b.id), on = hecho(g, b.id), c; if (!a) return; if (on) n++;
      a.classList.toggle('on', on); c = $('.ej-chk', a); c.setAttribute('aria-pressed', on); c.hidden = fut;
      $('#ej-re-' + b.id).innerHTML = H.pildoras(b, d);
    });
    $('#ej-l-n').textContent = n || g.ini ? n + ' de ' + B.length : B.length + ' en total'; if (n) $('#ej-v-hoy').classList.remove('pre');
    H.cabecera(); H.semana();
  }
  function falta(id, c, t) {
    var e = $('#ej-s-' + id + ' [data-campo="' + c + '"]'); EJ.aviso(t); if (!e) return;
    e.classList.add('mal'); setTimeout(function () { e.classList.remove('mal'); }, 1600);
  }
  /* lo que estuvo parada no cuenta en la duración: ni lo de después de «Terminar aquí» ni más de una hora sin apuntar nada */
  function actividad(g) { var t = g.ini || 0; Object.keys(g.ej).forEach(function (k) { serie(g, k).forEach(function (s) { t = Math.max(t, s.t || 0); }); }); return t; }
  function reanuda(g) {
    if (g.en && H.iso() === hoy()) delete g.en;   /* la adelantó, la dejó a medias y la sigue en su día: es de su día */
    var t = PC.ahora(), u = g.fin || actividad(g); if (!g.ini) g.ini = t; else if (g.fin || t - u > 36e5) g.ini += t - u;
    g.fin = null;
  }
  /* minutos de la sesión, o 0. Si salen menos que series apuntadas, lo medido es el rato de escribirlas: no se dice */
  function dura(g) {
    var n = 0, m = g.ini && g.fin && !g.luego ? Math.round((g.fin - g.ini) / 60000) : 0; Object.keys(g.ej).forEach(function (k) { n += serie(g, k).length; });
    return m >= Math.max(1, n) ? m : 0;
  }
  function toda(d, g) { return EJ.bloques(d.st).every(function (x) { return hecho(g, x.id); }); }
  /* corregir o borrar una serie puede acabar el ejercicio o volver a abrirlo. Lo que se marcó a mano con menos series no se toca mientras quede alguna, y lo cerrado con «Terminar aquí» sigue cerrado */
  function revisa(b, d, antes) {
    var g = EJ.leer(d.iso), S = serie(g, b.id), ya = S.length > 0 && acabada(b, d, S), on = hecho(g, b.id), cerrada = g.fin && !toda(d, g);
    if (ya && !on && !cerrada) { repinta(b, d); marca(b.id, true, { serie: 1, sigue: 1 }); return; }
    if (ya && !on) EJ.guardar(d.iso, function (g) { g.ej[b.id].hecho = true; });
    else if (!ya && on && (!S.length || (antes && !cerrada))) EJ.guardar(d.iso, function (g) { delete g.ej[b.id].hecho; if (!cerrada && diaDe(d.iso, g) === hoy()) g.fin = null; });
    repinta(b, d); if (!cerrada) titula(d);
  }
  function guardarSerie(id) {
    var iso = H.iso(), d = EJ.dia(iso), b = bloque(d, id), x = borr(iso, b), u = unidad(id), s = {}, p = num(x.p), r = num(x.r), ed = ED.id === id ? ED.n : -1, vi = vivo(iso), n, era, mal;
    if (vi) despierta();
    if (b.modo === 'tiempo') {
      if (!num(x.s1)) return falta(id, 's1', 'Faltan los segundos'); s.seg = Math.round(num(x.s1));
      if (b.porLado) { if (!num(x.s2)) return falta(id, 's2', 'Falta el otro lado'); s.seg2 = Math.round(num(x.s2)); }
    } else {
      if (u !== 'cuerpo') { if (p === null || (!p && (u === 'placa' || u === 'barra'))) return falta(id, 'p', u === 'placa' ? 'Falta la placa' : 'Falta el peso'); s.p = p; }
      s.u = u; if (u === 'barra' && EJ.ajuste(id).barra) s.b = EJ.ajuste(id).barra;
      if (!r) return falta(id, 'r', 'Faltan las repeticiones'); s.r = Math.round(r);
      if (x.rir != null) s.rir = x.rir; else if (vi && b.modo === 'rampa' && d.rampa) return falta(id, 'rir', 'Falta cuántas te quedaban');   /* de memoria basta la de la última */
    }
    mal = EJ.raro(s); if (mal) return falta(id, { seg: 's1', seg2: 's2' }[mal[0]] || mal[0], mal[1]);
    EJ.guardar(iso, function (g) {
      deMemoria(d, g); var e = g.ej[id] = g.ej[id] || {}, S = e.series = e.series || []; era = S.length > 0 && acabada(b, d, S);
      if (ed < 0 && vi) reanuda(g);
      if (ed >= 0 && S[ed]) { s.t = S[ed].t; s.c = PC.ahora(); if (S[ed].b && s.u === 'barra' && !s.b) s.b = S[ed].b; S[ed] = s; } else { s.t = PC.ahora(); S.push(s); }
      n = S.length;
    });
    ED = {}; delete BOR.e[id]; guardaB(); ultG = Date.now();
    if (ed >= 0) { EJ.aviso('Serie corregida'); revisa(b, d, era); return; }
    var S2 = serie(EJ.leer(iso), id);
    if (acabada(b, d, S2)) { repinta(b, d, 1); if (b.modo === 'rampa') EJ.aviso(b.nombre + ': ' + juicio(d.rampa, s, n).a); marca(id, true, { serie: 1 }); return; }
    repinta(b, d, 1); if (!vi) { encuadra(id); return; }
    var sig = tras(b, d, EJ.leer(iso)), des = descanso(b, d), j = juicio(b.modo === 'rampa' ? d.rampa : null, s, n);
    if (des) descansa(des, b, d); else quitaCrono();
    if (j) EJ.aviso(sig === b ? j.t : b.nombre + ': ' + j.t.charAt(0).toLowerCase() + j.t.slice(1));
    if (sig !== b) H.abrir(sig.id, { fuerza: 1, ir: 1 }); else encuadra(id);
  }
  /* tras guardar: la serie nueva justo debajo de lo que está pegado, con «Guardar» a la vista */
  function encuadra(id) {
    var c = $('#ej-s-' + id), t = c && $('.ej-ser-t', c), g = c && $('[data-guardar]', c), s = c && $('.ej-sig', c); if (!t) return;
    var libre = W.innerHeight - H.cabeza() - 12, fondo = g ? g.getBoundingClientRect().bottom : 0;
    H.ir(!g || !s || fondo - t.getBoundingClientRect().top <= libre ? t : s, { mas: 4 });
  }
  function marca(id, v, op) {
    var iso = H.iso(), d = EJ.dia(iso), B = EJ.bloques(d.st), b = bloque(d, id), es = vivo(iso), g, todo, sig, on, S; op = op || {};
    g = EJ.guardar(iso, function (g) {
      deMemoria(d, g); var e = g.ej[id] = g.ej[id] || {}; on = v == null ? !e.hecho : v;
      if (on) e.hecho = true; else delete e.hecho;
      todo = B.every(function (x) { return hecho(g, x.id); });
      if (on && es) reanuda(g);
      if (es) g.fin = todo ? PC.ahora() : null;
    });
    marcas(d); if (!on) { titula(d); return; }
    PC.vibrar(15); sig = tras(b, d, g);
    if (todo) { if (es) { quitaCrono(); PC.wake.soltar(); } if (H.abierto()) H.abrir(H.abierto()); cierra(d, 'Sesión hecha: ' + B.length + ' de ' + B.length); H.ir($('#ej-fin')); return; }
    if (es && op.serie && !op.sigue) { var s = descanso(b, d); if (s) descansa(s, b, d); else quitaCrono(); } else titula(d);
    var abre = H.abierto() === id; if (abre || op.serie) H.abrir(sig.id, { fuerza: 1, ir: 1 });
    S = serie(g, id); if (abre && sinReserva(b, d, g)) return;   /* al pasar al siguiente ya se le pide la reserva */
    if (!op.serie && !(S.length && acabada(b, d, S))) EJ.aviso(S.length ? 'Cerrado con ' + S.length + (S.length === 1 ? ' serie' : ' series') : 'Marcado sin apuntar nada', { accion: 'Deshacer', alPulsar: function () {
      if (H.iso() === iso) { marca(id, false); H.abrir(id, { fuerza: 1, ir: 1 }); return; }
      EJ.guardar(iso, function (g) { delete (g.ej[id] || {}).hecho; if (vivo(iso, g)) g.fin = null; }); H.semana(); } });
  }
  /* al cerrar: si a alguna prueba le falta la reserva, se pide; si no, el aviso normal */
  function cierra(d, txt) {
    var g = EJ.leer(d.iso), F = EJ.bloques(d.st).filter(function (b) { return sinReserva(b, d, g); }); if (F.length) pide(d, F[0], F.length); else EJ.aviso(txt);
  }
  /* cerrar la sesión con ejercicios sin hacer: el día no siempre da para todos. Si se le olvida y lo toca tarde, vale la hora de lo último que apuntó */
  function termina(d) {
    EJ.guardar(d.iso, function (g) { var u = actividad(g), t = PC.ahora(); g.fin = t - u > 18e5 ? u : t; });
    if (esHoy(d.iso)) { quitaCrono(); PC.wake.soltar(); } H.pintar(); cierra(d, 'Sesión terminada'); H.ir($('#ej-fin'));
  }
  function paso(id, c, q, suma) {
    var iso = H.iso(), b = bloque(EJ.dia(iso), id), x = borr(iso, b), el = $('#ej-i-' + id + '-' + c), v;
    v = num(x[c]);
    if (v === null && !suma) { if (c === 'p') { el.focus(); return false; } v = (EJ.margen(b, EJ.dia(iso))[0] || 1) - q; }
    x[c] = Math.max(0, Math.round(((v || 0) + (suma || q * (c === 'p' ? salto(id) : 1))) * 100) / 100); el.value = coma(x[c]);
    guardaB(); PC.vibrar(8); return true;
  }

  /* ============ descanso: la franja pegada bajo el menú ============ */
  function crono(s, tit, al, quieto, e) { CR = { fin: PC.ahora() + s * 1000, tot: s, tit: tit, al: al, e: e }; sonado = false; set('ej-crono', CR); pintaCrono(quieto); }
  /* el descanso de después de una serie: dice lo que toca de verdad, también si luego corrige, borra o marca algo */
  function descansa(s, b, d) { crono(s, '', '', true, b.id); titula(d); }
  function titula(d) {
    if (!CR || !CR.e || !vivo(d.iso)) return;
    var b = bloque(d, CR.e), g = EJ.leer(d.iso), x = b && tras(b, d, g), n; if (!x) { quitaCrono(); return; }
    n = serie(g, x.id).length + 1; CR.tit = x.id === b.id ? 'Descanso · luego, serie ' + n : 'Luego: ' + x.nombre; CR.al = x.id === b.id ? 'A por la serie ' + n : 'A por ' + x.nombre;
    set('ej-crono', CR); pintaCrono(true);
  }
  function quitaCrono() { if (!CR) return; CR = null; PC.store.del('ej-crono'); pintaCrono(); }
  /* al salir o irse la franja, la página se corre lo mismo para que nada salte bajo el dedo */
  function pintaCrono(quieto) {
    var c = $('#ej-cron'), ban = $('.ej-ban'), pasada = W.scrollY > (W.innerWidth >= 900 ? 8 : ban ? ban.offsetTop + ban.offsetHeight : 80), h; if (!c) return;
    if (!CR) { if (!c.hidden) { h = c.offsetHeight + 6; c.hidden = true; if (pasada) W.scrollBy(0, -h); } return; }
    var r = (CR.fin - PC.ahora()) / 1000, fin = r <= 0;
    if (!$('#ej-cr-t')) c.innerHTML = '<b id="ej-cr-t"></b><small id="ej-cr-s"></small><button type="button" data-cr="mas" id="ej-cr-m"></button><button type="button" data-cr="x" aria-label="Quitar el descanso">✕</button>';
    if (c.hidden) { c.hidden = false; if (pasada && !quieto) W.scrollBy(0, c.offsetHeight + 6); }
    c.classList.toggle('fin', fin); c.style.setProperty('--p', fin ? 0 : Math.min(1, r / CR.tot));
    $('#ej-cr-t').textContent = fin ? 'Ya' : ms(Math.ceil(r)); $('#ej-cr-s').textContent = fin ? CR.al : CR.tit; $('#ej-cr-m').textContent = fin ? 'Vale' : '+30 s';
    if (fin && !sonado) { sonado = true; if (r > -5) avisa(); }
    if (r < -600) quitaCrono();
  }

  /* ============ plancha: 5 s para colocarte y cuenta hacia arriba; se para sola en el tope ============ */
  function plancha(id) {
    if (PL) { paraPlancha(); return; }
    despierta(); quitaCrono(); PL = { f: H.iso(), id: id, t0: PC.ahora() + 5000 }; set('ej-plancha', PL);
    var d = EJ.dia(PL.f); $('#ej-s-' + id).innerHTML = htmlSeries(bloque(d, id), d); pintaPlancha();
  }
  function pintaPlancha() {
    var s = (PC.ahora() - PL.t0) / 1000, d = EJ.dia(PL.f), mx = EJ.margen(bloque(d, PL.id), d)[1], n = $('#ej-pl-t');
    if (s >= 0 && !PL.on) { PL.on = true; PC.audio.pitido(1); }
    if (mx && s >= mx) { avisa(); paraPlancha(mx); return; }
    if (n) n.textContent = s < 0 ? String(Math.ceil(-s)) : ms(Math.floor(s));
  }
  function paraPlancha(s) {
    var id = PL.id, iso = PL.f, d = EJ.dia(iso), b = bloque(d, id), x = borr(iso, b); s = s || Math.round((PC.ahora() - PL.t0) / 1000);
    PL = null; PC.store.del('ej-plancha');
    if (s > 0) { if (b.porLado && x.s1 !== '') x.s2 = s; else x.s1 = s; guardaB(); }
    if (H.iso() !== iso) return;
    if (s > 0 && (!b.porLado || x.s2 !== '')) guardarSerie(id); else repinta(b, d);
  }

  /* ============ carrera: los tramos en la cabecera ============
     ca = {f: texto de la sesión, est, i: tramo, t: cuándo empezó el tramo, pa: cuándo se paró, ac: s de los tramos anteriores, tr: s de trote, sal: tramos saltados, ok} */
  function trote(p) { return !!p.timer && !/^Anda/.test(p.t); }
  function carreraDe(d, g) { return g.ca && g.ca.f === d.sesion ? g.ca : null; }
  /* hoy y los siete días de cada lado, del más cercano al más lejano */
  function cerca() { var h = hoy(), L = [h], i; for (i = 1; i <= 7; i++) L.push(PC.sumarDias(h, -i), PC.sumarDias(h, i)); return L; }
  /* el tramo en que va empezó hoy, o hace menos de dos horas (cruzó la medianoche). Si no, es una que se quedó sin cerrar otro día */
  function fresca(c) { var t = c.pa || c.t; return PC.iso(new Date(t)) === hoy() || PC.ahora() - t < 72e5; }
  /* no se reanuda sola: queda a medias en su fecha. Si solo faltaba tocar «Hecho» en el último paso, el que no lleva tiempo, la carrera está entera y se cierra con sus minutos */
  function cierraVieja(iso, d, c) {
    if (c.est === 'fin' || !cola(d.pasos, c.i)) return;
    c.est = 'fin'; c.ok = !c.sal; c.fin = c.t; c.pa = null; c.resto = 1; if (c.hueco) c.duda = 1; delete c.hueco;
    EJ.guardar(iso, function (g) { g.ca = c; g.fin = c.t; if (!c.duda) suma(g, c); });
  }
  /* la de ese día está en marcha */
  function vaRun(iso) {
    if (RUN && !fresca(RUN.ca)) { var r = RUN; RUN = null; PC.wake.soltar(); cierraVieja(r.iso, r.d, r.ca); }
    return !!RUN && (!iso || RUN.iso === iso);
  }
  function cargaRun() {
    RUN = null;
    cerca().some(function (iso) {
      var d = EJ.dia(iso), g = d && d.pasos.length ? EJ.leer(iso) : null, c = g && carreraDe(d, g); if (!c || c.est === 'fin') return false;
      if (fresca(c)) RUN = { iso: iso, d: d, P: d.pasos, ca: c, v: 0 }; else cierraVieja(iso, d, c); return !!RUN;
    });
  }
  /* cuándo tocó por última vez una sesión de hoy sin acabar, o null. La que ha pasado a hoy cuenta desde que la mueve (0) y se deja al cabo de dos horas sin apuntar nada */
  function activa(iso) {
    var d = EJ.dia(iso), g, otra, t; if (!d || d.k === 'de') return null; if (vaRun(iso)) return RUN.ca.pa || RUN.ca.t;
    g = EJ.leer(iso); otra = iso !== hoy(); if (otra && esHoy(iso, g) && g.ca && g.ca.duda) return g.ca.fin || 0;   /* falta que diga si la hizo entera */
    if (!esHoy(iso, g) || g.fin || EJ.registrada(d) === 'si') return null;
    if (d.k !== 'fu') return otra && EJ.hecha(iso) === 'no' ? 0 : null;
    if (toda(d, g)) return null; if (!g.ini && !g.luego) return otra ? 0 : null;
    t = actividad(g); return otra && g.ini && PC.ahora() - t > 72e5 ? null : t;
  }
  /* la sesión de otro día que está haciendo hoy, si es la última que tocó; si no, null: al abrir la página se entra en ella. Con un día: si es una de esas */
  EJ.enCurso = function (una) {
    var r = null, m = -1; if (una) return una !== hoy() && activa(una) !== null;
    cerca().forEach(function (iso) { var t = activa(iso); if (t !== null && t > m) { m = t; r = iso; } });
    return r === hoy() ? null : r;
  };
  function guardaRun() { EJ.guardar(RUN.iso, function (g) { g.ca = RUN.ca; if (!g.ini) g.ini = PC.ahora(); }); }
  function llevo(c) { return ((c.pa || PC.ahora()) - c.t) / 1000; }
  /* el último paso, si no lleva tiempo (las elevaciones de talón): lo que tarde en tocar «Hecho» no es carrera y no suma */
  function cola(P, i) { return !P[i].timer && i === P.length - 1; }
  function pasa(s) { var c = RUN.ca; if (!cola(RUN.P, c.i)) c.ac += s; if (trote(RUN.P[c.i])) c.tr += s; c.t += s * 1000; c.i++; }
  function empieza(d) {
    if (vaRun() && !vaRun(d.iso)) { var q = RUN.iso; EJ.aviso('Tienes otra carrera en marcha', { accion: 'Verla', alPulsar: function () { PC.ir('hoy/' + q); } }); return; }
    if (d.iso === hoy()) EJ.guardar(d.iso, function (g) { delete g.en; });
    despierta(); RUN = { iso: d.iso, d: d, P: d.pasos, v: PC.ahora(), ca: { f: d.sesion, est: 'va', i: 0, t: PC.ahora(), pa: null, ac: 0, tr: 0, sal: 0 } };
    guardaRun(); PC.vibrar(15); refresca(); H.ir($('#ej-hero')); oye();
  }
  function suma(g, c) { var m = Math.round(c.tr / 60); if (m && g.fue.min == null) g.fue.min = m; }
  /* duda: el reloj ha llegado al final con la página parada (móvil bloqueado o en otra cosa). No sabe si siguió corriendo: lo pregunta y no apunta los minutos */
  function acabaRun(ok, duda) {
    var c = RUN.ca, iso = RUN.iso; delete c.hueco;
    c.est = 'fin'; c.ok = !!ok && !c.sal; c.fin = c.t; c.pa = null; if (duda) c.duda = 1;
    EJ.guardar(iso, function (g) { g.ca = c; g.fin = PC.ahora(); if (!duda) suma(g, c); });
    RUN = null; PC.wake.soltar(); if (!duda) { avisa(); EJ.aviso(ok ? 'Carrera hecha' : 'Carrera terminada'); }
    if (H.iso() === iso) { H.pintar(); H.ir($('#ej-hero')); } else H.semana();
  }
  function ticRun() {
    var c = RUN.ca, P = RUN.P, i0 = c.i, ah = PC.ahora(), hueco = ah - RUN.v > 12e4; RUN.v = ah;
    if (c.pa == null) while (P[c.i] && P[c.i].timer && llevo(c) >= P[c.i].timer) pasa(P[c.i].timer);
    if (!P[c.i]) { acabaRun(true, hueco); return; }
    if (hueco && c.i !== i0 && cola(P, c.i)) c.hueco = 1;   /* ha llegado al último paso, sin reloj, con la página parada: se pregunta al cerrarla */
    if (c.i !== i0) { guardaRun(); avisa(); refresca(); } else pintaRun();
  }
  /* «Terminar» a mitad se puede deshacer: guarda por dónde iba (c.vuelve) y durante dos horas ofrece seguir en ese segundo. Lo que pase entre medias no cuenta, como en una pausa */
  function puedeSeguir(iso, g) { var c = g.ca; return !!(c && c.est === 'fin' && c.vuelve && !c.corta && esHoy(iso, g) && PC.ahora() - g.fin < 72e5); }
  function sigueRun(d) {
    var g = EJ.leer(d.iso), v = puedeSeguir(d.iso, g) && g.ca.vuelve; if (!v || !d.pasos[v.i]) return;
    if (vaRun()) { var q = RUN.iso; EJ.aviso('Tienes otra carrera en marcha', { accion: 'Verla', alPulsar: function () { PC.ir('hoy/' + q); } }); return; }
    despierta(); RUN = { iso: d.iso, d: d, P: d.pasos, v: PC.ahora(), ca: { f: d.sesion, est: 'va', i: v.i, t: PC.ahora() - v.l * 1000, pa: null, ac: v.ac, tr: v.tr, sal: v.sal } };
    /* los minutos que apuntó sola al terminar se quitan: se vuelven a sumar al acabar. Los que haya escrito él se quedan */
    EJ.guardar(d.iso, function (x) { if (v.min && x.fue.min === v.min) delete x.fue.min; x.fin = null; x.ca = RUN.ca; });
    PC.vibrar(15); H.pintar(); refresca(); H.ir($('#ej-hero')); oye();
  }
  function run(q) {
    if (!vaRun(H.iso())) return; var c = RUN.ca; despierta();
    if (q === 'pausa') { if (c.pa == null) c.pa = PC.ahora(); else { c.t += PC.ahora() - c.pa; c.pa = null; } }
    else if (q === 'sigue' || q === 'salta') {
      if (q === 'salta' && trote(RUN.P[c.i])) c.sal++;
      pasa(llevo(c)); if (!RUN.P[c.i]) { acabaRun(true, c.hueco); return; }
    } else if (q === 'fin') {
      var v = { i: c.i, l: llevo(c), ac: c.ac, tr: c.tr, sal: c.sal };
      pasa(v.l); if (RUN.P[c.i]) { v.min = EJ.leer(RUN.iso).fue.min == null ? Math.round(c.tr / 60) : 0; c.vuelve = v; }
      acabaRun(!RUN.P[c.i], c.hueco); return;
    }
    guardaRun(); refresca();
  }
  function trozos(p) { return String((p && p.d) || '').split(' · '); }
  function esTecho(x) { return /^techo \d/.test(x); }
  /* manda el del tramo («techo 140» en los 10 primeros minutos); si no lo dice, el del día */
  function pulso(d, p) {
    var m = p && /(pulso \d+-\d+|por debajo de \d+)/i.exec(p.d || ''), n = d.numeros.filter(function (x) { return esTecho(x.v); })[0], t = /^techo (\d+)(?:; | )?(.*)$/.exec(trozos(p).filter(esTecho)[0] || '');
    return m ? '<b>' + esc(mayus(m[1].toLowerCase())) + '</b>' : t ? '<b>Techo ' + t[1] + '</b>' + (t[2] ? ' <i>' + esc(t[2]) + '</i>' : '') : d.techo ? '<b>Techo ' + d.techo + '</b>' + (n ? ' <i>' + esc(n.l) + '</i>' : '') : '';
  }
  /* las dos reglas que se usan corriendo, si el objetivo del día las trae */
  function limites(d) {
    var a = /Si el pulso pasa del techo 1 min, andas hasta bajar a (\d+)/.exec(d.objetivo), v = /no más rápido de (\d:\d\d) \/km y poder hablar con frases enteras/.exec(d.objetivo);
    return [a && 'Si lo pasas 1 min, anda hasta bajar a ' + a[1] + '.', v && 'No más rápido de ' + v[1] + ' /km, hablando con frases enteras.'].filter(Boolean).join(' ');
  }
  function total(P) { return P.reduce(function (a, p) { return a + (p.timer || 0); }, 0); }
  function htmlRun(d, c) {
    var p = d.pasos[c.i], s = d.pasos[c.i + 1], t = trozos(p).filter(function (z) { return !esTecho(z); }).join(' · '), x = trote(p) ? pulso(d, p) : '', y = /Techo/.test(x) ? limites(d) : '';   /* andando y en rectas, 200 y elevaciones no manda el pulso */
    return '<div class="ej-hrun' + (c.pa != null ? ' pa' : '') + '"><p><b>' + esc(p.t) + '</b></p>' + (t ? '<p class="s">' + esc(t) + '</p>' : '') + '<b id="ej-run-t" role="timer"></b>' +
      (x ? '<p class="ej-techo">❤️ <span>' + x + '</span></p>' : '') + (y ? '<p class="s">' + esc(y) + '</p>' : '') + '<p class="s">' + (c.pa != null ? 'En pausa' : s ? 'Luego: ' + esc(s.t.charAt(0).toLowerCase() + s.t.slice(1)) : 'Es el último') + '</p>' + (c.i ? '' : '<p class="s">Deja la pantalla encendida: con el móvil bloqueado puede no pitar.</p>') + '</div>' +
      '<p class="ej-hdato" id="ej-run-d"></p><div class="ej-bar"><i id="ej-run-b"></i></div>' +
      (p.timer || c.pa != null ? '<button type="button" class="ej-emp" data-run="pausa">' + (c.pa != null ? '▶ Seguir' : '⏸ Pausa') + '</button>' : '<button type="button" class="ej-emp" data-run="sigue">✔ Hecho' + (s ? ', siguiente' : '') + '</button>') +
      '<div class="ej-hrb">' + (p.timer ? '<button type="button" class="ej-hsec" data-run="salta">Saltar tramo</button>' : c.pa != null ? '' : '<button type="button" class="ej-hsec" data-run="pausa">Pausa</button>') + '<button type="button" class="ej-hsec" data-run="fin">Terminar</button></div>';
  }
  function pintaRun() {
    var n = $('#ej-run-t'), c = RUN.ca, p = RUN.P[c.i], l = llevo(c), T = total(RUN.P), h; if (!n || H.iso() !== RUN.iso) return;
    n.textContent = ms(p.timer ? Math.ceil(p.timer - l) : Math.floor(l)); h = c.ac + (cola(RUN.P, c.i) ? 0 : l);
    $('#ej-run-d').textContent = 'Paso ' + (c.i + 1) + ' de ' + RUN.P.length + ' · llevas ' + ms(Math.floor(h)) + (RUN.P.every(function (p) { return p.timer; }) ? ' de ' + ms(T) : ''); $('#ej-run-b').style.width = Math.min(100, h / T * 100) + '%';
  }
  /* cabecera y lista de tramos */
  function refresca() { if (RUN && H.iso() !== RUN.iso) return; H.cabecera(); lista(EJ.dia(H.iso())); if (RUN) pintaRun(); }
  function lista(d) {
    var c = carreraDe(d, EJ.leer(d.iso)), t; if (vaRun(d.iso)) c = RUN.ca;
    t = c && (c.est === 'fin' && c.i < d.pasos.length ? c.i - 1 : c.i);   /* «Terminar» a mitad de un tramo: ese no está hecho */
    $$('#ej-bl li').forEach(function (l) {
      var i = +l.dataset.i, n = +l.dataset.n, z = i + +l.dataset.l, va = c && c.est !== 'fin' && c.i >= i && c.i < z, h = c && !c.mano && !c.duda && !c.corto && (c.resto ? c.i >= z : t >= z || (c.est === 'fin' && c.ok));
      l.classList.toggle('act', !!va); l.classList.toggle('on', !!h);
      $('.va', l).textContent = va && n > 1 ? 'vas por el ' + (Math.floor((c.i - i) / 2) + 1) + '.º de ' + n : h ? '✔ hecho' : '';
    });
  }

  /* el día trae una versión con menos: por las piernas, o porque lo rápido aún no había entrado. [botón, en pantalla, en la copia, para quitarlo] */
  function menos(d) {
    var m = /\b(bloques|200|rectas)\b/.exec(d.cond || ''), x = m && { bloques: 'bloques', 200: 'los 200', rectas: 'rectas' }[m[1]];
    if (/agujetas|cargadas/.test(d.cond)) return ['Era la versión corta, por las piernas', 'en la versión corta', 'Versión corta por las piernas: agujetas o cargadas', 'No era la versión corta'];
    return x ? ['Sin ' + x + ': aún no tocaban', 'sin ' + x, 'Sin ' + x + ': aún no tocaban', 'Sí tocaban'] : null;
  }

  /* ============ la cabecera del día ============ */
  function bloqueo(d, g) {
    var a = antesDe(d.iso, g), r = d.k !== 'fu';
    if (a.sintomas === 'debajo') return 'Hoy no se entrena: síntomas por debajo del cuello.';
    if (r && a.talon === 'dolor') return 'Hoy no se corre: dolor de talón al levantarte.';
    if (r && ['andar', 'elevaciones', 'saltitos'].some(function (k) { return a[k] === 'duele'; })) return 'Hoy no se corre: ha fallado una comprobación de las piernas.';
    return '';
  }
  /* no se le ofrece empezar otra vez una que ya consta */
  var CONSTA = '<p class="ej-hdato">✔ Hecha: ya está en tu historial.</p>';
  EJ.gancho('botonesDia', function (d) {
    if (d.k === 'de') return ''; vaRun();
    var g = EJ.leer(d.iso), es = esHoy(d.iso, g), no = es ? bloqueo(d, g) : '', h = '', n, B, sig, t, c, hay, va = vaRun(d.iso);
    var techo = d.k !== 'fu' && pulso(d), cond = d.cond ? '<p class="ej-cond"><span aria-hidden="true">⚠️</span><span>' + esc(d.cond) + '</span></p>' : '';
    techo = (techo ? '<p class="ej-techo">❤️ <span>' + techo + '</span></p>' : '') + cond;
    /* un festivo o un viaje cambian el día: la que falta de la última semana, o la de los dos días siguientes, se puede hacer hoy */
    c = va ? RUN.ca : d.k === 'fu' ? null : carreraDe(d, g);
    var dias = Math.round((PC.fecha(d.iso) - PC.fecha(hoy())) / 864e5), nada = EJ.hecha(d.iso) === 'no' || (d.k !== 'fu' && g.ca && g.ca.est !== 'fin' && !g.fue.min);   /* una carrera que se quedó a medias se puede hacer hoy, desde el principio */
    var mueve = !es && dias >= -7 && dias <= 2 && nada && (d.k === 'fu' || d.pasos.length) ? '<button type="button" class="ej-hsec" data-mueve>▶ Hacerla hoy</button>' : '';
    var deja = es && d.iso !== hoy() ? '<button type="button" class="ej-hsec" data-nomueve>No la hago hoy</button>' : '';
    if (futuro(d.iso)) return techo + mueve;
    var copia = '<button type="button" class="ej-emp lg" data-copia>📋 Copiar para el entrenador</button>', aviso = no ? '<p class="ej-no">✋ ' + no + '</p><button type="button" class="ej-hsec" data-antes>Cambiar lo anotado</button>' : '';
    if (d.k === 'fu') {
      B = EJ.bloques(d.st); n = B.filter(function (b) { return hecho(g, b.id); }).length; sig = falta1(d, g); hay = algo(d, g);
      t = !es || !g.ini || g.luego ? '' : g.fin ? (dura(g) ? ' · has tardado ' + dura(g) + ' min' : '') : PC.ahora() - actividad(g) < 36e5 ? ' · llevas ' + Math.max(1, Math.round((PC.ahora() - g.ini) / 60000)) + ' min' : '';
      if (n || g.ini) h = '<p class="ej-hdato">' + (!sig ? '✔ Sesión hecha' : (g.fin ? 'Terminada: ' : '') + n + ' de ' + B.length + ' hechos') + t + '</p><div class="ej-bar"><i style="width:' + Math.round(n / B.length * 100) + '%"></i></div>';
      if (!sig) return h + copia;
      var apunta = '✏️ Apuntar: ' + sig.n + ' · ' + esc(sig.nombre), fin = '<button type="button" class="ej-hsec" data-termina>■ Terminar aquí</button>', ahora = consta(d) ? '' : '<button type="button" class="ej-hsec" data-ahora>▶ La hago ahora</button>';
      if (contada(d, g)) return CONSTA + '<button type="button" class="ej-hsec" data-luego>' + (g.luego ? apunta : '✏️ Apuntar los pesos en el móvil') + '</button>';
      /* de un día pasado: la hizo y no la apuntó, o no la hizo y la hace hoy. Son dos botones, para que la fecha salga bien */
      if (!es) return h + (hay ? '' : cond) + (g.fin && hay ? copia : dias > 0 || (hay && !g.luego) ? '' : '<button type="button" class="ej-emp lg" data-luego>' + (g.luego ? apunta : '✏️ Apuntar la de ese día') + '</button>' + (hay ? fin : '')) + mueve;
      if (g.luego && !g.fin) return h + (hay ? '' : '<p class="ej-hdato">Solo apuntar: sin descansos ni duración.</p>') + '<button type="button" class="ej-emp lg" data-emp>' + apunta + '</button>' + (hay ? '<div class="ej-hrb">' + fin + ahora + '</div>' : ahora);
      if (g.fin && !no) return h + copia + '<button type="button" class="ej-hsec" data-emp>▶ Seguir con lo que falta</button>';
      t = n || g.ini ? '▶ Seguir: ' + sig.n + ' · ' + esc(sig.nombre) : '▶ Empezar';
      var emp = '<button type="button" class="ej-emp' + (t.length > 24 ? ' lg' : '') + '" data-emp>' + t + '</button>', ya = '<button type="button" class="ej-hsec" data-luego>✔ Ya la he hecho</button>';
      return h + (hay || g.ini ? '' : cond) + (aviso ? aviso + deja : hay ? emp + fin : (g.ini ? emp + ya : '<div class="ej-dos">' + emp + ya + '</div>') + deja);
    }
    if (c && c.est === 'fin' && c.duda) return '<p class="ej-hdato">El reloj ha llegado al final con la página parada. ¿La hiciste entera?</p><button type="button" class="ej-emp" data-duda="si">✔ Sí, entera</button><button type="button" class="ej-hsec" data-duda="no">No, la corté</button>';
    if (c && c.est === 'fin') { var me = menos(d); return '<p class="ej-hdato">' + (c.corta ? '✔ Hecha, ' + (me ? me[1] : 'en la versión corta') : c.resto && c.ok ? '✔ Hecha: ' + ms(Math.round(c.ac)) + '. Sin marcar el último paso' : c.mano ? '✔ Hecha' : c.corto ? 'La cortaste' + (g.fue.min ? ': ' + coma(g.fue.min) + ' min de trote' : '. Apunta abajo los minutos de trote') : c.ok ? '✔ Hecha entera: ' + ms(Math.round(c.ac)) : 'Terminada a los ' + ms(Math.round(c.ac)) + ' de ' + ms(total(d.pasos))) + '</p>' + copia +
      ((!c.ok || c.mano) && me ? '<button type="button" class="ej-hsec" data-corta>' + (c.corta ? me[3] : me[0]) + '</button>' : '') + (puedeSeguir(d.iso, g) ? '<button type="button" class="ej-hsec" data-vuelve>▶ Seguir por donde ibas</button>' : '') + '<button type="button" class="ej-hsec" data-rehaz>↺ Borrar y repetir</button>'; }
    if (va) return htmlRun(d, c);
    if ((!c || c.est !== 'fin') && !g.fue.min && consta(d)) return CONSTA + '<button type="button" class="ej-hsec" data-ya>✏️ Apuntar cómo fue</button>';
    if (aviso) return aviso + deja;
    if (g.fue.min) return '<p class="ej-hdato">✔ Hecha</p>' + copia;
    if (!es) return techo + (c ? '<p class="ej-hdato">Se quedó a medias.</p>' : '') + '<button type="button" class="ej-emp" data-ya>✔ Marcar hecha</button>' + mueve;
    return techo + (c ? '<p class="ej-hdato">Se quedó a medias.</p>' : '') + (d.pasos.length ? '<div class="ej-dos"><button type="button" class="ej-emp" data-emp>▶ Empezar</button><button type="button" class="ej-hsec" data-ya>✔ Ya la he hecho</button></div>' :
      '<button type="button" class="ej-emp" data-ya>✔ Marcar hecha</button>') + deja;
  });

  /* ============ «Antes de empezar» y «Cómo fue» ============ */
  var NADA = [['nada', 'Nada'], ['dolor', 'Dolor']], CIN = [['nada', 'Nada'], ['noto', 'Lo noto'], ['molesta', 'Me molesta']], BIEN = [['bien', 'Bien'], ['duele', 'Duele']];
  function ops(gr, k, lab, v, L) {
    return '<div class="ej-campo an" role="group" aria-label="' + lab + '"><span>' + lab + '</span><div class="ej-chips">' + L.map(function (o) { return '<button type="button" data-op="' + gr + '.' + k + '" data-v="' + o[0] + '" aria-pressed="' + (v === o[0]) + '">' + o[1] + '</button>'; }).join('') + '</div></div>';
  }
  function campo(k, lab, v, an) { return '<label class="ej-campo' + (an ? ' an' : '') + '">' + lab + '<input type="text" autocomplete="off" data-ca="' + k + '" value="' + esc(v == null ? '' : typeof v === 'number' ? coma(v) : v) + '"' + (an ? '' : ' inputmode="numeric" data-n') + '></label>'; }
  /* dos casillas para una sola medida: horas y minutos de sueño; minutos y segundos de ritmo */
  function dos(k, lab, v, a, b) {
    var x = v == null || v === '' ? ['', ''] : k === 'antes.sueno' ? [Math.floor(v / 60), v % 60] : String(v).split(':'), c = function (i, u) { return '<input type="text" inputmode="numeric" maxlength="2" autocomplete="off" data-dos="' + k + '" value="' + x[i] + '" aria-label="' + lab + ', ' + u + '"><i aria-hidden="true">' + u + '</i>'; };
    return '<div class="ej-campo an"><span>' + lab + '</span><div class="ej-dos">' + c(0, a) + c(1, b) + '</div></div>';
  }
  /* lo que dice la regla «paradas» cuando marca justo eso: sale debajo de la pregunta y solo entonces */
  function si(ruta, v, val, txt) { return '<p class="an ej-si" data-si="' + ruta + ':' + val + '"' + (v === val ? '' : ' hidden') + '>' + txt + '</p>'; }
  function subAntes(d, g) {
    var a = antesDe(d.iso, g), t = [], no = bloqueo(d, g), P = d.k === 'fu' ? ['sintomas'] : ['sintomas', 'talon', 'cintillo', 'andar', 'elevaciones', 'saltitos'], f = P.filter(function (k) { return !a[k]; }).length;
    if (no) return '✋ ' + (d.k === 'fu' || a.sintomas === 'debajo' ? 'no se entrena' : 'no se corre');
    if (a.sueno) t.push(PC.fmt.sueno(a.sueno) + ' de sueño');
    if (a.sintomas === 'encima') t.push('síntomas'); if (a.cintillo === 'noto' || a.cintillo === 'molesta') t.push('cintillo');
    if (!f && !t.length) t.push('✔ todo bien'); else if (f && f < P.length) t.push('faltan ' + f);
    return t.join(' · ') || (d.k === 'fu' ? 'Sueño y síntomas' : '3 comprobaciones, sueño y síntomas');
  }
  EJ.gancho('antesLista', function (d) {
    if (d.k === 'de' || futuro(d.iso)) return '';
    var g = EJ.leer(d.iso), a = antesDe(d.iso, g), h = boton('data-bien', '✔ Todo bien', 'an') + '<div class="ej-campos">' + dos('antes.sueno', 'Sueño', a.sueno, 'h', 'min') + ops('antes', 'sintomas', 'Síntomas', a.sintomas, [['ninguno', 'Ninguno'], ['encima', 'Por encima del cuello'], ['debajo', 'Por debajo']]) + '<p class="an">Por debajo: pecho cargado, tos, fiebre o dolor muscular de estar malo (las agujetas no cuentan). Ese día no se entrena.</p>';
    if (d.k !== 'fu') h += ops('antes', 'talon', 'Talón, en los primeros pasos de la mañana', a.talon, NADA) + si('antes.talon', a.talon, 'dolor', 'Hoy no se corre. Si te pasa dos mañanas en una semana, dímelo: la tirada vuelve a la de dos semanas antes.') +
      ops('antes', 'cintillo', 'Cintillo', a.cintillo, CIN) + si('antes.cintillo', a.cintillo, 'noto', 'Puedes salir. Si te molesta corriendo, la sesión se acaba ahí.') + si('antes.cintillo', a.cintillo, 'molesta', 'Si te molesta corriendo, la sesión se acaba ahí.') + ops('antes', 'andar', '1. Andar', a.andar, BIEN) + ops('antes', 'elevaciones', '2. 10 elevaciones de talón con cada pierna', a.elevaciones, BIEN) +
      ops('antes', 'saltitos', '3. 10 saltitos con los dos pies', a.saltitos, BIEN) + '<p class="an">Si falla una de las tres, no se corre.</p>';
    var q = diaDe(d.iso, g);   /* la que hizo otro día enseña lo de ese día: se dice cuál, para que no lo cambie creyendo que es lo de hoy */
    return H.plegable('antes', 'Antes de empezar' + (q !== d.iso && q !== hoy() ? ', el ' + PC.fmt.dia(q, 'dm') : ''), h + '</div>', { sub: subAntes(d, g) });
  });
  /* lo que escribió ese día en la página anterior, a la vista: que no parezca perdido */
  EJ.gancho('antesLista', function (d) {
    var t = EJ.viejo(d.iso); return t ? '<div class="ej-viejo"><b>Lo que escribiste ese día en la página anterior</b><p>' + esc(t) + '</p>' + boton('data-copia', '📋 Copiar para el entrenador', 'an') + '</div>' : '';
  });
  EJ.gancho('finLista', function (d) {
    if (d.k === 'de' || futuro(d.iso)) return '';
    var g = EJ.leer(d.iso), f = g.fue, h = '<div class="ej-lcab"><h2>Cómo fue</h2></div><div class="ej-campos">';
    if (d.k === 'fu') h += ops('fue', 'molestias', 'Molestias', f.molestias, [['no', 'No'], ['si', 'Sí']]) + '<div class="an" id="ej-donde"' + (f.molestias === 'si' ? '' : ' hidden') + '>' + campo('fue.donde', 'Dónde y cuánto', f.donde, 1) + '</div>';
    else h += campo('fue.min', 'Minutos de trote', f.min) + campo('fue.sobre', 'Minutos sobre el techo', f.sobre) + campo('fue.fcm', 'Pulso medio', f.fcm) + campo('fue.fcx', 'Pulso máximo', f.fcx) + dos('fue.ritmo', 'Ritmo medio por kilómetro', f.ritmo, 'min', 's') +
      ops('fue', 'con', 'Pulso medido con', f.con, [['banda', 'Banda'], ['muneca', 'Muñeca']]) + ops('fue', 'cintillo', 'Cintillo', f.cintillo, CIN) + si('fue.cintillo', f.cintillo, 'molesta', 'La próxima carrera es la de la semana pasada. Sin rectas, 200 ni bloques hasta dos carreras limpias.') + ops('fue', 'talon', 'Talón', f.talon, NADA);
    return h + '<label class="ej-campo an">Nota<textarea rows="3" data-ca="fue.nota"' + (d.forma === 'test' ? ' placeholder="Metros de los 10 primeros y de los 10 últimos, hora y viento"' : '') + '>' + esc(f.nota || '') + '</textarea></label></div>' +
      boton('data-copia', '📋 Copiar para el entrenador', 'pri an') + '<p class="ej-pq">Sale en dos bloques: lo público y lo privado. Se guarda solo, en este móvil.</p>';
  });
  function pon(ruta, v) {
    var p = ruta.split('.'), iso = H.iso();
    EJ.guardar(p[0] === 'antes' ? diaDe(iso) : iso, function (g) { if (v === '' || v == null) delete g[p[0]][p[1]]; else g[p[0]][p[1]] = v; });
    if (p[0] === 'antes') { var d = EJ.dia(iso), s = $('#ej-ps-antes'); if (s) s.textContent = subAntes(d, EJ.leer(iso)); if (!vaRun(iso)) H.cabecera(); }
    if (ruta === 'fue.molestias') $('#ej-donde').hidden = v !== 'si';
    $$('[data-si^="' + ruta + ':"]').forEach(function (e) { e.hidden = e.dataset.si !== ruta + ':' + v; });
    if (ruta === 'fue.min') { if (!vaRun(iso)) H.cabecera(); H.semana(); }
  }

  /* ============ la copia para el entrenador ============
     PÚBLICO: solo fecha, sesión, si se hizo y, en carrera, minutos, ritmo y pulso. De un test de base, ni el ritmo ni el pulso. Todo lo demás es PRIVADO */
  function texto(iso) {
    var d = EJ.dia(iso), g = EJ.leer(iso), a = EJ.leer(g.en || iso).antes, f = g.fue, e = EJ.hecha(iso), t = [], u = [], v = [], o = { nada: 'nada', noto: 'lo noto', molesta: 'me molesta', dolor: 'dolor', bien: 'bien', duele: 'duele', ninguno: 'ninguno', encima: 'por encima del cuello', debajo: 'por debajo del cuello' };
    var w = EJ.viejo(iso), solo = w && e === 'no', c = g.ca, otro = g.en && g.en !== iso ? 'el ' + PC.fmt.dia(g.en, 'larga') : '', p = ['PÚBLICO', PC.fmt.dia(iso, 'larga') + ' (' + iso + ') · ' + d.sesion, e === 'si' ? 'Hecha' + (c && c.duda ? ', sin confirmar si entera' : '') + ' ' + otro + '.' : e === 'medias' ? 'Hecha a medias ' + otro + '.' : solo ? 'Apuntada en la página anterior.' : 'Sin hacer.'], q = ['PRIVADO: solo a la carpeta privada'];
    if (a.sueno) t.push('sueño ' + PC.fmt.sueno(a.sueno)); if (a.sintomas) t.push('síntomas: ' + o[a.sintomas]); if (a.talon) t.push('talón al levantarme: ' + o[a.talon]); if (a.cintillo) t.push('cintillo: ' + o[a.cintillo]);
    [['andar', 'andar'], ['elevaciones', 'elevaciones de talón'], ['saltitos', 'saltitos']].forEach(function (k) { if (a[k[0]]) t.push(k[1] + ': ' + o[a[k[0]]]); });
    if (t.length) q.push('Antes: ' + t.join(' · '));
    if (w) q.push('Escrito en la página anterior: ' + w);
    if (d.k === 'fu') {
      if (!solo) EJ.bloques(d.st).forEach(function (b) {
        var S = serie(g, b.id), aj = EJ.ajuste(b.id), x = [];
        if (aj.asiento) x.push(asiento(aj)); if (S.length && S[S.length - 1].b) x.push('barra: ' + S[S.length - 1].b);
        q.push(b.n + '. ' + b.nombre + (S.length && x.length ? ' (' + x.join(', ') + ')' : '') + ': ' + (S.length ? S.map(function (s) { return largo(b, s); }).join(' | ') + (sinReserva(b, d, g) ? ' | falta la reserva de la última' : hecho(g, b.id) ? '' : ' | sin acabar') : hecho(g, b.id) ? 'hecho, sin apuntar' : 'sin hacer'));
      });
      if (dura(g)) q.push('Duración: ' + dura(g) + ' min'); if (g.luego) q.push('Apuntada después, de memoria');
    } else {
      if (f.min) u.push(coma(f.min) + ' min de trote');
      if (f.ritmo) v.push('ritmo ' + f.ritmo + ' /km');
      if (f.fcm) v.push('pulso medio ' + f.fcm); if (f.fcx) v.push('pulso máximo ' + f.fcx); if (f.con && (f.fcm || f.fcx)) v.push(f.con === 'banda' ? 'con banda' : 'en la muñeca');
      if (d.forma === 'test') { if (v.length) q.push('Test: ' + v.join(' · ')); } else u = u.concat(v);
      if (u.length) p.push(mayus(u.join(' · ')) + '.');
      t = []; if (f.sobre != null) t.push('minutos por encima del techo: ' + coma(f.sobre)); if (f.cintillo) t.push('cintillo: ' + o[f.cintillo]); if (f.talon) t.push('talón: ' + o[f.talon]);
      if (t.length) q.push('Después: ' + t.join(' · '));
      if (c && c.corta) q.push((menos(d) || [])[2] || 'Versión corta');
      if (c && c.resto) q.push('Último paso, sin marcar: ' + d.pasos[d.pasos.length - 1].t);
      if (c && c.est === 'fin' && !c.mano && !c.corto) q.push('Reloj de la página' + (c.duda ? ' (llegó al final con la página parada)' : '') + ': ' + ms(Math.round(g.ca.ac)) + ' en total, ' + ms(Math.round(g.ca.tr)) + ' de trote' + (g.ca.sal ? ', ' + g.ca.sal + ' tramos saltados' : ''));
    }
    if (f.molestias) q.push('Molestias: ' + (f.molestias === 'si' ? 'sí' + (f.donde ? ', ' + f.donde : '') : 'no')); if (f.nota) q.push('Nota: ' + f.nota);
    if (q.length === 1) q.push('Nada apuntado.');
    return p.join('\n').replace(/ +\./g, '.') + '\n\n' + q.join('\n');
  }
  EJ.texto = texto;
  function copia() {
    var t = texto(H.iso());
    PC.copiar(t).then(function (ok) { if (!ok) PC.sheet.abrir('Copia este texto', '<textarea class="ej-copia" readonly rows="14">' + esc(t) + '</textarea>'); });
  }

  /* ============ Hoy se acaba de pintar ============ */
  EJ.gancho('resumenBloque', resumen); EJ.gancho('panelBloque', panel);
  /* en la ficha de Técnica, lo último apuntado con esa máquina */
  EJ.gancho('fichaTecnica', function (o) {
    var u = EJ.ultima(o.id); return u ? '<p class="ej-tult"><b>La última vez, el ' + PC.fmt.dia(u.h, 'dm') + ':</b> ' + esc(u.series.map(function (s) { return largo(o.bloque || {}, s); }).join(' | ')) + '</p>' : '';
  });
  EJ.gancho('pintado', function (d) {
    ED = {};
    if (d.k === 'fu') {
      var g = EJ.leer(d.iso), sig = EJ.bloques(d.st).filter(function (b) { return !hecho(g, b.id); })[0]; marcas(d);
      if (PL && PL.f === d.iso) H.abrir(PL.id, { fuerza: 1 }); else if (esHoy(d.iso, g) && (g.luego || (g.ini && !bloqueo(d, g))) && !g.fin && sig) H.abrir(sig.id, { fuerza: 1 });
    } else { lista(d); if (RUN) pintaRun(); }
  });

  EJ.gancho('abreBloque', function (id, iso) {
    var a = ANT, d, b; ANT = id ? { f: iso, id: id } : null; if (!a || a.f !== iso || a.id === id) return;
    d = EJ.dia(iso); b = d && d.st && bloque(d, a.id); if (b && sinReserva(b, d, EJ.leer(iso))) pide(d, b, 1);
  });

  /* ============ toques ============ */
  var rep = null, repHubo = false;   /* mantener pulsado − o + repite */
  function suelta() { clearTimeout(rep); rep = null; }
  DOC.addEventListener('pointerdown', function (ev) {
    var t = ev.target.closest('#ej-v-hoy [data-st]'); suelta(); repHubo = false; if (!t || ev.button > 0) return;
    rep = setTimeout(function f() { repHubo = true; if (paso(t.dataset.e, t.dataset.c, +t.dataset.st) === false) { rep = null; return; } rep = setTimeout(f, 110); }, 450);
  });
  ['pointerup', 'pointercancel', 'scroll'].forEach(function (n) { W.addEventListener(n, suelta, true); });
  W.addEventListener('contextmenu', function (ev) { if (ev.target.closest && ev.target.closest('#ej-v-hoy [data-st]')) ev.preventDefault(); }, true);
  $('#ej-pega').addEventListener('click', function (ev) {
    var b = ev.target.closest('[data-cr]'); if (!b || !CR) return;
    if (b.dataset.cr === 'x' || CR.fin <= PC.ahora()) quitaCrono(); else { CR.fin += 30000; CR.tot += 30; set('ej-crono', CR); pintaCrono(); }
  });
  $('#ej-v-hoy').addEventListener('click', function (ev) {
    if (PL && ev.target.closest('#ej-pl')) { paraPlancha(); return; }          /* con la plancha en marcha, toda la tarjeta para */
    var t = ev.target.closest('button'), D = t && t.dataset, iso = H.iso(), d, b, g, x; if (!t) return;
    d = EJ.dia(iso); b = D.e && d.st ? bloque(d, D.e) : null;
    /* el segundo de un doble toque no pulsa lo que el primero acaba de poner en su sitio */
    if (('rehaz' in D || 'corta' in D || 'vuelve' in D || D.duda) && Date.now() - ultC < 600) return; if (t.closest('#ej-h-acc')) ultC = Date.now();
    if ('emp' in D) {
      if (d.k !== 'fu') { empieza(d); return; }
      g = EJ.leer(iso); x = !g.luego; var fue = g.en; if (x) { despierta(); g = EJ.guardar(iso, reanuda); if (fue && !g.en) H.pintar(); } b = falta1(d, g);
      marcas(d); H.abrir(b.id, { fuerza: 1, ir: 1 }); if (x) oye();
    } else if ('luego' in D || 'ahora' in D) {
      /* «La hago ahora» empieza en el momento si ya había apuntado algo o si lo toca dentro de un ejercicio; desde la cabecera, sin nada apuntado, vuelve a la elección del principio */
      x = 'luego' in D; var ab = !x && H.abierto(), ya = !x && (algo(d, EJ.leer(iso)) || !t.closest('#ej-h-acc')); if (esHoy(iso)) quitaCrono(); if (ya) despierta();
      g = EJ.guardar(iso, function (g) { g.ini = g.fin = null; if (x) g.luego = 1; else delete g.luego; if (ya) reanuda(g); }); H.pintar();
      if (x || ya) H.abrir(ab || falta1(d, g).id, { fuerza: 1, ir: 1 }); else H.ir($('#ej-hero')); if (ya) oye();
    } else if ('mueve' in D || 'nomueve' in D) { EJ.guardar(iso, function (g) { if ('mueve' in D) g.en = hoy(); else delete g.en; delete g.luego; g.ini = g.fin = null; if (g.ca && g.ca.est !== 'fin') g.ca = null; }); H.pintar(); H.ir($('#ej-hero')); }
    else if (D.duda) {
      EJ.guardar(iso, function (g) { delete g.ca.duda; if (D.duda === 'si') suma(g, g.ca); else { g.ca.ok = false; g.ca.corto = 1; } }); H.pintar();
      if (D.duda === 'no') { H.ir($('#ej-fin')); EJ.aviso('Apunta los minutos de trote que hiciste'); } else H.ir($('#ej-hero'));
    } else if ('corta' in D) { EJ.guardar(iso, function (g) { if (g.ca.corta) delete g.ca.corta; else g.ca.corta = 1; }); H.cabecera(); H.semana(); }
    else if ('termina' in D) termina(d);
    else if (D.chk) marca(D.chk);
    else if (D.st) { if (repHubo) repHubo = false; else paso(D.e, D.c, +D.st); }
    else if (D.suma) paso(D.e, D.c, 1, +D.suma);
    else if (D.rir) { borr(iso, b).rir = EJ.tocaReserva(t, +D.rir); guardaB(); }
    else if (D.guardar) { if (Date.now() - ultG > 600) guardarSerie(D.guardar); }   /* un doble toque no guarda dos series iguales */
    else if (D.ed) {
      if (ED.id === D.e && ED.n === +D.ed) ED = {}; else corrige(b, d, +D.ed);
      if (ED.id !== D.e) delete BOR.e[D.e]; repinta(b, d);
    } else if (D.cancela) { ED = {}; delete BOR.e[D.cancela]; repinta(bloque(d, D.cancela), d); }
    else if (D.borrar) {
      var n = ED.n, id = D.borrar, era, aca; b = bloque(d, id); ED = {}; delete BOR.e[id]; guardaB();
      EJ.guardar(iso, function (g) { era = JSON.stringify([g.ej[id], g.fin]); aca = acabada(b, d, g.ej[id].series); g.ej[id].series.splice(n, 1); }); revisa(b, d, aca);
      EJ.aviso('Serie borrada', { accion: 'Deshacer', alPulsar: function () { EJ.guardar(iso, function (g) { var x = JSON.parse(era); g.ej[id] = x[0]; g.fin = x[1]; }); if (H.iso() === iso) { repinta(b, d); titula(d); } else H.semana(); } });
    } else if (D.usar) { x = EJ.ultima(D.usar, iso).series.slice(-1)[0]; b = bloque(d, D.usar); if (x.u !== unidad(b.id)) { EJ.ajustar(b.id, { u: x.u }); maq(b.id); } borr(iso, b).p = x.p; guardaB(); repinta(b, d); }
    else if (D.toca) { x = EJ.toca(iso, D.toca); EJ.ajustar(D.toca, { u: x.u }); maq(D.toca); b = bloque(d, D.toca); borr(iso, b).p = x.p; guardaB(); repinta(b, d); }
    else if (D.mano) { b = bloque(d, D.mano); borr(iso, b).mano = 1; repinta(b, d); }
    else if (D.plancha) plancha(D.plancha);
    else if (D.crono) { despierta(); crono(+D.crono, 'Descanso', 'A por la siguiente serie'); }
    else if (D.u) { EJ.ajustar(D.e, { u: D.u, salto: null }); maq(D.e); repinta(b, d); }
    else if (D.run) run(D.run);
    else if ('vuelve' in D) sigueRun(d);
    else if ('ya' in D) { EJ.guardar(iso, function (g) { g.ca = { f: d.sesion, est: 'fin', ok: true, mano: 1, i: 0, ac: 0, tr: 0 }; }); H.pintar(); H.ir($('#ej-fin')); }
    else if ('rehaz' in D) { var ant = EJ.leer(iso); EJ.guardar(iso, function (g) { g.ca = null; g.fin = null; g.ini = null; g.fue = {}; }); H.pintar();
      /* recuperarla para también la que haya empezado entretanto: si no, al acabar pisaría a la buena */
      EJ.aviso('Carrera borrada', { accion: 'Recuperar', alPulsar: function () { if (vaRun(iso)) { RUN = null; PC.wake.soltar(); } PC.store.set('ej-dia-' + iso, ant); if (H.iso() === iso) H.pintar(); else H.semana(); } }); }
    else if ('antes' in D) { H.plega('antes', true); H.ir($('#ej-pl-antes')); }
    else if ('bien' in D) {
      EJ.guardar(diaDe(iso), function (g) { var a = g.antes; a.sintomas = 'ninguno'; if (d.k !== 'fu') { a.talon = a.cintillo = 'nada'; a.andar = a.elevaciones = a.saltitos = 'bien'; } });
      x = antesDe(iso, EJ.leer(iso)); $$('#ej-pl-antes [data-op]').forEach(function (o) { o.setAttribute('aria-pressed', x[o.dataset.op.slice(6)] === o.dataset.v); }); $$('#ej-pl-antes [data-si]').forEach(function (o) { o.hidden = true; }); pon('antes.sintomas', 'ninguno'); if (x.sueno) H.plega('antes', false);
    } else if (D.op) { x = t.getAttribute('aria-pressed') !== 'true'; $$('[data-op="' + D.op + '"]', t.parentNode).forEach(function (o) { o.setAttribute('aria-pressed', x && o === t); }); pon(D.op, x ? D.v : null); }
    else if ('copia' in D) copia();
  });
  function maq(id) { var c = $('#ej-mq-' + id), s = $('#ej-ps-m-' + id); if (c) c.innerHTML = htmlMaq(id); if (s) s.innerHTML = txtMaq(id); }
  $('#ej-v-hoy').addEventListener('focusin', function (ev) { var t = ev.target; if (t.matches('input[inputmode]')) try { t.select(); } catch (e) {} });
  $('#ej-v-hoy').addEventListener('input', function (ev) {
    var t = ev.target, D = t.dataset, v = t.value, x, a;
    if (D.in) { x = borr(H.iso(), bloque(EJ.dia(H.iso()), D.e)); x[D.in] = v; guardaB(); }
    else if (D.aj) { x = {}; x[D.aj] = D.aj === 'salto' ? num(v) || null : v.trim(); EJ.ajustar(D.e, x); $('#ej-ps-m-' + D.e).innerHTML = txtMaq(D.e); }
    else if (D.ca) pon(D.ca, 'n' in D ? num(v) : v.trim());
    else if (D.dos) { a = $$('[data-dos]', t.parentNode).map(function (n) { return num(n.value); }); x = a[0] === null || (a[1] || 0) > 59 ? null : D.dos === 'antes.sueno' ? a[0] * 60 + (a[1] || 0) : a[1] === null ? null : a[0] + ':' + ('0' + a[1]).slice(-2); pon(D.dos, x); }
  });

  function tic() { var r = RUN && RUN.iso; if (CR) pintaCrono(); if (PL) pintaPlancha(); if (vaRun()) ticRun(); else if (r && H.iso() === r) H.pintar(); }
  cargaRun();
  if (PL && (!esHoy(PL.f) || PC.ahora() - PL.t0 > 130000)) { PL = null; PC.store.del('ej-plancha'); }
  if (CR) pintaCrono(true);
  setInterval(tic, 250);
  DOC.addEventListener('visibilitychange', function () { if (DOC.visibilityState === 'visible') { tic(); if (CR || PL || RUN) PC.wake.pedir(); } });
})();
