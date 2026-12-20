# Ficha de la Chrome Web Store — Lingatu Connector (español)

Fuente única de verdad para copiar y pegar en el Developer Dashboard
(<https://chrome.google.com/webstore/devconsole>). La versión en inglés está
en [`listing-en.md`](listing-en.md) y el procedimiento paso a paso en
[`PUBLICAR.md`](PUBLICAR.md).

- **Versión del paquete:** 1.4.0 (`Lingatu-Connector-v1.4.0.zip`, generado con
  `python tools/empaquetar_extension.py`; también se adjunta a la GitHub
  Release `v1.11.0`).
- **Identificador de la extensión:** `kljfmjpiflhpedkbcldmkomhmepnimdl`
  (no cambia nunca: se actualiza la extensión existente, no se crea otra).
- **Última versión publicada antes de esta:** 1.2.1. La 1.3.0 solo existió en
  el repositorio; la 1.4.0 la incluye.
- **Permisos de la 1.4.0:** los mismos que la 1.2.1 (`activeTab`,
  `contextMenus`, `scripting`, `storage` y `host_permissions: file:///*`).
  **No se añade ninguno.**

## Store listing

**Nombre** y **descripción corta**: no son campos editables del Dashboard; la
tienda los toma del `manifest.json` (`__MSG_extName__` y
`__MSG_extDescription__`, de `_locales/es` y `_locales/en`). Por eso un cambio
de nombre o de descripción corta obliga a subir un paquete nuevo.

- Nombre (es): `Lingatu Connector — marcadores`
- Descripción corta (es, 132 car. máx. — 120 usados): `Guarda marcadores: añade la pestaña activa a tu Lingatu local y, con el clic derecho, la selección como nota o como TXT.`

**Descripción detallada** (pegar en el campo del idioma *Español*):

```
Lingatu Connector es el complemento de navegador de Lingatu
(https://github.com/alvama/Lingatu), un gestor personal de enlaces que vive
en un único archivo HTML, sin servidor, sin cuentas y sin sincronización en
la nube: todos tus enlaces se guardan en el almacenamiento local de tu
propio navegador.

Para guardar enlaces y notas, esta extensión necesita que abras tu copia de
lingatu.html (normalmente como archivo local, file://) y que indiques su
URL una vez en la página de opciones de la extensión.

Qué hace al pulsar el icono:
- Captura el título, la URL y la meta-descripción de la pestaña activa.
- Busca o abre la pestaña donde tienes cargado tu lingatu.html.
- Si esa URL ya existe en tu Lingatu, enfoca la pestaña y resalta el
  enlace existente (evita duplicados).
- Si no existe, abre el formulario de alta de Lingatu ya relleno con el
  título, la URL, la descripción y una categoría sugerida automáticamente
  — tú decides si guardarlo, editarlo o cancelarlo.

Qué hace con el botón derecho:
- «Guardar en Lingatu»: lo mismo que el icono, desde el menú de la página.
- «Añadir selección como nota en Lingatu»: añade el texto que has
  seleccionado como nota del enlace de esa página, sin salir de ella.
- «Guardar selección como TXT» (novedad de la versión 1.4.0): descarga un
  archivo .txt con exactamente el texto que has seleccionado, en UTF-8, con
  el nombre de la página. No hace falta tener Lingatu abierto ni haber
  guardado antes el enlace. Si ya existe un archivo con ese nombre, el
  navegador no lo sobrescribe en silencio.

Qué NO hace:
- No envía datos a ningún servidor propio ni de terceros. No hay
  analítica, cuentas, anuncios ni telemetría, y no realiza llamadas de red.
- No lee ni modifica páginas salvo la pestaña activa en el momento en que
  tú pulsas el icono o una opción del menú, y la propia pestaña de
  lingatu.html.
- Solo guarda, en el almacenamiento local de la extensión, la URL file://
  de tu lingatu.html que tú configuras.

Para guardar enlaces y notas necesitas tu propia copia de lingatu.html
(gratuita y con licencia MIT en https://github.com/alvama/Lingatu). «Guardar
selección como TXT» funciona sin ella. Código fuente completo, sin
minificar, disponible en el repositorio.
```

**Novedades de esta versión** (si el Dashboard las pide; no es campo obligatorio):

```
Nuevo: botón derecho sobre un texto seleccionado → «Guardar selección como TXT»: descarga un archivo .txt con exactamente ese texto, sin abrir Lingatu. La extensión ahora está traducida al español y al inglés. Sin permisos nuevos.
```

**Categoría:** Productividad (Productivity) — sin cambios.
**Idioma de la ficha:** Español (idioma principal) e inglés (ver `listing-en.md`).
**Visibilidad:** la que tenga ahora la ficha (en el último control, *No listada*). **No se cambia** en esta actualización.

## Privacy practices

**Single purpose:**

```
Guardar en el propio Lingatu del usuario (una página web local, lingatu.html)
la página que está viendo o el texto que ha seleccionado —como enlace o como
nota—, o descargar ese texto seleccionado como archivo .txt en su equipo.
Todo se ejecuta en el navegador del usuario y solo cuando él lo pide.
```

**Justificación de permisos:**

```
activeTab: se usa para leer el título, la URL y la meta-descripción de la
pestaña que el usuario tiene activa en el momento en que pulsa el icono de la
extensión o una opción de su menú contextual, y solo en ese momento. No se
accede a ninguna otra pestaña con este permiso.

contextMenus: crea las tres entradas del menú del botón derecho («Guardar en
Lingatu», «Añadir selección como nota en Lingatu» y «Guardar selección como
TXT»). Las dos últimas aparecen solo cuando hay texto seleccionado.

scripting: se usa chrome.scripting.executeScript para (1) extraer
título/URL/meta-descripción de la pestaña activa, (2) invocar la función
window.LingatuBridge que la propia página lingatu.html expone, en la pestaña
de Lingatu del usuario, para comprobar duplicados, precargar el formulario de
alta o añadir una nota, (3) mostrar un aviso breve en la página activa y (4)
en «Guardar selección como TXT», ejecutar en el marco donde el usuario hizo la
selección una función que crea el archivo .txt y lo descarga. No se inyecta
código en ninguna otra página ni en ningún otro momento.

storage: se usa chrome.storage.local para guardar únicamente la URL file://
de la copia de lingatu.html que el usuario configura una vez en la página de
opciones. Ningún otro dato se almacena con este permiso.

host_permissions (file:///*): imprescindible porque lingatu.html se ejecuta
como archivo local (file://) y Chrome no permite por defecto a las
extensiones interactuar con páginas file:// sin este permiso explícito,
sumado a que el usuario debe activar manualmente «Permitir acceso a las URL
de archivo» en chrome://extensions. Se usa exclusivamente para localizar la
pestaña de lingatu.html del propio usuario y ejecutar en ella el puente
LingatuBridge; no se accede a ningún otro archivo ni carpeta del sistema.
```

(El permiso `tabs` se evaluó y se retiró en la v1.1.0 y **no se usa `downloads`
a propósito**: la descarga del TXT se resuelve con los permisos anteriores.)

**¿Código remoto?** No. Todo el código está incluido en el paquete subido; no
se carga JavaScript desde ningún servidor.

**Datos de usuario recogidos:** marcar «Website content» (título, URL,
meta-descripción de la pestaña activa y texto que el usuario selecciona).
Ningún otro tipo.

**Justificación del uso de datos:**

```
Los únicos datos que la extensión trata son el título, la URL y la
meta-descripción de la pestaña que el usuario decide capturar y el texto que
selecciona cuando elige una de las opciones del menú. Se procesan en el propio
dispositivo del usuario: se pasan directamente a la página local lingatu.html
(que el propio usuario aloja y controla) o se escriben en un archivo .txt que
descarga el navegador en su equipo. La extensión no transmite estos datos a
ningún servidor, no los comparte con terceros y no realiza ninguna llamada de
red.
```

**Certificaciones a marcar:** las tres casillas afirmativas de cumplimiento (no
se venden datos a terceros; no se usan para fines ajenos al propósito único de
la extensión; no se usan para determinar solvencia o conceder préstamos).

**URL de la política de privacidad** (sin cambios; se actualiza sola al
fusionar en `master`, porque se sirve desde GitHub Pages):
`https://alvama.github.io/Lingatu/privacy-policy.html`

## Assets

- **Icono (128×128):** `extension/icons/icon128.png` (sin cambios).
- **Capturas de pantalla (1280×800):** `store/screenshots/` — sin cambios en
  esta versión.
  - `01-vista-principal.png` — vista principal de lingatu.html.
  - `02-opciones-extension.png` — página de opciones de la extensión.
  - `03-formulario-precargado.png` — formulario de alta precargado.
  - Opcional: una captura del menú del botón derecho con «Guardar selección
    como TXT» (no se ha podido hacer desde el servidor; si se quiere,
    hacerla a mano en Chrome con la extensión instalada).

## Paquete a subir

`Lingatu-Connector-v1.4.0.zip`: contiene **el contenido** de `extension/`
(no la carpeta), con `manifest.json` en la raíz del ZIP. No lleva marcas DEV.
