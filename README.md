# Plan 1.000 m · Policía Nacional · Cádiz

Estado vivo de la preparación física. Se actualiza con Claude Code cada vez que hay un entrenamiento nuevo.

```
CLAUDE.md             instrucciones para Claude Code
datos/plan.json       baremo, zonas, ritmos, calendario, protocolos, dieta, lesiones
datos/historial.json  todas las sesiones, sueño y lecturas del Garmin
docs/                 la web generada · GitHub Pages publica desde esta carpeta (no se edita a mano)
                      · index.html es la puerta, que pide el código, y pagina.bin la página cifrada: van siempre juntos
docs/cristina/        la página de Cristina, igual: puerta y página cifrada
docs/anterior/        la web anterior al rediseño del 29-9-2026, por si hay que volver atrás
web/                  código de la web: plantilla, estilos, JS por pestaña, constructor y validador
                      · sh web/instalar.sh la construye desde datos/ y la copia a docs/
herramientas/         analizar.py, el guion que procesa los archivos del Garmin
archivos-garmin/      deja aquí los .fit y .csv que exportes (no se suben al repo)
```

---

## Empezar con Claude Code

```bash
cd plan-cadiz
pip install fitdecode --break-system-packages
claude
```

Primer mensaje: **«Lee CLAUDE.md y los dos archivos de datos.»**

A partir de ahí, deja el `.zip` o el `.fit` en `archivos-garmin/` y dile **«analiza el entrenamiento de hoy»**. Él ejecuta el guion de análisis, decide si la sesión es válida, la registra, valora si hay que cambiar el plan, actualiza la web y te responde.

## Analizar un entrenamiento a mano

```bash
python3 herramientas/analizar.py archivos-garmin/24363177380.zip
```

Acepta `.fit`, `.tcx`, `.zip` y el `.csv` de sueño, varios a la vez. Saca minuto a minuto, franjas de pulso, deriva cardíaca, cadencia, desnivel real y series de fuerza.

## Publicar en GitHub Pages

**Una sola vez, para montarlo:**

```bash
cd plan-cadiz
git init
git add .
git commit -m "Plan de preparación física"
git branch -M main
git remote add origin https://github.com/TU-USUARIO/plan-cadiz.git
git push -u origin main
```

Después, en GitHub: **Settings → Pages → Source: Deploy from a branch → Branch: `main` → Folder: `/docs` → Save.**

En un minuto tendrás la dirección: `https://TU-USUARIO.github.io/plan-cadiz/`

**Cada vez que quieras publicar un cambio:**

```bash
git fetch && git status -sb
```

```bash
git add <rutas cambiadas> && git commit -m "Sesión del 19 de septiembre" && git push
```

Con las rutas escritas, nunca `git add -A`: desde aquí publican dos copias del proyecto (ver `CLAUDE.md`, Paso 6). **Sin créditos, sin límite de despliegues, sin compilaciones.**

---

## Añadirlo a la pantalla de inicio del iPhone

Abre la dirección **en Safari** → los tres puntos junto a la barra → **Compartir** → **Añadir a pantalla de inicio**, dejando activado *Abrir como app web*. Puedes cambiarle el nombre antes de añadirla. Cada vez que se abre pide el código.

---

## Aviso de privacidad

**Las páginas piden un código; el repositorio es público.** Desde el 16-12-2026 lo que se publica en `docs/` va cifrado y solo se abre con el código, que no está aquí. Pero cualquiera puede leer en GitHub este repositorio: `datos/*.json`, `CLAUDE.md` y los mensajes de los commits, con todo su historial, y las imágenes y los vídeos de técnica de `docs/img/` y `docs/cristina/img/`.

Por eso, lo nuevo del cuerpo de Daniel (peso, medidas, cargas y resultados de las pruebas) y los datos de salud de Cristina no se escriben en el repositorio: se guardan fuera, en el Mac.

Para cerrar también el repositorio haría falta pasarlo a privado y publicar la web desde otro sitio: GitHub Pages exige que sea público en el plan gratuito.

---

## Exportar los archivos del Garmin

En Garmin Connect, desde el ordenador: abre la actividad → icono de engranaje → **Exportar original**. Descarga un `.zip` con el `.fit` dentro, que lleva cadencia, longitud de zancada, oscilación vertical y tiempo de contacto.

El TCX recorta esa información: no lo uses.
