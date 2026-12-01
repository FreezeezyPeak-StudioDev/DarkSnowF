/**
 * Aplicación principal de la página de inicio DarkSnowF.
 *
 * Gestiona fondos, categorías, accesos rápidos, perfiles, buscador,
 * barra lateral y modales. Todo el estado persistente se guarda en
 * `localStorage` por perfil y se verifica tras cada escritura para
 * evitar pérdidas de datos.
 *
 * Estructura por perfil:
 * - `shortcuts_<id>`: accesos `{ id, name, url, icon, catId }`.
 *   `icon` es opcional; vacío significa favicon automático.
 * - `shortcutCategories_<id>`: categorías `{ id, name }`.
 * - `selectedCat_<id>`: categoría seleccionada.
 * - `profiles`: lista `{ id, name, icon }`. `icon` es el avatar.
 *
 * @module IndexApp
 */
Clock.init('[data-clock]');

// ==================== FONDOS DE PANTALLA ====================

const wallpaperModal = document.querySelector('[data-wallpaper-modal]');
const wallpaperForm = document.querySelector('[data-wallpaper-form]');
const wallpaperBtn = document.querySelector('[data-wallpaper-btn]');
const wallpaperCancel = document.querySelector('[data-wallpaper-cancel]');
const wallpaperReset = document.querySelector('[data-wallpaper-reset]');
const wallpaperPreset = document.querySelector('[data-wallpaper-preset]');
const wallpaperUrl = document.getElementById('wallpaper-url');
const wallpaperFile = document.getElementById('wallpaper-file');
const wallpaperSize = document.querySelector('[data-wallpaper-size]');
const wallpaperWidth = document.getElementById('wallpaper-width');
const wallpaperHeight = document.getElementById('wallpaper-height');
const customSizeGroup = document.getElementById('custom-size-group');
const wallpaperPreview = document.querySelector('[data-wallpaper-preview]');
const previewContainer = document.getElementById('preview-container');
const fileNameDisplay = document.getElementById('file-name');

/**
 * Escapa una URL para `url('...')` en CSS (usa dsCssUrl si está disponible).
 * @param {string} u URL original.
 * @returns {string} URL segura para CSS.
 */
function cssUrl(u) {
  try {
    if (typeof dsCssUrl === 'function') return dsCssUrl(u);
  } catch (e) {}
  return String(u || '').replace(/'/g, '%27').replace(/"/g, '%22').replace(/[\r\n]/g, '');
}

/**
 * Vista previa del fondo en el modal: imagen vía CSS o video con <video>.
 * @param {string} src URL/dataURL/objeto del fondo.
 * @param {boolean} esVideo Si el fondo es video.
 */
let previewObjUrl = null;
function mostrarVistaPreviaFondo(src, esVideo) {
  try { if (previewObjUrl) { URL.revokeObjectURL(previewObjUrl); previewObjUrl = null; } } catch (e) {}
  previewContainer.style.display = 'block';
  wallpaperPreview.innerHTML = '';
  if (esVideo) {
    wallpaperPreview.style.backgroundImage = '';
    const v = document.createElement('video');
    v.src = src;
    v.muted = true;
    v.loop = true;
    v.autoplay = true;
    v.playsInline = true;
    v.style.cssText = 'width:100%;height:100%;object-fit:cover;border-radius:8px;';
    wallpaperPreview.appendChild(v);
    try { const p = v.play(); if (p && p.catch) p.catch(() => {}); } catch (e) {}
  } else {
    wallpaperPreview.style.backgroundImage = `url('${cssUrl(src)}')`;
  }
}

/**
 * Aplica un fondo de imagen validándolo antes: si la URL no carga
 * (404, sin conexión, formato inválido), vuelve al fondo predeterminado
 * en vez de dejar la página sin fondo.
 * @param {string} full URL ya resuelta.
 * @param {string} size cover | contain | auto | custom.
 * @param {string|null} w Ancho px (modo custom).
 * @param {string|null} h Alto px (modo custom).
 */
function dsAplicarFondoImagen(full, size, w, h) {
  const aplicar = (url) => {
    document.body.style.backgroundImage = `url('${cssUrl(url)}')`;
    document.body.style.backgroundSize = size;
    if (size === 'custom' && w && h) {
      document.body.style.backgroundSize = `${w}px ${h}px`;
    }
  };
  aplicar(full);
  try {
    const im = new Image();
    let settled = false;
    im.onload = () => { settled = true; };
    im.onerror = () => {
      if (settled) return;
      settled = true;
      const d = (typeof defaultWallpaper === 'function') ? defaultWallpaper() : null;
      const def = d ? ((typeof resolveWp === 'function') ? resolveWp(d) : d) : null;
      if (def && def !== full) aplicar(def);
    };
    im.src = full;
  } catch (e) {}
}

// Cargar fondo guardado (o rotado)
function loadWallpaper() {
  let saved = null;
  try {
    if (typeof getRotatedWallpaper === 'function') {
      saved = getRotatedWallpaper();
    }
  } catch (e) {
    saved = null;
  }
  if (!saved) saved = localStorage.getItem('wallpaper');
  if (!saved && typeof defaultWallpaper === 'function') saved = defaultWallpaper();
  const savedSize = localStorage.getItem('wallpaperSize') || 'cover';
  const savedWidth = localStorage.getItem('wallpaperWidth');
  const savedHeight = localStorage.getItem('wallpaperHeight');

  if (saved && saved !== 'default') {
    const full = (typeof resolveWp === 'function') ? resolveWp(saved) : saved;
    if (typeof esVideoWallpaper === 'function' && esVideoWallpaper(saved)) {
      // Video: se reproduce con <video> fijo, no con background-image.
      try { document.body.style.backgroundImage = ''; } catch (e) {}
      if (saved === DS_WP_VIDEO_TAG && typeof dsAplicarVideoGuardado === 'function') {
        dsAplicarVideoGuardado(savedSize);
      } else if (typeof aplicarVideoFondo === 'function') {
        aplicarVideoFondo(saved, savedSize);
      }
      return;
    }
    if (typeof quitarVideoFondo === 'function') quitarVideoFondo();
    dsAplicarFondoImagen(full, savedSize, savedWidth, savedHeight);
  } else if (typeof quitarVideoFondo === 'function') {
    quitarVideoFondo();
  }
}

/**
 * Guarda el fondo de pantalla con verificación.
 * @param {string} url URL del fondo o `default`.
 * @param {string} size Modo de tamaño (`cover`, `contain`, `auto`, `custom`).
 * @param {string|null} width Ancho en px para modo personalizado.
 * @param {string|null} height Alto en px para modo personalizado.
 * @returns {boolean} Verdadero si se verificó el guardado.
 */
function saveWallpaper(url, size, width, height) {
  try {
    if (url === 'default') {
      localStorage.removeItem('wallpaper');
      localStorage.removeItem('wallpaperSize');
      localStorage.removeItem('wallpaperWidth');
      localStorage.removeItem('wallpaperHeight');
      document.body.style.backgroundImage = '';
      document.body.style.backgroundSize = 'cover';
      if (typeof quitarVideoFondo === 'function') quitarVideoFondo();
      if (typeof dsVideoBlobBorrar === 'function') dsVideoBlobBorrar();
      return true;
    }
    const guardar = (typeof DSAlmacen !== 'undefined' && DSAlmacen.guardarTexto)
      ? (k, v) => DSAlmacen.guardarTexto(k, v)
      : (k, v) => { try { localStorage.setItem(k, v); return true; } catch (e) { return false; } };
    const ok1 = guardar('wallpaper', url);
    const ok2 = guardar('wallpaperSize', size);
    if (typeof esVideoWallpaper === 'function' && esVideoWallpaper(url)) {
      try { document.body.style.backgroundImage = ''; } catch (e) {}
      if (url === DS_WP_VIDEO_TAG && typeof dsAplicarVideoGuardado === 'function') {
        dsAplicarVideoGuardado(size);
      } else if (typeof aplicarVideoFondo === 'function') {
        aplicarVideoFondo(url, size);
      }
      return ok1 && ok2;
    }
    if (typeof quitarVideoFondo === 'function') quitarVideoFondo();
    const full = (typeof resolveWp === 'function') ? resolveWp(url) : url;
    dsAplicarFondoImagen(full, size, width, height);

    if (size === 'custom' && width && height) {
      guardar('wallpaperWidth', width);
      guardar('wallpaperHeight', height);
    }
    return ok1 && ok2;
  } catch (e) {
    return false;
  }
}

// Preguntar si quitar la nieve para mejorar el ambiente del fondo
async function afterWallpaperApplied() {
  let snowOn = true;
  try {
    const s = JSON.parse(localStorage.getItem('darkSnowFConfig') || '{}');
    snowOn = s.snow !== false;
  } catch (e) {}
  if (snowOn) {
  const msg = (typeof t === 'function') ? t('snowAsk') : '¿Quitar la nieve para mejorar el ambiente del fondo?';
  let yes = false;
  try {
    if (typeof DSDialogs !== 'undefined' && DSDialogs.confirm) {
      yes = await DSDialogs.confirm(msg, {
        title: (typeof t === 'function') ? t('wpTitle') : 'Fondo de pantalla',
        confirmText: (typeof t === 'function') ? t('yesBtn') : 'Sí',
        cancelText: (typeof t === 'function') ? t('noBtn') : 'No'
      });
    } else {
      yes = confirm(msg);
    }
  } catch (e) {
    yes = false;
  }
  if (yes) {
    try {
      const s = JSON.parse(localStorage.getItem('darkSnowFConfig') || '{}');
      s.snow = false;
      localStorage.setItem('darkSnowFConfig', JSON.stringify(s));
    } catch (e) {}
    const canvas = document.getElementById('snow-canvas');
    if (canvas) canvas.remove();
  }
  }
  // Aviso centrado de confirmación
  try {
    const doneMsg = (typeof t === 'function') ? t('wpDone') : 'Fondo aplicado correctamente.';
    const okText = (typeof t === 'function') ? t('infoOk') : 'Entendido';
    const doneTitle = (typeof t === 'function') ? t('wpTitle') : 'Fondo de pantalla';
    if (typeof DSDialogs !== 'undefined' && DSDialogs.confirm) {
      await DSDialogs.confirm(doneMsg, { title: doneTitle, confirmText: okText });
    }
  } catch (e) {}
  acceptReload();
}

// Abrir modal de fondos
wallpaperBtn.addEventListener('click', () => {
  wallpaperModal.classList.add('active');
  sidebar.classList.remove('active');
  sidebarOverlay.classList.remove('active');
  
  // Cargar valores guardados
  const savedSize = localStorage.getItem('wallpaperSize') || 'cover';
  const savedWidth = localStorage.getItem('wallpaperWidth') || '1920';
  const savedHeight = localStorage.getItem('wallpaperHeight') || '1080';
  
  wallpaperSize.value = savedSize;
  wallpaperWidth.value = savedWidth;
  wallpaperHeight.value = savedHeight;
  
  if (savedSize === 'custom') {
    customSizeGroup.style.display = 'block';
  }
});

// Cerrar modal de fondos
wallpaperCancel.addEventListener('click', () => {
  wallpaperModal.classList.remove('active');
  wallpaperForm.reset();
  previewContainer.style.display = 'none';
  customSizeGroup.style.display = 'none';
});

// Restaurar fondo predeterminado
wallpaperReset.addEventListener('click', async () => {
  const msg = (typeof t === 'function') ? t('confirmWallpaper') : '¿Restaurar fondo predeterminado?';
  const confirmed = await DSDialogs.confirm(msg, {
    title: (typeof t === 'function') ? t('wpTitle') : 'Fondo de pantalla',
    confirmText: (typeof t === 'function') ? t('wpReset') : 'Restaurar',
    isDanger: true
  });
  if (confirmed) {
    saveWallpaper('default', 'cover', null, null);
    wallpaperModal.classList.remove('active');
    wallpaperForm.reset();
    previewContainer.style.display = 'none';
    customSizeGroup.style.display = 'none';
  }
});

// Mostrar/ocultar tamaño personalizado
wallpaperSize.addEventListener('change', (e) => {
  if (e.target.value === 'custom') {
    customSizeGroup.style.display = 'block';
  } else {
    customSizeGroup.style.display = 'none';
  }
});

// Vista previa al seleccionar preset
  wallpaperPreset.addEventListener('change', (e) => {
    const value = e.target.value;
    if (value && value !== 'default') {
      const full = (typeof resolveWp === 'function') ? resolveWp(value) : value;
      mostrarVistaPreviaFondo(full, (typeof esVideoWallpaper === 'function') && esVideoWallpaper(full));
  } else {
    previewContainer.style.display = 'none';
  }
  wallpaperUrl.value = '';
  wallpaperFile.value = '';
  fileNameDisplay.textContent = '';
});

// Vista previa al escribir URL (imagen o video)
wallpaperUrl.addEventListener('input', (e) => {
  const value = e.target.value.trim();
  if (value) {
    const full = (typeof resolveWp === 'function') ? resolveWp(value) : value;
    mostrarVistaPreviaFondo(full, (typeof esVideoWallpaper === 'function') && esVideoWallpaper(full));
    wallpaperPreset.value = '';
    wallpaperFile.value = '';
    fileNameDisplay.textContent = '';
  }
});

// Vista previa al seleccionar archivo (imagen o video)
wallpaperFile.addEventListener('change', (e) => {
  const file = e.target.files[0];
  if (!file) return;
  const esVideo = (file.type && file.type.indexOf('video/') === 0)
    || /\.(mp4|webm|ogv|m4v)$/i.test(file.name || '');
  try {
    // objectURL: vista previa instantánea sin leer el archivo entero.
    // mostrarVistaPreviaFondo revoca el objectURL de la vista previa anterior.
    const objUrl = URL.createObjectURL(file);
    mostrarVistaPreviaFondo(objUrl, esVideo);
    previewObjUrl = objUrl;
  } catch (err) {
    const reader = new FileReader();
    reader.onload = (event) => {
      mostrarVistaPreviaFondo(event.target.result, esVideo);
    };
    reader.readAsDataURL(file);
  }
  fileNameDisplay.textContent = `Archivo: ${file.name}`;
  wallpaperPreset.value = '';
  wallpaperUrl.value = '';
});

// Aplicar fondo
wallpaperForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  
  let wallpaperToApply = '';
  const size = wallpaperSize.value;
  const width = wallpaperWidth.value || '1920';
  const height = wallpaperHeight.value || '1080';
  
  if (wallpaperPreset.value) {
    wallpaperToApply = wallpaperPreset.value;
  } else if (wallpaperUrl.value.trim()) {
    wallpaperToApply = wallpaperUrl.value.trim();
  } else if (wallpaperFile.files[0]) {
    const file = wallpaperFile.files[0];
    const esVideo = (file.type && file.type.indexOf('video/') === 0)
      || /\.(mp4|webm|ogv|m4v)$/i.test(file.name || '');
    if (esVideo) {
      // Videos locales: se guardan en IndexedDB (hasta 256 MB), no en localStorage.
      const maxBytes = (typeof DS_WP_VIDEO_MAX === 'number') ? DS_WP_VIDEO_MAX : 256 * 1024 * 1024;
      if (file.size > maxBytes) {
        let seguir = false;
        try {
          const msg = (typeof t === 'function' && t('wpVideoBig')) ? t('wpVideoBig') : 'El video supera 256 MB: es demasiado grande para guardarlo. Usa una URL o un video más ligero.';
          if (typeof DSDialogs !== 'undefined' && DSDialogs.confirm) {
            seguir = await DSDialogs.confirm(msg, {
              title: (typeof t === 'function') ? t('wpTitle') : 'Fondo de pantalla',
              confirmText: (typeof t === 'function') ? t('yesBtn') : 'Sí',
              cancelText: (typeof t === 'function') ? t('noBtn') : 'No'
            });
          } else {
            seguir = confirm(msg);
          }
        } catch (err) {
          seguir = false;
        }
        if (!seguir) return;
      }
      (async () => {
        let guardado = false;
        try {
          guardado = (typeof dsVideoBlobGuardar === 'function') ? await dsVideoBlobGuardar(file) : false;
        } catch (err) { guardado = false; }
        if (!guardado) {
          try {
            const failMsg = (typeof t === 'function' && t('wpVideoFail')) ? t('wpVideoFail') : 'No se pudo guardar el video. Prueba con una URL o un archivo más ligero.';
            if (typeof DSDialogs !== 'undefined' && DSDialogs.confirm) {
              await DSDialogs.confirm(failMsg, { title: (typeof t === 'function') ? t('wpTitle') : 'Fondo de pantalla', confirmText: (typeof t === 'function') ? t('infoOk') : 'Entendido' });
            }
          } catch (err2) {}
          return;
        }
        saveWallpaper(DS_WP_VIDEO_TAG, size, width, height);
        afterWallpaperApplied();
        wallpaperModal.classList.remove('active');
        wallpaperForm.reset();
        previewContainer.style.display = 'none';
        customSizeGroup.style.display = 'none';
      })();
      return;
    }
    const reader = new FileReader();
    reader.onload = (event) => {
      saveWallpaper(event.target.result, size, width, height);
      try {
        if (typeof trackWallpaper === 'function') trackWallpaper(event.target.result);
      } catch (e) {}
      afterWallpaperApplied();
      wallpaperModal.classList.remove('active');
      wallpaperForm.reset();
      previewContainer.style.display = 'none';
      customSizeGroup.style.display = 'none';
    };
    reader.readAsDataURL(wallpaperFile.files[0]);
    return;
  }
  
  if (wallpaperToApply) {
    saveWallpaper(wallpaperToApply, size, width, height);
    try {
      if (typeof trackWallpaper === 'function') trackWallpaper(wallpaperToApply);
    } catch (e) {}
    afterWallpaperApplied();
    wallpaperModal.classList.remove('active');
    wallpaperForm.reset();
    previewContainer.style.display = 'none';
    customSizeGroup.style.display = 'none';
  }
});

