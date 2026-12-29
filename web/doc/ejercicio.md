# La página de Daniel (`web/ejercicio/`)

Desde el 28-12-2026. Sustituye a la del examen (`web/src/`), que ya no se publica. Qué hay en cada pantalla y las normas de diseño están en `CLAUDE.md`, apartado «LA WEB»; aquí, cómo está hecha y cómo se prueba.

## 1. Archivos

| Sitio | Qué es |
|---|---|
| `ejercicio/pagina.json` | La lista de todo lo que entra: CSS por capas, JS en orden, vistas y límite de tamaño. Lo que no está en la lista no se carga |
| `ejercicio/shell.html`, `ejercicio/views/*.html` | Cabecera, menú y el hueco de cada pantalla |
| `ejercicio/js/20_ej_base.js` | `PC.EJ`: lee el día y guarda lo apuntado. No pinta |
| `30_ej_hoy.js` · `35_ej_sesion.js` · `40_ej_plan.js` · `48_ej_videos.js` · `50_ej_tecnica.js` · `60_ej_registro.js` · `70_ej_voy.js` | Hoy · la sesión en marcha · Plan · enlaces a los vídeos · Técnica · Registro · Cómo voy |
| `piel/css/` | Colores, letra, tarjetas y botones, comunes con la página de Cristina |
| `piel/js/` | La figura en 3D de un ejercicio (`PC.figura`), común con la página de Cristina |
| `src/js/00_core.js`, `src/js/99_arranque.js`, `src/css/10_sistema.css` | Lo único que comparte con la del examen |
| `herramientas/derivar_ej.py` | Convierte los textos de `plan.calendario` en números y pasos con temporizador |

`python3 web/build.py` monta esta página en `web/out/index.html`; con `--pagina src`, la del examen en `web/out/examen.html`. `sh web/instalar.sh` construye, valida, cifra y deja el resultado en `docs/`.

## 2. Datos

### 2.1 Lo que recibe la página nueva (`PC.D`, el bloque `<script id="datos">`)

| Dato | Cómo se lee | Quién lo usa |
|---|---|---|
| `plan.calendario` (hasta el 14-2) | `PC.EJ.dia(iso)`, que por dentro usa `PC.cal.dia(iso)` | Hoy, Plan |
| `plan.plan2027.semanasSiguientes` (8 semanas, del 15-2 al 11-4) | Directo. `PC.cal` **no** las conoce hasta que pasen al calendario | Plan |
| `plan.sesionesTipo.gimnasio` (12 plantillas, 116 ejercicios) | `PC.EJ.plantilla(st)`, `PC.EJ.bloques(st)` | Hoy, Sesión, Técnica, Registro |
| `plan.tecnicaGimnasio` (29 fichas) y `plan.plan2027.fichasEnEspera` (8) | `PC.EJ.ficha(id)` | Técnica |
| `plan.plan2027.reglas` (12: `id`, `titulo`, `texto`) | `PC.EJ.reglas` | Plan |
| `plan.estructuraSemanal` (7 días) | Directo | Plan, semana tipo |
| `historial` | `PC.EJ.dia(iso).hist` | Plan (hoja del día), Hoy |
| Pendientes y avisos vigentes | `PC.web.pendientes()`, `PC.web.avisos(donde)` | Plan, Hoy |
| `derivados.ej` | Lo escribe `derivar_ej.aplicar`; lo lee `PC.EJ` | Hoy, Sesión |

**`derivados.ej`** = `{desde: "2026-12-28", dias: {fecha: ficha}}`.

