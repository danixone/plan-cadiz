/* 64_figuras.js · las figuras en 3D de los ejercicios de barra de Cristina, y la del talón.
   PC.CR.FIGURAS = {<id de plan.guias>: F} viene de 63_figuras_datos.js, que se escribe solo; la forma de F, en web/piel/js/30_figura.js.
   Técnica: sección «Barra», con una tarjeta por ejercicio (figura y los textos de plan.guias), y la figura del talón dentro de su tarjeta.
   Hoy: las dos posturas en pequeño dentro de la guía de cada ejercicio (PC.CR.figMini, desde 20_hoy.js); en el modo barra van sin enlace, que lo cerraba. Sin figuras no se pinta nada. */
(function () {
  'use strict';
  var PC = window.PC, DOC = document, CR = PC && PC.CR; if (!CR) return;
  var F = CR.FIGURAS || {}, G = PC.D.plan.guias || {}, esc = PC.esc;
  /* el mismo nombre que llevan los pasos en el plan (GID_BARRA, en construir.py) */
  var L = [['postura', 'Postura del examen'], ['bajadas', 'Bajadas lentas'], ['colgada90', 'Colgada con los codos en ángulo recto'], ['remo', 'Remo invertido'], ['colgadaEstirados', 'Colgada con los brazos estirados']]
    .filter(function (x) { return F[x[0]] && G[x[0]]; });
  /* los hombros se calientan en la misma postura que la colgada con los brazos estirados; el test es la del examen */
  var COMO = { hombros: 'colgadaEstirados', testBarra: 'postura' };
  CR.figMini = function (id, suelta) { id = COMO[id] || id; return F[id] ? PC.figura.mini(F[id], suelta ? '' : '#tecnica/ej/' + id) : ''; };

  /* una idea por línea: los textos de plan.guias van de corrido y se parten por frases, aquí y en Hoy (htmlGuia) */
  var lineas = CR.frases = function (x) { return String(x || '').split(/\.\s+(?=[A-ZÁÉÍÓÚÑ¿«])/).map(function (s) { return s.replace(/\.$/, '') + '.'; }); };
  function lista(t, L, tg) { return L && L.length ? '<h4>' + t + '</h4><' + tg + ' class="te-tec">' + L.map(function (x) { return '<li>' + PC.uds(x) + '</li>'; }).join('') + '</' + tg + '>' : ''; }
  function tarjeta(id, nombre) {
    return '<article class="card te-ej" id="te-ej-' + id + '"><div class="card-h"><span class="ic" aria-hidden="true">' + PC.icon('fuerza') + '</span><div class="t"><h3>' + esc(nombre) + '</h3></div></div>' +
      PC.figura(F[id], { perezosa: 1 }) + (CR.video ? CR.video(id) : '') + lista('Cómo se hace', lineas(G[id].como), 'ol') + lista('Claves', lineas(G[id].truco), 'ul') + lista('Errores típicos', G[id].errores, 'ul') + '</article>';
  }
  /* la sección entra antes de que el núcleo enganche las anclas del menú de Técnica */
  var te = DOC.getElementById('te-root'), nav = PC.$('#v-tecnica .subnav');
  if (te && nav && L.length) {
    var s = DOC.createElement('section');
    s.className = 'te-sec'; s.id = 'te-barra'; s.setAttribute('data-ancla', 'barra'); s.setAttribute('aria-labelledby', 'te-barra-t');
    s.innerHTML = '<header class="te-st"><h2 id="te-barra-t">Barra</h2></header><div class="te-c"><div class="te-fichas">' + L.map(function (x) { return tarjeta(x[0], x[1]); }).join('') + '</div></div>';
    te.insertBefore(s, te.firstChild);
    nav.insertAdjacentHTML('afterbegin', '<a href="#tecnica/barra">Barra</a>');
  }
  /* las tarjetas de Carrera las pinta 50_tecnica.js al abrir la pestaña y pide aquí su figura: dentro desde el principio, para que «Cómo se hace →» caiga en su sitio */
  CR.figFicha = function (id) { return id === 'talon' && F.talon ? PC.figura(F.talon, { perezosa: 1 }) : ''; };
})();