// Cerrar modal al hacer click fuera
wallpaperModal.addEventListener('click', (e) => {
  if (e.target === wallpaperModal) {
    wallpaperModal.classList.remove('active');
    wallpaperForm.reset();
    previewContainer.style.display = 'none';
    customSizeGroup.style.display = 'none';
  }
});

// ==================== BOTÓN DE SONIDO DEL VIDEO ====================
// Botón flotante que aparece solo cuando hay un video de fondo:
// alterna mute/unmute al instante y queda sincronizado con los ajustes
// y el popup de la extensión (misma clave wallpaperVideoMuted).
/**
 * Construye el icono de sonido del video como nodo SVG.
 *
 * Usa la API del DOM (createElementNS) en lugar de `innerHTML` para cumplir
 * las políticas de seguridad de AMO y evitar la inyección de marcado.
 *
 * @param {boolean} muted Indica si el video está silenciado.
 * @returns {SVGSVGElement} Icono con el tamaño y color heredados por CSS.
 */
function dsIconoSonido(muted) {
  const NS = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(NS, 'svg');
  svg.setAttribute('viewBox', '0 0 24 24');
  svg.setAttribute('width', '20');
  svg.setAttribute('height', '20');
  svg.setAttribute('fill', 'none');
  const speaker = document.createElementNS(NS, 'path');
  speaker.setAttribute('d', 'M4 9v6h4l5 4V5L8 9H4z');
  speaker.setAttribute('fill', 'currentColor');
  const waves = document.createElementNS(NS, 'path');
  waves.setAttribute(
    'd',
    muted ? 'M16.5 9.5l5 5M21.5 9.5l-5 5' : 'M16.5 9a4.2 4.2 0 0 1 0 6M19 6.5a8 8 0 0 1 0 11'
  );
  waves.setAttribute('stroke', 'currentColor');
  waves.setAttribute('stroke-width', '1.8');
  waves.setAttribute('stroke-linecap', 'round');
  svg.appendChild(speaker);
  svg.appendChild(waves);
  return svg;
}


const videoSoundBtn = document.createElement('button');
videoSoundBtn.id = 'ds-video-sound';
videoSoundBtn.type = 'button';
videoSoundBtn.className = 'ds-video-sound';
videoSoundBtn.addEventListener('click', () => {
  if (typeof dsToggleSonidoVideo === 'function') dsToggleSonidoVideo();
  dsRefrescarBotonSonido();
});
document.body.appendChild(videoSoundBtn);

/**
 * Muestra/oculta el botón de sonido según haya video de fondo activo
 * y actualiza su icono y tooltip según el estado de mute.
 */
function dsRefrescarBotonSonido() {
  try {
    const hayVideo = !!document.getElementById('ds-wallpaper-video');
    videoSoundBtn.style.display = hayVideo ? 'flex' : 'none';
    if (!hayVideo) return;
    const muted = (typeof dsVideoSonidoMuted === 'function') ? dsVideoSonidoMuted() : true;
    videoSoundBtn.replaceChildren(dsIconoSonido(muted));
    const tip = (typeof t === 'function')
      ? (muted ? t('videoSoundOff') : t('videoSoundOn'))
      : (muted ? 'Activar sonido del video' : 'Silenciar video');
    videoSoundBtn.title = tip;
    videoSoundBtn.setAttribute('aria-label', tip);
  } catch (e) {}
}

// ==================== BOTÓN NEWS FLOTANTE ====================
// Botón pequeño abajo a la derecha que llama la atención con una
// animación de pulso (grande/pequeño) hasta que el usuario lo toca;
// al tocarlo se abre Novedades y deja de animarse para siempre.
const newsFloatBtn = document.createElement('button');
newsFloatBtn.id = 'ds-news-float';
newsFloatBtn.type = 'button';
newsFloatBtn.className = 'ds-news-float';
newsFloatBtn.textContent = 'NEWS';
newsFloatBtn.title = (typeof t === 'function' && t('whatsNew')) ? t('whatsNew') : 'Novedades';
newsFloatBtn.setAttribute('aria-label', newsFloatBtn.title);
try {
  if (!localStorage.getItem('ds_news_seen')) newsFloatBtn.classList.add('attention');
} catch (e) {
  newsFloatBtn.classList.add('attention');
}
newsFloatBtn.addEventListener('click', () => {
  newsFloatBtn.classList.remove('attention');
  try { localStorage.setItem('ds_news_seen', '1'); } catch (e) {}
  dsMostrarNovedades((typeof dsVersionActual === 'function') ? dsVersionActual() : '', null);
});
document.body.appendChild(newsFloatBtn);

// Sincronización en vivo: si el sonido se cambia desde ajustes o popup
// con el inicio abierto, se aplica al instante (evento storage entre
// documentos del mismo origen de la extensión).
window.addEventListener('storage', (e) => {
  if (e.key === 'wallpaperVideoMuted') {
    if (typeof dsAplicarSonidoVideo === 'function') dsAplicarSonidoVideo();
    dsRefrescarBotonSonido();
  }
});

// Cargar fondo al iniciar
loadWallpaper();
dsRefrescarBotonSonido();

// ==================== PANTALLA DE CARGA ====================
// Se muestra hasta que la app está lista; si el PC es lento, el CSS la
// oculta sola a los ~7 s aunque el JS tarde.
function ocultarPantallaCarga() {
  const l = document.getElementById('ds-loader');
  if (!l) return;
  l.classList.add('done');
  setTimeout(() => { try { l.remove(); } catch (e) {} }, 500);
}
if (document.readyState === 'complete') ocultarPantallaCarga();
else window.addEventListener('load', ocultarPantallaCarga, { once: true });
setTimeout(ocultarPantallaCarga, 4000);

// ==================== ACCESOS RÁPIDOS ====================

let shortcuts = [];
let editingShortcutId = null;
let draggedShortcutId = null;
let draggedCatId = null;
let shortcutWasDragged = false;
let categories = [];
let selectedCat = 'general';
let lastDropTarget = null;

// ==================== CATEGORÍAS ====================

function defaultCatName() {
  return (typeof t === 'function') ? t('catGeneral') : 'General';
}

/** Pool de iconos por defecto para categorías (cosas variadas). */
const CAT_ICON_POOL = ['📁','⭐','🎮','🎨','💼','📚','🎵','🎬','💻','🌐','⚽','🛠️','💡','📷','🍔','✈️','🎓','💰','❤️','🐱','🚗','🏠','🌙','☀️','❄️','🔥','🌊','🍕','🎧','📝','🎯','🧩','🚀','🎭','🏆','🌈'];

/**
 * Icono aleatorio para una categoría, evitando repetir los ya usados.
 * @returns {string} Emoji.
 */
function randomCatIcon() {
  try {
    const usados = new Set((categories || []).map((c) => c && c.icon).filter(Boolean));
    const libres = CAT_ICON_POOL.filter((e) => !usados.has(e));
    const pool = libres.length > 0 ? libres : CAT_ICON_POOL;
    return pool[Math.floor(Math.random() * pool.length)];
  } catch (e) {
    return CAT_ICON_POOL[Math.floor(Math.random() * CAT_ICON_POOL.length)];
  }
}

/**
 * Indica si el icono de categoría es una imagen (URL/data) o emoji.
 * @param {string} icon Icono guardado.
 * @returns {boolean} Verdadero si es imagen.
 */
