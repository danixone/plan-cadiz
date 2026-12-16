/* Movimiento de la muñeca de img/muneca.svg y la frase de cada día. Lo carga web/cristina/src/js/71_sorpresa.js */
(function () {
  'use strict';
  /* una frase por día, en orden, desde el 16-12-2026; al acabarse la lista, vuelve a empezar */
  var M = ('Empieza por lo fácil. Lo difícil se asusta cuando te ve en marcha.|Un día normal de estudio también es un gran día.|No hace falta que salga perfecto. Hace falta que vuelvas mañana.|Los fallos de hoy son los aciertos del examen.|Cinco minutos. Solo cinco. Luego ya verás.|Esa gorra te queda de lujo.|Descansar también es parte del plan.|Vas más lejos de lo que parece desde dentro.|Hoy toca sumar, aunque sea un poquito.|Quien te quiere ya te ve con el uniforme.|' +
    'Cada tema que cierras es una puerta que abres.|Una página leída hoy es una página menos mañana.|Si hoy cuesta, hoy cuenta doble.|Respira. Agua. Y a por la siguiente.|No compitas con nadie: súmale uno a lo de ayer.|La constancia le gana a las ganas.|Lo que hoy repasas, en el examen te saluda.|Nadie ve estas horas. El día de la nota se verán todas.|Un test malo no es un mal opositor. Es un buen aviso.|Móvil boca abajo, cabeza bien alta.|' +
    'Hoy tampoco te rindes. Qué buena costumbre.|Poquito a poco se llena la mochila.|Subraya menos y créetelo más.|Tu yo del examen te está dando las gracias.|Si dudas, vuelve al libro. Si dudas de ti, vuelve aquí.|El tema más largo también se acaba.|Hoy no hace falta correr. Hace falta no parar.|Lo estás haciendo. Aunque hoy no lo notes.|Una pregunta más y te ganas la merienda.|Estudiar cansada también es estudiar valiente.|' +
    'Te equivocas, lo apuntas, lo aprendes. Así funciona.|Eres más fuerte que un artículo con siete apartados.|El plan aguanta un mal día. Tú también.|Que hoy te lleves una cosa aprendida. Con una vale.|No es suerte: son tus mañanas, tus tardes y tu cabezonería.|Hazlo con sueño, hazlo con dudas, pero hazlo.|Cierra los ojos e imagina la placa. Ábrelos y sigue.|Lo has repasado. Lo sabes. Confía.|La primera lectura asusta, la tercera saluda.|Hoy estudias tú. Las excusas, que descansen.|' +
    'Un café, un tema y a volar.|Todo lo que hoy te sabes, ayer no te lo sabías.|La memoria se entrena. Y la tuya está en forma.|Paso corto, vista larga.|Lo que se repasa, se queda.|Si hoy solo puedes un rato, que sea un buen rato.|No mires toda la montaña. Mira el siguiente escalón.|Las dudas son temas con ganas de atención.|Hoy puede ser el día en que por fin encaje.|Tienes permiso para estar cansada y orgullosa a la vez.|' +
    'La plaza tiene tu nombre a lápiz. Hoy lo repasas a boli.|Quien empieza ya ha hecho la parte más difícil.|Ordena la mesa y se ordena media cabeza.|No estudias sola: aquí hay equipo.|Una hora tuya vale más que un día de quejas.|Si te pierdes, vuelve al índice. Siempre hay camino.|Hoy también se construye.|Deja que la letra pequeña te tenga miedo a ti.|Lo lograrás a tu ritmo, que es el bueno.|Haz hoy algo que mañana te alivie.|' +
    'El silencio de estudiar también hace ruido el día del examen.|Que no te gane un plazo de diez días.|Estás a un repaso de que te salga solo.|Levanta la barbilla: la gorra se cae si miras al suelo.|Ni un paso atrás. Bueno, uno, para coger impulso.|Hoy, menos «y si no» y más «y si sí».|Celebra lo pequeño: un tema, un test, un acierto difícil.|Tu letra en esos apuntes vale oro.|Lo aburrido de hoy es lo automático de mañana.|Cuando te flojeen las ganas, tira del horario.|' +
    'Estirar, beber, seguir. Por ese orden.|Has podido con días peores que este.|No hay tema feo, hay tema sin repasar.|Hoy sale. Y si no sale, sale mañana.|Que te encuentre el examen con la lección hecha.|La cabeza también necesita recreo. Dáselo sin culpa.|Se aprende cayendo en la trampa una vez. Solo una.|Tu esfuerzo no se ve en el espejo, pero se nota.|Hoy toca ser la persona que necesitabas ayer.|Menos prisa y más pausa: lee el enunciado entero.|' +
    'El «no puedo» de enero será el «qué fácil» de mayo.|Una opción menos ya es medio acierto.|Brilla más una hora atenta que tres mirando el techo.|Vale llorar un rato. Vale reírse luego. Vale seguir.|Hoy suma. Mañana suma. Un día mirarás atrás y verás un montón.|Lo tuyo no es un sueño: es un plan con fechas.|Ese dato que siempre se te escapa, hoy lo esposas.|Orgullo de ti. Así, sin más motivo.|Guarda fuerzas: vas a necesitarlas para celebrarlo.|Un día más es un día menos. A por él.').split('|');
  function frase(iso) { var p = iso.split('-'), n = Math.floor((Date.UTC(p[0], p[1] - 1, p[2]) - Date.UTC(2026, 11, 16)) / 864e5); return M[(n % M.length + M.length) % M.length]; }

  var G0 = 1.7, G1 = 3.1, D = 2.24, FIN = 3.5 + D;   /* empieza y acaba el giro en que se cambia de ropa; retraso de la gorra; saludo final */
  /* segundo, salto, gorra (x, y, giro), mano izquierda de la pantalla, mano derecha, giro y alto de la cabeza, mirada */
  var P = [[0, 0, 225, 446, 0, 82, 262, 304, 470, -3, 1, 0], [.5, 0, 225, 446, 0, 82, 262, 304, 470, -3, 1, 0], [.7, -20, 225, 446, 0, 80, 250, 304, 466, 3, 1.02, 0], [.9, 4, 225, 446, 0, 82, 262, 304, 470, 3, .98, 0], [1.02, 0, 225, 446, 0, 82, 262, 304, 470, 2, 1, 0], [1.4, 0, 225, 446, 0, 82, 262, 304, 470, -2, 1, 0],
    [G0, 12, 225, 446, 0, 150, 440, 300, 440, 0, .96, 0], [2, -26, 225, 446, 0, 58, 360, 392, 360, 0, 1.02, 0], [2.65, -26, 225, 446, 0, 58, 360, 392, 360, 0, 1.02, 0], [G1, 0, 225, 446, 0, 112, 448, 338, 448, 0, 1, 7], [3.2, 7, 225, 454, 0, 112, 456, 338, 456, 0, .97, 7], [3.34, 0, 225, 446, 0, 112, 448, 338, 448, 0, 1, 7],
    [1.35 + D, 0, 225, 446, 0, 112, 448, 338, 448, 0, 1, 7], [1.5 + D, 5, 225, 458, 0, 112, 460, 338, 460, 0, .97, 6], [2 + D, -10, 225, 62, 0, 112, 66, 338, 66, 0, 1.03, -8], [2.3 + D, -4, 225, 56, 0, 112, 60, 338, 60, 0, 1.02, -8],
    [2.55 + D, 6, 225, 190, 0, 112, 194, 338, 194, 0, .94, 0], [2.7 + D, 0, 225, 176, 0, 112, 180, 338, 180, 0, 1.02, 0], [2.95 + D, 0, 225, 178, -6, 112, 194, 338, 170, 0, 1, 0], [3.2 + D, 0, 225, 178, 6, 112, 170, 338, 194, 0, 1, 0], [3.4 + D, 0, 225, 178, 0, 112, 182, 338, 182, 0, 1, 0],
    [3.8 + D, 0, 225, 178, 0, 84, 226, 306, 470, 5, 1, 0], [3.95 + D, -3, 225, 178, 0, 92, 222, 304, 468, 4, 1, 0]];
  function pon(s, c, a, v) { s.querySelectorAll('.' + c).forEach(function (e) { e.setAttribute(a, v); }); }
  function ve(s, c, si) { pon(s, c, 'display', si ? 'inline' : 'none'); }
  function brazo(x, y, a, b) {   /* el codo sale solo de dónde están el hombro y la mano: [x1, y1, control, x2, y2] */
    var dx = a - x, dy = b - y, d = Math.hypot(dx, dy) || 1, L = Math.max(66, d / 2 + 9), h = Math.sqrt(Math.max(0, L * L - d * d / 4)) * .8, l = x < 225 ? -1 : 1;
    var g = (-dy * l > 0 ? 1 : -1), ex = x + dx / 2 + g * -dy / d * h, ey = y + dy / 2 + g * dx / d * h;
    return [x, y, ex * 1.5 - (x + a) / 4, ey * 1.5 - (y + b) / 4, a, b];
  }
  function trazo(b) { b = b.map(Math.round); return 'M' + b[0] + ' ' + b[1] + 'Q' + b[2] + ' ' + b[3] + ' ' + b[4] + ' ' + b[5]; }
  function cinta(s, k) {   /* la cinta roja y amarilla que la envuelve: la mitad pasa por detrás y la mitad por delante */
    var a = ['', ''], ant = -1, de = Math.max(0, k * 1.7 - .7), hasta = Math.min(1, k * 1.5);
    for (var i = 0; i <= 90 && k > 0 && k < 1; i++) { var u = i / 90; if (u < de || u > hasta) continue; var w = u * 15 + k * 9, f = Math.sin(w) > 0 ? 1 : 0, R = 178 - 50 * u, p = (225 + R * Math.cos(w)).toFixed(1) + ' ' + (615 - 500 * u + 26 * Math.sin(w)).toFixed(1); if (f !== ant && ant >= 0) a[ant] += 'L' + p; a[f] += (f === ant ? 'L' : 'M') + p; ant = f; }
    pon(s, 'rb', 'd', a[0] || 'M0 0'); pon(s, 'rf', 'd', a[1] || 'M0 0'); ve(s, 'rb', a[0]); ve(s, 'rf', a[1]);
  }
  function pose(s, t) {
    var i = 1, v, T = t - D; while (i < P.length - 1 && P[i][0] < t) i++;
    var A = P[i - 1], B = P[i], k = Math.max(0, Math.min(1, (t - A[0]) / (B[0] - A[0]))); k = k * k * (3 - 2 * k);
    v = A.map(function (a, j) { return a + (B[j] - a) * k; });
    var G = Math.max(0, Math.min(1, (t - G0) / (G1 - G0))), an = G * G * (3 - 2 * G) * 6 * Math.PI, c = Math.cos(an), gira = G > 0 && G < 1, atras = c < 0;
    var piernas = an > 1.5 * Math.PI, traje = an > 3.5 * Math.PI, gorra = an > 5.5 * Math.PI, hola = t < 1.48, fin = t >= FIN;
    if (hola) { v[5] += 13 * Math.sin(t * 12); }
    var q1 = Math.max(0, T - 4), y = v[1] - Math.abs(Math.sin(q1 * 2.6)) * 7 * Math.min(1, q1), g = v[9] + Math.sin(q1 * 1.7) * 2 * Math.min(1, q1);
    var pest = (T > 1.02 && T < 1.14) || (T > 2.5 && T < 2.84) || (T > 6.4 && T % 3.2 < .13) || gira, gui = T > 3.85 && T < 5.1;
    pon(s, 'cu', 'transform', 'translate(225 ' + y.toFixed(1) + ') scale(' + (Math.abs(c) < .07 ? .07 : c).toFixed(3) + ' 1) translate(-225 0)'); pon(s, 'so', 'opacity', Math.max(0, .35 - Math.abs(y) / 120).toFixed(2));
    pon(s, 'ca', 'transform', 'rotate(' + g.toFixed(2) + ' 225 350) translate(0 ' + (350 * (1 - v[10])).toFixed(1) + ') scale(1 ' + v[10].toFixed(3) + ')');
    pon(s, 'co', 'transform', 'rotate(' + (g - 30 * Math.sin(Math.PI * G) + (4 + 10 * Math.exp(-2 * Math.abs(t - 3.2))) * Math.sin(t * 5)).toFixed(1) + ' 306 160)');
    pon(s, 'go', 'transform', 'translate(' + v[2].toFixed(1) + ' ' + v[3].toFixed(1) + ') rotate(' + v[4].toFixed(1) + ')');
    pon(s, 'pu', 'transform', 'translate(0 ' + v[11].toFixed(1) + ')'); pon(s, 'ce', 'transform', 'translate(0 ' + (v[11] < -2 ? -5 : 0) + ')');
    var bi = brazo(170, 388, v[5], v[6]), bd = brazo(280, 388, v[7], v[8]); pon(s, 'bi', 'd', trazo(bi)); pon(s, 'bd', 'd', trazo(bd));
    pon(s, 'di', 'transform', 'translate(' + (.42 * bd[0] + .46 * bd[2] + .12 * bd[4]).toFixed(1) + ' ' + (.42 * bd[1] + .46 * bd[3] + .12 * bd[5]).toFixed(1) + ')');
    pon(s, 'mi', 'transform', 'translate(' + v[5].toFixed(1) + ' ' + v[6].toFixed(1) + ')' + (fin ? ' rotate(-14)' : hola ? ' rotate(' + (-72 + 20 * Math.sin(t * 12)).toFixed(1) + ')' : '')); pon(s, 'md', 'transform', 'translate(' + v[7].toFixed(1) + ' ' + v[8].toFixed(1) + ')');
    pon(s, 'bo', 'stroke', traje ? '#0d1733' : '#2b8f77'); pon(s, 'br', 'stroke', traje ? '#22376f' : '#55c6a9'); pon(s, 'ma', 'fill', gorra ? '#fff' : '#f0bd96'); pon(s, 'mt', 'stroke', gorra ? '#fff' : '#f0bd96'); pon(s, 'de', 'stroke', gorra ? '#c3cde0' : '#cf8f63'); pon(s, 'mz', 'stroke', gorra ? '#c3cde0' : '#e0a379');
    ve(s, 'cl', !traje); ve(s, 'cp', !piernas); ve(s, 'un', traje); ve(s, 'up', piernas); ve(s, 'go', gorra); ve(s, 'nu', atras); ve(s, 'fr', !atras);
    ve(s, 'pl', fin || hola); ve(s, 'pn', !fin && !hola); ve(s, 'oi', !pest); ve(s, 'ci', pest); ve(s, 'od', !pest && !gui); ve(s, 'cd', pest || gui); ve(s, 'b1', T > .7 && T < 1.6); ve(s, 'b2', T <= .7 || T >= 1.6);
    cinta(s, G); var e = (t - G1 + .12) / .8, si = e > 0 && e < 1; ve(s, 'es', si);
    if (si) s.querySelectorAll('.es').forEach(function (x, n) { var w = n * Math.PI / 6, r = 130 + 150 * Math.sqrt(e) + (n % 2) * 30; x.setAttribute('transform', 'translate(' + (225 + r * Math.cos(w)).toFixed(1) + ' ' + (370 + r * 1.1 * Math.sin(w)).toFixed(1) + ') scale(' + (1.7 * Math.sin(Math.PI * e)).toFixed(2) + ') rotate(' + (e * 90).toFixed(0) + ')'); });
  }
  function confeti(c) {
    var x = c.getContext('2d'), w = c.width = c.clientWidth, h = c.height = c.clientHeight, C = ['#f2b705', '#d8202b', '#4cc3a5', '#fff', '#6fb4ff', '#ff7aa8'], L = [], t0 = performance.now();
    for (var i = 0; i < 130; i++) L.push({ x: i % 2 ? w : 0, y: h * .62, a: (i % 2 ? -1 : 1) * (1 + Math.random() * 5) * w / 420, b: -(6 + Math.random() * 9) * h / 800, g: Math.random() * 6, c: C[i % 6], s: 6 + Math.random() * 6 });
    (function f() {
      x.clearRect(0, 0, w, h); if (!c.isConnected || performance.now() - t0 > 6000) return;
      L.forEach(function (p) { p.x += p.a; p.y += p.b; p.a *= .985; p.b = Math.min(3.2, p.b + .2); p.g += .12; x.save(); x.translate(p.x, p.y); x.rotate(p.g); x.scale(1, Math.cos(p.g * 1.7)); x.fillStyle = p.c; x.fillRect(-p.s / 2, -p.s / 3, p.s, p.s * .66); x.restore(); });
      requestAnimationFrame(f);
    })();
  }
  window.PC.muneca = { pose: pose, confeti: confeti, frase: frase, FIN: FIN, M: M };
})();