- **Carrera:** `{forma, min, trote, techo, numeros: [{v, l}], pasos: [{t, d, timer}]}`. `timer`, en segundos; sin `timer`, el paso se pasa a mano (rectas y 200). `forma`: `pausas`, `suave`, `rodaje`, `test` (con `test: "T0"`), `rapidos`, `bloques` o `acompanada` (la del 21-1 con Cristina, sin pasos). Si el objetivo dice de qué depende algo de ese día («solo si se cumple…», «si los 200 aún no han entrado…», «sin banda ese día…»), esas frases van literales en `cond` y salen en un aviso, encima de «Empezar» y en la hoja del día. Los límites que cortan (recta por debajo de 20 s, 200 por debajo de 0:42, pulso a 172) van dentro de su paso.
- **Fuerza:** `{rampa, deja, series, notas, cond}`. `cond`: las frases del objetivo que dicen qué se hace si algo falla («Si el Arsenal cierra…», «Si la prueba de cargas de torso B…»), literales; salen en un aviso encima de «Empezar». `deja`: `{clave: n}`, las repeticiones que ese día se dejan en reserva en cada ejercicio con peso. `series`: `{clave: n}`, solo si el objetivo cambia las de la plantilla (el 1-1, la plancha lateral una vez por lado). `notas`: `{clave: frase}`, lo que el objetivo dice de un solo ejercicio («El rumano empieza con la barra sola»): sale en su panel, con una chincheta. `rampa: {max, para, dos, uno, diez}`, si ese día hay prueba de cargas. `max`: series como mucho. `para`: con esa reserva o menos, esa es la serie de prueba. `dos`: con esa reserva o más, dos escalones (`null` si el día no lo dice). `uno`: si con reserva se sube un escalón. `diez`: si con barra o discos y 10 o más en reserva se pueden subir dos (el aviso lo dice; en placas y mancuernas, no).
- **Sin ficha, o `pasos` vacío:** se enseñan `sesion` y `objetivo` tal cual.

**Valores que hay que saber pintar** (contados en `datos/plan.json`): `series` = `1`, `2`, `3` o `rampa`; `reps` = `10`, `8-10`, `8-12`, `8-15`, `10-12`, `10-15`, con `por lado` o `por pierna`, `30-60 s`, `20-45 s por lado`, `dejando 2`, `según la prueba` y `las de la prueba − 2`; `descanso` = `1 min`, `1:15`, `2 min`, `2:30` o nada (el primero de cada superserie). Las plantillas `…T` no traen duración ni superseries. No existe «Pierna B». Sin ficha de técnica: plancha frontal, plancha lateral y crunch inverso.

### 2.2 `PC.EJ`: lo que ofrece la base (`ejercicio/js/20_ej_base.js`)

