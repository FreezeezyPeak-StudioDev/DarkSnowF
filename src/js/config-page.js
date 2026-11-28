/**
 * Página de opciones de DarkSnowF.
 *
 * Gestiona apariencia, fondo, componentes, perfiles, guardado y
 * respaldo de enlaces (TXT/JSON). Cada cambio se persiste en
 * `localStorage` y se verifica para evitar pérdidas. Los perfiles
 * admiten avatar personalizado (URL o archivo) y los respaldos
 * permiten elegir un perfil o todos, con modos fusionar, reemplazar
 * o crear como perfil nuevo.
 *
 * @module ConfigPage
 */

function applyLocalSettings() {
  const settings = JSON.parse(localStorage.getItem('darkSnowFConfig') || '{}');

  // Aplicar cursor
  if (settings.cursorStyle && settings.showCustomCursor !== false) {
    const cursorStyles = {
      'windows': 'default',
      'default': 'auto',
      'blue': 'crosshair',
      'neon': 'pointer',
      'retro': 'cell'
    };
    document.body.style.cursor = cursorStyles[settings.cursorStyle] || 'auto';
  }

  // Aplicar tipografía
  if (settings.fontFamily) {
    document.body.style.fontFamily = settings.fontFamily;
  }

  // Aplicar velocidad de animación
  if (settings.animationSpeed) {
    const speeds = {
      'slow': '0.6s',
      'normal': '0.3s',
      'fast': '0.15s'
    };
    document.body.style.transitionDuration = speeds[settings.animationSpeed] || '0.3s';
  }
}

/**
 * Cambia un ajuste y lo persiste con verificación.
 * @param {string} key Clave del ajuste.
 * @param {*} value Valor a guardar.
 * @returns {boolean} Verdadero si se verificó el guardado.
 */
function changeSetting(key, value) {
  let settings = {};
  try {
    settings = JSON.parse(localStorage.getItem('darkSnowFConfig') || '{}') || {};
  } catch (e) {
    settings = {};
  }
  settings[key] = value;
  let ok = false;
  try {
    if (typeof DSAlmacen !== 'undefined' && DSAlmacen.guardarJSON) {
      ok = DSAlmacen.guardarJSON('darkSnowFConfig', settings);
    } else {
      localStorage.setItem('darkSnowFConfig', JSON.stringify(settings));
      ok = true;
    }
  } catch (e) {
    ok = false;
  }
  // El tema es por perfil: se guarda también en su perfil activo.
  if (key === 'theme') {
    try {
      if (typeof window.DSPf !== 'undefined' && window.DSPf.set) {
        window.DSPf.set(window.DSPf.activeId(), { theme: value });
      }
    } catch (e) {}
  }

  applyLocalSettings();
  return ok;
}

async function saveSettings() {
  await showInfo('alertSaved', 'Configuración guardada', 'cfgTitle', 'Configuración');
  try {
    if (typeof window.dsReloadVerified === 'function') window.dsReloadVerified();
    else location.reload();
  } catch (e) {}
}

function applyNow() {
  showInfo('alertSaved', 'Configuración guardada', 'cfgTitle', 'Configuración');
}

async function resetSettings() {
  const confirmed = await DSDialogs.confirm(
    typeof tP === 'function' ? tP('confirmReset') : '¿Estás seguro de que deseas restaurar la configuración predeterminada?',
    {
      title: typeof tP === 'function' ? tP('resetTitle') : 'Restaurar configuración',
      confirmText: typeof tP === 'function' ? tP('reset') : 'Restaurar',
      isDanger: true
    }
  );
  if (confirmed) {
    const keepLinksEl = document.getElementById('keepLinks');
    const keepWallEl = document.getElementById('keepWallpaper');
    const keepLinks = keepLinksEl ? keepLinksEl.checked : true;
    const keepWall = keepWallEl ? keepWallEl.checked : true;
    localStorage.removeItem('darkSnowFConfig');
    localStorage.removeItem('darksnowf_config');
    if (!keepLinks) {
      // Borrar enlaces de todos los perfiles + categorías + selección + perfiles
      try {
        const gone = [];
        for (let i = 0; i < localStorage.length; i++) {
          const k = localStorage.key(i);
          if (k && (k.indexOf('shortcuts_') === 0 || k.indexOf('shortcutCategories_') === 0 || k.indexOf('selectedCat_') === 0)) gone.push(k);
        }
        gone.forEach((k) => localStorage.removeItem(k));
        localStorage.removeItem('shortcuts');
        localStorage.removeItem('shortcutCategories');
        localStorage.removeItem('selectedCat');
        localStorage.removeItem('profiles');
        localStorage.removeItem('activeProfile');
        localStorage.removeItem('startupProfile');
        localStorage.removeItem('profilesMigrated');
      } catch (e) {}
    }
    if (!keepWall) {
      localStorage.removeItem('wallpaper');
      localStorage.removeItem('wallpaperSize');
      localStorage.removeItem('wallpaperWidth');
      localStorage.removeItem('wallpaperHeight');
      localStorage.removeItem('wallpaperAnimated');
      localStorage.removeItem('wallpaperPool');
      if (typeof dsVideoBlobBorrar === 'function') dsVideoBlobBorrar();
    }
    await showInfo('alertReset', 'Configuración restaurada\n\nAbre una nueva pestaña para ver los cambios.', 'cfgTitle', 'Configuración');
    try {
      if (typeof window.dsReloadVerified === 'function') window.dsReloadVerified();
      else location.reload();
    } catch (e) {}
  }
}