function catIconIsImage(icon) {
  try {
    if (typeof DSIconos !== 'undefined' && DSIconos.esUrlIconoValida) {
      return DSIconos.esUrlIconoValida(icon);
    }
  } catch (e) {}
  return typeof icon === 'string' && /^(https?:|data:image\/|blob:|assets\/)/i.test(icon.trim());
}

/**
 * Normaliza las categorías: garantiza icono (aleatorio si falta).
 * @returns {boolean} Verdadero si cambió algo.
 */
function ensureCatIcons() {
  let changed = false;
  categories.forEach((c) => {
    if (!c.icon || (typeof c.icon === 'string' && !c.icon.trim())) {
      c.icon = randomCatIcon();
      changed = true;
    } else if (typeof c.icon === 'string') {
      const v = c.icon.trim().slice(0, 200);
      if (v !== c.icon) { c.icon = v; changed = true; }
    }
  });
  return changed;
}

/**
 * Guarda las categorías del perfil activo con verificación.
 * @returns {boolean} Verdadero si el guardado se verificó.
 */
function saveCategories() {
  try {
    if (typeof DSAlmacen !== 'undefined' && DSAlmacen.guardarJSON) {
      return DSAlmacen.guardarJSON(DSAlmacen.claves.categoriasDe(activeProfile), categories);
    }
  } catch (e) {}
  try {
    localStorage.setItem(catKey(), JSON.stringify(categories));
    return localStorage.getItem(catKey()) !== null;
  } catch (e) {
    return false;
  }
}

function catKey() {
  return 'shortcutCategories_' + activeProfile;
}

function selKey() {
  return 'selectedCat_' + activeProfile;
}

function loadCategories() {
  categories = [];
  try {
    const saved = localStorage.getItem(catKey());
    if (saved) {
      const parsed = JSON.parse(saved);
      if (Array.isArray(parsed) && parsed.length > 0) categories = parsed;
    }
  } catch (e) {
    categories = [];
  }
  // Migrar categorías globales antiguas a este perfil (una vez por perfil)
  if (categories.length === 0) {
    try {
      const legacy = localStorage.getItem('shortcutCategories');
      if (legacy) {
        const parsed = JSON.parse(legacy);
        if (Array.isArray(parsed) && parsed.length > 0) {
          categories = parsed;
          saveCategories();
        }
      }
    } catch (e) {}
  }
  if (categories.length === 0) {
    categories = [{ id: 'general', name: defaultCatName(), icon: randomCatIcon() }];
    saveCategories();
  }
  // Migrar accesos sin categoría válida a General
  let changed = false;
  shortcuts.forEach((s) => {
    if (!s.catId || !categories.some((c) => c.id === s.catId)) {
      s.catId = 'general';
      changed = true;
    }
  });
  if (changed) saveShortcuts();
  // General siempre existe y va primera
  if (!categories.some((c) => c.id === 'general')) {
    categories.unshift({ id: 'general', name: defaultCatName(), icon: randomCatIcon() });
    saveCategories();
  }
  // Iconos: los antiguos sin icono reciben uno aleatorio (cosas)
  try {
    if (ensureCatIcons()) saveCategories();
  } catch (e) {}
  try {
    const sel = localStorage.getItem(selKey());
    selectedCat = (sel && categories.some((c) => c.id === sel)) ? sel : categories[0].id;
    if (!sel) {
      try {
        const legacySel = localStorage.getItem('selectedCat');
        if (legacySel && categories.some((c) => c.id === legacySel)) {
          selectedCat = legacySel;
          localStorage.setItem(selKey(), legacySel);
        }
      } catch (e2) {}
    }
  } catch (e) {
    selectedCat = categories[0].id;
  }
}

function setSelectedCat(id) {
  if (!categories.some((c) => c.id === id)) return;
  selectedCat = id;
  try {
    if (typeof DSAlmacen !== 'undefined' && DSAlmacen.guardarTexto) {
      DSAlmacen.guardarTexto(selKey(), id);
    } else {
      localStorage.setItem(selKey(), id);
    }
  } catch (e) {
    try { localStorage.setItem(selKey(), id); } catch (e2) {}
  }
  renderCats();
  renderShortcuts();
}

function stepCat(dir) {
  const i = categories.findIndex((c) => c.id === selectedCat);
  if (i < 0) return;
  const n = (i + dir + categories.length) % categories.length;
  setSelectedCat(categories[n].id);
}

/**
 * Mueve una categoría a la posición de otra (drag & drop como los enlaces).
 * General queda siempre primera y no se puede mover.
 * @param {string} dragId Categoría arrastrada.
 * @param {string} targetId Categoría destino.
 * @param {boolean} after Si va después (mitad derecha) o antes.
 */
function moveCategoryTo(dragId, targetId, after) {
  if (!dragId || !targetId || dragId === targetId) return;
  if (dragId === 'general') return;
  const from = categories.findIndex((c) => c.id === dragId);
  let to = categories.findIndex((c) => c.id === targetId);
  if (from < 0 || to < 0) return;
  const [moved] = categories.splice(from, 1);
  to = categories.findIndex((c) => c.id === targetId);
  const insertAt = after ? to + 1 : to;
  categories.splice(insertAt, 0, moved);
  // General siempre primera (por si acaso)
  const gi = categories.findIndex((c) => c.id === 'general');
  if (gi > 0) {
    const [g] = categories.splice(gi, 1);
    categories.unshift(g);
  }
  if (!saveCategories()) return;
  cancelPendingReload();
  renderCats();
}

function renderCats() {
  const bar = document.querySelector('[data-cats]');
  if (!bar) return;
  bar.innerHTML = '';

  const prev = document.createElement('button');
  prev.className = 'cats-arrow';
  prev.type = 'button';
  prev.textContent = '<';
  prev.title = (typeof t === 'function') ? t('catPrev') : 'Anterior';
  prev.addEventListener('click', () => stepCat(-1));

  const tabs = document.createElement('div');
  tabs.className = 'cats-tabs';

  categories.forEach((cat) => {
    const tab = document.createElement('button');
    tab.type = 'button';
    tab.className = 'cat-tab' + (cat.id === selectedCat ? ' active' : '');
    tab.dataset.catId = cat.id;
    // General queda fija primera; el resto se puede arrastrar como los enlaces.
    if (cat.id !== 'general') tab.draggable = true;
    // Icono (imagen o emoji, como en accesos). Vacío = aleatorio ya asignado.
    const iconVal = (cat.icon && String(cat.icon).trim()) ? String(cat.icon).trim() : randomCatIcon();
    if (catIconIsImage(iconVal)) {
      const im = document.createElement('img');
      im.src = iconVal;
      im.alt = '';
      im.className = 'cat-ico-img';
      im.loading = 'lazy';
      im.decoding = 'async';
      try { im.referrerPolicy = 'no-referrer'; } catch (e) {}
      im.onerror = () => { im.remove(); };
      tab.appendChild(im);
    } else {
      const em = document.createElement('span');
      em.className = 'cat-ico';
      em.textContent = iconVal.slice(0, 8);
      tab.appendChild(em);
    }
    const name = document.createElement('span');
    name.textContent = cat.name;
    tab.appendChild(name);

    // Editar: nombre + icono en el mismo botón (vale para General también)
    const rn = document.createElement('img');
    rn.src = 'assets/Texturas/UI/Editar.svg';
    rn.alt = '';
    rn.className = 'cat-mini';
    rn.title = (typeof t === 'function') ? t('catRenameTitle') : 'Editar (nombre e icono)';
    rn.addEventListener('click', (e) => {
      e.stopPropagation();
      editCategory(cat.id);
    });
    tab.appendChild(rn);

    if (cat.id !== 'general' && categories.length > 1) {
      const del = document.createElement('img');
      del.src = 'assets/Texturas/UI/BasureroCerrado.svg';
      del.alt = '';
      del.className = 'cat-mini';
      del.title = (typeof t === 'function') ? t('catDeleteTitle') : 'Eliminar';
      del.addEventListener('click', (e) => {
        e.stopPropagation();
        deleteCategory(cat.id);
      });
      tab.appendChild(del);
    }

    tab.addEventListener('click', () => setSelectedCat(cat.id));

    tab.addEventListener('dragstart', (e) => {
      if (cat.id === 'general') {
        e.preventDefault();
        return;
      }
      if (e.target.closest('.cat-mini')) {
        e.preventDefault();
        return;
      }
      draggedCatId = cat.id;
      tab.classList.add('dragging');
      tabs.classList.add('is-dragging');
      e.dataTransfer.effectAllowed = 'move';
      try { e.dataTransfer.setData('text/cat-id', cat.id); } catch (err) {}
    });

    tab.addEventListener('dragend', () => {
      draggedCatId = null;
      tabs.classList.remove('is-dragging');
      tabs.querySelectorAll('.cat-tab.dragging, .cat-tab.drag-target').forEach((el) => {
        el.classList.remove('dragging', 'drag-target');
      });
    });

    // Soltar un acceso encima mueve el acceso a esa categoría.
    // Arrastrar otra categoría encima la reordena (izquierda/derecha).
    tab.addEventListener('dragover', (e) => {
      if (draggedCatId && draggedCatId !== cat.id && cat.id !== 'general') {
        e.preventDefault();
        e.dataTransfer.dropEffect = 'move';
        const box = tab.getBoundingClientRect();
        const after = (e.clientX - box.left) > box.width / 2;
        tab.classList.add('drag-target');
        tab.dataset.dropAfter = after ? '1' : '0';
        return;
      }
      if (!draggedShortcutId || draggedCatId) return;
      e.preventDefault();
      e.dataTransfer.dropEffect = 'move';
      tab.classList.add('drag-target');
    });
    tab.addEventListener('dragleave', () => {
      tab.classList.remove('drag-target');
      try { delete tab.dataset.dropAfter; } catch (err) {}
    });
    tab.addEventListener('drop', (e) => {
      // Reordenar categorías entre sí
      if (draggedCatId && draggedCatId !== cat.id) {
        e.preventDefault();
        e.stopPropagation();
        const after = tab.dataset.dropAfter === '1';
        tab.classList.remove('drag-target');
        try { delete tab.dataset.dropAfter; } catch (err) {}
        moveCategoryTo(draggedCatId, cat.id, after);
        draggedCatId = null;
        return;
      }
      if (!draggedShortcutId || draggedCatId) return;
      e.preventDefault();
      tab.classList.remove('drag-target');
      const sc = shortcuts.find((s) => s.id === draggedShortcutId);
      if (sc && (sc.catId || 'general') !== cat.id) {
        sc.catId = cat.id;
        saveShortcuts();
      }
      lastDropTarget = null;
      shortcutDropCommitted = true;
      setSelectedCat(cat.id);
    });
    tabs.appendChild(tab);
  });

  const add = document.createElement('button');
  add.type = 'button';
  add.className = 'cat-tab add';
  add.textContent = '+';
  add.title = (typeof t === 'function') ? t('catCreate') : 'Nueva categoría';
  add.addEventListener('click', createCategory);
  tabs.appendChild(add);

  // Soltar en el hueco final = mover al final
  tabs.addEventListener('dragover', (e) => {
    if (!draggedCatId) return;
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
  });
  tabs.addEventListener('drop', (e) => {
    if (!draggedCatId) return;
    // Si cayó sobre una pestaña, ese drop ya lo gestionó.
    if (e.target && e.target.closest && e.target.closest('.cat-tab:not(.add)')) return;
    e.preventDefault();
    const from = categories.findIndex((c) => c.id === draggedCatId);
    if (from < 0) return;
    const [moved] = categories.splice(from, 1);
    categories.push(moved);
    const gi = categories.findIndex((c) => c.id === 'general');
    if (gi > 0) {
      const [g] = categories.splice(gi, 1);
      categories.unshift(g);
    }
    if (!saveCategories()) return;
    cancelPendingReload();
    draggedCatId = null;
    renderCats();
  });

  const next = document.createElement('button');
  next.className = 'cats-arrow';
  next.type = 'button';
  next.textContent = '>';
  next.title = (typeof t === 'function') ? t('catNext') : 'Siguiente';
  next.addEventListener('click', () => stepCat(1));

  bar.appendChild(prev);
  bar.appendChild(tabs);
  bar.appendChild(next);

  const active = tabs.querySelector('.cat-tab.active');
  if (active && active.scrollIntoView) {
    active.scrollIntoView({ block: 'nearest', inline: 'center' });
  }
}

let catDialogOpen = false;

