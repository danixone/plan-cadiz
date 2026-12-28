/* 49_ej_figuras.js · figuras de técnica en 3D. Lo escribe integrar.py (carpeta privada, trabajo-28-12/figuras): no se edita a mano.
   Cuerpo: MakeHuman (CC0). Las máquinas están dibujadas para este plan. Rojo, el músculo que manda; violeta, los que ayudan. */
(function () {
  'use strict';
  var EJ = window.PC.EJ;
  EJ.FIGURAS = {"jalon":{"vistas":[{"nombre":"Desde atrás","ancho":780,"alto":1000,"fotos":["img/tecnica3d/jalon/tres_cuartos_inicio.webp","img/tecnica3d/jalon/tres_cuartos_final.webp"]},{"nombre":"De lado","ancho":780,"alto":1000,"fotos":["img/tecnica3d/jalon/lado_inicio.webp","img/tecnica3d/jalon/lado_final.webp"]}],"musculos":{"principales":["Dorsal ancho"],"ayudan":["Bíceps","Espalda alta","Deltoides posterior","Antebrazo"]}},
    "peso-muerto-rumano":{"vistas":[{"nombre":"Desde atrás","ancho":900,"alto":1000,"fotos":["img/tecnica3d/peso-muerto-rumano/tres_cuartos_inicio.webp","img/tecnica3d/peso-muerto-rumano/tres_cuartos_final.webp"]},{"nombre":"De lado","ancho":900,"alto":1000,"fotos":["img/tecnica3d/peso-muerto-rumano/lado_inicio.webp","img/tecnica3d/peso-muerto-rumano/lado_final.webp"]}],"musculos":{"principales":["Isquiotibiales","Glúteo mayor"],"ayudan":["Lumbares","Antebrazo"]}}};
})();
