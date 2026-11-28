/**
 * releases.js - Notas de versión de DarkSnowF.
 *
 * DS_RELEASES[version] = { es: [...], en: [...] } con las novedades de
 * cada versión. Se usa para el aviso de actualización automática y para
 * el botón "Novedades" del menú lateral.
 *
 * Cargar antes de index-app.js (y de cualquier página que muestre notas).
 */

const DS_RELEASES = {
  '2.0.0': {
    es: [
      'Fondos animados: ahora aceptan imágenes animadas (GIF, WebP, APNG) y videos (MP4, WebM).',
      'Videos de fondo locales de hasta 256 MB guardados de forma segura, o por URL.',
      'Sonido del video de fondo: se puede silenciar/activar desde el botón flotante del inicio, en Configuración y en el menú de la extensión.',
      'Clic central (rueda del ratón) sobre un acceso rápido: abre una ventana nueva e independiente del navegador.',
      'Rueda del ratón en cualquier parte de la página: cambia entre las categorías (General y las personalizadas).',
      'Pantalla de carga con animación para que la espera en equipos lentos se vea mejor.',
      'Validación de fondos: si una imagen o video no carga o no es compatible, se restaura el fondo predeterminado automáticamente.',
      'Aviso de Novedades con logo y créditos al actualizar, y botón NEWS en el menú y en la esquina.',
      'Enlace "Mi web" activado en la sección Redes del menú lateral.'
    ],
    en: [
      'Animated wallpapers: now supports animated images (GIF, WebP, APNG) and videos (MP4, WebM).',
      'Local video wallpapers up to 256 MB stored securely, or via URL.',
      'Wallpaper video sound: mute/unmute from the floating button on home, in Settings and in the extension menu.',
      'Middle-click (mouse wheel) on a shortcut: opens a new independent browser window.',
      'Mouse wheel anywhere on the page: switches between categories (General and custom ones).',
      'Loading screen with animation for a better wait on slower devices.',
      'Wallpaper validation: if an image or video fails to load or is unsupported, the default background is restored automatically.',
      'Update notice with logo and credits, plus a NEWS button in the menu and corner.',
      '"My web" link enabled in the Socials section of the side menu.'
    ]
  },
  '1.1.3': {
    es: [
      'Corrección en la detección de cursores de CatCursorF.',
      'Mejoras de estabilidad y pulido general.'
    ],
    en: [
      'Fixed CatCursorF cursor detection.',
      'Stability fixes and general polish.'
    ]
  },
  '1.1.2': {
    es: [
      'Perfiles con avatares e iconos propios.',
      'Exportación e importación de perfiles.',
      'Mejoras visuales y de rendimiento.'
    ],
    en: [
      'Profiles with custom avatars and icons.',
      'Profile export and import.',
      'Visual and performance improvements.'
    ]
  },
  '1.1.1': {
    es: [
      'Buscador multi-motor (Google, Bing, DuckDuckGo, ChatGPT, Wikipedia, Perplexity).',
      'Accesos rápidos con iconos automáticos y categorías.',
      'Reloj, nieve, efectos festivos y temas azules.'
    ],
    en: [
      'Multi-engine search (Google, Bing, DuckDuckGo, ChatGPT, Wikipedia, Perplexity).',
      'Quick links with automatic icons and categories.',
      'Clock, snow, festive effects and blue themes.'
    ]
  },
  '1.1.0': {
    es: [
      'Nueva página de ajustes completa.',
      'Rotación de fondos y más opciones de personalización.'
    ],
    en: [
      'New full settings page.',
      'Wallpaper rotation and more customization options.'
    ]
  },
  '1.0.0': {
    es: [
      'Primera versión pública de DarkSnowF.'
    ],
    en: [
      'First public release of DarkSnowF.'
    ]
  }
};

/**
 * Devuelve las notas de una versión en el idioma pedido.
 * @param {string} version Versión tipo "2.0.0".
 * @param {string} lang 'es' | 'en'.
 * @returns {string[]} Lista de novedades (vacía si no hay notas).
 */
function dsNotasVersion(version, lang) {
  const r = DS_RELEASES[version];
  if (!r) return [];
  return (lang === 'en' && r.en) ? r.en : (r.es || []);
}

/**
 * Versión actual de la extensión (del manifest).
 * @returns {string} Versión o '' si no se puede leer.
 */
function dsVersionActual() {
  try {
    const man = (typeof browser !== 'undefined' && browser.runtime && browser.runtime.getManifest)
      ? browser.runtime.getManifest()
      : (typeof chrome !== 'undefined' && chrome.runtime && chrome.runtime.getManifest ? chrome.runtime.getManifest() : null);
    return (man && man.version) ? String(man.version) : '';
  } catch (e) {
    return '';
  }
}
