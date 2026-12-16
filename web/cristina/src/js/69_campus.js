/* Campus: lanzaderas, planning de la academia (cifrado, 68_llave.js), juegos (69_juegos.js) y los atajos que guarda ella («estudio-atajos», solo en su móvil).
   Direcciones comprobadas el 16-12-2026. La de Desafíos, sin sesión abierta en acrapol.es, lleva a una página de «sin cuenta». */
(function () {
  'use strict';
  var PC = window.PC, esc = PC.esc, Q = PC.llave, C = 'https://campus44.acrapol.es', DES = 'https://acrapol.es/login-desafio/';
  var V = 'ini', PL = null, HO = null, X = null;
  var FIJO = ['📚', 'Mis cursos', 'Directo a tu lista del campus', C + '/my/courses.php'];
  function mios() { var v = PC.store.get('estudio-atajos', null); return (Array.isArray(v) ? v : []).filter(function (a) { return a && a.n && /^https:\/\//.test(a.u); }); }
  function loseta(a, cl) { return '<a class="cp-l' + (cl || '') + '" href="' + esc(a[3]) + '" target="_blank" rel="noopener noreferrer"><span aria-hidden="true">' + a[0] + '</span><b>' + esc(a[1]) + '</b><small>' + esc(a[2]) + '</small></a>'; }
  function dentro(k, i, t, x) { return '<button type="button" class="cp-l" data-cp="' + k + '"><span aria-hidden="true">' + i + '</span><b>' + t + '</b><small>' + x + '</small></button>'; }
  function cab(i, t, x) { return '<div class="card-h"><div class="es-ic">' + i + '</div><div class="t"><h2>' + t + '</h2>' + (x ? '<small>' + x + '</small>' : '') + '</div></div>'; }
  function inicio(h, hoyT) {
    var m = mios();
    h.innerHTML = '<section class="card">' + cab('🚀', 'Lanzaderas', 'Un toque y estás dentro. La primera vez te pedirá entrar.') + '<div class="cp-g">' + loseta(['🎓', 'Entrar al campus', 'Tests, clases y vídeos', C + '/'], ' gran') +
      loseta(['🥊', 'Desafíos', 'Los de ACRAPOL', DES]) + dentro('plan', '🗓️', 'Calendario', 'Planning de la academia') + dentro('jue', '🎮', 'Juegos', 'Afianza los datos clave') + '</div></section>' +
      '<section class="card">' + cab('🎯', hoyT.length ? 'Lo de hoy en el campus' : 'Hoy no te toca nada en el campus', hoyT.length ? 'Al volver, apunta el resultado en «Hoy».' : 'Si te sobran 5 minutos, un Desafío de 10 de un tema cerrado o una partida.') + (hoyT.length ? '<ul class="cp-h">' + hoyT.map(function (t) { return '<li><b>' + esc(t[0]) + '</b><small>' + esc(t[1]) + '</small></li>'; }).join('') + '</ul>' : '') + '</section>' +
      '<section class="card">' + cab('⭐', 'Mis atajos', 'Guarda aquí el enlace directo de lo que más abres: el test de un tema, una clase.') +
      '<div class="cp-g">' + loseta(FIJO, ' anc') + m.map(function (a, i) { return '<div class="cp-m">' + loseta(['⭐', a.n, a.u.replace(/^https:\/\//, '').split('/')[0], a.u]) + '<button type="button" data-cp="borra" data-i="' + i + '" aria-label="Quitar ' + esc(a.n) + '">✕</button></div>'; }).join('') + '</div>' +
      '<details class="acc"><summary>' + PC.icon('editar', 'sm') + 'Añadir un atajo' + PC.icon('chev', 'sm chev') + '</summary><div class="in"><form id="cp-f" class="ps-g cp-f"><label>Nombre<input name="n" maxlength="30" placeholder="Test del tema 5" required autocomplete="off"></label><label>Enlace<input name="u" type="url" inputmode="url" placeholder="https://…" required autocomplete="off"></label><button type="submit" class="btn pri">Guardar</button></form><p class="muted lb-ley">En el campus, abre esa página, copia la dirección de arriba y pégala aquí.</p></div></details></section>' +
      '<section class="card">' + cab('🇪🇸', 'Oficial') + '<div class="cp-g dos">' + loseta(['📜', 'Última convocatoria', 'BOE: bases y temario', 'https://www.boe.es/buscar/doc.php?id=BOE-A-2026-15055']) + loseta(['⚖️', 'Códigos del BOE', 'Leyes al día, gratis', 'https://www.boe.es/biblioteca_juridica/']) + '</div></section>';
  }
  function num(v, c) { return v.map(function (n) { return '<button type="button" class="pl-n ' + c + '" data-cp="tema" data-n="' + parseInt(n, 10) + '" aria-label="Abrir el tema ' + parseInt(n, 10) + '">' + n + '</button>'; }).join(''); }
  function semana(s, on) {
    var f = PC.sumarDias(s.d, 6), l = function (t, v, c) { return v.length ? '<p><span>' + t + '</span>' + num(v, c) + '</p>' : ''; };
    return '<li class="' + (on ? 'on' : '') + '"><b>' + (on ? 'Esta semana · ' : '') + PC.fmt.dia(s.d, 'dm') + ' al ' + PC.fmt.dia(f, 'dm') + '</b>' + (s.n ? '<em>' + esc(s.n) + '</em>' : '') + l('Estudiar', s.est, 'es') + l('Repasar', s.rep, 're') + l('Exámenes de', s.ex, 'xa') + '</li>';
  }
  function planning(z) {
    var h = PC.hoyIso(), a = PL.semanas.filter(function (s) { return s.d <= h && PC.sumarDias(s.d, 6) >= h; })[0], ult = PL.semanas[PL.semanas.length - 1], r = PL.semanas.filter(function (s) { return s !== a && s.d > h; }), p = PL.semanas.filter(function (s) { return s !== a && s.d < h; }).reverse();
    z.innerHTML = '<section class="card" data-llave>' + cab('🗓️', 'Planning de la academia', 'Los temas son para toda la semana, no para un día fijo.') +
      (a ? '<ul class="pl">' + semana(a, true) + '</ul>' : '') + (r.length ? '<h3 class="pl-t">Después</h3><ul class="pl">' + r.map(function (s) { return semana(s); }).join('') + '</ul>' : '') +
      '<p class="ps-de">' + (h > PC.sumarDias(ult.d, 6) ? '<b>No tengo este mes todavía.</b> ' : '<b>Enero y lo siguiente:</b> aún no lo tengo. ') + 'Cuando la academia lo cuelgue, pásale el PDF a Claude y lo añade.</p>' +
      '<p class="ps-de">Es el ritmo de la academia. El tuyo es el de «Hoy»: no hace falta que vayan a la par.</p>' +
      (p.length ? '<details class="acc"><summary>' + PC.icon('lista', 'sm') + 'Semanas pasadas' + PC.icon('chev', 'sm chev') + '</summary><div class="in"><ul class="pl">' + p.map(function (s) { return semana(s); }).join('') + '</ul></div></details>' : '') +
      '<div class="ps-bt pl-b" id="pl-b"><p class="muted">Preparando el PDF…</p></div>' +
      '<p class="muted lb-ley">Sale del PDF de la academia. Los temas en azul no están en esta lista: son solo para quien viene de la 43.ª. El asterisco del 12 está así en la hoja, sin explicación. <a href="' + C + '/calendar/view.php" target="_blank" rel="noopener noreferrer">Calendario del campus</a></p></section>';
    hojas(z);
  }
  /* el PDF se descifra en el móvil y se abre desde memoria: nunca hay una copia suelta en la web */
  function hojas(z) {
    (HO ? Promise.resolve(HO) : Q.abre('hojas.bin').then(function (d) { var t = atob(d.b), a = new Uint8Array(t.length); for (var i = 0; i < t.length; i++) a[i] = t.charCodeAt(i); var f = new Blob([a], { type: 'application/pdf' }); HO = { n: d.n, f: f, u: URL.createObjectURL(f) }; return HO; })).then(function (o) {
      var b = z.querySelector('#pl-b'); if (!b || !PL) return;
      b.innerHTML = '<a class="btn pri" href="' + o.u + '" target="_blank" rel="noopener">📄 Abrir el PDF</a><button type="button" class="btn sec" data-cp="guarda">Guardar o compartir</button>';
    }).catch(function () { var b = z.querySelector('#pl-b'); if (b) b.innerHTML = '<p class="ps-av">No se ha podido preparar el PDF. Mira la conexión y vuelve a entrar.</p>'; });
  }
  function guarda() {
    if (!HO) return; var f = null; try { f = new File([HO.f], HO.n, { type: 'application/pdf' }); } catch (e) { f = null; }
    if (f && navigator.canShare && navigator.canShare({ files: [f] })) { navigator.share({ files: [f] }).catch(function () {}); return; }
    var a = document.createElement('a'); a.href = HO.u; a.download = HO.n; document.body.appendChild(a); a.click(); a.remove(); PC.toast('PDF guardado en Descargas');
  }
  function pintar(h, hoyT, mal) {
    if (V === 'ini') { inicio(h, hoyT); return; }
    if (!h.querySelector('#cp-z') || h.querySelector('#cp-z').getAttribute('data-v') !== V) h.innerHTML = '<button type="button" class="cp-v" data-cp="ini">‹ Campus</button><div id="cp-z" data-v="' + V + '"></div>';
    var z = h.querySelector('#cp-z'); if (V === 'jue') { PC.juegos.pintar(z); return; }
    if (!Q.hay()) { if (!z.querySelector('#pl-cod')) Q.puerta(z, 'pl-cod', 'El planning de la academia', 'Escribe el código del temario. Es el mismo, y se cierra a los 5 minutos de salir.', mal); return; }
    if (PL) { planning(z); return; }
    z.innerHTML = '<section class="card"><p class="lb-esp"><span aria-hidden="true">🗓️</span> Abriendo el planning…</p></section>';
    Q.abre('planning.bin').then(function (d) { PL = d; if (V === 'plan') planning(z); }).catch(function (e) { Q.error(z, e, '<button type="button" class="btn pri" data-cp="plan">Probar otra vez</button>'); });
  }
  /* al caducar la llave, fuera el planning; si lo tenía delante, la puerta, y si no, la próxima vez se entra por el principio */
  Q.alCerrar(function () {
    if (HO) URL.revokeObjectURL(HO.u); PL = HO = null; if (V !== 'plan') return; var h = document.getElementById('es-campus'), l = document.querySelector('.lb-lupa'); if (l) l.remove();
    if (!h || h.hidden || !X) { V = 'ini'; if (h) h.innerHTML = ''; } else { h.innerHTML = ''; pintar(h, [], 'Han pasado 5 minutos sin usarlo.'); }
  });
  function montar(h, repinta, o) {
    if (h._cp) return; h._cp = 1; X = o; PC.juegos.montar(h, o); Q.escucha(h, 'pl-cod', function () { repinta(); });
    h.addEventListener('submit', function (e) {
      if (e.target.id !== 'cp-f') return; e.preventDefault();
      var n = e.target.elements.n.value.trim(), u = e.target.elements.u.value.trim(); if (!/^https:\/\/[^\s"'<>]+\.[^\s"'<>]+$/.test(u)) { PC.toast('El enlace tiene que empezar por https://'); return; }
      PC.store.set('estudio-atajos', mios().concat([{ n: n.slice(0, 30), u: u }])); repinta(); PC.toast('⭐ Atajo guardado');
    });
    h.addEventListener('click', function (e) {
      var b = e.target.closest('[data-cp]'); if (!b) return; var c = b.getAttribute('data-cp');
      if (c === 'ini' || c === 'plan' || c === 'jue') { V = c; h.innerHTML = ''; repinta(); o.arriba(); return; }
      if (c === 'tema') { o.abreTema(+b.getAttribute('data-n')); return; }
      if (c === 'guarda') { guarda(); return; }
      if (b.getAttribute('data-ok') !== '1') { b.setAttribute('data-ok', '1'); b.textContent = '¿Quitar?'; return; }
      var v = mios(); v.splice(+b.getAttribute('data-i'), 1); PC.store.set('estudio-atajos', v); repinta(); PC.toast('Atajo quitado');
    });
  }
  PC.campus = { pintar: pintar, montar: montar, inicio: function () { V = 'ini'; }, url: C + '/', des: DES };
})();