| Función | Devuelve |
|---|---|
| `PC.EJ.dia(iso)` | `null` fuera del plan, o `{iso, k, st, titulo, mod, detalle, sesion, objetivo, hora, lugar, min, trote, techo, forma, cond, numeros, pasos, rampa, deja, nser, calentamiento, prioridad, nota, semana, fase, estado, hist}`. `k`: `fu` fuerza, `ca` carrera, `me` control, `de` descanso. `st`: la plantilla (`torsoAT`…). `mod`: «prueba de cargas» o «descarga», sacado de `sesion`; vacío los demás días. `nota`: la de la semana |
| `PC.EJ.plantilla(st)` | `{st, titulo, corto, detalle, min, calentamiento, prioridad, lugar}`. `torsoA0`, `torsoAT` y `torsoAD` heredan el título de `torsoA`. La duración no se hereda: si falta, `null` |
| `PC.EJ.bloques(st)` | `[{n, clave, id, nombre, ficha, k, modo, series, reps, repsMin, repsMax, porLado, descansoS, par, detalle}]`. `modo`: `rampa`, `fijo`, `tiempo` o `libre`. `k`: `fu` o `co` (core). `ficha`: id o `null`. `par`: la clave del otro ejercicio de la superserie |
| `PC.EJ.nSeries(b, d)` · `PC.EJ.pareja(b, st)` | Cuántas series tocan ese día · el otro ejercicio de la superserie, o `null` |
| `PC.EJ.pauta(b, d)` | La etiqueta de un ejercicio, la misma en Hoy, Plan y Técnica: «3 × 8-12» o, en la prueba de cargas, «hasta 5 × 10». Si el entrenador le ha dicho otras repeticiones para ese día (`toca`), esas |
| `PC.EJ.toca(iso, id)` · `PC.EJ.carga(b, d)` · `PC.EJ.reps(b, d)` | Lo que el entrenador le dice para un ejercicio de un día, `{p, u, r, n}` o null; su peso en texto («12,5 kg por lado»); y las repeticiones de ese día, suyas o de la plantilla. Sale en la fila de Hoy, en la hoja de Plan y dentro del ejercicio, con el peso ya puesto en la casilla. En los ejercicios en rampa (las pruebas de cargas) no se usa; en los demás de ese día, sí. Un peso va siempre con su unidad y las repeticiones son «8», «12-15» o «40 s» (`tocaBien`): con otra cosa, ni se pega ni se enseña. `margen(b, d)` da esas repeticiones en cifras, `[12, 15]`: con ellas empieza el botón + y se para sola la plancha |
| `PC.EJ.fase(titulo)` | `{fase, nombre, bloque, n, de, descarga, texto}` |
| `PC.EJ.ficha(id)` · `PC.EJ.reglas` · `PC.EJ.desde` | Ficha o `null` · las 12 reglas · `"2026-12-28"` |
| `PC.EJ.leer(iso)` · `PC.EJ.guardar(iso, fn)` | Lo apuntado ese día (3.4). `guardar` lanza `ej:cambio` en `document` con la fecha en `detail` |
| `PC.EJ.gancho(nombre, fn)` · `PC.EJ.correr(nombre, …)` | Apuntar una función · llamarlas todas, en el orden de `pagina.json`. Si una falla, sigue con las demás |
| `PC.EJ.aviso(txt, {accion, alPulsar, ms})` | Aviso con botón («Deshacer»). `PC.toast` no admite botones |
| `PC.EJ.lista(texto)` · `PC.EJ.objetivo(d)` | Un texto largo del plan, en puntos: una frase por línea, sin quitar palabras · el objetivo sin las frases que ya salen en el aviso de `cond` |
| `PC.EJ.raro(serie)` | Un número imposible (placa por encima de 200, 400 kg, 100 repeticiones, 900 s), con su aviso, o `null`. Lo miran Hoy y Registro antes de guardar |
| `PC.EJ.reserva(…)` · `tocaReserva(…)` | El campo de la reserva, seis botones de 0 a «5+», el mismo en Hoy y en Registro |
| `PC.EJ.viejo(iso)` | Lo que escribió ese día en la página del examen (`pc-ses-FECHA`: pesos y nota), o vacío. Sale en Hoy, en Registro y en la copia, en la parte privada |
| `PC.EJ.unidad(id)` | Cómo se cuenta el peso: lo que él eligió en «Máquina» o, si no, la de partida (tabla `DEF`). La misma en Hoy y en Registro |
| `UNI, peso, coma, ajuste, ajustar, cargas, ultima, registrada, hecha` | Unidades, formato de un peso, ajustes por máquina, series de una máquina en todos los días (`f`, el día del plan, que es la clave; `h`, el día en que las hizo), la última vez, lo que dice el historial de ese día (`si`, `no` o nada) y si está hecho (`si`, `medias`, `no`): manda el «hecha» del historial; si dice que no, o no hay nada, manda el móvil, porque pudo hacerla después de que se apuntara la falta |
| `PC.EJ.enCurso()` · `enCurso(iso)` | La sesión de otro día que está haciendo hoy, si es la última que tocó; si no, `null` · si ese día es una de esas |
| `PC.EJ.hoy` | `iso, pintar, cabecera, semana, abierto, abrir, ir, cabeza, plegable, plega, pildoras` |

### 2.3 Ganchos y eventos

La cabecera de `30_ej_hoy.js` es la referencia. `d` es `PC.EJ.dia(iso)`; `b`, un elemento de `PC.EJ.bloques`.

| Gancho | Dónde sale | Quién lo usa |
|---|---|---|
| `botonesDia(d)` | Cabecera del día | Sesión: «Empezar», «Seguir», «Terminar» |
| `antesLista(d)` | Plegables entre la cabecera y la lista | Sesión: «Antes de empezar» |
| `resumenBloque(b, d)` | Sustituye a la pauta en la fila | Sesión: lo hecho |
| `panelBloque(b, d)` | Lo primero dentro de un ejercicio abierto | Sesión: las series |
| `detalleBloque(b, iso)` | Lo último dentro del ejercicio | Libre. El enlace a la ficha lo pone Sesión; si otro módulo pone aquí el suyo, Sesión se calla |
| `finLista(d)` | Tarjeta detrás de la lista | Sesión: «Cómo fue» y copiar |
| `ladoDia(d)` | Tarjetas detrás de la semana | Libre |
| `pintado(d)` · `abreBloque(id, iso)` | No pintan: avisan de que Hoy se ha pintado o de que se ha abierto un ejercicio | Sesión |
| `fichaTecnica({id, nombre, ficha, bloque, iso})` | Debajo de la pauta, en la ficha de Técnica | Sesión o Registro, si quieren enseñar ahí la última carga |
| Evento `ej:cambio` | – | Quien pinte algo apuntado |
| Evento `pc:vista` (del núcleo) | – | El menú; `detail` = `{vista, sub, partes, hash}` |

