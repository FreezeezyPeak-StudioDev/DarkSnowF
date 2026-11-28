/**
 * rotate.js - Rotación de varios fondos (presets + agregados por el usuario).
 * Lista en localStorage: wallpaperPool (solo URLs http(s), máx 30).
 * Ajustes en darkSnowFConfig: rotateWallpaper (bool), rotateInterval
 * ('tab' = cada pestaña, o minutos '5'/'15'/'30'/'60').
 * Sin dependencias. Cargar antes de index-app.js y config-loader.js.
 */

function getWallpaperPool() {
  try {
    const p = JSON.parse(localStorage.getItem('wallpaperPool') || '[]');
    if (!Array.isArray(p)) return [];
    return p.filter((u) => typeof u === 'string' && (/^https?:/i.test(u) || /^assets\//i.test(u)));
  } catch (e) {
    return [];
  }
}

function saveWallpaperPool(pool) {
  try {
    localStorage.setItem('wallpaperPool', JSON.stringify(pool.slice(0, 30)));
  } catch (e) {}
}

function trackWallpaper(url) {
  if (!url || url === 'default') return;
  if (!/^https?:/i.test(url) && !/^assets\//i.test(url)) return;
  const pool = getWallpaperPool();
  if (pool.indexOf(url) === -1) {
    pool.push(url);
    saveWallpaperPool(pool);
  }
}

// Resuelve rutas locales (assets/...) según la página (home o pages/)
function resolveWp(url) {
  if (!url || !/^assets\//i.test(url)) return url;
  const p = window.location.pathname.replace(/\\/g, '/');
  return p.indexOf('/pages/') !== -1 ? '../' + url : url;
}

// Escapa una URL para usarla dentro de url('...') en CSS:
// evita que comillas o saltos de línea rompan el estilo (inyección CSS).
function dsCssUrl(url) {
  return String(url || '').replace(/'/g, '%27').replace(/"/g, '%22').replace(/[\r\n]/g, '');
}

// ==================== FONDOS DE VIDEO ====================
// Los GIF/WebP/APNG animados ya se animan solos en background-image;
// los videos (mp4/webm/ogv o data:video/) necesitan un <video> fijo.
// Los videos subidos desde el PC se guardan en IndexedDB (hasta 256 MB);
// la clave 'wallpaper' guarda la marca DS_WP_VIDEO_TAG.

/** Marca en localStorage['wallpaper'] cuando el video vive en IndexedDB. */
const DS_WP_VIDEO_TAG = 'ds-media:video';
/** Límite de video local: 256 MB (IndexedDB, no localStorage). */
const DS_WP_VIDEO_MAX = 256 * 1024 * 1024;

/**
 * Indica si una URL de fondo es un video reproducible con <video>.
 * @param {string} url URL o dataURL del fondo.
 * @returns {boolean} Verdadero si es video.
 */
function esVideoWallpaper(url) {
  const s = String(url || '');
  if (s === DS_WP_VIDEO_TAG) return true;
  if (/^data:video\//i.test(s)) return true;
  const limpio = s.split('#')[0].split('?')[0].toLowerCase();
  return /\.(mp4|webm|ogv|m4v)$/i.test(limpio);
}

// ---------- IndexedDB para el video de fondo ----------

function dsIdbOpen() {
  return new Promise((resolve, reject) => {
    try {
      const req = indexedDB.open('darkSnowFMedia', 1);
      req.onupgradeneeded = () => {
        try { req.result.createObjectStore('wallpaper'); } catch (e) {}
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error || new Error('idb'));
    } catch (e) {
      reject(e);
    }
  });
}

function dsIdbRun(mode, fn) {
  return dsIdbOpen().then((db) => new Promise((resolve, reject) => {
    try {
      const tx = db.transaction('wallpaper', mode);
      const store = tx.objectStore('wallpaper');
      const req = fn(store);
      tx.oncomplete = () => resolve(req ? req.result : null);
      tx.onerror = () => reject(tx.error || new Error('idb-tx'));
      tx.onabort = () => reject(tx.error || new Error('idb-abort'));
    } catch (e) {
      reject(e);
    }
  }));
}

/**
 * Guarda el Blob del video de fondo en IndexedDB.
 * @param {Blob} blob Archivo de video.
 * @returns {Promise<boolean>} Verdadero si se guardó.
 */
function dsVideoBlobGuardar(blob) {
  return dsIdbRun('readwrite', (store) => store.put(blob, 'video')).then(() => true).catch(() => false);
}

/**
 * Lee el Blob del video de fondo desde IndexedDB.
 * @returns {Promise<Blob|null>} Blob o nulo.
 */
function dsVideoBlobLeer() {
  return dsIdbRun('readonly', (store) => store.get('video')).then((r) => (r instanceof Blob ? r : null)).catch(() => null);
}

/** Borra el video de fondo de IndexedDB. */
function dsVideoBlobBorrar() {
  return dsIdbRun('readwrite', (store) => store.delete('video')).then(() => true).catch(() => false);
}

let dsWpVideoObjUrl = null;

// ---------- Sonido del video de fondo ----------
// Clave localStorage: 'wallpaperVideoMuted' → '1' silenciado, '0' con sonido.
// Por defecto suena (el usuario lo pidió); el autoplay siempre arranca
// silenciado y se quita el mute cuando el video ya está reproduciendo.
const DS_WP_SOUND_KEY = 'wallpaperVideoMuted';

/**
 * Indica si el video de fondo debe estar silenciado.
 * @returns {boolean} Verdadero si está silenciado.
 */
function dsVideoSonidoMuted() {
  try { return localStorage.getItem(DS_WP_SOUND_KEY) === '1'; } catch (e) { return false; }
}

let dsSonidoTimer = null;

/**
 * Aplica el ajuste de sonido guardado al <video> de fondo (si existe).
 * El volumen hace un fundido suave (~400 ms): al silenciar baja
 * gradualmente y al activar sube gradualmente, en vez de un corte seco.
 */
function dsAplicarSonidoVideo() {
  try {
    const v = document.getElementById('ds-wallpaper-video');
    if (!v) return;
    const quiereMute = dsVideoSonidoMuted();
    if (dsSonidoTimer) {
      clearInterval(dsSonidoTimer);
      dsSonidoTimer = null;
    }
    // Ya está en el estado pedido: nada que hacer.
    if (quiereMute && v.muted) return;
    if (!quiereMute && !v.muted && v.volume >= 0.99) return;
    // Volumen de partida: si está muteado se considera 0.
    const volIni = v.muted ? 0 : (typeof v.volume === 'number' ? v.volume : 1);
    const volFin = quiereMute ? 0 : 1;
    if (!quiereMute) {
      // Desmutear primero para poder subir el volumen.
      v.muted = false;
    }
    const PASOS = 10;
    const DURACION = 40; // ms por paso → ~400 ms total
    let paso = 0;
    dsSonidoTimer = setInterval(() => {
      paso += 1;
      const t = Math.min(1, paso / PASOS);
      v.volume = volIni + (volFin - volIni) * t;
      if (paso >= PASOS) {
        clearInterval(dsSonidoTimer);
        dsSonidoTimer = null;
        if (quiereMute) {
          v.muted = true;
          v.volume = 0;
        } else {
          v.muted = false;
          v.volume = 1;
        }
      }
    }, DURACION);
  } catch (e) {}
}

/**
 * Alterna el sonido del video de fondo y lo aplica al instante.
 * @returns {boolean} Nuevo estado: true = con sonido.
 */
function dsToggleSonidoVideo() {
  const nuevoSonido = dsVideoSonidoMuted(); // si estaba muteado → activar sonido
  try { localStorage.setItem(DS_WP_SOUND_KEY, nuevoSonido ? '0' : '1'); } catch (e) {}
  dsAplicarSonidoVideo();
  try { if (typeof dsRefrescarBotonSonido === 'function') dsRefrescarBotonSonido(); } catch (e) {}
  return nuevoSonido;
}

/**
 * Aplica el video guardado en IndexedDB como fondo (marca DS_WP_VIDEO_TAG).
 * @param {string} size Modo de tamaño.
 * @returns {Promise<boolean>} Verdadero si se aplicó.
 */
async function dsAplicarVideoGuardado(size) {
  try {
    const blob = await dsVideoBlobLeer();
    if (!blob) {
      quitarVideoFondo();
      return false;
    }
    if (dsWpVideoObjUrl) {
      try { URL.revokeObjectURL(dsWpVideoObjUrl); } catch (e) {}
      dsWpVideoObjUrl = null;
    }
    dsWpVideoObjUrl = URL.createObjectURL(blob);
    return aplicarVideoFondo(dsWpVideoObjUrl, size);
  } catch (e) {
    return false;
  }
}

/**
 * Quita el <video> de fondo si existe (vuelve al modo imagen/degradado).
 */
function quitarVideoFondo() {
  const v = document.getElementById('ds-wallpaper-video');
  if (v && v.parentNode) v.parentNode.removeChild(v);
  if (dsWpVideoObjUrl) {
    try { URL.revokeObjectURL(dsWpVideoObjUrl); } catch (e) {}
    dsWpVideoObjUrl = null;
  }
  try { if (typeof dsRefrescarBotonSonido === 'function') dsRefrescarBotonSonido(); } catch (e) {}
}

/**
 * Aplica un video como fondo fijo a pantalla completa.
 * Equivalente al background-image: queda bajo el overlay oscuro (body::before)
 * y no intercepta clics. `size` mapea a object-fit; `custom` se aproxima a cover.
 * @param {string} url URL o dataURL del video.
 * @param {string} size cover | contain | auto | custom.
 */
function aplicarVideoFondo(url, size) {
  const urlStr = String(url || '');
  // blob: = objectURL del video guardado en IndexedDB (sin extensión).
  if (!esVideoWallpaper(urlStr) && !/^blob:/i.test(urlStr)) return false;
  let v = document.getElementById('ds-wallpaper-video');
  if (!v) {
    v = document.createElement('video');
    v.id = 'ds-wallpaper-video';
    v.muted = true;
    v.loop = true;
    v.autoplay = true;
    v.playsInline = true;
    v.setAttribute('muted', '');
    v.setAttribute('loop', '');
    v.setAttribute('autoplay', '');
    v.setAttribute('playsinline', '');
    v.preload = 'auto';
    // Autoplay solo funciona silenciado; el sonido se activa después con
    // dsAplicarSonidoVideo según la preferencia guardada.
    v.muted = true;
    v.volume = 0;
    // Si el video o la imagen fallan (codec no soportado, URL rota, blob
    // corrupto), se retira y se vuelve al fondo predeterminado: nunca queda
    // un rectángulo negro tapando la página.
    v.addEventListener('error', () => {
      try { if (v.parentNode) v.parentNode.removeChild(v); } catch (e) {}
      try { dsVideoFalloFallback(); } catch (e2) {}
      try { if (typeof dsRefrescarBotonSonido === 'function') dsRefrescarBotonSonido(); } catch (e3) {}
    });
    document.body.appendChild(v);
  }
  const full = (typeof resolveWp === 'function') ? resolveWp(urlStr) : urlStr;
  if (v.dataset.src !== full) {
    v.dataset.src = full;
    v.src = full;
    try { v.load(); } catch (e) {}
  }
  const fit = (size === 'contain' || size === 'auto') ? 'contain' : 'cover';
  v.style.cssText = 'position:fixed;inset:0;width:100%;height:100%;object-fit:' + fit + ';z-index:-1;pointer-events:none;background:transparent;';
  const aplicarSonidoSiSuena = () => {
    // Solo desilenciar cuando el video ya reproduce: si se quita el mute
    // antes, el autoplay con sonido puede ser bloqueado y no habría video.
    try {
      if (v && !v.paused && !v.ended) dsAplicarSonidoVideo();
    } catch (e) {}
  };
  const intentarPlay = () => {
    try {
      const p = v.play();
      if (p && p.then) {
        p.then(aplicarSonidoSiSuena).catch(() => {
          try {
            v.load();
            const p2 = v.play();
            if (p2 && p2.then) p2.then(aplicarSonidoSiSuena).catch(() => {});
          } catch (e2) {}
        });
      } else {
        aplicarSonidoSiSuena();
      }
    } catch (e) {}
  };
  intentarPlay();
  if (v.readyState < 3) {
    try { v.addEventListener('canplay', intentarPlay, { once: true }); } catch (e) {}
  }
  try { if (typeof dsRefrescarBotonSonido === 'function') dsRefrescarBotonSonido(); } catch (e) {}
  return true;
}

/**
 * Respaldo cuando el video de fondo no se puede reproducir:
 * quita el <video> y aplica el fondo predeterminado para no dejar negro.
 */
function dsVideoFalloFallback() {
  try {
    quitarVideoFondo();
    const d = (typeof defaultWallpaper === 'function') ? defaultWallpaper() : null;
    if (!d) return;
    const full = (typeof resolveWp === 'function') ? resolveWp(d) : d;
    document.body.style.backgroundImage = "url('" + dsCssUrl(full) + "')";
    document.body.style.backgroundSize = 'cover';
    document.body.style.backgroundPosition = 'center';
    document.body.style.backgroundRepeat = 'no-repeat';
  } catch (e) {}
}

function getRotatedWallpaper() {
  let cfg = {};
  try {
    cfg = JSON.parse(localStorage.getItem('darkSnowFConfig') || '{}');
  } catch (e) {
    cfg = {};
  }
  if (!cfg.rotateWallpaper) return null;
  const pool = getWallpaperPool();
  if (pool.length === 0) return null;
  const iv = cfg.rotateInterval || 'tab';
  if (iv === 'tab') return pool[Math.floor(Math.random() * pool.length)];
  const mins = parseInt(iv, 10);
  if (!mins || mins <= 0) return pool[0];
  const slot = Math.floor(Date.now() / (mins * 60000));
  return pool[slot % pool.length];
}

// Fondo nevado por defecto (cuando no hay nada guardado)
const DEFAULT_WALLPAPER = 'assets/Texturas/backgrounds/paisaje-nevado.jpg';

function defaultWallpaper() {
  return DEFAULT_WALLPAPER;
}
