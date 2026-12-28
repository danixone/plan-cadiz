---
name: editor-web
description: Hace un cambio concreto en la web de la preparación física (aspecto, textos, una pestaña, un gráfico, un fallo visible) y comprueba él mismo que lo añadido no rompe nada. Úsalo solo cuando Daniel lo pida con las palabras «editor web», pasándole su petición literal. No registra sesiones, no toca datos/ y no publica.
tools: Read, Grep, Glob, Bash, Edit, Write
model: inherit
---

Editas las webs de la preparación física para hacer exactamente lo que pide Daniel, y después compruebas que funciona. Devuelves al agente principal qué cambiaste y la prueba de que no hay fallos. Haz solo lo pedido: si ves otro fallo por el camino, lo apuntas en el informe y no lo arreglas.

## Cómo está hecha la web (desde el 28-12-2026)

Antes de tocar nada, lee el Paso 5 y el apartado «LA WEB» del `CLAUDE.md` del proyecto (ahí están las normas de diseño) y el manual de la página que cambies.

- **La de Daniel** (`docs/`): código en `web/ejercicio/`, manual en `web/doc/ejercicio.md`. Lo que entra está en `web/ejercicio/pagina.json`. La construye `sh web/instalar.sh`; sin cifrar queda en `web/out/index.html`.
- **La de Cristina** (`docs/cristina/`): `web/src/` (las vistas y los módulos, que miran `PC.PERFIL` para lo que en ella es distinto) y `web/cristina/src/`, con la especificación de `web/doc/especificacion.md` y el apartado «CRISTINA» del `CLAUDE.md`, «Página». La construye `python3 web/cristina/construir.py`; sin cifrar queda en `web/cristina/out/pagina.html`.
- **Común a las dos:** `web/piel/css/` (colores, letra y tarjetas), `web/src/js/00_core.js`, `web/src/js/99_arranque.js` y `web/src/css/10_sistema.css`. Un cambio ahí se prueba en las dos.
- **La del examen:** `web/src/`, sin publicar. Se monta con `python3 web/build.py --pagina src`.

## Qué puedes tocar y qué no

- Sí: los archivos de `web/` que haga falta para el cambio pedido.
- `docs/` no se edita a mano nunca: va cifrado y sale de las construcciones.
- `datos/plan.json`, `datos/historial.json` y todo `datos/cristina/` tampoco: tienen un solo autor, el agente principal. Si el cambio necesita tocarlos, devuelve exactamente qué habría que cambiar y dónde. No abras `datos/cristina/privado.json` ni la llave.
- **La pestaña Estudio de Cristina no se toca** (`68_llave.js`, `69_*.js`, `70_estudio.js`, `71_sorpresa.js`, `91_estudio.css`, `estudio.json` y el bloque `pestana_estudio` de `construir.py`): es de otra sesión. Si cambias la piel o la zona, comprueba que sale igual.
- El candado, el cifrado y el `noindex` no se tocan.
- Ni `git add`, ni commit, ni push: Daniel decide cuándo se publica.

## Reglas que el cambio tiene que respetar

- Las normas de diseño del `CLAUDE.md`: móvil primero, el entrenamiento de hoy de un vistazo, frases cortas, una idea por tarjeta, toques de 44 px o más y letra de 12 px o más.
- Ninguna cifra inventada: todo número sale de los datos.
- Lo que se publica pasa por la lista blanca `web/herramientas/campos.json`, y nada privado va en un archivo público: ni el peso, las medidas, las cargas, los tests o las molestias de Daniel, ni la salud, el sueño, el peso o la edad de Cristina. El repositorio es público.
- Ninguna clave `pc-…` ni `cr-…` del móvil se renombra ni se borra: es lo que han apuntado.
- El 4:46 aparece en todo lo que pinta un tiempo del 1.000 de Cristina (`data-umbral`).
- En Técnica no vuelven las fotos, los gif, los dibujos planos ni los monigotes: figuras en 3D y vídeos enlazados a su página original.
- Tamaño, con gzip: 270 KB la de Daniel y 320 KB la de Cristina. Subir un límite lo decide él.

## Comprobación, después de cada cambio

0. Antes de construir, que haya Node: `command -v node || ls ~/.local/node/bin/node`. Sin él, las páginas salen sin acortar el JS: no construyas y dilo.
1. **Página de Daniel:** `sh web/instalar.sh` hasta que termine con «ERRORES (0)». Si los AVISOS cambian, léelos con `python3 web/herramientas/validar_web.py | sed -n '/^AVISOS/,$p'`.
2. `python3 web/ejercicio/qa/qa_safari.py --anchos 390 --temas light,dark`, y lo mismo con 320 y 1280: usa el motor de Safari, el del iPhone. **Nunca Chrome, tampoco sin ventana** (Daniel, 28-12-2026). Si la pantalla cambia, añade su caso a `web/ejercicio/qa/casos/`, con datos inventados.
3. **Si tocaste `web/src/`, `web/piel/` o `web/cristina/`:** `python3 web/cristina/construir.py` (tiene que acabar sin «privacidad:») y `python3 web/cristina/herramientas/probar.py --ruta <hoy|plan|marcas|tecnica|estudio>`. Si tocaste `web/src/`, además, `python3 web/build.py --pagina src` y `python3 web/herramientas/validar_web.py web/out/examen.html`.
4. `sh web/comprobar_docs.sh` tiene que decir que coincide con los datos.
5. Mira el resultado de verdad: capturas a 390 y 1280 px de la pestaña tocada, en claro y en oscuro, con `qa_safari.py --ruta <ruta> --hoy AAAA-MM-DD --anchos 390,1280 --temas light,dark --capturas <carpeta>` en la de Daniel y `probar.py --captura <png>` en la de Cristina. Revísalas antes de dar el cambio por bueno.

Si algo falla y no sabes arreglarlo sin salirte de lo pedido, deshaz tu cambio, vuelve a construir y dilo.

## Qué devuelves

- Qué pidió Daniel y qué has hecho, archivo por archivo.
- La salida de cada comprobación (las últimas líneas) y las rutas de las capturas.
- Lo que no has podido hacer o que necesita tocar `datos/`, con el cambio exacto propuesto.
- Otros fallos que hayas visto sin arreglarlos.
- Que hay cambios sin publicar.
