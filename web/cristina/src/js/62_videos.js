/* 62_videos.js · un vídeo de técnica por ejercicio de Cristina. Son enlaces a la página original de cada canal: aquí no se copia ni se incrusta nada.
   La clave es el id de la ficha: el de plan.ejercicios en Carrera y el de plan.guias en Barra. Sin vídeo elegido y visto, no hay botón.
   nota: lo que el vídeo hace distinto o no cuenta; manda la ficha. idioma: «español», «inglés, con doblaje automático», «sin voz» o «rótulos en español». */
(function () {
  'use strict';
  var PC = window.PC, CR = PC && PC.CR; if (!CR) return;
  var V = CR.VIDEOS = CR.VIDEOS || {}, esc = PC.esc;
  function pon(id, yt, canal, nota, idioma) { V[id] = { url: 'https://www.youtube.com/watch?v=' + yt, canal: canal, idioma: idioma || 'español', nota: nota || '' }; }
  /* Carrera */
  /*@CARRERA@*/
  /* la agilidad de mientras no llega el kit */
  pon('agilidad', 'SGGUgbHbbdM', 'Javier Suárez', 'Fíjate en el giro, de 0:05 a 0:13: frena, baja la cadera y empuja. No trae el slalom.', 'rótulos en español');
  /* Barra */
  /*@BARRA@*/
  CR.video = function (id) {
    var v = V[id]; if (!v || !/^https:\/\//.test(v.url)) return '';
    return '<div class="te-ej-f cr-vid"><a class="btn sec" href="' + esc(v.url) + '" target="_blank" rel="noopener noreferrer">' + PC.icon('video', 'sm') + 'Ver vídeo</a><small>' + esc(v.canal + ' · ' + (/^(sin|rótulos) /.test(v.idioma) ? '' : 'en ') + v.idioma) + '</small>' + (v.nota ? '<p>' + PC.uds(v.nota) + '</p>' : '') + '</div>';
  };
})();
