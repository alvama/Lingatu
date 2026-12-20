# Publicar una nueva versión de Lingatu Connector en la Chrome Web Store

Procedimiento para **actualizar la extensión que ya existe** (identificador
`kljfmjpiflhpedkbcldmkomhmepnimdl`). No se crea una extensión nueva: así se
conservan el identificador, los usuarios, las valoraciones y el historial.
Contrastado con la documentación oficial de Google
(<https://developer.chrome.com/docs/webstore/update>,
<https://developer.chrome.com/docs/webstore/publish>,
<https://developer.chrome.com/docs/webstore/review-process>,
<https://developer.chrome.com/docs/webstore/cws-dashboard-privacy>): los nombres
exactos de pestañas y botones pueden cambiar; si algo no coincide, manda lo que
se vea en pantalla.

Los textos a pegar están en [`listing-es.md`](listing-es.md) y
[`listing-en.md`](listing-en.md).

## 0. Antes de empezar

1. Versión del paquete = versión de `extension/manifest.json`. **Debe ser
   mayor que la publicada** (la tienda rechaza una versión ya usada).
2. `extension/manifest.json`: comprobar que `permissions` y `host_permissions`
   son los previstos. **Si se añade un permiso nuevo, Chrome avisa a los
   usuarios y desactiva la extensión hasta que lo acepten, y la revisión es
   más larga.** La 1.4.0 no añade ninguno.
3. Que el paquete no contiene nada de desarrollo: `dev-build/` no se publica
   nunca (lleva `[DEV]` y `version_name`); se publica el paquete de
   `tools/empaquetar_extension.py`.
4. Que `docs/privacy-policy.html` está actualizada y publicada (se sirve desde
   GitHub Pages al fusionar en `master`).

## 1. Generar el paquete

Desde la raíz del repositorio:

```
python tools/empaquetar_extension.py        (en Windows: py tools\empaquetar_extension.py)
```

Crea `store/Lingatu-Connector-v<versión>.zip` con **el contenido** de
`extension/` (no la carpeta: `manifest.json` queda en la raíz del ZIP). La
carpeta `store/*.zip` no se versiona. El mismo ZIP se adjunta a la GitHub
Release de cada versión, desde donde se puede descargar sin necesidad de Git:
`https://github.com/alvama/Lingatu/releases/download/v<versión de Lingatu>/Lingatu-Connector-v<versión>.zip`.

## 2. Subir la actualización

1. Abre el panel: <https://chrome.google.com/webstore/devconsole> e inicia
   sesión con la cuenta propietaria de la extensión.
2. Haz clic en **Lingatu Connector** (el elemento existente).
3. Pestaña **Package** (Paquete) → **Upload New Package** → elige el ZIP.
   Debe contener todos los archivos, los cambiados y los que no.
4. Pestaña **Store listing** (Ficha de la tienda): pega la descripción
   detallada del idioma *Español*; selecciona el idioma *English* en el
   desplegable superior y pega ahí la del inglés. El nombre y la descripción
   corta **no se editan aquí**: salen del paquete.
5. Pestaña **Privacy practices** (Privacidad): revisa y pega «Single purpose»
   y la justificación de cada permiso, «Remote code: No», y los datos de
   usuario («Website content») con su justificación; marca las tres
   certificaciones. La URL de la política de privacidad no cambia.
6. Pestaña **Distribution** (Distribución): deja la visibilidad y las regiones
   como estén.
7. Si hay algún aviso de campos incompletos, corrígelo antes de enviar.

## 3. Enviar a revisión y elegir cuándo se publica

1. Pulsa **Submit for Review** (Enviar a revisión).
2. En el cuadro de confirmación, la casilla de **publicación automática**:
   - **Marcada**: la versión se publica sola en cuanto Google la aprueba.
   - **Desmarcada**: queda «staged» (aprobada y sin publicar); la publicas tú
     con **Publish** y tienes **30 días**; pasado ese plazo vuelve a borrador
     y hay que reenviarla.
3. Recomendado: **publicación automática marcada**.

## 4. Seguir la revisión y comprobar la publicación

- El estado se ve en el panel, en el propio elemento (borrador → en revisión →
  publicada, o rechazada con el motivo). Para la mayoría de las extensiones, la
  revisión tarda unos días y puede llegar a semanas; si pasan más de tres
  semanas, contacta con el soporte para desarrolladores. En **Account**
  (Cuenta) se pueden activar las notificaciones por correo.
- Desde el menú de tres puntos del elemento puedes **Cancel review**,
  **Cancel publish** o **Unpublish**.
- Comprobación pública (sin iniciar sesión): abre
  <https://chromewebstore.google.com/detail/lingatu-connector/kljfmjpiflhpedkbcldmkomhmepnimdl>
  y comprueba la versión; o, en `chrome://extensions` con *Modo de desarrollador*,
  la versión instalada tras «Actualizar». Chrome actualiza las extensiones solo,
  normalmente en unas horas.

## 5. Después

- Si la actualización estaba pendiente de aprobación cuando se publicó la
  versión de Lingatu, actualiza los textos públicos que lo mencionen (README,
  web) para quitar el «cuando Google la apruebe».
- Anota la versión publicada y la fecha en el `CHANGELOG.md`.