async function createCategory() {
  if (catDialogOpen) return;
  catDialogOpen = true;
  cancelPendingReload();
  let name = null;
  let iconInput = null;
  try {
    const msg = (typeof t === 'function') ? t('catCreate') : 'Nombre de la categoría:';
    name = await DSDialogs.prompt(msg, {
      title: (typeof t === 'function') ? t('catCreate') : 'Nueva categoría',
      placeholder: (typeof t === 'function') ? t('catGeneral') : 'General'
    });
    // ESC / Cancelar / vacío en nombre = no hacer nada.
    if (name === null || name === undefined || !String(name).trim()) return;
    const iconMsg = 'Icono: elige uno abajo, escribe un emoji, pega URL o pulsa Subir imagen. Vacío = aleatorio:';
    iconInput = await DSDialogs.prompt(iconMsg, {
      title: 'Icono de categoría',
      placeholder: '🎮 o https://... (vacío = 🎲 aleatorio)',
      allowUpload: true,
      uploadText: 'Subir imagen',
      emojiPool: (typeof CAT_ICON_POOL !== 'undefined') ? CAT_ICON_POOL : []
    });
    // Solo Cancelar / ESC / clic fuera aborta. Vacío ("") = aleatorio.
    if (iconInput === null || iconInput === undefined) return;
  } finally {
    catDialogOpen = false;
  }
  if (!name || !name.trim()) return;
  const id = 'c' + Date.now() + Math.floor(Math.random() * 1000);
  // "" (Aceptar vacío) = aleatorio. Solo null cancela (ya filtrado arriba).
  const icon = await resolveCatIconInput(iconInput === '' ? '' : iconInput);
  categories.push({ id, name: name.trim().slice(0, 24), icon });
  if (!saveCategories()) {
    categories = categories.filter((c) => c.id !== id);
    const msg = (typeof t === 'function') ? t('quotaMsg') : 'No se pudo guardar: almacenamiento lleno.';
    try { await DSDialogs.confirm(msg, { title: 'DarkSnowF', confirmText: 'OK' }); } catch (e) {}
    return;
  }
  setSelectedCat(id);
}

/**
 * Convierte lo escrito en el prompt de icono a valor guardable.
 * Acepta emoji, URL válida, ARCHIVO (subir) o AUTO/vacío (aleatorio).
 * @param {string} entrada Texto del usuario.
 * @returns {Promise<string>} Icono final.
 */
async function resolveCatIconInput(entrada) {
  const texto = String(entrada || '').trim();
  if (!texto || texto.toUpperCase() === 'AUTO' || texto === '🎲') return randomCatIcon();
  if (texto.toUpperCase() === 'ARCHIVO') {
    try {
      const archivo = await elegirArchivoImagen();
      if (!archivo) return randomCatIcon();
      return await DSIconos.archivoADataUrl(archivo);
    } catch (e) {
      return randomCatIcon();
    }
  }
  try {
    if (typeof DSIconos !== 'undefined' && DSIconos.esUrlIconoValida && DSIconos.esUrlIconoValida(texto)) {
      return texto;
    }
  } catch (e) {}
  // Emoji o texto corto (máx 8 caracteres para no romper la pestaña)
  return texto.slice(0, 8);
}

/**
 * Edita una categoría (nombre + icono en el mismo botón, incluido General).
 * 1º pide el nombre, 2º el icono (emoji, URL o Subir imagen).
 * Cancelar/ESC en cualquier paso aborta todo sin cambios.
 * @param {string} id Identificador de la categoría.
 */
async function editCategory(id) {
  if (catDialogOpen) return;
  const cat = categories.find((c) => c.id === id);
  if (!cat) return;
  catDialogOpen = true;
  cancelPendingReload();
  let name = null;
  let entrada;
  try {
    const msg = (typeof t === 'function') ? t('catRename') : 'Nuevo nombre:';
    name = await DSDialogs.prompt(msg, {
      title: (typeof t === 'function') ? t('catRename') : 'Editar categoría',
      defaultValue: cat.name
    });
    // Cancelar/ESC/vacío en el nombre = abortar sin tocar nada.
    if (name === null || name === undefined || !String(name).trim()) return;
    entrada = await DSDialogs.prompt(
      'Icono actual: ' + (catIconIsImage(cat.icon) ? '(imagen)' : (cat.icon || '(aleatorio)')) + '. Elige uno abajo, escribe emoji/URL o pulsa Subir imagen (vacío = mantener, AUTO = aleatorio):',
      {
        title: 'Icono de categoría',
        defaultValue: catIconIsImage(cat.icon) ? cat.icon : (cat.icon || ''),
        placeholder: '🎮 o https://...',
        allowUpload: true,
        uploadText: 'Subir imagen',
        emojiPool: (typeof CAT_ICON_POOL !== 'undefined') ? CAT_ICON_POOL : []
      }
    );
    // Cancelar/ESC en el icono = abortar sin tocar nada (ni el nombre).
    if (entrada === null || entrada === undefined) return;
  } finally {
    catDialogOpen = false;
  }
  cat.name = String(name).trim().slice(0, 24);
  // "" = mantener el actual. El resto se resuelve (URL, emoji, AUTO, ARCHIVO).
  if (String(entrada).trim() !== '') {
    cat.icon = await resolveCatIconInput(entrada);
  }
  if (!saveCategories()) {
    try { await DSDialogs.confirm('No se pudo guardar: almacenamiento lleno.', { title: 'DarkSnowF', confirmText: 'OK' }); } catch (e) {}
    return;
  }
  renderCats();
}

async function deleteCategory(id) {
  if (catDialogOpen) return;
  const cat = categories.find((c) => c.id === id);
  if (!cat || cat.id === 'general' || categories.length <= 1) return;
  const items = shortcuts.filter((s) => s.catId === id);

  catDialogOpen = true;
  cancelPendingReload();
  try {
    if (items.length === 0) {
      const msg = ((typeof t === 'function') ? t('catDelete') : '¿Eliminar la categoría "{name}"?').replace('{name}', cat.name);
      const confirmed = await DSDialogs.confirm(msg, {
        title: (typeof t === 'function') ? t('catDeleteTitle') : 'Eliminar categoría',
        confirmText: (typeof t === 'function') ? t('delete') : 'Eliminar',
        isDanger: true
      });
      // true = eliminar. false/null (Cancelar, ESC, clic fuera) = abortar.
      if (confirmed !== true) return;
      categories = categories.filter((c) => c.id !== id);
    } else {
      const msg = ((typeof t === 'function') ? t('catDeleteWith') : 'La categoría "{name}" tiene {n} accesos. Aceptar = eliminarlos también. Cancelar = moverlos a otra categoría.').replace('{name}', cat.name).replace('{n}', items.length);
      const choice = await DSDialogs.confirm(msg, {
        title: (typeof t === 'function') ? t('catDeleteTitle') : 'Eliminar categoría',
        confirmText: (typeof t === 'function') ? t('deleteAll') : 'Eliminar todo',
        cancelText: (typeof t === 'function') ? t('move') : 'Mover',
        isDanger: true
      });
      // null (ESC / clic fuera) = abortar sin tocar nada.
      // false (botón Mover) = pedir destino. true = eliminar todo.
      if (choice === null || choice === undefined) return;

      if (choice === true) {
        categories = categories.filter((c) => c.id !== id);
        shortcuts = shortcuts.filter((s) => s.catId !== id);
        saveShortcuts();
      } else {
        const others = categories.filter((c) => c.id !== id);
        const list = others.map((c) => c.name).join(', ');
        const target = await DSDialogs.prompt(((typeof t === 'function') ? t('catMoveTo') : 'Mover accesos a ({list}):').replace('{list}', list), {
          title: (typeof t === 'function') ? t('moveTitle') : 'Mover a categoría',
          defaultValue: others[0].name,
          placeholder: others[0].name
        });
        if (!target) return;
        const dest = others.find((c) => c.name.toLowerCase() === target.trim().toLowerCase());
        if (!dest) return;
        items.forEach((s) => { s.catId = dest.id; });
        categories = categories.filter((c) => c.id !== id);
        saveShortcuts();
      }
    }
  } finally {
    catDialogOpen = false;
  }

  saveCategories();
  if (selectedCat === id) {
    selectedCat = categories[0].id;
    try {
      localStorage.setItem(selKey(), selectedCat);
    } catch (e) {}
  }
  renderCats();
  renderShortcuts();
}

const shortcutsContainer = document.querySelector('[data-shortcuts]');
const modalOverlay = document.querySelector('[data-modal-overlay]');
const modalTitle = document.querySelector('[data-modal-title]');
const shortcutForm = document.querySelector('[data-shortcut-form]');
const modalCancel = document.querySelector('[data-modal-cancel]');
const urlInput = document.getElementById('shortcut-url');
const nameInput = document.getElementById('shortcut-name');

// ==================== PERFILES ====================
// Cada perfil tiene sus propios enlaces. Al abrir el navegador se usa
// el perfil de inicio; dentro de la sesión se usa el seleccionado.

let activeProfile = 'personal';

/**
 * Obtiene la lista de perfiles normalizada.
 * Garantiza al menos el perfil Personal y la forma `{ id, name, icon }`.
 * @returns {Array<{id:string, name:string, icon:string}>} Perfiles.
 */
function getProfiles() {
  try {
    if (typeof DSAlmacen !== 'undefined' && DSAlmacen.obtenerPerfiles) {
      const raw = DSAlmacen.obtenerPerfiles();
      return raw.map((p) => ({ id: p.id, name: p.nombre, icon: p.icono || '' }));
    }
  } catch (e) {}
  try {
    const p = JSON.parse(localStorage.getItem('profiles') || '[]');
    if (Array.isArray(p) && p.length > 0) {
      return p.map((x) => ({
        id: String(x.id),
        name: String(x.name || x.nombre || 'Personal').slice(0, 20),
        icon: typeof (x.icon || x.icono) === 'string' ? (x.icon || x.icono) : ''
      }));
    }
  } catch (e) {}
  return [{ id: 'personal', name: 'Personal', icon: '' }];
}

/**
 * Guarda la lista de perfiles con verificación.
 * @param {Array} profiles Perfiles a persistir.
 * @returns {boolean} Verdadero si se verificó.
 */
function saveProfiles(profiles) {
  try {
    if (typeof DSAlmacen !== 'undefined' && DSAlmacen.guardarPerfiles) {
      return DSAlmacen.guardarPerfiles((profiles || []).map((p) => ({
        id: p.id, nombre: p.name, icono: p.icon || ''
      })));
    }
  } catch (e) {}
  try {
    localStorage.setItem('profiles', JSON.stringify(profiles));
    return true;
  } catch (e) {
    return false;
  }
}

function shortcutsKey() {
  return 'shortcuts_' + activeProfile;
}

function loadProfiles() {
  let profiles = getProfiles();
  if (profiles.length === 0) {
    profiles = [{ id: 'personal', name: 'Personal' }];
  }
  saveProfiles(profiles);

  // Migración de accesos globales al perfil Personal (idempotente: solo si falta)
  try {
    const old = localStorage.getItem('shortcuts');
    if (old && !localStorage.getItem('shortcuts_personal')) {
      localStorage.setItem('shortcuts_personal', old);
    }
    localStorage.setItem('profilesMigrated', '1');
  } catch (e) {}

  let startup = null;
  try {
    startup = localStorage.getItem('startupProfile');
  } catch (e) {}
  if (!startup || !profiles.some((p) => p.id === startup)) {
    startup = profiles[0].id;
    try {
      localStorage.setItem('startupProfile', startup);
    } catch (e) {}
  }

  // Arranque fresco del navegador → perfil de inicio
  let fresh = true;
  try {
    fresh = !sessionStorage.getItem('ds_session_started');
  } catch (e) {}
  let current = null;
  try {
    current = localStorage.getItem('activeProfile');
  } catch (e) {}
  if (fresh || !current || !profiles.some((p) => p.id === current)) {
    current = startup;
    try {
      localStorage.setItem('activeProfile', current);
    } catch (e) {}
  }
  try {
    sessionStorage.setItem('ds_session_started', '1');
  } catch (e) {}
  activeProfile = current;
}

function setActiveProfile(id) {
  const profiles = getProfiles();
  if (!profiles.some((p) => p.id === id)) return;
  let oldTheme = null;
  let newTheme = null;
  try {
    if (typeof window.DSPf !== 'undefined' && window.DSPf.get) {
      oldTheme = window.DSPf.get(activeProfile).theme;
      newTheme = window.DSPf.get(id).theme;
    }
  } catch (e) {}
  activeProfile = id;
  try {
    localStorage.setItem('activeProfile', id);
  } catch (e) {}
  loadShortcuts();
  // Otro tema/motor en ese perfil: recargar para aplicarlo.
  if (oldTheme !== null && newTheme !== null && oldTheme !== newTheme) {
    acceptReload();
  }
}

