/* Marcador diario de Cristina: «¿cómo ha ido el día?» con un toque, y el mosaico de las últimas semanas. Lo usa 70_estudio.js.
   Se guarda en «estudio-dias» ({fecha: {k, r, a}}) y no sale del móvil, salvo en el mensaje que ella copia. */
(function () {
  'use strict';
  var PC = window.PC, esc = PC.esc, X = null;   /* X: lo que presta 70_estudio.js */
  var K = { todo: ['🤩', 'Todo'], casi: ['🙂', 'Casi todo'], poco: ['🌱', 'Un poco'], nada: ['🫠', 'No he podido'] };
  var R = {
    t: ['⏰', 'Sin tiempo', 'falta de tiempo', 'El próximo día sin tiempo, haz solo el repaso corto: es lo que más protege lo que ya sabes.'],
    c: ['😴', 'Mucho cansancio', 'cansancio', 'Descansar también cuenta. Hoy, a dormir. Mañana empiezas por lo más corto.'],
    s: ['🌪️', 'Ha surgido algo', 'imprevistos', 'Lo primero es lo primero. El plan se recoloca.'],
    g: ['🙈', 'Pocas ganas', 'pocas ganas', 'Pasa. El truco es empezar: pon 5 minutos de reloj y, si al acabar quieres parar, paras.']
  };
  var F = {
    todo: ['Día redondo. Cierra el libro sin remordimientos.', 'Todo hecho. Así se aprueba: con días normales bien cerrados.', 'Pleno. Este suma entero.'],
    casi: ['Casi pleno.', 'Casi todo es mucho.', 'Muy buen día.'],
    poco: ['Un poco también suma: es un acierto, no una blanca.', 'Poco es mucho más que nada.', 'Hoy costaba y algo has hecho.'],
    nada: ['Día en blanco. Y, como en el examen, las blancas no restan.', 'Apuntado y sin drama. Lo que ya sabes sigue ahí.', 'Hoy no ha podido ser. No se pierde nada: queda apuntado.']
  };
  function todos() { var v = PC.store.get('estudio-dias', null); return v && typeof v === 'object' && !Array.isArray(v) ? v : {}; }
  function de(f) { var d = todos()[f]; return d && K[d.k] ? d : null; }
  function faltan(f) { return X.minimas(f).filter(function (i) { return !X.hecho(f, i); }); }
  /* lo que ella dice o, si no dice nada y está todo marcado, «todo» */
  function estado(f) { var m = X.minimas(f); if (!m.length) return ''; if (!faltan(f).length) return 'todo'; var d = de(f); return d ? (d.k === 'todo' ? 'casi' : d.k) : ''; }
  function poner(f, k, r) {
    var v = todos(), d = v[f] || {};
    if (d.a) d.a.forEach(function (i) { if (X.hecho(f, i)) X.marcar(f, i); });   /* deshace lo que marcó «Todo» */
    if (!k) delete v[f];
    else { v[f] = { k: k }; if (k === 'nada' && r) v[f].r = r; if (k === 'todo') { v[f].a = faltan(f); v[f].a.forEach(function (i) { X.marcar(f, i); }); } }
    PC.store.set('estudio-dias', v);
  }
  function blancos(f) { var n = 0, w = []; for (var i = 0; i < 7; i++) { var g = PC.sumarDias(f, -i); if (estado(g) === 'nada') { n++; var d = de(g); if (d && d.r && w.indexOf(R[d.r][2]) < 0) w.push(R[d.r][2]); } } return { n: n, w: w }; }
  function siguiente(f) { for (var i = 1; i < 15; i++) { var g = PC.sumarDias(f, i), q = faltan(g); if (q.length) return [g, q[0]]; } return null; }
  function mensaje(f, hoy) {
    var d = de(f) || {}, b = blancos(f), dia = PC.fmt.dia(f, 'larga');
    if (f > hoy) return 'Soy Cristina. El ' + dia + ' no voy a poder estudiar' + (d.r ? ' (' + R[d.r][2] + ')' : '') + '. Recoloca lo de ese día y dime cómo queda la semana.';
    if (b.n >= 3) return 'Soy Cristina. En los últimos 7 días no he podido estudiar ' + b.n + (b.w.length ? ' (' + b.w.join(', ') + ')' : '') + '. Rehaz el plan con menos carga. Ahora puedo: entre semana, __ al día; fin de semana, __.';
    return 'Soy Cristina. El ' + dia + ' no pude estudiar' + (d.r ? ' (' + R[d.r][2] + ')' : '') + '. Recoloca lo de ese día sin cargarme los siguientes y dime qué hago primero.';
  }
  function tarjeta(f, hoy) {
    var m = X.minimas(f); if (!m.length || f < X.desde) return '';
    var e = estado(f), d = de(f) || {}, q = faltan(f), fut = f > hoy, h = '';
    if (fut) {
      h = '<div class="card-h"><div class="es-ic">' + (e === 'nada' ? '🫠' : '📆') + '</div><div class="t"><h2>' + (e === 'nada' ? 'Ese día no puedes' : '¿Ya sabes que ese día no podrás?') + '</h2><small>' + (e === 'nada' ? 'Apuntado. Avisa a Claude y lo recoloca.' : 'Apúntalo y sale el mensaje para Claude.') + '</small></div></div>' +
        '<div class="es-bt"><button type="button" class="btn sec" data-mk="nada">' + (e === 'nada' ? 'Al final sí puedo' : '🫠 Ese día no voy a poder') + '</button></div>';
    } else {
      h = '<div class="card-h"><div class="es-ic">' + (e ? K[e][0] : '🌙') + '</div><div class="t"><h2>' + (f === hoy ? '¿Cómo ha ido hoy?' : '¿Cómo fue el ' + PC.fmt.dia(f, 'larga') + '?') + '</h2><small>Un toque al acabar el día. Aquí no se regaña.</small></div></div>' +
        '<div class="mk-g" role="group" aria-label="Cómo ha ido el día">' + Object.keys(K).map(function (k) { return '<button type="button" class="mk-' + k + '" data-mk="' + k + '" aria-pressed="' + (e === k) + '"><span aria-hidden="true">' + K[k][0] + '</span>' + K[k][1] + '</button>'; }).join('') + '</div>';
    }
    if (e && !(fut && e !== 'nada')) {
      var t = '';
      if (!fut) {
        t = '<b>' + F[e][+f.slice(8) % 3] + '</b>';
        if ((e === 'casi' || e === 'poco') && q.length) t += ' Te queda' + (q.length > 1 ? 'n ' + q.length + ' tareas: ' : ': ') + esc(q.slice(0, 2).map(function (i) { return X.corto(f, i); }).join(' y ')) + (q.length > 2 ? '…' : '') + '.';
        if (e === 'nada' && q.length < m.length) t += ' Eso sí: tienes ' + (m.length - q.length === 1 ? 'una tarea marcada' : m.length - q.length + ' tareas marcadas') + '. Eso es «Un poco» 😉';
        else if (e === 'nada' && d.r) t += ' ' + R[d.r][3];
        var s = e === 'nada' && f === hoy && siguiente(f); if (s) t += '<br>Lo siguiente, el ' + PC.fmt.dia(s[0]) + ': ' + esc(X.corto(s[0], s[1])) + '.';
      }
      if (t) h += '<p class="mk-f mk-' + e + '">' + t + '</p>';
      if (e === 'nada') {
        h += '<p class="mk-q">¿Qué ha pasado? Solo si quieres.</p><div class="mk-r" role="group" aria-label="Motivo">' + Object.keys(R).map(function (k) { return '<button type="button" data-mr="' + k + '" aria-pressed="' + (d.r === k) + '">' + R[k][0] + ' ' + R[k][1] + '</button>'; }).join('') + '</div>' +
          (blancos(f).n >= 3 && !fut ? '<p class="mk-f mk-poco"><b>Van ' + blancos(f).n + ' días en blanco de los últimos 7.</b> No eres tú: el plan pide demasiado. Copia el mensaje y Claude lo aligera.</p>' : '') +
          '<div class="es-bt">' + (f === hoy ? '<button type="button" class="btn pri" data-mk5="1">▶ Rescate de 5 minutos</button>' : '') + '<button type="button" class="btn sec" data-mkc="1">' + PC.icon('copiar', 'sm') + 'Copiar mensaje para Claude</button></div>' +
          (f === hoy ? '<small class="muted">Rescate: una página del libro o un Desafío de 10. Nada más.</small>' : '');
      }
    }
    return h;
  }
  /* las cinco últimas semanas, como una hoja de respuestas: una casilla por día */
  function mosaico(hoy) {
    var l = X.lunes(hoy), a = PC.sumarDias(l, -28), n = { todo: 0, casi: 0, poco: 0, nada: 0 }, mot = {}, sin = 0, c = '';
    while (a < X.lunes(X.desde)) a = PC.sumarDias(a, 7);
    for (var f = a; f <= PC.sumarDias(l, 6); f = PC.sumarDias(f, 1)) {
      var con = f >= X.desde && X.minimas(f).length, e = con && f <= hoy ? estado(f) : '', d = de(f);
      if (e) { n[e]++; if (e === 'nada' && d && d.r) mot[d.r] = (mot[d.r] || 0) + 1; } else if (con && f < hoy) sin++;
      c += con && f <= hoy ? '<button type="button" class="mk-c' + (e ? ' mk-' + e : '') + '" data-ir="' + f + '" aria-label="' + esc(PC.fmt.dia(f, 'larga') + ': ' + (e ? K[e][1].toLowerCase() : 'sin apuntar')) + '"><small>' + (+f.slice(8)) + '</small><span aria-hidden="true">' + (e ? K[e][0] : '·') + '</span></button>' : '<span class="mk-c no"><small>' + (+f.slice(8)) + '</small></span>';
    }
    var algo = n.todo + n.casi + n.poco, tot = algo + n.nada, p = Object.keys(mot).sort(function (x, y) { return mot[y] - mot[x]; })[0];
    return '<div class="card-h"><div class="es-ic">🧩</div><div class="t"><h2>' + (tot ? (tot === 1 ? (algo ? 'Tu primer día apuntado, con estudio' : 'Tu primer día apuntado') : (algo ? 'Has estudiado ' + algo + ' de ' + tot + ' días' : tot + ' días apuntados')) : 'Tu mosaico de días') + '</h2><small>' + (tot ? 'De los que has apuntado. ' : 'Apunta cada noche cómo ha ido y se irá llenando. ') + 'Toca un día para abrirlo.</small></div></div>' +
      '<div class="mk-m"><i>L</i><i>M</i><i>X</i><i>J</i><i>V</i><i>S</i><i>D</i>' + c + '</div>' +
      '<p class="mk-l">' + Object.keys(K).map(function (k) { return '<span>' + K[k][0] + ' ' + K[k][1] + ': <b>' + n[k] + '</b></span>'; }).join('') + '</p>' +
      (sin ? '<p class="muted mk-l">' + (sin === 1 ? 'Falta un día por apuntar.' : 'Faltan ' + sin + ' días por apuntar.') + '</p>' : '') +
      (p && mot[p] > 1 ? '<p class="mk-f mk-poco"><b>Lo que más te frena: ' + R[p][2] + '</b> (' + mot[p] + ' días). ' + R[p][3] + '</p>' : '');
  }
  function resumen(dias) {
    var v = dias.map(function (f) { var e = estado(f), d = de(f); return e ? PC.fmt.dia(f) + ', ' + K[e][1].toLowerCase() + (e === 'nada' && d && d.r ? ' (' + R[d.r][2] + ')' : '') : ''; }).filter(Boolean);
    return v.length ? '\nMis días: ' + v.join('; ') + '.' : '';
  }
  PC.marcador = { usa: function (x) { X = x; }, estado: estado, de: de, poner: poner, tarjeta: tarjeta, mosaico: mosaico, resumen: resumen, mensaje: mensaje, cara: function (e) { return K[e] ? K[e][0] : ''; }, nombre: function (e) { return K[e] ? K[e][1].toLowerCase() : ''; } };
})();
