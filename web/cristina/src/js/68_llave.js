/* El código del temario y del planning. La llave sale del código (PBKDF2) y se borra sola a los 5 minutos de no tener a la vista nada marcado con
   [data-llave] (el temario o el planning): dentro no hay límite; en otro menú, con la pantalla apagada o con la página cerrada, corre la cuenta.
   Los juegos usan otra llave derivada («estudio-llave-j»), que no abre el temario y no caduca: el código se pide una sola vez. */
(function () {
  'use strict';
  var PC = window.PC, esc = PC.esc, RUTA = 'temario/', MAX = 305000,   /* 5 minutos y el pulso de 5 s: nunca antes de tiempo */
    K = 'estudio-llave', LL = null, CI = [];
  function u8(b) { var s = atob(b), a = new Uint8Array(s.length); for (var i = 0; i < s.length; i++) a[i] = s.charCodeAt(i); return a; }
  function b64(a) { return btoa(String.fromCharCode.apply(null, new Uint8Array(a))); }
  function aLaVista() { return !document.hidden && [].some.call(document.querySelectorAll('[data-llave]'), function (e) { return e.getClientRects().length > 0; }); }
  function cierra() { LL = null; PC.store.set(K, null); CI.forEach(function (f) { f(); }); }
  function hay() {
    if (typeof PC.store.get(K, null) !== 'string') return false;
    var d = Date.now() - (+PC.store.get(K + '-t', 0) || 0);
    if (d > MAX || d < -60000) { cierra(); return false; }
    return true;
  }
  function late() { if (hay() && aLaVista()) PC.store.set(K + '-t', Date.now()); }
  setInterval(late, 5000); document.addEventListener('visibilitychange', late); window.addEventListener('pageshow', late);
  function pide(n, v) { return fetch(RUTA + n + (v ? '?v=' + v : ''), v ? {} : { cache: 'no-cache' }).then(function (r) { if (!r.ok || /text\/html/.test(r.headers.get('content-type') || '')) throw new Error('red'); return r; }); }
  function aes(ll) { return crypto.subtle.importKey('raw', u8(ll), 'AES-GCM', false, ['decrypt']); }
  function descifra(ka, n, v, e) {
    return Promise.all([ka, pide(n, v).then(function (r) { return r.arrayBuffer(); })]).then(function (a) {
      return crypto.subtle.decrypt({ name: 'AES-GCM', iv: a[1].slice(0, 12) }, a[0], a[1].slice(12)).catch(function () { throw new Error(e); });
    }).then(function (x) { return JSON.parse(new TextDecoder().decode(x)); });
  }
  /* solo el índice decide si el código ha cambiado: otro archivo que no abre es un fallo de conexión */
  function abre(n, v) { return descifra(LL = LL || aes(PC.store.get(K, '')), n, v, n === 'indice.bin' ? 'clave' : 'red'); }
  function juego(n) { return descifra(aes(PC.store.get(K + '-j', '')), n, '', 'clave'); }
  function deriva(cod) {
    return pide('llave.json').then(function (r) { return r.json(); }).then(function (d) {
      return crypto.subtle.importKey('raw', new TextEncoder().encode(cod), 'PBKDF2', false, ['deriveBits']).then(function (k) { return crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: u8(d.s), iterations: d.i }, k, 256); });
    }).then(function (b) {
      var ll = b64(b);
      return descifra(aes(ll), 'indice.bin', '', 'clave').then(function () { return crypto.subtle.importKey('raw', b, { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']); })
        .then(function (k) { return crypto.subtle.sign('HMAC', k, new TextEncoder().encode('juegos')); })
        .then(function (j) { LL = null; PC.store.set(K, ll); PC.store.set(K + '-t', Date.now()); PC.store.set(K + '-j', b64(j)); });
    });
  }
  function puerta(h, id, tit, txt, mal) {
    h.innerHTML = '<section class="card lb-puerta"><img src="img/emblema.webp" alt="" width="97" height="120"><h2>' + tit + '</h2><p>' + txt + '</p>' +
      '<form id="' + id + '"><label class="sr" for="' + id + '-c">Código del temario</label><input id="' + id + '-c" type="text" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" placeholder="Código" required><button type="submit" class="btn pri">Abrir</button></form>' +
      '<p class="lb-mal" role="status">' + esc(mal || '') + '</p><small>Las mayúsculas y los signos cuentan. ¿No lo tienes? Está en tu carpeta de estudio, en «0 Empieza aquí».</small></section>';
  }
  /* escucha el formulario de esa puerta; al abrir, llama a «listo» */
  function escucha(h, id, listo) {
    h.addEventListener('submit', function (e) {
      if (e.target.id !== id) return; e.preventDefault();
      var c = h.querySelector('#' + id + '-c').value.trim().replace(/[‐-―−]/g, '-'), b = e.target.querySelector('button'), m = h.querySelector('.lb-mal'); if (!c) return;
      if (!window.crypto || !crypto.subtle) { m.textContent = 'Este navegador no puede abrirlo. Prueba con Safari o Chrome actualizados.'; return; }
      b.disabled = true; b.textContent = 'Comprobando…'; m.textContent = '';
      setTimeout(function () { deriva(c).then(function () { listo(); h.tabIndex = -1; h.style.outline = 'none'; h.focus({ preventScroll: true }); }).catch(function (er) { b.disabled = false; b.textContent = 'Abrir'; m.textContent = er.message === 'clave' ? 'Ese código no es. Míralo y prueba otra vez.' : 'No hay conexión con el temario. Prueba otra vez.'; }); }, 30);
    });
  }
  function error(h, e, boton) {
    h.innerHTML = '<section class="card"><div class="card-h"><div class="es-ic">📡</div><div class="t"><h2>No se ha podido cargar</h2><small>Mira la conexión y prueba otra vez.</small></div></div>' + boton + '</section>';
    if (PC._err && !(e && e.message === 'red')) PC._err('cristina · temario', e);
  }
  PC.llave = { hay: hay, abre: abre, juego: juego, hayJuego: function () { return typeof PC.store.get(K + '-j', null) === 'string'; }, sinJuego: function () { PC.store.set(K + '-j', null); }, cierra: cierra, alCerrar: function (f) { CI.push(f); }, puerta: puerta, escucha: escucha, error: error };
})();