Dueños de los elementos: `#ej-menu`, `#ej-fase` y `#ej-toast`, la base; `#ej-cron` (franja del reloj), solo Sesión; `#ej-hero`, `#ej-lista`, `#ej-week` y `#ej-lado`, Hoy; `.sheet` y `#focus`, el núcleo (`PC.sheet`, `PC.focus`). Los `id` de cada fila son estables: `#ej-x-<id>`, `#ej-m-<id>`, `#ej-re-<id>`. Ningún selector de estilo se repite entre módulos: cada uno usa su prefijo, y así tiene que seguir.

### 2.4 Lo que se guarda en el móvil

Todo con `PC.store`, que pone solo el prefijo `pc-` (`00_core.js:112`). **Ninguna clave vieja se renombra, se migra ni se borra.**

| Clave nueva | Contenido | Quién escribe |
|---|---|---|
| `pc-ej-dia-AAAA-MM-DD` | Todo lo apuntado ese día (abajo) | Sesión. Registro, para las cargas de una fecha pasada |
| `pc-ej-ajustes` | `{<id>: {u, barra, asiento, salto}}`: cómo se cuenta el peso en cada máquina, qué barra, el asiento y cuánto suman los botones − y +. Sin `salto` escrito, en las máquinas de placas suman la menor diferencia entre las que ha apuntado en ellas (`PC.EJ.salto`) | Sesión y Registro |
| `pc-ej-peso` | `[{f, kg, bascula, t}]` | Registro |
| `pc-ej-medidas` | `[{f, cm: {ombligo, abdomenBajo, cuello, …}, t}]` | Registro |
| `pc-ej-tests` | `[{f, tipo: 'carga' o 'base', …, t}]` | Registro |
| `pc-ej-toca` | `{<fecha>: {<id>: {p, u, r, n}}}`: el peso, las repeticiones y una nota para cada ejercicio de un día. No se escribe en la página: llega en el bloque que el entrenador manda por el chat | «Pegar» |
| `pc-ej-pend` | `{v: 1, m: {<id>: 0 o 1}}`: pendientes marcados. Lo marcado en `pc-pend` se lee y no se toca | Plan |
| `pc-ej-crono`, `pc-ej-plancha`, `pc-ej-borrador` | Relojes en marcha y la serie a medio escribir | Sesión |
| `pc-ej-anterior` | Lo que había antes del último «Pegar». No entra en la copia | Registro |

**La forma de un día** (la referencia es el comentario de `20_ej_base.js`):