// Mapeo: elemento -> { key, type }
const SETTING_BINDINGS = [
  ['theme', 'theme', 'value'],
  ['fontFamily', 'fontFamily', 'value'],
  ['showParticles', 'showParticles', 'checked'],
  ['showClock', 'showClock', 'checked'],
  ['showSearch', 'showSearch', 'checked'],
  ['enableClickSound', 'enableClickSound', 'checked'],
  ['clickVolume', 'clickVolume', 'number'],
  ['speed', 'animationSpeed', 'value'],
  ['tz', 'clockTz', 'value'],
  ['syncTime', 'syncTime', 'checked'],
  ['snow', 'snow', 'checked'],
  ['customCursor', 'customCursor', 'checked'],
  ['catCursors', 'catCursors', 'checked'],
  ['clockFormat', 'clockFormat', 'value'],
  ['clockSeconds', 'clockSeconds', 'checked'],
  ['dateFormat', 'dateFormat', 'value']
];

function bindControls() {
  let reloadTimer = 0;
  const autoReload = () => {
    clearTimeout(reloadTimer);
    reloadTimer = setTimeout(() => {
      try {
        if (typeof window.dsReloadVerified === 'function') window.dsReloadVerified();
        else location.reload();
      } catch (e) {}
    }, 1200);
  };
  SETTING_BINDINGS.forEach(([elementId, key, kind]) => {
    const el = document.getElementById(elementId);
    if (!el) return;
    el.addEventListener('change', () => {
      let value;
      if (kind === 'checked') value = el.checked;
      else if (kind === 'number') value = Number(el.value);
      else value = el.value;
      changeSetting(key, value);
      // Recarga automática en cada cambio (menos volumen y gatos: flujo propio).
      if (elementId !== 'clickVolume' && elementId !== 'catCursors') autoReload();
    });
  });

  const saveBtn = document.getElementById('btn-save');
  const applyBtn = document.getElementById('btn-apply');
  const resetBtn = document.getElementById('btn-reset');
  if (saveBtn) saveBtn.addEventListener('click', saveSettings);
  if (applyBtn) applyBtn.addEventListener('click', applyNow);
  if (resetBtn) resetBtn.addEventListener('click', resetSettings);

  // Zoom + / -
  const zoomIn = document.getElementById('btn-zoom-in');
  const zoomOut = document.getElementById('btn-zoom-out');
  const stepZoom = (dir) => {
    let settings = {};
    try {
      settings = JSON.parse(localStorage.getItem('darkSnowFConfig') || '{}');
    } catch (e) {
      settings = {};
    }
    let z = typeof settings.zoom === 'number' ? settings.zoom : 0.8;
    z = Math.min(1.5, Math.max(0.5, Math.round((z + dir * 0.1) * 10) / 10));
    changeSetting('zoom', z);
    updateZoomLabel(z);
  };
  if (zoomIn) zoomIn.addEventListener('click', () => stepZoom(1));
  if (zoomOut) zoomOut.addEventListener('click', () => stepZoom(-1));

  // Aplicar cursor en vivo al activar/desactivar (sin recargar)
  const liveCursor = () => {
    let s = {};
    try {
      s = JSON.parse(localStorage.getItem('darkSnowFConfig') || '{}');
    } catch (e) {}
    const off = s.customCursor === false;
    document.querySelectorAll('link[href*="cursor.css"], #ds-home-cursor').forEach((l) => {
      try { l.disabled = off; } catch (e) {}
    });
    let offStyle = document.getElementById('ds-cursor-off');
    if (off) {
      if (!offStyle) {
        offStyle = document.createElement('style');
        offStyle.id = 'ds-cursor-off';
        offStyle.textContent = '* { cursor: auto !important; } a, button, input, select, textarea, label { cursor: pointer !important; }';
        document.head.appendChild(offStyle);
      }
    } else if (offStyle) {
      offStyle.remove();
    }
  };
  const ccBox = document.getElementById('customCursor');
  if (ccBox) ccBox.addEventListener('change', () => setTimeout(liveCursor, 60));
  const catBox = document.getElementById('catCursors');
  const amoLink = document.getElementById('catAmoLink');
  if (amoLink) {
    const amoLang = (typeof getPagesLang === 'function' ? getPagesLang() : 'es') === 'en' ? 'en-US' : 'es-ES';
    amoLink.href = 'https://addons.mozilla.org/' + amoLang + '/firefox/addon/catcursorf/';
  }
  if (catBox) catBox.addEventListener('change', () => {
    // Estricto: al activar se pide en vivo a CatCursorF; sin ella se revierte.
    if (!catBox.checked) {
      try {
        const s0 = JSON.parse(localStorage.getItem('darkSnowFConfig') || '{}');
        s0.catCursors = false;
        localStorage.setItem('darkSnowFConfig', JSON.stringify(s0));
      } catch (e) {}
      setTimeout(liveCursor, 60);
      return;
    }
    const needMsg = () => {
      const msg = typeof tP === 'function' ? tP('catReqMsg') : 'Para ver los gatos necesitas tener instalada la extensión CatCursorF. Puedes activar o desactivar esta opción en Ajustes.';
      const title = typeof tP === 'function' ? tP('catReqTitle') : 'Extensión requerida';
      const ok = typeof tP === 'function' ? tP('infoOk') : 'Entendido';
      try {
        if (typeof DSDialogs !== 'undefined' && DSDialogs.confirm) {
          DSDialogs.confirm(msg, { title, confirmText: ok });
        }
      } catch (e) {}
    };
    if (typeof requestCatCursors === 'function' && typeof applyCatCursors === 'function') {
      requestCatCursors(2500).then(async (urls) => {
        if (urls && applyCatCursors(urls)) {
          setTimeout(liveCursor, 60);
          let yes = true;
          try {
            const okMsg = typeof tP === 'function' ? tP('compatMsg') : 'Se ha detectado una extensión de nuestra organización: CatCursorF.';
            const okTitle = typeof tP === 'function' ? tP('compatTitle') : 'Compatibilidad activa';
            const yesBtn = typeof tP === 'function' ? tP('applyYes') : 'Sí, aplicar';
            const noBtn = typeof tP === 'function' ? tP('keepOld') : 'No, mantener el cursor anterior';
            if (typeof DSDialogs !== 'undefined' && DSDialogs.confirm) {
              yes = await DSDialogs.confirm(okMsg, { title: okTitle, confirmText: yesBtn, cancelText: noBtn });
            }
          } catch (e) {}
          try {
            const s0 = JSON.parse(localStorage.getItem('darkSnowFConfig') || '{}');
            s0.catCompatAsked = true;
            s0.ccfPresent = true;
            if (!yes) s0.catCursors = false;
            else {
              s0.catCursors = true;
              s0.cursorChoice = 'cats';
            }
            localStorage.setItem('darkSnowFConfig', JSON.stringify(s0));
            if (typeof DSAlmacen !== 'undefined' && DSAlmacen.guardarJSON) DSAlmacen.guardarJSON('darkSnowFConfig', s0);
          } catch (e) {}
          if (!yes) {
            catBox.checked = false;
            try { if (typeof clearCatCursors === 'function') clearCatCursors(); } catch (e) {}
            setTimeout(liveCursor, 60);
          }
        } else {
          try {
            const s0 = JSON.parse(localStorage.getItem('darkSnowFConfig') || '{}');
            s0.catCursors = false;
            localStorage.setItem('darkSnowFConfig', JSON.stringify(s0));
          } catch (e) {}
          catBox.checked = false;
          needMsg();
        }
      });
    } else {
      try {
        const s0 = JSON.parse(localStorage.getItem('darkSnowFConfig') || '{}');
        s0.catCursors = false;
        localStorage.setItem('darkSnowFConfig', JSON.stringify(s0));
      } catch (e) {}
      catBox.checked = false;
      needMsg();
    }
  });

  // Fondo instantáneo (sin recargar): escribe las mismas claves del home
  const wpPreset = document.getElementById('wpPresetCfg');
  const wpUrl = document.getElementById('wpUrlCfg');
  const applyWallpaperNow = async () => {
    if (!wpPreset || !wpUrl) return;
    const val = wpUrl.value.trim() || wpPreset.value;
    if (!val) return;
    if (val === 'default') {
      localStorage.removeItem('wallpaper');
      localStorage.removeItem('wallpaperSize');
      if (typeof dsVideoBlobBorrar === 'function') dsVideoBlobBorrar();
    } else {
      localStorage.setItem('wallpaper', val);
      localStorage.setItem('wallpaperSize', 'cover');
      if (wpUrl.value.trim()) wpPreset.value = '';
    }
    console.log('Fondo actualizado:', val);
    try {
      if (typeof trackWallpaper === 'function') trackWallpaper(val);
    } catch (e) {}
    // Preguntar si quitar la nieve para mejorar el ambiente
    let snowOn = true;
    try {
      const sc = JSON.parse(localStorage.getItem('darkSnowFConfig') || '{}');
      snowOn = sc.snow !== false;
    } catch (e) {}
    if (val !== 'default' && snowOn) {
      let yes = false;
      const askMsg = typeof tP === 'function' ? tP('snowAsk') : '¿Quitar la nieve para mejorar el ambiente del fondo?';
      try {
        if (typeof DSDialogs !== 'undefined' && DSDialogs.confirm) {
          yes = await DSDialogs.confirm(askMsg, {
            title: 'Fondo',
            confirmText: typeof tP === 'function' ? tP('yesBtn') : 'Sí',
            cancelText: typeof tP === 'function' ? tP('noBtn') : 'No'
          });
        } else {
          yes = confirm(askMsg);
        }
      } catch (e) {
        yes = false;
      }
      if (yes) {
        try {
          const sc2 = JSON.parse(localStorage.getItem('darkSnowFConfig') || '{}');
          sc2.snow = false;
          localStorage.setItem('darkSnowFConfig', JSON.stringify(sc2));
        } catch (e) {}
        const snowBox = document.getElementById('snow');
        if (snowBox) snowBox.checked = false;
      }
    }
    // Aviso centrado de confirmación
    try {
      const doneMsg = typeof tP === 'function' ? tP('wpDone') : 'Fondo aplicado correctamente.';
      const okText = typeof tP === 'function' ? tP('infoOk') : 'Entendido';
      if (typeof DSDialogs !== 'undefined' && DSDialogs.confirm) {
        await DSDialogs.confirm(doneMsg, { title: 'Fondo', confirmText: okText });
      }
    } catch (e) {}
  };
  if (wpPreset) wpPreset.addEventListener('change', () => { wpUrl.value = ''; applyWallpaperNow(); });
  if (wpUrl) wpUrl.addEventListener('change', applyWallpaperNow);

  // Sonido del video de fondo: misma clave que el botón flotante del inicio
  // y el botón del popup (wallpaperVideoMuted: '1' = silenciado).
  const wpVideoSound = document.getElementById('wpVideoSound');
  if (wpVideoSound) {
    try { wpVideoSound.checked = localStorage.getItem('wallpaperVideoMuted') !== '1'; } catch (e) {}
    wpVideoSound.addEventListener('change', () => {
      try { localStorage.setItem('wallpaperVideoMuted', wpVideoSound.checked ? '0' : '1'); } catch (e) {}
      try { if (typeof dsAplicarSonidoVideo === 'function') dsAplicarSonidoVideo(); } catch (e2) {}
    });
  }

  // Rotación: sembrar presets la primera vez + gestionar pool
  const PRESET_URLS = [
    'assets/Texturas/backgrounds/noche-montanas.jpg',
    'assets/Texturas/backgrounds/aurora.jpg',
    'assets/Texturas/backgrounds/montanas-nevadas.jpg',
    'assets/Texturas/backgrounds/paisaje-nevado.jpg',
    'assets/Texturas/backgrounds/tierra-espacio.jpg',
    'assets/Texturas/backgrounds/noche-estrellas.jpg',
    'assets/Texturas/backgrounds/lago-montana.jpg',
    'assets/Texturas/backgrounds/bmw-m4.jpg'
  ];
  const poolBox = document.getElementById('wpPool');
  const renderPool = () => {
    if (!poolBox || typeof getWallpaperPool !== 'function') return;
    poolBox.innerHTML = '';
    const pool = getWallpaperPool();
    if (pool.length === 0) {
      const empty = document.createElement('p');
      empty.className = 'pool-empty';
      empty.textContent = typeof tP === 'function' ? tP('poolEmpty') : 'Aplica un fondo para agregarlo a la rotación.';
      poolBox.appendChild(empty);
      return;
    }
    pool.forEach((url) => {
      const item = document.createElement('div');
      item.className = 'pool-item';
      const thumb = document.createElement('img');
      thumb.src = (typeof resolveWp === 'function') ? resolveWp(url) : url;
      thumb.alt = '';
      thumb.loading = 'lazy';
      const label = document.createElement('span');
      try {
        const u = new URL(url);
        label.textContent = u.hostname + u.pathname.split('/').pop().slice(0, 24);
      } catch (e) {
        label.textContent = url.slice(0, 40);
      }
      label.title = url;
      const del = document.createElement('button');
      del.type = 'button';
      del.textContent = '×';
      del.title = 'Quitar';
      del.addEventListener('click', () => {
        if (typeof saveWallpaperPool === 'function') {
          saveWallpaperPool(getWallpaperPool().filter((u) => u !== url));
        }
        renderPool();
      });
      item.appendChild(thumb);
      item.appendChild(label);
      item.appendChild(del);
      poolBox.appendChild(item);
    });
  };

  // Perfiles: inicio + lista con.avatar, cambiar, renombrar y eliminar.
  // Cada perfil conserva la forma `{ id, name, icon }`; `icon` vacío usa el avatar base.
  const getPf = () => {
    try {
      if (typeof DSAlmacen !== 'undefined' && DSAlmacen.obtenerPerfiles) {
        return DSAlmacen.obtenerPerfiles().map((p) => ({ id: p.id, name: p.nombre, icon: p.icono || '' }));
      }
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
  };
  const savePf = (profiles) => {
    try {
      if (typeof DSAlmacen !== 'undefined' && DSAlmacen.guardarPerfiles) {
        return DSAlmacen.guardarPerfiles((profiles || []).map((p) => ({ id: p.id, nombre: p.name, icono: p.icon || '' })));
      }
      localStorage.setItem('profiles', JSON.stringify(profiles));
      return true;
    } catch (e) {
      return false;
    }
  };
  const pfActive = () => {
    try {
      return localStorage.getItem('activeProfile') || getPf()[0].id;
    } catch (e) {
      return getPf()[0].id;
    }
  };
  const pfAskText = async (msg, def) => {
    try {
      if (typeof DSDialogs !== 'undefined' && DSDialogs.prompt) {
        const v = await DSDialogs.prompt(msg, { defaultValue: def || '' });
        return v === null || v === undefined ? null : String(v);
      }
    } catch (e) {}
    const v = prompt(msg, def || '');
    return v === null ? null : String(v);
  };
  const pfAskYesNo = async (msg, title) => {
    try {
      if (typeof DSDialogs !== 'undefined' && DSDialogs.confirm) {
        return await DSDialogs.confirm(msg, { title: title || '' });
      }
    } catch (e) {}
    return confirm(msg);
  };
  /**
   * Solicita el avatar de un perfil (URL, archivo o automático).
   * @param {string} actual Icono actual.
   * @returns {Promise<{valor:string, automatico:boolean}|null>} Elección o nulo.
   */
  const pedirIconoAvatar = async (actual) => {
    const msg = typeof tP === 'function' ? tP('pfIconMsg') : 'URL del icono (vacío = automático). Escribe ARCHIVO para subir o AUTO para restablecer:';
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
    if (texto === '' || texto.toUpperCase() === 'AUTO') return { valor: '', automatico: true };
    if (texto.toUpperCase() === 'ARCHIVO') {
      const archivo = await new Promise((resolve) => {
        const input = document.createElement('input');
        input.type = 'file';
        input.accept = 'image/*';
        input.onchange = () => resolve(input.files && input.files[0] ? input.files[0] : null);
        input.click();
        setTimeout(() => resolve(null), 60000);
      });
      if (!archivo) return null;
      try {
        const dataUrl = await DSIconos.archivoADataUrl(archivo);
        return { valor: dataUrl, automatico: false };
      } catch (e) {
        return null;
      }
    }
    return { valor: texto, automatico: false };
  };
  const renderPfList = () => {
    const profiles = getPf();
    const startupSel = document.getElementById('startupProfile');
    if (startupSel) {
      startupSel.innerHTML = '';
      profiles.forEach((pf) => {
        const o = document.createElement('option');
        o.value = pf.id;
        o.textContent = pf.name;
        startupSel.appendChild(o);
      });
      let startup = null;
      try {
        startup = localStorage.getItem('startupProfile');
      } catch (e) {}
      startupSel.value = (startup && profiles.some((p) => p.id === startup)) ? startup : profiles[0].id;
    }
    const box = document.getElementById('pfList');
    if (!box) return;
    box.innerHTML = '';
    const active = pfActive();
    profiles.forEach((pf) => {
      const item = document.createElement('div');
      item.className = 'pool-item';
      const uimg = document.createElement('img');
      try {
        uimg.src = (typeof DSIconos !== 'undefined' && DSIconos.resolverAvatarPerfil)
          ? DSIconos.resolverAvatarPerfil(pf.icon || '', '../assets/Texturas/UI/Usuario.svg')
          : (pf.icon || '../assets/Texturas/UI/Usuario.svg');
      } catch (e) {
        uimg.src = '../assets/Texturas/UI/Usuario.svg';
      }
      uimg.alt = '';
      uimg.loading = 'lazy';
      uimg.decoding = 'async';
      uimg.style.objectFit = 'cover';
      uimg.style.borderRadius = '50%';
      const label = document.createElement('span');
      label.textContent = pf.name + (pf.id === active ? ' ✓' : '');
      label.title = pf.name;
      const use = document.createElement('button');
      use.type = 'button';
      use.textContent = '→';
      use.title = typeof tP === 'function' ? tP('pfUse') : 'Usar';
      use.addEventListener('click', () => {
        try {
          localStorage.setItem('activeProfile', pf.id);
        } catch (e) {}
        renderPfList();
        refrescarExportDestino();
      });
      const iconBtn = document.createElement('button');
      iconBtn.type = 'button';
      iconBtn.textContent = '◉';
      iconBtn.title = typeof tP === 'function' ? tP('pfIconTitle') : 'Icono';
      iconBtn.addEventListener('click', async () => {
        const eleccion = await pedirIconoAvatar(pf.icon || '');
        if (!eleccion) return;
        pf.icon = eleccion.automatico ? '' : eleccion.valor;
        savePf(profiles);
        renderPfList();
      });
      const rn = document.createElement('button');
      rn.type = 'button';
      rn.textContent = 'E';
      rn.title = typeof tP === 'function' ? tP('pfRenameTitle') : 'Renombrar';
      rn.addEventListener('click', async () => {
        const name = await pfAskText(typeof tP === 'function' ? tP('pfRename') : 'Nuevo nombre:', pf.name);
        if (!name || !name.trim()) return;
        pf.name = name.trim().slice(0, 20);
        savePf(profiles);
        renderPfList();
        setTimeout(() => {
          try {
            window.location.reload();
          } catch (e2) {}
        }, 350);
      });
      item.appendChild(uimg);
      item.appendChild(label);
      item.appendChild(use);
      item.appendChild(iconBtn);
      item.appendChild(rn);
      if (profiles.length > 1) {
        const del = document.createElement('button');
        del.type = 'button';
        del.textContent = '×';
        del.title = typeof tP === 'function' ? tP('pfDeleteTitle') : 'Eliminar';
        del.addEventListener('click', async () => {
          const msg = (typeof tP === 'function' ? tP('pfDelete') : '¿Eliminar el perfil "{name}" y todos sus enlaces?').replace('{name}', pf.name);
          if (!(await pfAskYesNo(msg, pf.name))) return;
          const rest = profiles.filter((p) => p.id !== pf.id);
          savePf(rest);
          try {
            localStorage.removeItem('shortcuts_' + pf.id);
            localStorage.removeItem('shortcutCategories_' + pf.id);
            localStorage.removeItem('selectedCat_' + pf.id);
            if (localStorage.getItem('activeProfile') === pf.id) {
              localStorage.setItem('activeProfile', rest[0].id);
            }
            if (localStorage.getItem('startupProfile') === pf.id) {
              localStorage.setItem('startupProfile', rest[0].id);
            }
          } catch (e) {}
          renderPfList();
          setTimeout(() => {
            try {
              window.location.reload();
            } catch (e2) {}
          }, 350);
        });
        item.appendChild(del);
      }
      box.appendChild(item);
    });
  };
  const startupSel = document.getElementById('startupProfile');
  if (startupSel) startupSel.addEventListener('change', () => {
    try {
      localStorage.setItem('startupProfile', startupSel.value);
    } catch (e) {}
  });
  const pfCreateBtn = document.getElementById('btn-pf-create');
  if (pfCreateBtn) pfCreateBtn.addEventListener('click', async () => {
    const name = await pfAskText(typeof tP === 'function' ? tP('pfCreate') : 'Nombre del perfil:', '');
    if (!name || !name.trim()) return;
    const profiles = getPf();
    const id = 'p' + Date.now();
    profiles.push({ id, name: name.trim().slice(0, 20) });
    savePf(profiles);
    try {
      localStorage.setItem('activeProfile', id);
      // El perfil nuevo elige su tema y motor con el tutorial (en el inicio).
      localStorage.setItem('ds_onboard_step', '1');
    } catch (e) {}
    renderPfList();
    // El perfil nuevo elige su tema en el inicio: ir allá para el tutorial.
    setTimeout(() => {
      try {
        window.location.href = '../Index.html';
      } catch (e2) {}
    }, 350);
  });
  const pfResetBtn = document.getElementById('btn-pf-reset');
  if (pfResetBtn) pfResetBtn.addEventListener('click', async () => {
    const msg = typeof tP === 'function' ? tP('pfResetMsg') : '¿Volver al perfil único Personal? Se respetan las opciones de mantener.';
    const title = typeof tP === 'function' ? tP('pfReset') : 'Restablecer perfiles';
    if (!(await pfAskYesNo(msg, title))) return;
    const keepLinksEl = document.getElementById('keepLinks');
    const keepLinks = keepLinksEl ? keepLinksEl.checked : true;
    try {
      if (!keepLinks) {
        const gone = [];
        for (let i = 0; i < localStorage.length; i++) {
          const k = localStorage.key(i);
          if (k && (k.indexOf('shortcuts_') === 0 || k.indexOf('shortcutCategories_') === 0 || k.indexOf('selectedCat_') === 0)) gone.push(k);
        }
        gone.forEach((k) => localStorage.removeItem(k));
        localStorage.removeItem('shortcuts');
        localStorage.removeItem('shortcutCategories');
        localStorage.removeItem('selectedCat');
      }
      localStorage.setItem('profiles', JSON.stringify([{ id: 'personal', name: 'Personal' }]));
      localStorage.setItem('activeProfile', 'personal');
      localStorage.setItem('startupProfile', 'personal');
    } catch (e) {}
    renderPfList();
    setTimeout(() => {
      try {
        window.location.reload();
      } catch (e2) {}
    }, 350);
  });

  /**
   * Refresca los selectores de exportación e importación con los perfiles actuales.
   */
  const refrescarExportDestino = () => {
    const perfiles = getPf();
    const exportSel = document.getElementById('exportProfile');
    if (exportSel) {
      const previo = exportSel.value;
      exportSel.innerHTML = '';
      const todos = document.createElement('option');
      todos.value = '__todos__';
      todos.textContent = typeof tP === 'function' ? tP('exportAll') : 'Todos los perfiles';
      exportSel.appendChild(todos);
      perfiles.forEach((pf) => {
        const o = document.createElement('option');
        o.value = pf.id;
        o.textContent = pf.name;
        exportSel.appendChild(o);
      });
      exportSel.value = previo || '__todos__';
    }
    const destSel = document.getElementById('importDest');
    if (destSel) {
      const previoD = destSel.value;
      destSel.innerHTML = '';
      perfiles.forEach((pf) => {
        const o = document.createElement('option');
        o.value = pf.id;
        o.textContent = pf.name;
        destSel.appendChild(o);
      });
      if (previoD && perfiles.some((p) => p.id === previoD)) destSel.value = previoD;
    }
  };

  /**
   * Resuelve los identificadores a exportar según el selector.
   * @returns {Array<string>} Identificadores de perfil.
   */
  const perfilesAExportar = () => {
    const sel = document.getElementById('exportProfile');
    const valor = sel ? sel.value : '__todos__';
    const perfiles = getPf();
    if (!valor || valor === '__todos__') return perfiles.map((p) => p.id);
    return [valor];
  };

  const incluirGraficos = () => {
    const box = document.getElementById('exportGraphic');
    return box ? box.checked : true;
  };

  const backupExport = document.getElementById('btn-export');
  if (backupExport) backupExport.addEventListener('click', async () => {
    try {
      const ids = perfilesAExportar();
      const doc = DSRespaldo.generarJSON(ids, incluirGraficos());
      const nombre = ids.length > 1 ? 'darksnowf-enlaces-todos.json' : 'darksnowf-enlaces.json';
      DSRespaldo.descargar(nombre, JSON.stringify(doc, null, 2), 'application/json');
      await showInfo('backupSaved', 'Copia guardada. Guárdala para restaurar tras reinstalar.', 'cfgTitle', 'Configuración');
    } catch (e) {
      await showInfo('backupBad', 'Archivo inválido: no es una copia de DarkSnowF.', 'cfgTitle', 'Configuración');
    }
  });
  const backupExportTxt = document.getElementById('btn-export-txt');
  if (backupExportTxt) backupExportTxt.addEventListener('click', async () => {
    try {
      const ids = perfilesAExportar();
      const texto = DSRespaldo.generarTXT(ids);
      const nombre = ids.length > 1 ? 'darksnowf-enlaces-todos.txt' : 'darksnowf-enlaces.txt';
      DSRespaldo.descargar(nombre, texto, 'text/plain;charset=utf-8');
      await showInfo('backupSaved', 'Copia guardada. Guárdala para restaurar tras reinstalar.', 'cfgTitle', 'Configuración');
    } catch (e) {}
  });
  const backupImportBtn = document.getElementById('btn-import');
  const backupFile = document.getElementById('backup-file');
  const importPanel = document.getElementById('import-panel');
  const importList = document.getElementById('import-list');
  const importConfirm = document.getElementById('btn-import-confirm');
  let documentoImportado = null;
  let seleccionImportada = [];
  const pintarListaImportada = () => {
    if (!importList) return;
    importList.innerHTML = '';
    if (!documentoImportado || !Array.isArray(documentoImportado.perfiles)) return;
    documentoImportado.perfiles.forEach((p, i) => {
      const fila = document.createElement('label');
      fila.className = 'pool-item';
      fila.style.cursor = 'pointer';
      const check = document.createElement('input');
      check.type = 'checkbox';
      check.checked = seleccionImportada.includes(i);
      check.style.width = 'auto';
      check.addEventListener('change', () => {
        if (check.checked && !seleccionImportada.includes(i)) seleccionImportada.push(i);
        if (!check.checked) seleccionImportada = seleccionImportada.filter((x) => x !== i);
      });
      const txt = document.createElement('span');
      txt.textContent = (p.nombre || 'Perfil') + ' (' + (p.accesos || []).length + ')';
      fila.appendChild(check);
      fila.appendChild(txt);
      importList.appendChild(fila);
    });
  };
  if (backupImportBtn && backupFile) {
    backupImportBtn.addEventListener('click', () => backupFile.click());
    backupFile.addEventListener('change', () => {
      const f = backupFile.files[0];
      if (!f) return;
      const reader = new FileReader();
      reader.onload = async (ev) => {
        try {
          const parsed = JSON.parse(ev.target.result);
          // Respaldo completo antiguo: restauración directa.
          if (parsed && parsed.app === 'darksnowf' && parsed.v === 1 && parsed.data && typeof parsed.data === 'object') {
            Object.keys(parsed.data).forEach((k) => {
              try {
                localStorage.setItem(k, parsed.data[k]);
              } catch (e) {}
            });
            await showInfo('backupLoaded', 'Copia cargada. Se recargará la página.', 'cfgTitle', 'Configuración');
            location.reload();
            return;
          }
          const valid = DSRespaldo.validarImportacion(parsed);
          if (!valid.valido) throw new Error(valid.motivo || 'bad backup');
          documentoImportado = parsed;
          seleccionImportada = parsed.perfiles.map((_, i) => i);
          pintarListaImportada();
          if (importPanel) importPanel.style.display = 'flex';
          refrescarExportDestino();
        } catch (e) {
          await showInfo('backupBad', 'Archivo inválido: no es una copia de DarkSnowF.', 'cfgTitle', 'Configuración');
        }
        backupFile.value = '';
      };
      reader.readAsText(f);
    });
  }
  if (importConfirm) importConfirm.addEventListener('click', async () => {
    try {
      if (!documentoImportado) return;
      const modo = (document.getElementById('importMode') || {}).value || 'fusionar';
      const destino = (document.getElementById('importDest') || {}).value;
      const elegidos = (documentoImportado.perfiles || []).filter((_, i) => seleccionImportada.includes(i));
      if (elegidos.length === 0) return;
      if ((modo === 'fusionar' || modo === 'reemplazar') && elegidos.length === 1) {
        DSRespaldo.aplicarImportacion(elegidos, { modo: modo, destinoId: destino });
      } else if (modo === 'nuevo' || elegidos.length > 1) {
        // Varios perfiles o modo nuevo: cada uno a su propio destino.
        elegidos.forEach((p, idx) => {
          if (modo === 'nuevo') {
            DSRespaldo.aplicarImportacion([p], { modo: 'nuevo' });
          } else if (idx === 0) {
            // El primero va al destino elegido; el resto como perfiles nuevos
            // para no mezclarlos ni perder sus nombres.
            DSRespaldo.aplicarImportacion([p], { modo: modo, destinoId: destino });
          } else {
            DSRespaldo.aplicarImportacion([p], { modo: 'nuevo' });
          }
        });
      } else {
        DSRespaldo.aplicarImportacion(elegidos, { modo: modo, destinoId: destino });
      }
      // Fondo y ajustes globales del respaldo, si se incluyeron.
      try {
        if (documentoImportado.fondo && typeof documentoImportado.fondo === 'object') {
          Object.keys(documentoImportado.fondo).forEach((k) => {
            const v = documentoImportado.fondo[k];
            if (v === null || v === undefined) localStorage.removeItem(k);
            else localStorage.setItem(k, v);
          });
        }
      } catch (e) {}
      await showInfo('backupLoaded', 'Copia cargada. Se recargará la página.', 'cfgTitle', 'Configuración');
      location.reload();
    } catch (e) {
      await showInfo('backupBad', 'Archivo inválido: no es una copia de DarkSnowF.', 'cfgTitle', 'Configuración');
    }
  });
  renderPfList();
  refrescarExportDestino();
  const rotBox = document.getElementById('rotWallpaper');
  if (rotBox) rotBox.addEventListener('change', () => {
    if (rotBox.checked && typeof getWallpaperPool === 'function' && getWallpaperPool().length === 0) {
      if (typeof saveWallpaperPool === 'function') saveWallpaperPool(PRESET_URLS.slice());
      renderPool();
    }
  });
  const poolAdd = document.getElementById('btn-pool-add');
  if (poolAdd) poolAdd.addEventListener('click', () => {
    const cur = localStorage.getItem('wallpaper');
    if (cur && (/^https?:/i.test(cur) || /^assets\//i.test(cur)) && typeof trackWallpaper === 'function') {
      trackWallpaper(cur);
      renderPool();
    }
  });
  renderPool();

  // Idioma ES/EN
  const langBtn = document.getElementById('btn-lang');
  if (langBtn) langBtn.addEventListener('click', () => {
    let s = {};
    try { s = JSON.parse(localStorage.getItem('darkSnowFConfig') || '{}'); } catch (e) { s = {}; }
    s.lang = (s.lang === 'en') ? 'es' : 'en';
    localStorage.setItem('darkSnowFConfig', JSON.stringify(s));
    location.reload();
  });
}

function refreshLangLabel(lang) {
  const el = document.getElementById('lang-label');
  if (el) el.textContent = lang === 'en' ? 'Idioma: EN' : 'Idioma: ES';
}

function updateZoomLabel(z) {
  const el = document.getElementById('zoom-value');
  if (el) el.textContent = Math.round(z * 100) + '%';
  const target = document.querySelector('.main-container, .container, main') || document.body;
  target.style.zoom = z;
}

function loadSettingsIntoControls() {
  const settings = JSON.parse(localStorage.getItem('darkSnowFConfig') || '{}');

  const setVal = (id, val) => {
    const el = document.getElementById(id);
    if (el && val !== undefined) el.value = val;
  };
  const setChecked = (id, val) => {
    const el = document.getElementById(id);
    if (el && val !== undefined) el.checked = val;
  };

  setVal('theme', (typeof window.DSPf !== 'undefined' && window.DSPf.get) ? window.DSPf.get().theme : settings.theme);
  setChecked('showParticles', settings.showParticles);
  setChecked('showClock', settings.showClock);
  setChecked('showSearch', settings.showSearch);
  setVal('fontFamily', settings.fontFamily);
  setChecked('enableClickSound', settings.enableClickSound);
  if (settings.clickVolume !== undefined) setVal('clickVolume', settings.clickVolume);
  setVal('speed', settings.animationSpeed);
  setVal('tz', settings.clockTz);
  setChecked('syncTime', settings.syncTime);
  setChecked('rotWallpaper', settings.rotateWallpaper);
  setVal('rotInterval', settings.rotateInterval || 'tab');
  setChecked('snow', settings.snow);
  setChecked('customCursor', settings.customCursor);
  setChecked('catCursors', settings.catCursors);
  setVal('clockFormat', settings.clockFormat || '24h');
  setChecked('clockSeconds', settings.clockSeconds);
  setVal('dateFormat', settings.dateFormat || 'numeric');
  updateZoomLabel(typeof settings.zoom === 'number' ? settings.zoom : 0.8);
  refreshLangLabel(settings.lang === 'en' ? 'en' : 'es');

  // Reflejar fondo actual en los controles (sin aplicarlo de nuevo)
  const curWp = localStorage.getItem('wallpaper');
  const wpPreset = document.getElementById('wpPresetCfg');
  if (wpPreset && curWp) {
    const known = Array.from(wpPreset.options).some((o) => o.value === curWp);
    if (known) wpPreset.value = curWp;
    else {
      const urlInput = document.getElementById('wpUrlCfg');
      if (urlInput) urlInput.value = curWp.startsWith('data:') ? '' : curWp;
    }
  }

  applyLocalSettings();
}

window.addEventListener('DOMContentLoaded', () => {
  bindControls();
  loadSettingsIntoControls();
});
