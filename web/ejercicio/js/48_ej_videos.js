/* 48_ej_videos.js · un vídeo de técnica por ejercicio. Son enlaces a la página original de cada canal: aquí no se copia ni se incrusta nada.
   Elegidos y vistos el 28 y el 29-12-2026. La clave es el id del ejercicio (el de su ficha o, si no tiene, el que le da derivar_ej.py).
   nota: lo que el vídeo hace distinto o no cuenta; manda la ficha. */
(function () {
  'use strict';
  var EJ = window.PC.EJ, V = EJ.VIDEOS = EJ.VIDEOS || {}, VC = 'Vitar Club', DL = 'DrVíctorLópez', BA = 'be Aesthetic by Rodrigo Oscos', ML = 'Método Lázaro', LL = 'Live Lean TV',
    ING = 'inglés, con doblaje automático al español';
  function pon(id, yt, canal, nota, idioma) { V[id] = { url: 'https://www.youtube.com/watch?v=' + yt, canal: canal, idioma: idioma || 'es', nota: nota || '' }; }
  /* torso A */
  pon('jalon', 'YhUPIm4scdA', VC, 'En el vídeo el agarre es más ancho: el tuyo, solo algo más que los hombros.');
  pon('press-pecho-maquina', 'dEU3sG6dHrE', VC, 'El vídeo pide aguantar el aire al empujar: tú, suéltalo.');
  pon('remo-polea-baja', 'nwdptbhYjTw', DL, 'Puede que no tenga voz: fíjate en la espalda.');
  pon('press-militar', 'kkx-pWp1DyQ', VC, 'Empieza con los agarres por encima de los hombros, sin llegar a las orejas.');
  pon('curl-scott', 'g7hiWfUH6i8', LL, 'No habla del asiento: ajústalo como pone aquí.', ING);
  pon('triceps-cuerda', 'Fv7v6IAHc0I', VC, 'Puedes inclinar un poco el tronco, como en el vídeo, si no te balanceas.');
  pon('rodillas-silla', '7KDDZtaUaxw', LL, 'Fíjate en el final de la subida: ahí se enrolla la pelvis.', ING);
  pon('pallof', 'W8Yf1uyUnoM', VC);
  pon('plancha-frontal', 'ntSGetPfJJo', VC, 'Los codos, debajo de los hombros: así se empieza.');
  /* pierna */
  pon('sentadilla-palanca', 'lCbo00DRK1E', DL, 'No explica los pies ni hasta dónde bajar: eso, como pone aquí.');
  pon('peso-muerto-rumano', 'XRorQ2prkck', VC);
  pon('extension-cuadriceps', '6n3nX8EvgE4', DL, 'No habla del eje de la rodilla: colócate como pone aquí.');
  pon('curl-femoral', '9xbBr5Ytl8c', VC, 'No dice dónde va la rodilla: justo pasado el borde del banco.');
  pon('abductor', 'xTHl7omVigM', BA, 'Añade una pausa con las piernas abiertas: aquí no hace falta.');
  pon('gemelo-sentado', '-ClDK8lLPas', VC, 'Suelta el seguro al empezar y ponlo antes de levantarte.');
  pon('talon-una-pierna', 'Igx6J9miE10', BA, 'No da el ritmo: dos segundos abajo y uno arriba.');
  pon('crunch-inverso', 'zYoc8Hy9g_U', LL, 'Es el mismo banco, con la cabeza arriba.', ING);
  pon('lenador', 'LZiVz6fanjo', VC, 'En el vídeo giran también la cadera y el pie de atrás: tú, los pies quietos.');
  pon('crunch-declinado', '0sp9meenwmc', 'Sergio Tejeda', 'El vídeo sube solo 10-15 cm: tú puedes algo más, sin llegar a sentarte.');
  /* torso B */
  pon('dominadas-lastradas', 'NZtGpkOJ_Js', VC, 'La técnica empieza en el 0:21 y los errores, en el 1:09.');
  pon('press-banca', 'qElGrROOpjo', VC, 'Baja la barra a la parte baja del pecho, no a los pezones.');
  pon('remo-t', '0m8Cw0fHPQw', LL, 'Cuando la pantalla se parte en dos, lo tuyo es lo de la izquierda.', ING);
  pon('fondos', 'dB0zkx0u_Ww', ML, 'Va con rótulos, quizá sin voz. Pide no estirar del todo arriba: tú, estira.');
  pon('elevaciones-laterales', 'aVa9ce3SlSA', VC, 'Si inclinas un poco el tronco, como en el vídeo, que se quede quieto.');
  pon('curl-inclinado', 'RlxecLrbgP8', VC, 'Tu respaldo, a 45-60°: en el vídeo parece más vertical.');
  pon('triceps-sobre-cabeza', 'Z8Qmv4ByV14', VC, 'Tu polea, a la altura de la cabeza o algo más abajo, diga lo que diga el vídeo.');
  pon('piernas-colgado', 'jwGwRgeKSO8', BA, 'Fíjate en el final de la subida: ahí se enrolla la pelvis.');
  pon('crunch-maquina', 'SpeCtsXs40I', ML, 'Su máquina no es como la tuya: colócate como pone aquí. Puede que no tenga voz.');
  pon('plancha-lateral', 'kyOeSuh7LLo', VC);
  /* los que esperan a la Fase 2 */
  pon('press-inclinado-mancuernas', 'ULxNmcGpzA0', DL, 'En el vídeo estira los brazos del todo arriba: tú, casi.');
  pon('bulgara', 'rLJ9yBuYbIE', DL, 'En el vídeo lleva una sola mancuerna: tú, una en cada mano.');
  pon('face-pull', 'pOnCGyrDdRk', BA, 'En el vídeo la polea está más alta: la tuya, a la altura de la cara.');
  pon('peso-muerto-hexagonal', 'ngwEa50dG00', VC, 'La barra va sin discos y sobre dos tacos: el movimiento es el mismo.');
  pon('hip-thrust', 'lum_ZjX0lLo', VC, 'Arriba, en el vídeo mira al techo: tú, la barbilla hacia el pecho.');
  pon('sentadilla-hack', 'IX7X1vmrsgY', BA, 'En el vídeo baja algo más: tú, hasta que los muslos queden paralelos a la plataforma.');
  pon('sissy', 'EWsG5jS550I', 'Whiting Fitness Gym', 'Dura 13 segundos. Las manos van al pecho: las tuyas, a los agarres al llegar abajo.', 'sin voz');
  pon('extension-lumbar', 'MpBAD9a3uD4', DL);
})();
