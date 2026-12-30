/* 62_videos.js · un vídeo de técnica por ejercicio de Cristina. Son enlaces a la página original de cada canal: aquí no se copia ni se incrusta nada.
   La clave es el id de la ficha: el de plan.ejercicios en Carrera y el de plan.guias en Barra. Sin vídeo elegido y visto, no hay botón.
   nota: lo que el vídeo hace distinto o no cuenta; manda la ficha. idioma: «español», «inglés, con doblaje automático», «sin voz» o «rótulos en español». */
(function () {
  'use strict';
  var PC = window.PC, CR = PC && PC.CR; if (!CR) return;
  var V = CR.VIDEOS = CR.VIDEOS || {}, esc = PC.esc;
  function pon(id, yt, canal, nota, idioma) { V[id] = { url: 'https://www.youtube.com/watch?v=' + yt, canal: canal, idioma: idioma || 'español', nota: nota || '' }; }
  /* Carrera */
  pon('tecnica-carrera', 'GvVKL_7PxiQ', 'SIKANA Español', 'No habla de pasos cortos: los tuyos, cortos y ligeros, como pone aquí.');
  pon('correr-andar', 'XfZ5bG0xXqQ', 'Soy Maratonista', 'En el vídeo se anda más de lo que se corre: tú, los minutos de tu sesión.');
  pon('suave', 'VxfY-WKzDOI', 'Joan Solanas Abadia - ENTRENADOR RUNNING', 'Lo llama «zona 2» y mira el pulso. Tú no: manda que te salga una frase entera.');
  pon('rectas', 'XNhGg4xNAFs', 'Paloma Sala', 'En el vídeo llega casi a tope: tú, rápida pero suelta, y la vuelta, andando.');
  pon('calentamiento', 'Awd3p-E6qfM', 'Paloma Sala', 'Tú, en este orden: 15 min de andar y trotar, movilidad y 4 rectas.', 'rótulos en español');
  pon('movilidad', 'Awd3p-E6qfM', 'Paloma Sala', 'Los tobillos, en el 0:18; el resto, del 1:54 al 3:05. Faltan las zancadas.', 'rótulos en español');
  pon('cuestas', '6gFqaZRgK8k', 'CPpuntocom', 'Tú: baja andando, el cuerpo algo adelante desde los tobillos y la pisada, sin cambiarla.');
  pon('alegre', '_IZ5_ks-tOc', 'RunArnoRun', 'En el vídeo va de una marca a otra: tú, por minutos y a ritmo de frases cortas.', 'inglés, con doblaje automático');
  pon('talon', '8gR4Lfp5dBw', 'Complete Pilates', 'No da los segundos: dos para subir y dos para bajar.', 'inglés, con doblaje automático');
  pon('barra', '-X7z4Zxv464', 'S4S - Preparación física', 'En 2:10 dice que 36 s son 0 puntos: es 1. Del 0:41 al 0:49 lleva los pies delante: nulo.');
  pon('circuito', 'v__XicGQ26E', 'Formación Ninja | Academia Policía', 'La pasada de 1:05 es la de tu ficha; el vídeo la llama la izquierda. La de 1:22, al revés.');
  /* la agilidad de mientras no llega el kit */
  pon('agilidad', 'SGGUgbHbbdM', 'Javier Suárez', 'Fíjate en el giro, de 0:05 a 0:13: frena, baja la cadera y empuja. No trae el slalom.', 'rótulos en español');
  /* Barra */
  pon('postura', '-X7z4Zxv464', 'S4S - Preparación física', 'Mira del 1:00 al 1:40, con el cuerpo recto. En el 0:41 lleva los pies delante: es nulo.');
  pon('bajadas', '-gWX9XacAl0', 'Kranos Calistenia', 'En el vídeo no hay salto. Tú: salto desde el cajón, 2 s arriba y 5 s bajando.');
  pon('remo', 'nUNm1UNIK7Q', 'Vitar Club', 'El vídeo usa una máquina con raíles: te vale una barra fija a la altura de la cintura.');
  pon('colgadaEstirados', 'q8EYTEFs1MQ', 'Calixpert', 'Fíjate desde 0:24: hombros abajo y quieta. En el vídeo adelanta los pies: no hace falta.', 'inglés, con doblaje automático');
  pon('colgada90', 'a8IrlMO-0wY', 'Calixpert', 'La postura sale en 0:36. Tú, además, apoyas las punteras en el cajón a partir del segundo 2.', 'inglés, con doblaje automático');
  CR.video = function (id) {
    var v = V[id]; if (!v || !/^https:\/\//.test(v.url)) return '';
    return '<div class="te-ej-f cr-vid"><a class="btn sec" href="' + esc(v.url) + '" target="_blank" rel="noopener noreferrer">' + PC.icon('video', 'sm') + 'Ver vídeo</a><small>' + esc(v.canal + ' · ' + (/^(sin|rótulos) /.test(v.idioma) ? '' : 'en ') + v.idioma) + '</small>' + (v.nota ? '<p>' + PC.uds(v.nota) + '</p>' : '') + '</div>';
  };
})();