| Rama | Campos |
|---|---|
| `ini`, `fin` | Hora de empezar y de acabar, en milisegundos. `fin` lo pone el último ejercicio o «Terminar aquí», que deja el día a medias. Al seguir después, o tras más de una hora sin apuntar nada, `ini` se corre lo que duró la pausa: la duración es la de entrenar. Si salen menos minutos que series, lo medido es el rato de escribirlas y no se dice. Corregir una serie después de «Terminar aquí» no reabre la sesión; borrar la única que tenía un ejercicio deja de darlo por hecho |
| `luego` | `1` si la apunta ya hecha («Ya la he hecho» o, en un día pasado, «Apuntar la de ese día»; en fuerza): sin descansos, sin pitidos y sin duración, y la copia lo dice. «La hago ahora» lo quita, también con series ya apuntadas. En una prueba de cargas, de memoria basta la reserva de la última serie: si falta, se pide al pasar a otro ejercicio y al terminar |
| `chat` | `1` en un día que ha escrito el entrenador con las series que él le contó por el chat (llega en su bloque). Al pegarlo no se suman a las que él haya apuntado en la página: en cada máquina valen las suyas y el bloque pone solo las que faltan |
| `en` | El día en que hace de verdad la sesión de otro («Hacerla hoy»): sale en las que faltan de la última semana y en las de los dos días siguientes. En una carrera que se quedó a medias, empieza de cero. Desde ahí todo va como si fuera la de hoy, y la copia, Registro, Técnica y «Cómo voy» dicen el día en que la hizo. Lo guardado no cambia de clave: sigue en el día del plan. Si el día pasa y no apuntó nada, vuelve a su fecha |
| `ca.hueco`, `ca.duda`, `ca.corto`, `ca.corta`, `ca.resto` | `duda`: el reloj llegó al final con la página parada (más de 2 min sin latir) y se le pregunta si la hizo entera; hasta que conteste no se apuntan los minutos. Si la carrera acaba en un paso sin tiempo (las elevaciones de los sábados), eso mismo queda en `hueco` y se pregunta al tocar «Hecho». `corto`: dijo que no. `corta`: hizo la versión corta que da el objetivo para las piernas cargadas; cuenta como hecha, y solo sale en lo privado. Vale también para el día en que lo rápido (rectas, 200 o bloques) aún no tocaba. `resto`: solo faltó tocar «Hecho» en el último paso, sin reloj, y se cerró sola otro día con sus minutos |
| `ej.<id>` | `{series: [{p, u, b, r, rir, seg, seg2, t, c}], hecho}`. `p`, peso o lo que marca la placa (en sus máquinas, kilos); `u`, unidad; `b`, qué barra; `r`, repeticiones; `rir`, reserva (5 = «5 o más»); `seg` y `seg2`, segundos de una plancha, por lado; `t`, cuándo se apuntó, que además la identifica; `c`, cuándo se corrigió. Corregir o borrar una serie vuelve a mirar si el ejercicio está acabado |
| `ca` | La carrera en marcha: `{f, est: 'va' o 'fin', i, …, ok}`. `ac`, los segundos en total, no cuenta el último paso si no lleva tiempo. Solo hay una en marcha a la vez, y al cambiar de día se suelta: queda a medias. `vuelve: {i, l, ac, tr, sal, min}`: por dónde iba al tocar «Terminar» a mitad. Durante dos horas la cabecera ofrece «Seguir por donde ibas», que vuelve a ese segundo; lo que pase entre medias no cuenta, como en una pausa, y los minutos que se apuntaron solos (`min`) se quitan y se suman otra vez al acabar |
| `antes` | `{sueno (minutos), sintomas: ninguno, encima o debajo, talon, cintillo, andar, elevaciones, saltitos}`. Es de la mañana en que se hace la sesión: la de otro día que pasa a hoy lee y escribe el de hoy, y un día pasado no bloquea. La que adelantó y dejó a medias, al seguirla en su fecha vuelve a ser de su fecha (`en` se borra); si la acabó otro día, el apartado dice de cuál es |
| `fue` | `{min, ritmo, fcm, fcx, sobre, con: banda o muneca, cintillo, talon, molestias, donde, nota}` |

Lo que no se apunta no está: no se guardan ceros de relleno.

**Unidades.** El móvil usa `placa, lado, barra, mano, disco, lastre, cuerpo`; el registro privado, `placa, kg-lado, kg, kg-mano, kg-disco, lastre, cuerpo`. La traducción está en un solo sitio, `60_ej_registro.js` (tablas `DE` y `A`). Si se añade una unidad, se añade en los tres.

**Claves viejas.** `pc-tema`, `pc-sonido` y `pc-sol` las usa el núcleo. `pc-ses-FECHA` **solo se lee**: `fue.pesos` es el texto libre de la web anterior. No se tocan `pc-sem-`, `pc-cond-`, `pc-dom-`, `pc-cir-`, `pc-prueba`, `pc-graf`, `pc-reparto`, `pc-bloqueC`, `pc-reg`, `pc-pend`, ninguna `cr-…`, ni las del candado (`puerta`, `puerta-t`).

### 2.5 Rutas

