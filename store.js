/**
 * OSCA INDIA STUDIO — Central State, IndexedDB Persistence & Undo/Redo Store
 * Supports Pro Transforms, Filters, Vignette, Gradients, Layer Order/Visibility & Text Strokes.
 */
(function (global) {
  'use strict';

  const DB_NAME = 'OscaIndiaStudioDB';
  const DB_VERSION = 1;
  const STORES = {
    POSTERS: 'posters',
    FRAMES: 'frames',
    CAPTIONS: 'captions'
  };

  function defaultPosterTransform() {
    return {
      x: 0,
      y: 0,
      scale: 100,
      rotation: 0,
      flipH: false,
      flipV: false,
      opacity: 100,
      brightness: 100,
      contrast: 100,
      saturation: 100,
      sepia: 0,
      hueRotate: 0,
      blur: 0,
      vignette: 0,
      preset: 'normal',
      fitMode: 'contain', // 'contain' | 'cover'
      locked: false
    };
  }

  function defaultFrameTransform() {
    return {
      x: 0,
      y: 0,
      scale: 100,
      rotation: 0,
      flipH: false,
      flipV: false,
      opacity: 100,
      cropTop: 0,
      cropBottom: 0,
      cropLeft: 0,
      cropRight: 0,
      locked: false
    };
  }

  const now = new Date();
  const state = {
    userName: localStorage.getItem('osca_studio_user_name') || '',
    selectedMonth: now.getMonth() + 1,
    selectedDay: now.getDate(),
    aspectRatio: localStorage.getItem('osca_aspect_ratio') || '4:5',
    dragMode: 'frame', // 'frame' | 'photo' | 'extraPhoto' | 'text'

    canvasBgColor: localStorage.getItem('osca_canvas_bg') || '#0f172a',
    canvasBgPreset: localStorage.getItem('osca_canvas_bg_preset') || 'solid',
    showGridGuides: localStorage.getItem('osca_show_grid') === 'true',
    snapToCenter: true,
    exportScale: Number(localStorage.getItem('osca_export_scale')) || 1,
    previewFullscreen: false,

    layerVisibility: {
      poster: true,
      extraPhoto: true,
      frame: true,
      text: true
    },
    extraPhotoAboveFrame: false,

    postersByDate: new Map(), // dateKey -> Array<PosterItem>
    activePosterIndex: 0,

    frames: [], // Array<FrameItem>
    activeFrameId: null,

    extraPhoto: null,

    textLayers: [],
    activeTextId: null,

    captionsByDate: new Map(),

    posterTransform: defaultPosterTransform(),
    frameTransform: defaultFrameTransform(),

    posterHistory: { stack: [defaultPosterTransform()], index: 0 },
    frameHistory: { stack: [defaultFrameTransform()], index: 0 },

    drive: {
      connected: false,
      syncing: false,
      clientId: localStorage.getItem('osca_google_client_id') || '',
      accessToken: null,
      tokenExpiresAt: 0,
      googleUser: null
    }
  };

  let dbPromise = null;

  function openDB() {
    if (dbPromise) return dbPromise;
    dbPromise = new Promise((resolve, reject) => {
      const req = indexedDB.open(DB_NAME, DB_VERSION);
      req.onupgradeneeded = (event) => {
        const db = event.target.result;
        if (!db.objectStoreNames.contains(STORES.POSTERS)) {
          const store = db.createObjectStore(STORES.POSTERS, { keyPath: 'id' });
          store.createIndex('dateKey', 'dateKey', { unique: false });
        }
        if (!db.objectStoreNames.contains(STORES.FRAMES)) {
          db.createObjectStore(STORES.FRAMES, { keyPath: 'id' });
        }
        if (!db.objectStoreNames.contains(STORES.CAPTIONS)) {
          db.createObjectStore(STORES.CAPTIONS, { keyPath: 'dateKey' });
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });
    return dbPromise;
  }

  async function dbGetAll(storeName) {
    const db = await openDB();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(storeName, 'readonly');
      const req = tx.objectStore(storeName).getAll();
      req.onsuccess = () => resolve(req.result || []);
      req.onerror = () => reject(req.error);
    });
  }

  async function dbPut(storeName, value) {
    const db = await openDB();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(storeName, 'readwrite');
      tx.objectStore(storeName).put(value);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  }

  async function dbDelete(storeName, key) {
    const db = await openDB();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(storeName, 'readwrite');
      tx.objectStore(storeName).delete(key);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  }

  function loadImageFromUrl(url) {
    return new Promise((resolve, reject) => {
      const img = new Image();
      img.onload = () => resolve(img);
      img.onerror = (err) => reject(err);
      img.src = url;
    });
  }

  async function hydrateFromDB() {
    try {
      const [posters, frames, captions] = await Promise.all([
        dbGetAll(STORES.POSTERS),
        dbGetAll(STORES.FRAMES),
        dbGetAll(STORES.CAPTIONS)
      ]);

      posters.sort((a, b) => (a.createdAt || 0) - (b.createdAt || 0));
      for (const p of posters) {
        const url = URL.createObjectURL(p.blob);
        const img = await loadImageFromUrl(url).catch(() => null);
        if (!img) {
          URL.revokeObjectURL(url);
          continue;
        }
        const record = { ...p, url, img };
        const list = state.postersByDate.get(p.dateKey) || [];
        list.push(record);
        state.postersByDate.set(p.dateKey, list);
      }

      frames.sort((a, b) => (a.createdAt || 0) - (b.createdAt || 0));
      for (const f of frames) {
        const url = URL.createObjectURL(f.blob);
        const img = await loadImageFromUrl(url).catch(() => null);
        if (!img) {
          URL.revokeObjectURL(url);
          continue;
        }
        state.frames.push({ ...f, url, img });
      }
      if (state.frames.length > 0 && !state.activeFrameId) {
        state.activeFrameId = state.frames[0].id;
      }

      for (const c of captions) {
        state.captionsByDate.set(c.dateKey, c);
      }
    } catch (err) {
      console.warn('IndexedDB hydration skipped:', err);
    }
  }

  function getSelectedDateKey() {
    return global.OSCA.calendar.getDateKey(state.selectedMonth, state.selectedDay);
  }

  function getPostersForSelectedDate() {
    return state.postersByDate.get(getSelectedDateKey()) || [];
  }

  function getActivePoster() {
    const list = getPostersForSelectedDate();
    if (!list.length) return null;
    const idx = Math.max(0, Math.min(state.activePosterIndex, list.length - 1));
    state.activePosterIndex = idx;
    return list[idx];
  }

  function getActiveFrame() {
    if (!state.activeFrameId) return null;
    return state.frames.find((f) => f.id === state.activeFrameId) || null;
  }

  async function addPosterBlob({ month, day, name, blob, driveFileId = null, createdAt = Date.now() }) {
    const dateKey = global.OSCA.calendar.getDateKey(month, day);
    const id = driveFileId ? `drive_${driveFileId}` : `poster_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
    const url = URL.createObjectURL(blob);
    const img = await loadImageFromUrl(url);

    const record = { id, dateKey, month, day, name, blob, driveFileId, createdAt };
    await dbPut(STORES.POSTERS, record);

    const fullRecord = { ...record, url, img };
    const list = state.postersByDate.get(dateKey) || [];
    list.push(fullRecord);
    state.postersByDate.set(dateKey, list);
    return fullRecord;
  }

  async function updatePosterDriveId(posterId, driveFileId, driveName) {
    for (const [, list] of state.postersByDate.entries()) {
      const target = list.find((p) => p.id === posterId);
      if (target) {
        target.driveFileId = driveFileId;
        if (driveName) target.name = driveName;
        const { url: _u, img: _i, ...persistable } = target;
        await dbPut(STORES.POSTERS, persistable);
        return target;
      }
    }
    return null;
  }

  async function removePoster(dateKey, posterId) {
    const list = state.postersByDate.get(dateKey) || [];
    const idx = list.findIndex((p) => p.id === posterId);
    if (idx === -1) return null;
    const [removed] = list.splice(idx, 1);
    if (removed.url) URL.revokeObjectURL(removed.url);
    state.postersByDate.set(dateKey, list);
    await dbDelete(STORES.POSTERS, posterId);
    if (state.activePosterIndex >= list.length) {
      state.activePosterIndex = Math.max(0, list.length - 1);
    }
    return removed;
  }

  async function addFrameBlob({ name, ratio = '4x5', blob, driveFileId = null, createdAt = Date.now() }) {
    const id = driveFileId ? `drive_${driveFileId}` : `frame_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
    const url = URL.createObjectURL(blob);
    const img = await loadImageFromUrl(url);

    const record = { id, name, ratio, blob, driveFileId, createdAt };
    await dbPut(STORES.FRAMES, record);

    const fullRecord = { ...record, url, img };
    state.frames.push(fullRecord);
    state.activeFrameId = fullRecord.id;
    return fullRecord;
  }

  async function updateFrameDriveId(frameId, driveFileId, driveName) {
    const target = state.frames.find((f) => f.id === frameId);
    if (!target) return null;
    target.driveFileId = driveFileId;
    if (driveName) target.name = driveName;
    const { url: _u, img: _i, ...persistable } = target;
    await dbPut(STORES.FRAMES, persistable);
    return target;
  }

  async function removeFrame(frameId) {
    const idx = state.frames.findIndex((f) => f.id === frameId);
    if (idx === -1) return null;
    const [removed] = state.frames.splice(idx, 1);
    if (removed.url) URL.revokeObjectURL(removed.url);
    await dbDelete(STORES.FRAMES, frameId);
    if (state.activeFrameId === frameId) {
      state.activeFrameId = state.frames.length ? state.frames[Math.max(0, idx - 1)].id : null;
    }
    return removed;
  }

  async function setExtraPhotoBlob(blob) {
    if (state.extraPhoto && state.extraPhoto.url) {
      URL.revokeObjectURL(state.extraPhoto.url);
    }
    const url = URL.createObjectURL(blob);
    const img = await loadImageFromUrl(url);
    state.extraPhoto = {
      img,
      blob,
      url,
      x: 0,
      y: 0,
      scale: 42,
      rotation: 0,
      flipH: false,
      opacity: 100,
      shape: 'circle',
      borderWidth: 6,
      borderColor: '#f97316',
      shadow: true
    };
    state.layerVisibility.extraPhoto = true;
    return state.extraPhoto;
  }

  function clearExtraPhoto() {
    if (state.extraPhoto && state.extraPhoto.url) {
      URL.revokeObjectURL(state.extraPhoto.url);
    }
    state.extraPhoto = null;
    if (state.dragMode === 'extraPhoto') {
      state.dragMode = state.frameTransform.locked ? 'photo' : 'frame';
    }
  }

  function addTextLayer(overrides = {}) {
    const layer = {
      id: `txt_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      text: overrides.text || 'हार्दिक शुभकामनाएं!',
      x: overrides.x || 0,
      y: overrides.y !== undefined ? overrides.y : -340,
      fontSize: overrides.fontSize || 52,
      fontFamily: overrides.fontFamily || '"Noto Sans Devanagari", "Plus Jakarta Sans", sans-serif',
      color: overrides.color || '#ffffff',
      bgColor: overrides.bgColor || '#f97316',
      hasBg: overrides.hasBg !== undefined ? overrides.hasBg : true,
      bold: overrides.bold !== undefined ? overrides.bold : true,
      shadow: overrides.shadow !== undefined ? overrides.shadow : true,
      strokeWidth: overrides.strokeWidth || 0,
      strokeColor: overrides.strokeColor || '#0f172a',
      align: overrides.align || 'center',
      rotation: overrides.rotation || 0,
      opacity: overrides.opacity !== undefined ? overrides.opacity : 100
    };
    state.textLayers.push(layer);
    state.activeTextId = layer.id;
    state.layerVisibility.text = true;
    return layer;
  }

  function duplicateActiveTextLayer() {
    const active = getActiveTextLayer();
    if (!active) return null;
    return addTextLayer({
      ...active,
      x: (active.x || 0) + 28,
      y: (active.y || 0) + 60
    });
  }

  function getActiveTextLayer() {
    if (!state.activeTextId) return null;
    return state.textLayers.find((t) => t.id === state.activeTextId) || null;
  }

  function updateActiveTextLayer(patch) {
    const target = getActiveTextLayer();
    if (!target) return null;
    Object.assign(target, patch);
    return target;
  }

  function removeTextLayer(id) {
    const idx = state.textLayers.findIndex((t) => t.id === id);
    if (idx === -1) return false;
    state.textLayers.splice(idx, 1);
    if (state.activeTextId === id) {
      state.activeTextId = state.textLayers.length ? state.textLayers[state.textLayers.length - 1].id : null;
    }
    if (!state.textLayers.length && state.dragMode === 'text') {
      state.dragMode = state.frameTransform.locked ? 'photo' : 'frame';
    }
    return true;
  }

  async function saveCaption(dateKey, text, driveFileId = null) {
    const existing = state.captionsByDate.get(dateKey);
    const entry = {
      dateKey,
      text,
      driveFileId: driveFileId || (existing ? existing.driveFileId : null),
      updatedAt: Date.now()
    };
    state.captionsByDate.set(dateKey, entry);
    await dbPut(STORES.CAPTIONS, entry);
    return entry;
  }

  function snapshotEqual(a, b) {
    return JSON.stringify(a) === JSON.stringify(b);
  }

  function commitPosterState() {
    const hist = state.posterHistory;
    const snap = { ...state.posterTransform };
    const current = hist.stack[hist.index];
    if (current && snapshotEqual(current, snap)) return;
    hist.stack = hist.stack.slice(0, hist.index + 1);
    hist.stack.push(snap);
    if (hist.stack.length > 40) hist.stack.shift();
    hist.index = hist.stack.length - 1;
  }

  function undoPoster() {
    const hist = state.posterHistory;
    if (hist.index <= 0) return false;
    hist.index -= 1;
    state.posterTransform = { ...hist.stack[hist.index] };
    return true;
  }

  function redoPoster() {
    const hist = state.posterHistory;
    if (hist.index >= hist.stack.length - 1) return false;
    hist.index += 1;
    state.posterTransform = { ...hist.stack[hist.index] };
    return true;
  }

  function resetPoster() {
    const locked = state.posterTransform.locked;
    state.posterTransform = { ...defaultPosterTransform(), locked };
    commitPosterState();
  }

  function commitFrameState() {
    const hist = state.frameHistory;
    const snap = { ...state.frameTransform };
    const current = hist.stack[hist.index];
    if (current && snapshotEqual(current, snap)) return;
    hist.stack = hist.stack.slice(0, hist.index + 1);
    hist.stack.push(snap);
    if (hist.stack.length > 40) hist.stack.shift();
    hist.index = hist.stack.length - 1;
  }

  function undoFrame() {
    const hist = state.frameHistory;
    if (hist.index <= 0) return false;
    hist.index -= 1;
    state.frameTransform = { ...hist.stack[hist.index] };
    return true;
  }

  function redoFrame() {
    const hist = state.frameHistory;
    if (hist.index >= hist.stack.length - 1) return false;
    hist.index += 1;
    state.frameTransform = { ...hist.stack[hist.index] };
    return true;
  }

  function resetFrame() {
    const locked = state.frameTransform.locked;
    state.frameTransform = { ...defaultFrameTransform(), locked };
    commitFrameState();
  }

  function hasDriveFileId(driveId) {
    if (!driveId) return false;
    for (const [, list] of state.postersByDate.entries()) {
      if (list.some((p) => p.driveFileId === driveId)) return true;
    }
    if (state.frames.some((f) => f.driveFileId === driveId)) return true;
    return false;
  }

  global.OSCA = global.OSCA || {};
  global.OSCA.store = {
    state,
    defaultPosterTransform,
    defaultFrameTransform,
    hydrateFromDB,
    getSelectedDateKey,
    getPostersForSelectedDate,
    getActivePoster,
    getActiveFrame,
    addPosterBlob,
    updatePosterDriveId,
    removePoster,
    addFrameBlob,
    updateFrameDriveId,
    removeFrame,
    setExtraPhotoBlob,
    clearExtraPhoto,
    addTextLayer,
    duplicateActiveTextLayer,
    getActiveTextLayer,
    updateActiveTextLayer,
    removeTextLayer,
    saveCaption,
    commitPosterState,
    undoPoster,
    redoPoster,
    resetPoster,
    commitFrameState,
    undoFrame,
    redoFrame,
    resetFrame,
    hasDriveFileId,
    loadImageFromUrl
  };
})(window);