async function askText(msg, def) {
  try {
    if (typeof DSDialogs !== 'undefined' && DSDialogs.prompt) {
      const v = await DSDialogs.prompt(msg, { defaultValue: def || '' });
      return v === null || v === undefined ? null : String(v);
    }
  } catch (e) {}
  const v = prompt(msg, def || '');
  return v === null ? null : String(v);
}

async function askYesNo(msg, title) {
  try {
    if (typeof DSDialogs !== 'undefined' && DSDialogs.confirm) {
      return await DSDialogs.confirm(msg, { title: title || '' });
    }
  } catch (e) {}
  return confirm(msg);
}

/**
 * Resuelve el avatar visible de un perfil.
 * @param {{icon:string}} pf Perfil.
 * @param {string} base Ruta base del icono por defecto.
 * @returns {string} Avatar a mostrar.
 */
function avatarDe(pf, base) {
  try {
    if (typeof DSIconos !== 'undefined' && DSIconos.resolverAvatarPerfil) {
      return DSIconos.resolverAvatarPerfil(pf.icon || '', base);
    }
  } catch (e) {}
  return (pf.icon && pf.icon.trim()) ? pf.icon : base;
}

/**
 * Pide al usuario el icono de un perfil (URL, archivo o automático).
 * @param {string} actual Icono actual.
 * @returns {Promise<{valor:string, archivo:File|null, automatico:boolean}|null>} Elección o nulo si cancela.
 */
async function pedirIconoPerfil(actual) {
  const t2 = (typeof t === 'function') ? t : ((k) => k);
  const msg = t2('pfIconMsg') !== 'pfIconMsg' ? t2('pfIconMsg') : 'URL del icono del perfil (vacío = automático). Escribe ARCHIVO para subir desde el PC o AUTO para restablecer:';
  let entrada = null;
  try {
    if (typeof DSDialogs !== 'undefined' && DSDialogs.prompt) {
      entrada = await DSDialogs.prompt(msg, { title: 'Perfil', defaultValue: actual || '' });
    } else {
      entrada = prompt(msg, actual || '');
    }
  } catch (e) {
    entrada = null;
  }
  if (entrada === null || entrada === undefined) return null;
  const texto = String(entrada).trim();
  if (texto.toUpperCase() === 'AUTO' || texto === '') return { valor: '', archivo: null, automatico: true };
  if (texto.toUpperCase() === 'ARCHIVO') {
    const archivo = await elegirArchivoImagen();
    if (!archivo) return null;
    try {
      const dataUrl = await DSIconos.archivoADataUrl(archivo);
      return { valor: dataUrl, archivo: null, automatico: false };
    } catch (e) {
      return null;
    }
  }
  return { valor: texto, archivo: null, automatico: false };
}

/**
 * Abre un selector de archivo de imagen.
 * @returns {Promise<File|null>} Archivo elegido o nulo.
 */
function elegirArchivoImagen() {
  return new Promise((resolve) => {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = 'image/*';
    input.onchange = () => resolve(input.files && input.files[0] ? input.files[0] : null);
    input.oncancel = () => resolve(null);
    input.click();
    setTimeout(() => resolve(null), 60000);
  });
}

function renderProfiles() {
  const profiles = getProfiles();
  const t2 = (typeof t === 'function') ? t : ((k) => k);

  const bar = document.querySelector('[data-profiles]');
  if (bar) {
    bar.innerHTML = '';
    const uimg = document.createElement('img');
    uimg.src = 'assets/Texturas/UI/Usuario.svg';
    uimg.alt = '';
    uimg.className = 'sidebar-icon';
    uimg.style.pointerEvents = 'none';
    bar.appendChild(uimg);
    const tabs = document.createElement('div');
    tabs.className = 'cats-tabs';
    profiles.forEach((pf) => {
      const tab = document.createElement('button');
      tab.type = 'button';
      tab.className = 'cat-tab' + (pf.id === activeProfile ? ' active' : '');
      const avatar = document.createElement('img');
      avatar.src = avatarDe(pf, 'assets/Texturas/UI/Usuario.svg');
      avatar.alt = '';
      avatar.loading = 'lazy';
      avatar.decoding = 'async';
      avatar.className = 'cat-mini';
      avatar.style.width = '18px';
      avatar.style.height = '18px';
      avatar.style.borderRadius = '50%';
      avatar.style.objectFit = 'cover';
      tab.appendChild(avatar);
      const name = document.createElement('span');
      name.textContent = pf.name;
      tab.appendChild(name);
      const ic = document.createElement('img');
      ic.src = 'assets/Texturas/UI/EditarFondo.svg';
      ic.alt = '';
      ic.className = 'cat-mini';
      ic.title = (typeof t === 'function') ? t('pfIconTitle') : 'Icono';
      ic.addEventListener('click', (e) => {
        e.stopPropagation();
        editProfileIcon(pf.id);
      });
      tab.appendChild(ic);
      const rn = document.createElement('img');
      rn.src = 'assets/Texturas/UI/Editar.svg';
      rn.alt = '';
      rn.className = 'cat-mini';
      rn.title = t2('pfRenameTitle');
      rn.addEventListener('click', (e) => {
        e.stopPropagation();
        renameProfile(pf.id);
      });
      tab.appendChild(rn);
      if (profiles.length > 1) {
        const del = document.createElement('img');
        del.src = 'assets/Texturas/UI/BasureroCerrado.svg';
        del.alt = '';
        del.className = 'cat-mini';
        del.title = t2('pfDeleteTitle');
        del.addEventListener('click', (e) => {
          e.stopPropagation();
          deleteProfile(pf.id);
        });
        tab.appendChild(del);
      }
      tab.addEventListener('click', () => setActiveProfile(pf.id));
      tabs.appendChild(tab);
    });
    const add = document.createElement('button');
    add.type = 'button';
    add.className = 'cat-tab add';
    add.textContent = '+';
    add.title = t2('pfCreate');
    add.addEventListener('click', createProfile);
    tabs.appendChild(add);
    bar.appendChild(tabs);
  }

  const side = document.querySelector('[data-side-profiles]');
  if (side) {
    side.innerHTML = '';
    const row = document.createElement('div');
    row.className = 'side-pf-list';
    profiles.forEach((pf) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'cat-tab' + (pf.id === activeProfile ? ' active' : '');
      b.style.flex = '1';
      const avatar = document.createElement('img');
      avatar.src = avatarDe(pf, 'assets/Texturas/UI/Usuario.svg');
      avatar.alt = '';
      avatar.style.width = '20px';
      avatar.style.height = '20px';
      avatar.style.borderRadius = '50%';
      avatar.style.objectFit = 'cover';
      b.appendChild(avatar);
      const s = document.createElement('span');
      s.textContent = pf.name;
      b.appendChild(s);
      b.addEventListener('click', () => {
        setActiveProfile(pf.id);
        sidebar.classList.remove('active');
        sidebarOverlay.classList.remove('active');
      });
      row.appendChild(b);
    });
    side.appendChild(row);
  }
}

async function createProfile() {
  const t2 = (typeof t === 'function') ? t : ((k) => k);
  const name = await askText(t2('pfCreate'), '');
  if (!name || !name.trim()) return;
  const profiles = getProfiles();
  const id = 'p' + Date.now();
  profiles.push({ id, name: name.trim().slice(0, 20), icon: '' });
  if (!saveProfiles(profiles)) {
    await askYesNo(t2('quotaMsg') || 'No se pudo guardar.', 'DarkSnowF');
    return;
  }
  setActiveProfile(id);
  // El perfil nuevo elige su tema y motor con el tutorial (tras recargar).
  try { localStorage.setItem('ds_onboard_step', '1'); } catch (e) {}
  acceptReload();
}

/**
 * Edita el avatar de un perfil (URL, archivo o automático).
 * @param {string} id Identificador del perfil.
 */
async function editProfileIcon(id) {
  const profiles = getProfiles();
  const pf = profiles.find((p) => p.id === id);
  if (!pf) return;
  const eleccion = await pedirIconoPerfil(pf.icon || '');
  if (!eleccion) return;
  pf.icon = eleccion.automatico ? '' : eleccion.valor;
  if (!saveProfiles(profiles)) {
    const t2 = (typeof t === 'function') ? t : ((k) => k);
    await askYesNo(t2('quotaMsg') || 'No se pudo guardar.', 'DarkSnowF');
    return;
  }
  renderProfiles();
  acceptReload();
}

async function renameProfile(id) {
  const t2 = (typeof t === 'function') ? t : ((k) => k);
  const profiles = getProfiles();
  const pf = profiles.find((p) => p.id === id);
  if (!pf) return;
  const name = await askText(t2('pfRename'), pf.name);
  if (!name || !name.trim()) return;
  pf.name = name.trim().slice(0, 20);
  saveProfiles(profiles);
  renderProfiles();
  acceptReload();
}

async function deleteProfile(id) {
  const t2 = (typeof t === 'function') ? t : ((k) => k);
  let profiles = getProfiles();
  if (profiles.length <= 1) return;
  const pf = profiles.find((p) => p.id === id);
  if (!pf) return;
  const ok = await askYesNo(t2('pfDelete').replace('{name}', pf.name), pf.name);
  if (!ok) return;
  profiles = profiles.filter((p) => p.id !== id);
  saveProfiles(profiles);
  try {
    localStorage.removeItem('shortcuts_' + id);
    localStorage.removeItem('shortcutCategories_' + id);
    localStorage.removeItem('selectedCat_' + id);
    if (localStorage.getItem('activeProfile') === id) {
      localStorage.setItem('activeProfile', profiles[0].id);
    }
    if (localStorage.getItem('startupProfile') === id) {
      localStorage.setItem('startupProfile', profiles[0].id);
    }
  } catch (e) {}
  setActiveProfile(profiles[0].id);
  acceptReload();
}

function loadShortcuts() {
  loadProfiles();
  let saved = null;
  try {
    saved = localStorage.getItem(shortcutsKey());
  } catch (e) {
    saved = null;
  }
  if (saved) {
    try {
      const parsed = JSON.parse(saved);
      shortcuts = Array.isArray(parsed) ? parsed : [];
    } catch (e) {
      shortcuts = [];
    }
    if (shortcuts.length === 0 && saved.trim() !== '[]') saveShortcuts();
  } else {
    shortcuts = [
      {
        id: Date.now() + 1,
        name: 'Google',
        url: 'https://www.google.com',
        icon: 'https://www.google.com/favicon.ico'
      },
      {
        id: Date.now() + 2,
        name: 'YouTube',
        url: 'https://www.youtube.com',
        icon: 'https://www.youtube.com/favicon.ico'
      },
      {
        id: Date.now() + 3,
        name: 'GitHub',
        url: 'https://www.github.com',
        icon: 'https://www.github.com/favicon.ico'
      }
    ];
    saveShortcuts();
  }
  loadCategories();
  renderProfiles();
  renderCats();
  renderShortcuts();
}

// Si otra pestaña/ventana (p. ej. el panel) cambia el perfil, recargar aquí
window.addEventListener('storage', (e) => {
  if (!e.key || e.key === 'activeProfile' || e.key === 'startupProfile' || e.key === 'profiles') {
    try {
      if (typeof window.dsReloadVerified === 'function') window.dsReloadVerified();
      else window.location.reload();
    } catch (err) {}
  }
});

/**
 * Guarda los accesos del perfil activo con verificación de escritura.
 * Si no hay cuota suficiente, informa al usuario sin perder el estado en memoria.
 * @returns {boolean} Verdadero si el guardado se verificó.
 */
function saveShortcuts() {
  try {
    if (typeof DSAlmacen !== 'undefined' && DSAlmacen.guardarAtajos) {
      const ok = DSAlmacen.guardarAtajos(activeProfile, shortcuts);
      if (!ok && typeof DSDialogs !== 'undefined' && DSDialogs.confirm) {
        const msg = (typeof t === 'function') ? t('quotaMsg') : 'No se pudo guardar: almacenamiento lleno. Prueba con iconos más pequeños.';
        DSDialogs.confirm(msg, { title: 'DarkSnowF', confirmText: 'OK' }).catch(() => {});
      }
      return ok;
    }
  } catch (e) {}
  try {
    localStorage.setItem(shortcutsKey(), JSON.stringify(shortcuts));
    return true;
  } catch (e) {
    return false;
  }
}

/**
 * Obtiene la URL del favicon automático para un sitio.
 * @param {string} url URL del sitio.
 * @returns {string} URL del favicon o icono genérico.
 */