| Ruta | Pantalla |
|---|---|
| `#hoy` · `#hoy/AAAA-MM-DD` | Hoy, u otro día |
| `#plan` · `#plan/AAAA-MM-DD` · `#plan/calendario` · `#plan/semana` · `#plan/reglas` · `#plan/reglas/<id>` · `#plan/pendientes` | Plan; la fecha abre la hoja de ese día |
| `#tecnica` · `#tecnica/torsoA` (`piernaA`, `torsoB`) · `#tecnica/ej/<id>` | Índice por sesión y ficha. |
| `#marcas/registro` · `#marcas/registro/peso` (`medidas`, `cargas`, `tests`) | Registro |
| `#marcas` | Cómo voy |

Registro y Cómo voy comparten la vista `marcas` porque el núcleo tiene cuatro vistas fijas (`00_core.js:1070`). Consecuencia: el núcleo guarda **una** posición para las dos. Al pasar de una a otra, su `show` tiene que subir arriba y devolver `true`.

### 2.6 Copiar todo y pegar

**Copia** `{"formato": "plan-cadiz-copia", "v": 1, "fecha": "…", "claves": {"pc-…": "<texto tal cual>"}}`, con lo que haya en `localStorage` en crudo:

- Entran todas las `pc-…`, también las viejas.
- Quedan fuera `pc-ej-anterior` y, porque son relojes en marcha y un borrador, `pc-ej-crono`, `pc-ej-plancha` y `pc-ej-borrador`.
- Nunca entran `cr-…` ni las del candado (`puerta`, `puerta-t`): el código de acceso no puede salir en una copia.

**Pega** solo si el formato y la versión cuadran, y antes de escribir enseña qué trae. Qué hace con cada clave (`mezcla` y `analiza`):

| Clave | Si no estaba | Si estaba y es distinta |
|---|---|---|
| `pc-ej-peso`, `pc-ej-medidas`, `pc-ej-tests` | Entra | Se juntan por fecha; en la misma fecha gana la `t` más alta |
| `pc-ej-dia-…` | Entra | Las series se juntan por su `t`, nunca por su puesto: la misma es una sola (vale la corregida después) y las demás entran todas; en `antes` y `fue`, manda lo del móvil y lo pegado rellena lo que falte |
| `pc-ej-ajustes` | Entra | Máquina a máquina y campo a campo; manda lo del móvil |
| `pc-ej-toca` | Entra | Día a día y ejercicio a ejercicio; manda lo pegado, que es lo último que ha dicho el entrenador |
| Las demás (`pc-ej-pend`, `pc-tema`, las viejas…) | Entra | No se tocan, salvo que Daniel marque que también quiere las distintas |

Guarda antes `pc-ej-anterior` y ofrece deshacerlo.

### 2.7 Palabras que el código nuevo no puede llevar

El validador da **error** con `pc-tab` fuera del borrado, con `FIG`, `FOTOS` o `DIADET` sueltas y con `raw.githubusercontent.com` (`validar_web.py:340-350`). Da **aviso** con `figs(`, `FOTO_BASE`, `fotos(`, `bindFotos`, `FICHAS`, `CAL_LARGO`, `CAL_CORTO`, `SABCOMP`, `drawSueno`, `drawCarga`, `drawTrote`, `drawMil`, `drawDom`, `bindHit`, `'s-mil'`, `'s-dom'` y `'s-cir'` (`:59-60`). Tampoco `</script` ni, en CSS, `@import`, `@layer` o `!important`. Textos sin exclamaciones ni frases de ánimo.

### 2.8 Vídeos y figuras

