
<br>

<!-- LOGO CENTRADO -->
<div align="center">

<img src="https://raw.githubusercontent.com/FreezeezyPeak/Info-Freezeezy-PeaK/main/logo_freezeezy.png" width="220">

# FreezeezyPeak

</div>

---

<div align="center">

![DarkSnowF](https://img.shields.io/badge/DarkSnowF-v2.0.0-blue?style=for-the-badge&logo=firefox)

## DarkSnowF

**Tu Página de Inicio Personalizada para Firefox**

![Status](https://img.shields.io/badge/Status-Active-brightgreen)
![License](https://img.shields.io/badge/License-GPL%20v3-blue)
![Firefox](https://img.shields.io/badge/Firefox-Compatible-orange)

</div>

---

**[🇪🇸 Español](#español)** | **[🇬🇧 English](#english)**

---

## Español

### DarkSnowF — Tu página de inicio personalizada

Experiencia oscura, personalizable y completa. Buscador multi-motor, accesos rápidos arrastrables, reloj en vivo, fondos dinámicos, 5 temas azules, nieve animada, frases secretas y perfiles independientes.

100% local • Sin cuentas • Código abierto (GPL-3.0)

### Características

- **Buscador Multi-Motor** — Google, Bing, DuckDuckGo, ChatGPT, Wikipedia, Perplexity
- **Accesos Rápidos** — Arrastra, organiza y categoriza con iconos automáticos
- **Grupos con icono** — Cada categoría con emoji, imagen o aleatorio; reordenables por arrastre
- **Perfiles** — Personal, Público, Trabajo... cada uno con enlaces independientes
- **Perfil ajustes** — Descarga uno, varios o todos los perfiles y súbelos en otro PC
- **Reloj en Vivo** — Sincronización internet/PC, formato 12/24h, zonas horarias
- **Fondos Dinámicos** — Presets, URLs o archivos locales con rotación automática
- **5 Temas Azules** — Oscuro, claro y paletas exclusivas
- **Nieve Animada** — Efectos navideños y easter eggs
- **100% Local** — Sin nube, sin rastreo, todo en tu navegador

### Novedades 2.0.0

- **Fondos animados y de video** — Imágenes animadas (GIF, WebP, APNG) y videos (MP4, WebM) por archivo local (hasta 256 MB en IndexedDB) o URL, con vista previa y rotación.
- **Sonido del video** — Fundido suave al silenciar/activar; botón flotante en el inicio, opción en Configuración y en el popup.
- **Clic central en accesos** — La rueda del ratón sobre un acceso abre una ventana nueva e independiente del navegador.
- **Rueda entre categorías** — La rueda en cualquier parte de la página cambia de categoría (General y las personalizadas).
- **Pantalla de carga** — Animación con logo para equipos lentos, con auto-ocultado de respaldo.
- **Validación de fondos** — Si una imagen o video falla, se restaura el fondo predeterminado (nunca pantalla negra).
- **Sistema de Novedades** — Aviso automático al actualizar (de versión X a Y con lista numerada), modal con logo y créditos, botón NEWS en el menú y flotante con animación de atención.
- **Mi web** — Enlaces a freezeezypeak-web.freezeezypeak.workers.dev en Redes, Créditos y popup.

### Novedades 1.1.3

- Corregido el aviso de compatibilidad con CatCursorF para que aparezca una sola vez por instalación.
- El aviso ya no reaparece al abrir nuevas pestañas si CatCursorF tarda en responder.
- Se conserva la decisión de cursor del usuario entre sesiones.

### Estructura del Proyecto

```text
DarkSnowF/
├── Index.html                  ← inicio (buscador, accesos, categorías, logo)
├── popup.html                  ← mini menú del icono (redes, perfiles, ventana)
├── manifest.json               ← MV3 v2.0.0 (newtab, homepage, fondo worker+scripts)
├── .vscode/settings.json       ← solo editor, excluido del XPI
├── build.py                    ← genera el XPI para AMO y GitHub
├── pages/
│   ├── config.html             ← ajustes, perfiles, exportar/importar TXT-JSON
│   ├── perfiles.html           ← perfil ajustes (descargar/subir 1, varios o todos)
│   ├── credit.html             ← créditos
│   └── License.html            ← licencia GPL-3.0
├── assets/
│   ├── Fx/Click2.mp3           ← sonido de clic
│   └── Texturas/
│       ├── backgrounds/ (8 JPG)← fondos
│       ├── Logos/ (5 PNG)      ← logos
│       └── UI/ (18 SVG)        ← iconos de interfaz
├── src/
│   ├── css/ (8)                ← cursor, dialogs, index-styles, main, menu, modals, movil, themes
│   └── js/ (24)
│       ├── index-app.js        ← aplicación principal (accesos, grupos con icono, perfiles)
│       ├── almacen.js          ← guardado verificado
│       ├── persistencia.js     ← espejo en chrome.storage.local
│       ├── iconos.js           ← iconos URL, archivo o automático
│       ├── respaldo.js         ← respaldo TXT y JSON
│       ├── perfiles-page.js    ← página de perfil ajustes
│       ├── config-page.js      ← página de opciones
│       ├── config-loader.js    ← aplica ajustes
│       ├── profile-cfg.js      ← tema y motor por perfil
│       ├── popup.js            ← popup con avatares
│       ├── background.js       ← fondo MV3
│       ├── onboarding.js       ← bienvenida
│       ├── i18n.js             ← idiomas inicio
│       ├── i18n-pages.js       ← idiomas páginas
│       ├── releases.js         ← notas de versión ES/EN (novedades)
│       └── clock, snow, festive, rotate, search-suggest, cat-remote, menu, modals
├── utils/dialogs.js            ← diálogos (confirm, prompt, subida de imagen, selector de emojis)
├── themes/ (oscuro, claro)     ← temas
└── versions/ (V1.0, V1.1.0, V1.1.1, V1.1.2, V1.1.3, V2.0.0) ← paquetes XPI
```
### Cómo Usar

**Home Principal:**
1. Click en el icono de DarkSnowF
2. Personaliza buscador, accesos rápidos y perfiles
3. Elige tema, fondo y efectos

**Ajustes:**
- Tema (Abyss, Frost, Neon, Ocean, Dark)
- Fondo (predefinido, URL o archivo local)
- Reloj (12/24h, zona horaria, sincronización)
- Zoom (50%-150%)
- Perfiles independientes

**Perfiles:**
- Crea múltiples perfiles
- Cada uno con sus propios enlaces
- Cambia rápidamente

### Instalación

1. Descarga desde Firefox Add-ons: [DarkSnowF](https://addons.mozilla.org/es-ES/firefox/addon/darksnowf/)
2. Click "Agregar a Firefox"
3. Tu nueva pestaña está lista

### Licencia

GNU General Public License v3.0 — Ver archivo LICENSE

Desarrollado por **Freezeezy Peak**
GitHub: [github.com/FreezeezyPeak-StudioDev/DarkSnowF](https://github.com/FreezeezyPeak-StudioDev/DarkSnowF)

---

## English

### DarkSnowF — Personalized Home Page

Dark, customizable, complete experience. Multi-engine search, draggable shortcuts, live clock, dynamic backgrounds, 5 blue themes, animated snow, secret phrases and independent profiles.

100% local • No accounts • Open source (GPL-3.0)

### Features

- **Multi-Engine Search** — Google, Bing, DuckDuckGo, ChatGPT, Wikipedia, Perplexity
- **Draggable Shortcuts** — Drag, organize and categorize with automatic icons
- **Icon groups** — Each category with emoji, image or random; drag to reorder
- **Profiles** — Personal, Public, Work... each with independent links
- **Profile settings** — Download one, several or all profiles and upload them on another PC
- **Live Clock** — Internet/PC sync, 12/24h format, timezone support
- **Dynamic Backgrounds** — Presets, URLs, or local files with auto-rotation
- **5 Blue Themes** — Dark, light and exclusive palettes
- **Animated Snow** — Holiday effects and easter eggs
- **100% Local** — No cloud, no tracking, everything in your browser

### What's New in 2.0.0

- **Animated & video wallpapers** — Animated images (GIF, WebP, APNG) and videos (MP4, WebM) via local file (up to 256 MB in IndexedDB) or URL, with preview and rotation.
- **Video sound** — Smooth fade on mute/unmute; floating button on home, option in Settings and in the popup.
- **Middle-click shortcuts** — Mouse wheel click on a shortcut opens a new independent browser window.
- **Scroll between categories** — Mouse wheel anywhere on the page switches categories (General and custom ones).
- **Loading screen** — Logo animation for slow devices, with CSS auto-hide fallback.
- **Wallpaper validation** — If an image or video fails, the default background is restored (never a black screen).
- **What's New system** — Automatic update notice (from version X to Y with numbered list), modal with logo and credits, NEWS button in menu and floating with attention animation.
- **My web** — Links to freezeezypeak-web.freezeezypeak.workers.dev in Socials, Credits and popup.

### What's New in 1.1.3

- Fixed the CatCursorF compatibility notice so it appears only once per installation.
- The notice no longer reappears on new tabs when CatCursorF is slow to respond.
- The user's cursor choice is preserved across sessions.

### Project Structure

```text
DarkSnowF/
├── Index.html                  ← home (search, shortcuts, categories, logo)
├── popup.html                  ← toolbar popup (socials, profiles, window)
├── manifest.json               ← MV3 v2.0.0 (newtab, homepage, worker+scripts background)
├── .vscode/settings.json       ← editor only, excluded from XPI
├── build.py                    ← builds the XPI for AMO and GitHub
├── pages/
│   ├── config.html             ← settings, profiles, TXT-JSON backup
│   ├── perfiles.html           ← profile settings (download/upload one, several or all)
│   ├── credit.html             ← credits
│   └── License.html            ← GPL-3.0 license
├── assets/
│   ├── Fx/Click2.mp3           ← click sound
│   └── Texturas/
│       ├── backgrounds/ (8 JPG)← wallpapers
│       ├── Logos/ (5 PNG)      ← logos
│       └── UI/ (18 SVG)        ← interface icons
├── src/
│   ├── css/ (8)                ← cursor, dialogs, index-styles, main, menu, modals, movil, themes
│   └── js/ (24)
│       ├── index-app.js        ← main app (shortcuts, icon groups, profiles)
│       ├── almacen.js          ← verified storage
│       ├── persistencia.js     ← chrome.storage.local mirror
│       ├── iconos.js           ← custom icons (URL, file, auto)
│       ├── respaldo.js         ← TXT and JSON backup
│       ├── perfiles-page.js    ← profile settings page
│       ├── config-page.js      ← options page
│       ├── config-loader.js    ← applies settings
│       ├── profile-cfg.js      ← per-profile theme and engine
│       ├── popup.js            ← popup with avatars
│       ├── background.js       ← MV3 background
│       ├── onboarding.js       ← welcome flow
│       ├── i18n.js             ← home locales
│       ├── i18n-pages.js       ← pages locales
│       ├── releases.js         ← version notes ES/EN (what's new)
│       └── clock, snow, festive, rotate, search-suggest, cat-remote, menu, modals
├── utils/dialogs.js            ← dialogs (confirm, prompt, image upload, emoji picker)
├── themes/ (oscuro, claro)     ← themes
└── versions/ (V1.0, V1.1.0, V1.1.1, V1.1.2, V1.1.3, V2.0.0) ← XPI packages
```


### How to Use

**Main Home:**
1. Click DarkSnowF icon
2. Customize search, shortcuts and profiles
3. Choose theme, background and effects

**Settings:**
- Theme (Abyss, Frost, Neon, Ocean, Dark)
- Background (preset, URL or local file)
- Clock (12/24h, timezone, sync)
- Zoom (50%-150%)
- Independent profiles

**Profiles:**
- Create multiple profiles
- Each with its own links
- Switch quickly

### Installation

1. Download from Firefox Add-ons: [DarkSnowF](https://addons.mozilla.org/en-US/firefox/addon/darksnowf/)
2. Click "Add to Firefox"
3. Your new tab is ready

### License

GNU General Public License v3.0 — See LICENSE file

Developed by **Freezeezy Peak**
GitHub: [github.com/FreezeezyPeak-StudioDev/DarkSnowF](https://github.com/FreezeezyPeak-StudioDev/DarkSnowF)

---

<p align="center">
<strong>Made by Freezeezy Peak</strong><br>
<a href="https://www.youtube.com/@FreezeezyPeak">YouTube</a> |
<a href="https://addons.mozilla.org/es-ES/firefox/">Firefox Profile</a> |
<a href="https://github.com/FreezeezyPeak-StudioDev">GitHub</a>
</p>