function getFaviconUrl(url) {
  try {
    if (typeof DSIconos !== 'undefined' && DSIconos.faviconAutomatico) {
      return DSIconos.faviconAutomatico(url);
    }
  } catch (e) {}
  try {
    const urlObj = new URL(url);
    return `https://www.google.com/s2/favicons?domain=${urlObj.hostname}&sz=64`;
  } catch (e) {
    return 'data:image/svg+xml,<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><text y="50" font-size="50">W</text></svg>';
  }
}

function getNameFromUrl(url) {
  try {
    const urlObj = new URL(url);
    let hostname = urlObj.hostname.replace('www.', '');
    return hostname.charAt(0).toUpperCase() + hostname.slice(1).split('.')[0];
  } catch (e) {
    return 'Sitio web';
  }
}

/**
 * Sanea la URL de un acceso para navegar de forma segura.
 * Solo permite http(s) (y añade https:// a dominios pelados/www).
 * Rechaza `javascript:`, `data:`, `vbscript:`, `file:` y `blob:`.
 * @param {string} url URL original.
 * @returns {string|null} URL segura o nulo si no es navegable.
 */
function sanearUrlAcceso(url) {
  const texto = String(url || '').trim().replace(/[\r\n\t]+/g, '');
  if (!texto) return null;
  if (/^(javascript|data|vbscript|file|blob)\s*:/i.test(texto)) return null;
  if (/^https?:\/\//i.test(texto)) {
    try {
      const u = new URL(texto);
      if (u.protocol !== 'http:' && u.protocol !== 'https:') return null;
      return u.href;
    } catch (e) {
      return null;
    }
  }
  if (/^www\./i.test(texto) && texto.indexOf(' ') === -1) return 'https://' + texto;
  if (/^[a-z0-9-]+(\.[a-z0-9-]+)+(:\d+)?(\/\S*)?$/i.test(texto)) return 'https://' + texto;
  return null;
}

const fallbackShortcutIcon = 'data:image/svg+xml,%3Csvg xmlns=%22http://www.w3.org/2000/svg%22 viewBox=%220 0 100 100%22%3E%3Ctext y=%2270%22 font-size=%2270%22%3EW%3C/text%3E%3C/svg%3E';

/**
 * Abre una URL en una ventana nueva e independiente del navegador.
 * Método principal: window.open con 'popup=yes' (igual que el ejemplo de
 * accesos directos: abre ventana aparte, no pestaña, sin tocar la actual).
 * Respaldo: browser.windows.create / chrome.windows.create.
 * @param {string} url URL destino ya saneada.
 */
function abrirAccesoEnVentana(url) {
  // 1) window.open 'popup=yes' → ventana nueva del mismo navegador.
  try {
    const w = window.open(url, '_blank', 'popup=yes,width=1100,height=800');
    if (w) return;
  } catch (e) {}
  // 2) API de ventanas de la extensión.
  try {
    const api = (typeof browser !== 'undefined' && browser.windows && browser.windows.create)
      ? browser.windows
      : (typeof chrome !== 'undefined' && chrome.windows && chrome.windows.create ? chrome.windows : null);
    if (api) {
      try {
        const r = api.create({ url: url });
        if (r && typeof r.catch === 'function') r.catch(() => {});
        return;
      } catch (e2) {}
    }
  } catch (e) {}
  // 3) Último recurso: navegar en la pestaña actual.
  try { window.location.href = url; } catch (e3) {}
}

function renderShortcuts() {
  shortcutsContainer.innerHTML = '';

  shortcuts
    .filter((shortcut) => (shortcut.catId || 'general') === selectedCat)
    .forEach(shortcut => {
    const card = document.createElement('div');
    card.className = 'shortcut-card';
    card.draggable = true;
    card.dataset.shortcutId = shortcut.id;

    const actions = document.createElement('div');
    actions.className = 'shortcut-actions';

    const editBtn = document.createElement('button');
    editBtn.className = 'shortcut-btn edit';
    editBtn.dataset.edit = shortcut.id;
    editBtn.title = 'Editar';
    const editImg = document.createElement('img');
    editImg.src = 'assets/Texturas/UI/Editar.svg';
    editImg.alt = 'Editar';
    editBtn.appendChild(editImg);

    const deleteBtn = document.createElement('button');
    deleteBtn.className = 'shortcut-btn delete';
    deleteBtn.dataset.delete = shortcut.id;
    deleteBtn.title = 'Eliminar';
    const delClosed = document.createElement('img');
    delClosed.className = 'icon-closed';
    delClosed.src = 'assets/Texturas/UI/BasureroCerrado.svg';
    delClosed.alt = 'Eliminar';
    const delOpen = document.createElement('img');
    delOpen.className = 'icon-open';
    delOpen.src = 'assets/Texturas/UI/BasureroAbierto.svg';
    delOpen.alt = 'Eliminar';
    deleteBtn.appendChild(delClosed);
    deleteBtn.appendChild(delOpen);

    actions.append(editBtn, deleteBtn);

    const icon = document.createElement('img');
    try {
      icon.src = (typeof DSIconos !== 'undefined' && DSIconos.resolverIconoAcceso)
        ? DSIconos.resolverIconoAcceso(shortcut.icon || '', shortcut.url)
        : (shortcut.icon || fallbackShortcutIcon);
    } catch (e) {
      icon.src = shortcut.icon || fallbackShortcutIcon;
    }
    icon.alt = shortcut.name;
    icon.className = 'shortcut-icon';
    icon.loading = 'lazy';
    icon.decoding = 'async';
    try { icon.referrerPolicy = 'no-referrer'; } catch (e) {}
    icon.onerror = () => {
      icon.onerror = null;
      icon.src = fallbackShortcutIcon;
    };

    const title = document.createElement('div');
    title.className = 'shortcut-title';
    title.textContent = shortcut.name;

    card.append(actions, icon, title);

    card.addEventListener('click', (e) => {
      if (shortcutWasDragged) {
        shortcutWasDragged = false;
        return;
      }
      if (!e.target.closest('.shortcut-actions')) {
        const destino = sanearUrlAcceso(shortcut.url);
        if (destino) window.location.href = destino;
      }
    });

    card.addEventListener('dragstart', (e) => {
      if (e.target.closest('.shortcut-actions')) {
        e.preventDefault();
        return;
      }

      draggedShortcutId = shortcut.id;
      shortcutWasDragged = true;
      shortcutDropCommitted = false;
      shortcutsContainer.classList.add('is-dragging');
      e.dataTransfer.effectAllowed = 'move';
      e.dataTransfer.setData('text/plain', String(shortcut.id));
      requestAnimationFrame(() => {
        if (draggedShortcutId !== shortcut.id) return;
        colocarHuecoAcceso(card);
        card.classList.add('dragging');
      });
    });

    card.addEventListener('dragend', () => {
      draggedShortcutId = null;
      lastDropTarget = null;
      shortcutsContainer.classList.remove('is-dragging');
      document.querySelectorAll('.shortcut-card.dragging, .shortcut-card.drag-over').forEach(el => {
        el.classList.remove('dragging', 'drag-over');
      });
      quitarHuecoAcceso();

      // Si se cancelo con ESC (sin drop), revertir el DOM al orden guardado
      // para no dejar la vista movida sin guardar.
      if (!shortcutDropCommitted) {
        try { renderShortcuts(); } catch (e) {}
      }
      shortcutDropCommitted = false;

      setTimeout(() => {
        shortcutWasDragged = false;
      }, 150);
    });

    shortcutsContainer.appendChild(card);
  });

  const addCard = document.createElement('div');
  addCard.className = 'shortcut-card add-new';
  const addTitle = (typeof t === 'function') ? t('addTitle') : 'Agregar';
  const plus = document.createElement('div');
  plus.style.fontSize = '1.5rem';
  plus.style.color = 'var(--accent)';
  plus.textContent = '+';
  const addName = document.createElement('div');
  addName.className = 'shortcut-title';
  addName.textContent = addTitle;
  addCard.appendChild(plus);
  addCard.appendChild(addName);
  addCard.addEventListener('click', () => openModal());
  shortcutsContainer.appendChild(addCard);

  document.querySelectorAll('[data-edit]').forEach(btn => {
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      const id = parseInt(btn.dataset.edit);
      editShortcut(id);
    });
  });

  document.querySelectorAll('[data-delete]').forEach(btn => {
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      const id = parseInt(btn.dataset.delete);
      deleteShortcut(id);
    });
  });
}

function huecoAcceso() {
  return shortcutsContainer ? shortcutsContainer.querySelector('.shortcut-placeholder') : null;
}

function quitarHuecoAcceso() {
  const ph = huecoAcceso();
  if (ph && ph.parentNode) ph.parentNode.removeChild(ph);
}

function colocarHuecoAcceso(card) {
  quitarHuecoAcceso();
  if (!card || !card.parentNode) return;
  const ph = document.createElement('div');
  ph.className = 'shortcut-card shortcut-placeholder';
  ph.setAttribute('aria-hidden', 'true');
  card.parentNode.insertBefore(ph, card);
}

function siguienteHueco(el) {
  let n = el;
  while (n && (n.classList.contains('dragging') || n.classList.contains('shortcut-placeholder'))) {
    n = n.nextElementSibling;
  }
  return n;
}

function getDragAfterShortcut(container, x, y) {
  const cards = [...container.querySelectorAll('.shortcut-card:not(.dragging):not(.add-new):not(.shortcut-placeholder)')];
  const addCard = container.querySelector('.shortcut-card.add-new');
  if (!cards.length) return addCard;

  let best = null;
  let bestDist = Infinity;
  cards.forEach((child) => {
    const box = child.getBoundingClientRect();
    const cx = box.left + box.width / 2;
    const cy = box.top + box.height / 2;
    const d = (x - cx) * (x - cx) + (y - cy) * (y - cy);
    if (d < bestDist) {
      bestDist = d;
      best = child;
    }
  });
  if (!best) return addCard;

  const box = best.getBoundingClientRect();
  const ratio = (x - box.left) / Math.max(box.width, 1);
  // Zona muerta en el centro: evita el salto adelante/atras en la fila.
  if (ratio >= 0.35 && ratio <= 0.65) return undefined;
  if (ratio < 0.35) return best;
  return siguienteHueco(best.nextElementSibling) || addCard;
}

let shortcutDropCommitted = false;

function saveShortcutOrderFromDom() {
  const orderedIds = [...shortcutsContainer.querySelectorAll('.shortcut-card:not(.add-new):not(.shortcut-placeholder)')]
    .map(card => Number(card.dataset.shortcutId));

  const ordered = orderedIds
    .map(id => shortcuts.find(shortcut => shortcut.id === id))
    .filter(Boolean);

  // Si el DOM no contiene todos los de la categoria visible, no tocar nada
  // (evita mandar enlaces a otra categoria por un drop a medias).
  const visibleCount = shortcuts.filter((s) => (s.catId || 'general') === selectedCat).length;
  if (ordered.length !== visibleCount) return;

  // Reordenar solo dentro de la categoría visible, conservar el resto
  let i = 0;
  shortcuts = shortcuts.map((s) => {
    if ((s.catId || 'general') === selectedCat && i < ordered.length) {
      return ordered[i++];
    }
    return s;
  });

  saveShortcuts();
}

// Clic central de la rueda sobre un acceso: abrir en una ventana nueva e
// independiente del navegador (browser.windows.create), sin tocar la actual.
// mousedown preventDefault evita el autoscroll del botón central.
shortcutsContainer.addEventListener('mousedown', (e) => {
  if (e.button === 1 && e.target.closest('.shortcut-card:not(.add-new):not(.shortcut-placeholder)')
      && !e.target.closest('.shortcut-actions')) {
    e.preventDefault();
  }
});
shortcutsContainer.addEventListener('auxclick', (e) => {
  if (e.button !== 1) return;
  const card = e.target && e.target.closest ? e.target.closest('.shortcut-card') : null;
  if (!card || card.classList.contains('add-new') || card.classList.contains('shortcut-placeholder')) return;
  if (e.target.closest('.shortcut-actions')) return;
  e.preventDefault();
  const id = Number(card.dataset.shortcutId);
  const shortcut = shortcuts.find((s) => s.id === id);
  if (!shortcut) return;
  const destino = sanearUrlAcceso(shortcut.url);
  if (destino) abrirAccesoEnVentana(destino);
});