- `EJ.VIDEOS[id] = {url, canal, idioma, nota}`, en `48_ej_videos.js`. Solo enlaces `https` a la página original. `idioma`: `es`, `en` u otro texto. `nota`: lo que el vídeo hace distinto de la ficha, que es la que manda.
- `EJ.FIGURAS[id] = {vistas: [{nombre, ancho, alto, fotos: [inicio, …, final], mov, nota}], musculos: {principales, ayudan}, rotulos, comparar}`, en `js/49_ej_figuras.js`. Las pinta un módulo común a las dos páginas, `web/piel/js/30_figura.js`: las fotos salen de una en una, sin fundirse, con un botón por postura y «Ver el movimiento», que en las vistas sin vídeo va y vuelve tres veces. Con `comparar: 1` son dos posturas sueltas, sin movimiento, y `rotulos` les cambia el nombre («Base» y «Más difícil»). Sin datos no se pinta nada.
- **La primera vista es la que mejor enseña el músculo principal:** es la que sale en el móvil, a todo el ancho y con un botón para la otra, y la del mosaico. Desde 900 px salen todas a la vez, una al lado de otra; si las vistas son muy apaisadas (más del doble de anchas que de altas, como las planchas), una debajo de otra (clase `apa`). `musculos` es la leyenda de lo que va pintado: rojo, el que manda; violeta, los que ayudan. Un músculo que en el móvil quedaría en cuatro puntos va además ampliado en un círculo dentro de la propia imagen, que también sigue al movimiento, y la `nota` de esa vista lo dice.
- **Con `mov: 1`, la vista se mueve en vídeo** (aprobado por Daniel el 28-12-2026): al lado de las fotos hay dos MP4 cortos, uno por tema, con el fondo de la tarjeta dentro (`lado_claro.mp4` y `lado_oscuro.mp4`; H.264 sin pista de sonido, 1 s de esfuerzo y 2 s de vuelta, salvo que la ficha pida otro ritmo; 300 KB como mucho; sin el nombre del programa con que se hicieron). Se piden al ir a verlos, se mueven solos mientras están a la vista, de una figura en una, y se paran con «⏸ Parar» o al tocar una postura; el botón no dice «Parar» hasta que algo se mueve. Sin red, o si el iPhone está en ahorro de batería, se quedan las fotos; si el botón se toca y en 2,5 s no ha bajado el vídeo, pasan las fotos. Con «Reducir movimiento» solo se mueven al tocar el botón. Las pruebas: `r9_figuras.json` (lo normal), `r10_figuras_lentas.json` (red lenta, dos cambios de tema seguidos, girar el móvil) y `r11_videos.json` (un caso por figura con vídeo: se cargan, se mueven y miden lo que su foto). Las de Cristina, en `web/cristina/qa/figuras.json`, `videos.json`, `hoy.json` (el botón para empezar arriba, la fecha sin cortar y «Cómo llegas hoy») y `tecnica.json` (las fichas de texto: números pegados a su unidad, el recorrido del circuito como el gráfico del BOE y los enlaces a los vídeos): `qa_safari.py --pagina <página> --casos <archivo>`, con una página hecha con `construir.py --hoy 2026-12-30 --salida web/cristina/out/p30.html`. Las dos listas de vídeos se rehacen al añadir uno (`videos_casos.py` y `videos_cr.py`, con lo que los dibuja). Si cambia `--surface-2`, hay que rehacer los vídeos.
- Las imágenes y los vídeos están en `docs/img/tecnica3d/<id>/` (las fotos, WebP con transparencia, 46 KB como mucho cada una, sin metadatos): no van cifrados, así que en ellos no puede salir nada de Daniel ni del gimnasio, tampoco un letrero. `49_ej_figuras.js` **no se edita a mano**: lo escribe `integrar.py`, que está con lo que los dibuja (Blender, cuerpo de MakeHuman con licencia CC0, máquinas propias) en la carpeta privada, `trabajo-28-12/figuras/`. Cómo se hace una figura nueva o se cambia una, paso a paso: `trabajo-28-12/LEEME.md`, en esa misma carpeta.

## 3. Lo apuntado y la privacidad

Lo que Daniel apunta se queda en su móvil: la página no lo envía a ningún sitio. «Copiar para el entrenador» lo saca en dos bloques rotulados, `PÚBLICO` y `PRIVADO: solo a la carpeta privada`. La conversación principal escribe lo público en `datos/historial.json` y lo privado en el registro de la carpeta privada, que la página no lee.

### 3.1 Comprobación contra fugas: `herramientas/privacidad_ej.py`

`python3 herramientas/privacidad_ej.py` sale con 1 si encuentra algo. Mira lo escrito desde el 28-12-2026:

