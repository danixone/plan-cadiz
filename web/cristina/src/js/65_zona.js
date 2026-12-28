/* 65_zona.js · zona «Ejercicio» de la página de Cristina: banda y menú de iconos delante de sus cuatro vistas y barra de
   abajo con dos pestañas, Ejercicio y Estudio. Solo hasta 1023 px: en pantalla ancha sigue la barra de arriba con las cinco.
   Se ejecuta antes de 99_arranque.js, así que el núcleo todavía no ha enganchado las pestañas. */
(function () {
  'use strict';
  var PC = window.PC, DOC = document, main = PC.$('#main'), tH = PC.$('#t-hoy');
  if (!main || !tH || !PC.$('#t-estudio')) return;   /* sin Estudio se quedan las pestañas de siempre */
  var V = [['hoy', '📅', 'Hoy'], ['plan', '🧭', 'Plan'], ['marcas', '📈', 'Marcas'], ['tecnica', '🏃‍♀️', 'Técnica']];
  /* en una línea: «Semana 14 · Base II: primeros intervalos · descarga» queda en «Semana 14 · Base II · descarga»; entero está en Plan */
  var hoy = PC.cal.dia(PC.hoyIso()) || {}, tSem = (hoy.semanaTitulo || '').replace(/:[^·]*/, ' ').replace(/ +/g, ' ').trim(), z = DOC.createElement('div');
  z.className = 'ej'; z.id = 'cr-zona';
  z.innerHTML = '<header class="ej-ban"><img class="ej-emb" src="img/emblema.webp" width="38" height="47" alt=""><div><b>Cristina</b><small>' + PC.esc(tSem) + '</small></div><a class="ej-otra" href="../">Daniel</a></header>' +
    '<div class="ej-pega"><nav class="ej-menu" aria-label="Ejercicio"><i class="ej-ind" aria-hidden="true"></i>' +
    V.map(function (v) { return '<a href="#' + v[0] + '" data-ir="' + v[0] + '"><span aria-hidden="true">' + v[1] + '</span>' + v[2] + '</a>'; }).join('') + '</nav></div>';
  main.insertBefore(z, main.firstChild);
  /* la barra de abajo: tres botones fuera (siguen en el HTML, pero dejan de ser pestañas) y «Hoy» pasa a llamarse «Ejercicio» */
  ['plan', 'marcas', 'tecnica'].forEach(function (v) { var b = PC.$('#t-' + v); b.removeAttribute('role'); b.hidden = true; });
  tH.lastChild.nodeValue = 'Ejercicio';
  DOC.addEventListener('pc:vista', function (ev) {
    var v = ev.detail.vista, est = v === 'estudio', i = 0;
    z.hidden = est;
    if (!est) { tH.setAttribute('aria-selected', 'true'); tH.tabIndex = 0; }
    PC.$$('.ej-menu a', z).forEach(function (a, n) { if (a.getAttribute('data-ir') === v) { a.setAttribute('aria-current', 'page'); i = n; } else a.removeAttribute('aria-current'); });
    PC.$('.ej-menu', z).style.setProperty('--i', i);
  });
})();