// Rueda en cualquier parte de la página: cambiar de categoría (General, las
// creadas por el usuario, etc.). Rueda abajo = siguiente, arriba = anterior.
// Se ignora dentro de campos de texto y modales abiertos.
let wheelCatSwitchAt = 0;
document.addEventListener('wheel', (e) => {
  if (categories.length < 2) return;
  const tEl = e.target;
  if (tEl && tEl.closest && tEl.closest(
    'input, textarea, select, [contenteditable="true"], .modal-overlay.active, .ds-modal-overlay, .ds-confirm-overlay'
  )) return;
  // Solo gesto vertical dominante; el horizontal no cambia de categoría.
  if (!e.deltaY || Math.abs(e.deltaY) < Math.abs(e.deltaX || 0)) return;
  e.preventDefault();
  const now = Date.now();
  if (now - wheelCatSwitchAt < 350) return;
  wheelCatSwitchAt = now;
  stepCat(e.deltaY > 0 ? 1 : -1);
}, { passive: false });

shortcutsContainer.addEventListener('dragover', (e) => {
  if (!draggedShortcutId) return;

  e.preventDefault();
  e.dataTransfer.dropEffect = 'move';
  const ph = huecoAcceso();
  const addCard = shortcutsContainer.querySelector('.shortcut-card.add-new');
  if (!ph) return;

  const destino = getDragAfterShortcut(shortcutsContainer, e.clientX, e.clientY);
  if (destino === undefined) return;
  const target = destino || addCard;
  if (!target || ph === target || ph.nextSibling === target) return;
  shortcutsContainer.insertBefore(ph, target);
});

shortcutsContainer.addEventListener('drop', (e) => {
  if (!draggedShortcutId) return;

  e.preventDefault();
  lastDropTarget = null;
  const draggingCard = shortcutsContainer.querySelector('.shortcut-card.dragging');
  const ph = huecoAcceso();
  if (draggingCard && ph && ph.parentNode) {
    ph.parentNode.insertBefore(draggingCard, ph);
  }
  quitarHuecoAcceso();
  if (draggingCard) draggingCard.classList.remove('dragging');
  shortcutDropCommitted = true;
  saveShortcutOrderFromDom();
});

/**
 * Icono temporal elegido en el modal (URL o dataURL). Vacío = automático.
 * @type {string}
 */
let iconoTemporalAcceso = '';

/**
 * Actualiza la vista previa del icono en el modal.
 * @param {string} icono Icono a previsualizar.
 * @param {string} urlSitio URL del sitio para el modo automático.
 */
function actualizarVistaPreviaIcono(icono, urlSitio) {
  const vista = document.getElementById('shortcut-icon-preview');
  if (!vista) return;
  try {
    if (icono && typeof DSIconos !== 'undefined' && DSIconos.esUrlIconoValida && DSIconos.esUrlIconoValida(icono)) {
      vista.src = icono;
      return;
    }
  } catch (e) {}
  try {
    vista.src = getFaviconUrl(urlSitio || (urlInput && urlInput.value) || 'https://ejemplo.com');
  } catch (e) {
    vista.src = fallbackShortcutIcon;
  }
}

function openModal(shortcut = null) {
  editingShortcutId = shortcut ? shortcut.id : null;
  iconoTemporalAcceso = (shortcut && typeof shortcut.icon === 'string') ? shortcut.icon : '';

  if (shortcut) {
    modalTitle.textContent = (typeof t === 'function') ? t('modalEdit') : 'Editar acceso rápido';
    urlInput.value = shortcut.url;
    nameInput.value = shortcut.name;
  } else {
    modalTitle.textContent = (typeof t === 'function') ? t('modalAdd') : 'Agregar acceso rápido';
    urlInput.value = '';
    nameInput.value = '';
  }

  const iconUrlInput = document.getElementById('shortcut-icon-url');
  const iconFileInput = document.getElementById('shortcut-icon-file');
  const iconName = document.getElementById('shortcut-icon-name');
  if (iconUrlInput) iconUrlInput.value = iconoTemporalAcceso && iconoTemporalAcceso.indexOf('data:') !== 0 ? iconoTemporalAcceso : '';
  if (iconFileInput) iconFileInput.value = '';
  if (iconName) iconName.textContent = '';
  actualizarVistaPreviaIcono(iconoTemporalAcceso, urlInput.value);

  modalOverlay.classList.add('active');
  urlInput.focus();

  const catSelect = document.getElementById('shortcut-cat');
  if (catSelect) {
    catSelect.innerHTML = '';
    categories.forEach((cat) => {
      const o = document.createElement('option');
      o.value = cat.id;
      o.textContent = cat.name;
      catSelect.appendChild(o);
    });
    catSelect.value = shortcut ? (shortcut.catId || selectedCat) : selectedCat;
  }
}

function closeModal() {
  modalOverlay.classList.remove('active');
  editingShortcutId = null;
  shortcutForm.reset();
}

function editShortcut(id) {
  const shortcut = shortcuts.find(s => s.id === id);
  if (shortcut) {
    openModal(shortcut);
  }
}

async function deleteShortcut(id) {
  cancelPendingReload();
  const msg = (typeof t === 'function') ? t('confirmDelete') : '¿Estás seguro de eliminar este acceso rápido?';
  const confirmed = await DSDialogs.confirm(msg, {
    title: (typeof t === 'function') ? t('deleteTitle') : 'Eliminar acceso',
    confirmText: (typeof t === 'function') ? t('delete') : 'Eliminar',
    isDanger: true
  });
  if (confirmed === true) {
    shortcuts = shortcuts.filter(s => s.id !== id);
    saveShortcuts();
    renderShortcuts();
  }
}

shortcutForm.addEventListener('submit', async (e) => {
  e.preventDefault();

  const urlCruda = urlInput.value.trim();
  if (!urlCruda) return;
  const url = sanearUrlAcceso(urlCruda);
  if (!url) {
    try {
      if (typeof DSDialogs !== 'undefined' && DSDialogs.confirm) {
        await DSDialogs.confirm(
          'La URL debe empezar por http:// o https:// (p. ej. https://ejemplo.com).',
          { title: 'DarkSnowF', confirmText: 'OK' }
        );
      }
    } catch (err) {}
    return;
  }
  let name = nameInput.value.trim();

  if (!name) {
    name = getNameFromUrl(url);
  }

  const iconUrlInput = document.getElementById('shortcut-icon-url');
  const urlManual = iconUrlInput ? iconUrlInput.value.trim() : '';
  let icon = '';
  if (iconoTemporalAcceso && iconoTemporalAcceso.indexOf('data:') === 0) {
    icon = iconoTemporalAcceso;
  } else if (urlManual) {
    icon = urlManual;
  } else if (iconoTemporalAcceso) {
    icon = iconoTemporalAcceso;
  } else {
    icon = '';
  }
  const catSelect = document.getElementById('shortcut-cat');
  const catId = (catSelect && catSelect.value) ? catSelect.value : selectedCat;

  if (editingShortcutId) {
    const shortcut = shortcuts.find(s => s.id === editingShortcutId);
    if (shortcut) {
      shortcut.url = url;
      shortcut.name = name;
      shortcut.icon = icon;
      shortcut.catId = catId;
    }
  } else {
    shortcuts.push({
      id: Date.now(),
      name,
      url,
      icon,
      catId
    });
  }

  if (!saveShortcuts()) {
    return;
  }
  renderShortcuts();
  iconoTemporalAcceso = '';
  closeModal();
});

modalCancel.addEventListener('click', closeModal);

/**
 * Enlaza los controles de icono personalizado del modal de accesos.
 * Permite URL manual, subida de archivo y restablecimiento automático.
 */
(function enlazarControlesIconoAcceso() {
  const iconUrlInput = document.getElementById('shortcut-icon-url');
  const iconFileInput = document.getElementById('shortcut-icon-file');
  const iconFileBtn = document.querySelector('[data-icon-file-btn]');
  const iconAutoBtn = document.querySelector('[data-icon-auto-btn]');
  const iconName = document.getElementById('shortcut-icon-name');
  if (iconUrlInput) {
    iconUrlInput.addEventListener('input', () => {
      iconoTemporalAcceso = iconUrlInput.value.trim();
      if (iconName) iconName.textContent = '';
      actualizarVistaPreviaIcono(iconoTemporalAcceso, urlInput.value);
    });
  }
  if (iconFileBtn && iconFileInput) {
    iconFileBtn.addEventListener('click', () => iconFileInput.click());
  }
  if (iconFileInput) {
    iconFileInput.addEventListener('change', async () => {
      const archivo = iconFileInput.files && iconFileInput.files[0];
      if (!archivo) return;
      try {
        const dataUrl = await DSIconos.archivoADataUrl(archivo);
        iconoTemporalAcceso = dataUrl;
        if (iconUrlInput) iconUrlInput.value = '';
        if (iconName) iconName.textContent = 'Archivo: ' + archivo.name;
        actualizarVistaPreviaIcono(dataUrl, urlInput.value);
      } catch (err) {
        if (iconName) iconName.textContent = err && err.message ? err.message : 'Imagen no válida.';
      }
    });
  }
  if (iconAutoBtn) {
    iconAutoBtn.addEventListener('click', () => {
      iconoTemporalAcceso = '';
      if (iconUrlInput) iconUrlInput.value = '';
      if (iconFileInput) iconFileInput.value = '';
      if (iconName) iconName.textContent = '';
      actualizarVistaPreviaIcono('', urlInput.value);
    });
  }
  if (typeof urlInput !== 'undefined' && urlInput) {
    urlInput.addEventListener('input', () => {
      if (!iconoTemporalAcceso) actualizarVistaPreviaIcono('', urlInput.value);
    });
  }
})();

modalOverlay.addEventListener('click', (e) => {
  if (e.target === modalOverlay) {
    closeModal();
  }
});

document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') {
    // Si hay un diálogo DSDialogs abierto, él gestiona el ESC.
    try { if (document.querySelector('.ds-confirm-overlay')) return; } catch (err) {}
    if (modalOverlay.classList.contains('active')) {
      closeModal();
    }
    if (wallpaperModal.classList.contains('active')) {
      wallpaperModal.classList.remove('active');
      wallpaperForm.reset();
      previewContainer.style.display = 'none';
    }
  }
});

urlInput.addEventListener('blur', () => {
  if (urlInput.value && !nameInput.value) {
    nameInput.placeholder = getNameFromUrl(urlInput.value);
  }
});

loadShortcuts();

// ==================== MOTOR DE BÃšSQUEDA ====================

let currentEngine = (typeof window.DSPf !== 'undefined' && window.DSPf.get) ? (window.DSPf.get().engine || 'duckduckgo') : 'duckduckgo';

const searchEngines = {
  google: 'https://www.google.com/search?q=',
  bing: 'https://www.bing.com/search?q=',
  duckduckgo: 'https://duckduckgo.com/?q=',
  chatgpt: 'https://chat.openai.com/?q=',
  wikipedia: 'https://es.wikipedia.org/wiki/Special:Search?search=',
  perplexity: 'https://www.perplexity.ai/search?q=',
  claude: 'https://claude.ai/new?q=',
  mistral: 'https://chat.mistral.ai/chat',
  gemini: 'https://www.google.com/search?udm=50&q='
};

const engineNames = {
  google: 'Google',
  bing: 'Bing',
  duckduckgo: 'DuckDuckGo',
  chatgpt: 'ChatGPT',
  wikipedia: 'Wikipedia ES',
  perplexity: 'Perplexity IA',
  claude: 'Claude',
  mistral: 'Mistral',
  gemini: 'Gemini'
};

const searchInput = document.querySelector('[data-search]');
const searchContainer = document.querySelector('.search-container');
const engineToggle = document.querySelector('[data-engine-toggle]');
const engineDropdown = document.querySelector('[data-engine-dropdown]');
const engineNameSpan = document.querySelector('[data-engine-name]');
const engineOptions = document.querySelectorAll('[data-engine]');
const sidebar = document.querySelector('[data-sidebar]');
const sidebarToggle = document.querySelector('[data-sidebar-toggle]');
const sidebarOverlay = document.querySelector('[data-sidebar-overlay]');

engineToggle.addEventListener('click', (e) => {
  e.stopPropagation();
  engineDropdown.classList.toggle('active');
  searchContainer.classList.toggle('engine-open', engineDropdown.classList.contains('active'));
});

document.addEventListener('click', () => {
  engineDropdown.classList.remove('active');
  searchContainer.classList.remove('engine-open');
});

engineDropdown.addEventListener('click', (e) => {
  e.stopPropagation();
});