| N.º | Dónde | Qué no deja pasar |
|---|---|---|
| 1 | `historial.dominadas` | Cualquier campo que no sea `fecha, sesion, hecho, motivo, valoracion`; y en esos textos, kilos, placas, series, repeticiones, reservas, medidas, molestias, síntomas y sueño |
| 2 | `historial.composicion` | Entradas nuevas. Tampoco deja estrenar una lista con fechas en `historial.json` |
| 3 | `carrera`, `circuito`, `garmin` y `evolucionEstimacion` | Kilos, series de fuerza, reservas, medidas, molestias, síntomas y sueño (en `garmin` el sueño vale), en un campo o en el texto; y el resultado de un test de base (de un test, solo `fecha, sesion, objetivo, hecho, motivo, valoracion`) |
| 4 | `plan.calendario`, `semanasSiguientes` y los textos con fecha de `web.json` | Kilos |
| 5 | Todo el repositorio, también lo que aún no está en git | El centinela (`git grep -lF --untracked`) |
| 6 | Con `--subir` | Lo mismo en los mensajes de los commits y en las líneas añadidas frente a `origin/main` |

`historial.sueno` queda fuera: el CSV de sueño sigue yendo ahí.

Se prueba con `ejercicio/qa/probar_privacidad.py`: casos inventados que tienen que pasar y casos que tienen que saltar, más el texto de cada día del plan, que registrado tal cual no puede saltar.

La llama el validador (`instalar.sh` no publica si hay una fuga) y se pasa otra vez, con `--subir`, antes de cada `git push`.

**Lo que no detecta:** una cifra privada contada con palabras («peso menos que en verano»), nada anterior al 28-12, ni lo escrito a mano en `CLAUDE.md` si no lleva el centinela.

## 4. Probarla

Desde `web/`. **Nada en Chrome, tampoco sin ventana** (Daniel, 28-12-2026): todo con el motor de Safari de este Mac (WebKit, el del iPhone). Compila `safari.swift` la primera vez y sirve la página en `127.0.0.1` mientras dura la prueba; no abre ventanas ni la salida de sonido: `safari.swift` cambia `AudioContext` por uno mudo antes de cargar la página. Sin eso, cada caso dejaba abierta una salida de audio del Mac y `coreaudiod` se quedaba al 200 % hasta reiniciarlo. El mudo guarda su estado en `__audios`: con él se comprueba que la página duerme el sonido a los 20 s de sonar (a los 45 min dentro de una sesión; `00_core.js`). Un `AudioContext` abierto tiene encendida la salida de sonido aunque no suene nada: gasta batería y no deja dormir al Mac.

```bash
python3 build.py | tail -1
```

```bash
python3 ejercicio/qa/qa_safari.py --anchos 390 --temas light,dark
```

Y lo mismo con `--anchos 320` y `--anchos 1280`; se pueden lanzar a la vez. Una pantalla suelta:

```bash
python3 ejercicio/qa/qa_safari.py --ruta hoy --hoy 2026-12-30 --alto 1200 --capturas capturas/ej
```

```bash
PYTHONPATH=herramientas python3 ejercicio/qa/probar_derivar.py ../datos/plan.json datos/web.json | tail -1
```

```bash
PYTHONPATH=herramientas python3 ejercicio/qa/probar_privacidad.py | tail -1
```

`qa_safari.py` recorre los casos de `ejercicio/qa/casos/*.json` y sale con 1 si algo falla: errores de JS, texto que se sale, toques de menos de 44 px y letra de menos de 12. Va en tiempo real: con el Mac cargado, un caso que cuente segundos exactos puede fallar por uno; se repite solo ese (`--solo <id>`). No prueba lo que solo tiene un teléfono de verdad: la vibración (en el iPhone, la web no puede), el botón de silencio y la pantalla bloqueada. Los casos llevan datos inventados; un valor `"@-60000"` es «hace 60 segundos». Usan como ejemplo días del plan, así que la página se prueba sin lo registrado en el historial desde el 28-12-2026: si no, cambiarían con cada sesión. Un caso con `"real": true` y lo que se mira con `--ruta` llevan la página tal cual. `qa_ej.py` tiene las comprobaciones que usa `qa_safari.py`. Si solo falla un módulo, basta con quitar su línea de `pagina.json`: el menú apaga la entrada que se queda sin pantalla.