engineOptions.forEach(option => {
  option.addEventListener('click', () => {
    const engine = option.dataset.engine;
    currentEngine = engine;
    
    engineOptions.forEach(opt => opt.classList.remove('active'));
    option.classList.add('active');
    engineNameSpan.textContent = engineNames[engine];
    
    searchInput.placeholder = `${((typeof t === 'function') ? t('searchWith') : 'Buscar con ')}${engineNames[engine]}`;
    
    engineDropdown.classList.remove('active');
    searchContainer.classList.remove('engine-open');
    
    localStorage.setItem('preferredSearchEngine', engine);
    try {
      if (typeof window.DSPf !== 'undefined' && window.DSPf.set) window.DSPf.set(activeProfile, { engine });
    } catch (e) {}
  });
});

const savedEngine = localStorage.getItem('preferredSearchEngine');
if (savedEngine && searchEngines[savedEngine]) {
  currentEngine = savedEngine;
  engineNameSpan.textContent = engineNames[savedEngine];
  searchInput.placeholder = `${((typeof t === 'function') ? t('searchWith') : 'Buscar con ')}${engineNames[savedEngine]}`;
  engineOptions.forEach(opt => {
    opt.classList.toggle('active', opt.dataset.engine === savedEngine);
  });
}

searchInput.addEventListener('keydown', (e) => {
  if (e.key === 'Enter') {
    e.preventDefault();
    const query = searchInput.value.trim();
    
    if (query) {
      const urlPattern = /^(https?:\/\/)|(www\.)/i;
      if (urlPattern.test(query)) {
        const url = query.startsWith('http') ? query : 'https://' + query;
        window.location.href = url;
      } else if (currentEngine === 'mistral') {
        // Mistral no acepta la pregunta por URL: se copia y se abre el chat.
        try {
          if (navigator.clipboard && navigator.clipboard.writeText) {
            navigator.clipboard.writeText(query).catch(() => {});
          }
        } catch (e) {}
        window.location.href = searchEngines.mistral;
      } else {
        const searchUrl = searchEngines[currentEngine] + encodeURIComponent(query);
        window.location.href = searchUrl;
      }
    }
  }
});

// ==================== SIDEBAR ====================

sidebarToggle.addEventListener('click', () => {
  sidebar.classList.toggle('active');
  sidebarOverlay.classList.toggle('active');
});

sidebarOverlay.addEventListener('click', () => {
  sidebar.classList.remove('active');
  sidebarOverlay.classList.remove('active');
});

sidebar.querySelectorAll('a').forEach(link => {
  link.addEventListener('click', () => {
    sidebar.classList.remove('active');
    sidebarOverlay.classList.remove('active');
  });
});

// La página actual no se puede volver a seleccionar
(function markCurrentNav() {
  const here = (window.location.pathname.replace(/\\/g, '/').split('/').pop() || 'Index.html').toLowerCase();
  sidebar.querySelectorAll('a[href]').forEach((a) => {
    const href = (a.getAttribute('href') || '').split('#')[0].split('/').pop().toLowerCase();
    if (href && href === here) {
      a.classList.add('active');
      a.setAttribute('aria-current', 'page');
      a.addEventListener('click', (e) => e.preventDefault());
    }
  });
})();

// ==================== RECARGA AUTOMÁTICA ====================

// Recarga automática tras aceptar un cambio (cancelable: un diálogo nuevo
// o un ESC la anulan para no recargar en mitad de una edición).
let pendingReloadTimer = null;
function acceptReload() {
  try { clearTimeout(pendingReloadTimer); } catch (e) {}
  pendingReloadTimer = setTimeout(() => {
    try {
      if (typeof window.dsReloadVerified === 'function') window.dsReloadVerified();
      else window.location.reload();
    } catch (e) {}
  }, 350);
}

function cancelPendingReload() {
  try { clearTimeout(pendingReloadTimer); } catch (e) {}
  pendingReloadTimer = null;
}

function refreshSearchPlaceholder() {
  if (!searchInput) return;
  const prefix = (typeof t === 'function') ? t('searchWith') : 'Buscar con ';
  const name = engineNames[currentEngine] || currentEngine;
  searchInput.placeholder = `${prefix}${name}`;
}

// ==================== MODAL AYUDA ====================

const helpModal = document.querySelector('[data-help-modal]');
const helpBtn = document.querySelector('[data-help-btn]');
const helpClose = document.querySelector('[data-help-close]');

if (helpBtn && helpModal) {
  helpBtn.addEventListener('click', () => {
    helpModal.classList.add('active');
    sidebar.classList.remove('active');
    sidebarOverlay.classList.remove('active');
  });
}

if (helpClose && helpModal) {
  helpClose.addEventListener('click', () => {
    helpModal.classList.remove('active');
  });
}

if (helpModal) {
  helpModal.addEventListener('click', (e) => {
    if (e.target === helpModal) helpModal.classList.remove('active');
  });
}

document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && helpModal && helpModal.classList.contains('active')) {
    try { if (document.querySelector('.ds-confirm-overlay')) return; } catch (err) {}
    helpModal.classList.remove('active');
  }
});

// Abrir ayuda directa con ../Index.html#ayuda y fondo con #fondo
if (helpModal && window.location.hash === '#ayuda') {
  helpModal.classList.add('active');
  try {
    history.replaceState(null, '', window.location.pathname);
  } catch (e) {}
}

// ==================== NOVEDADES / ACTUALIZACIÓN ====================
const DS_VER_KEY = 'ds_app_version';

function dsLang() {
  try {
    const s = JSON.parse(localStorage.getItem('darkSnowFConfig') || '{}');
    if (s.lang === 'en') return 'en';
  } catch (e) {}
  return 'es';
}

// Modal de novedades (data-news-modal): logo, versión, lista numerada
// y créditos con enlace a la web. Se llena en cada apertura.
const newsModal = document.querySelector('[data-news-modal]');
const newsVersionEl = document.querySelector('[data-news-version]');
const newsListEl = document.querySelector('[data-news-list]');
const newsCloseBtn = document.querySelector('[data-news-close]');
let newsResolver = null;

/**
 * Cierra el modal de novedades y resuelve la promesa pendiente.
 */
function dsCerrarNovedades() {
  if (newsModal) newsModal.classList.remove('active');
  if (newsResolver) {
    const r = newsResolver;
    newsResolver = null;
    r();
  }
}

if (newsModal) {
  newsModal.addEventListener('click', (e) => {
    if (e.target === newsModal) dsCerrarNovedades();
  });
}
if (newsCloseBtn) {
  newsCloseBtn.addEventListener('click', dsCerrarNovedades);
}
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && newsModal && newsModal.classList.contains('active')) {
    dsCerrarNovedades();
  }
});

/**
 * Muestra el modal de novedades. Si `previo` es una versión distinta,
 * la cabecera indica la actualización "de X a Y".
 * @param {string} version Versión a mostrar (por defecto la actual).
 * @param {string|null} previo Versión anterior conocida, o null.
 * @returns {Promise<void>} Se resuelve al cerrar el modal.
 */
function dsMostrarNovedades(version, previo) {
  return new Promise((resolve) => {
    const actual = version || ((typeof dsVersionActual === 'function') ? dsVersionActual() : '');
    const lang = dsLang();
    const items = (typeof dsNotasVersion === 'function') ? dsNotasVersion(actual, lang) : [];
    const lista = items.length ? items : [
      (typeof t === 'function' && t('updateGeneric')) ? t('updateGeneric') : 'Correcciones y mejoras.'
    ];
    if (newsVersionEl) {
      if (previo && previo !== actual) {
        const from = (typeof t === 'function' && t('updateFrom')) ? t('updateFrom') : 'DarkSnowF se actualizó de';
        const to = (typeof t === 'function' && t('updateTo')) ? t('updateTo') : 'a';
        newsVersionEl.textContent = from + ' ' + previo + ' ' + to + ' ' + actual;
      } else {
        newsVersionEl.textContent = 'v' + actual;
      }
    }
    if (newsListEl) {
      newsListEl.innerHTML = '';
      lista.forEach((it, i) => {
        const row = document.createElement('div');
        row.className = 'ds-news-item';
        const num = document.createElement('span');
        num.className = 'ds-news-num';
        num.textContent = (i + 1) + '.';
        const txt = document.createElement('span');
        txt.textContent = it;
        row.append(num, txt);
        newsListEl.appendChild(row);
      });
    }
    if (!newsModal) {
      resolve();
      return;
    }
    newsResolver = resolve;
    newsModal.classList.add('active');
  });
}

async function dsVerificarActualizacion() {
  try {
    const actual = (typeof dsVersionActual === 'function') ? dsVersionActual() : '';
    if (!actual) return;
    const previo = localStorage.getItem(DS_VER_KEY);
    // Instalación nueva (sin versión previa): no mostrar aviso de update.
    if (!previo || previo === actual) {
      localStorage.setItem(DS_VER_KEY, actual);
      return;
    }
    await dsMostrarNovedades(actual, previo);
    localStorage.setItem(DS_VER_KEY, actual);
  } catch (e) {}
}

const whatsNewBtn = document.querySelector('[data-whatsnew-btn]');
if (whatsNewBtn) {
  whatsNewBtn.addEventListener('click', () => {
    dsMostrarNovedades((typeof dsVersionActual === 'function') ? dsVersionActual() : '', null);
  });
}

// Aviso de actualización: una sola vez por versión, tras la carga.
setTimeout(() => { dsVerificarActualizacion(); }, 900);

if (wallpaperModal && window.location.hash === '#fondo') {
  wallpaperModal.classList.add('active');
  try {
    history.replaceState(null, '', window.location.pathname);
  } catch (e) {}
}

// ==================== RELOJ: internet o PC + zona horaria ====================

(function syncClock() {
  let cfg = {};
  try {
    cfg = JSON.parse(localStorage.getItem('darkSnowFConfig') || '{}');
  } catch (e) {
    cfg = {};
  }

  if (typeof Clock !== 'undefined') {
    if (cfg.clockTz && cfg.clockTz !== 'local') Clock.setTz(cfg.clockTz);
    if (cfg.syncTime === false) return;
    // La hora de internet se cachea 6 h: 1 petición cada 6 h en vez de
    // 1 por pestaña. Sin conexión se usa la hora del PC.
    const SYNC_TTL = 6 * 60 * 60 * 1000;
    try {
      const crudo = localStorage.getItem('ds_clock_sync');
      if (crudo) {
        const obj = JSON.parse(crudo);
        if (obj && typeof obj.offset === 'number' && (Date.now() - (obj.ts || 0)) < SYNC_TTL) {
          Clock.setOffset(obj.offset);
          return;
        }
      }
    } catch (e) {}
    fetch('https://worldtimeapi.org/api/ip')
      .then((r) => r.json())
      .then((d) => {
        if (d && d.datetime) {
          const serverMs = new Date(d.datetime).getTime();
          if (!isNaN(serverMs)) {
            const offset = serverMs - Date.now();
            Clock.setOffset(offset);
            try { localStorage.setItem('ds_clock_sync', JSON.stringify({ ts: Date.now(), offset: offset })); } catch (e) {}
          }
        }
      })
      .catch(() => {
        // Sin conexión: se usa la hora del PC
      });
  }
})();

// ==================== BOTÃ“N IDIOMA ====================

const langBtn = document.querySelector('[data-lang-btn]');
if (langBtn) {
  langBtn.addEventListener('click', () => {
    if (typeof toggleLang === 'function') toggleLang();
  });
}

// Aviso de función próxima para enlaces pendientes del sidebar
document.addEventListener('click', (e) => {
  const link = e.target && e.target.closest ? e.target.closest('[data-coming-soon]') : null;
  if (!link) return;
  e.preventDefault();
  if (link.blur) link.blur();
  try {
    const msg = (typeof t === 'function') ? t('soonMsg') : '404 — Muy pronto, mantente al tanto.';
    const title = (typeof t === 'function') ? t('soonTitle') : 'Próximamente';
    const ok = (typeof t === 'function') ? t('infoOk') : 'Entendido';
    if (typeof DSDialogs !== 'undefined' && DSDialogs.confirm) {
      DSDialogs.confirm(msg, { title: title, confirmText: ok });
    }
  } catch (err) {}
});

// ==================== FLECHAS ENTRE CATEGORÍAS ====================

document.addEventListener('keydown', (e) => {
  if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
  const tag = (e.target && e.target.tagName) || '';
  if (tag === 'INPUT' || tag === 'SELECT' || tag === 'TEXTAREA' || (e.target && e.target.isContentEditable)) return;
  if (typeof stepCat !== 'function') return;
  stepCat(e.key === 'ArrowRight' ? 1 : -1);
});

// ==================== COMPATIBILIDAD MV3 (sin manejadores en línea) ====================

const wallpaperFileBtn = document.querySelector('[data-wallpaper-file-btn]');
if (wallpaperFileBtn && wallpaperFile) {
  wallpaperFileBtn.addEventListener('click', () => {
    wallpaperFile.click();
  });
}
