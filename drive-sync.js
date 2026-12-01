/**
 * OSCA INDIA STUDIO — Google Identity Services & Google Drive REST API v3 Integration
 * Organizes uploads cleanly in Drive under: OSCA_INDIA_STUDIO / <User Name> / <Date>_<Month> /
 * Scope: https://www.googleapis.com/auth/drive.file
 */
(function (global) {
  'use strict';

  const DRIVE_SCOPE = 'https://www.googleapis.com/auth/drive.file';
  const DRIVE_FILES_API = 'https://www.googleapis.com/drive/v3/files';
  const DRIVE_UPLOAD_API = 'https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart';
  const DRIVE_ABOUT_API = 'https://www.googleapis.com/drive/v3/about?fields=user(displayName,emailAddress)';
  const STUDIO_FOLDER_NAME = 'OSCA_INDIA_STUDIO';

  let tokenClient = null;
  const folderIdCache = new Map();
  const pendingFolderPromises = new Map();
  let onStatusChange = () => {};
  let onUserLoaded = () => {};

  function init(callbacks = {}) {
    onStatusChange = callbacks.onStatusChange || (() => {});
    onUserLoaded = callbacks.onUserLoaded || (() => {});
    restoreSessionToken();
  }

  function sanitizeFolderName(name) {
    const cleaned = String(name || '')
      .replace(/[\\/:*?"<>|]+/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();
    return cleaned || 'OSCA_User';
  }

  function sanitizeFileToken(name) {
    return sanitizeFolderName(name).replace(/\s+/g, '_');
  }

  function getEffectiveUserName() {
    const { state } = global.OSCA.store;
    const custom = (state.userName || '').trim();
    if (custom) return custom;
    const googleName = state.drive.googleUser && state.drive.googleUser.displayName;
    if (googleName && googleName.trim()) return googleName.trim();
    return 'OSCA_User';
  }

  function setUserName(name) {
    const clean = String(name || '').trim();
    global.OSCA.store.state.userName = clean;
    if (clean) {
      localStorage.setItem('osca_studio_user_name', clean);
    } else {
      localStorage.removeItem('osca_studio_user_name');
    }
  }

  function restoreSessionToken() {
    const token = sessionStorage.getItem('osca_drive_token');
    const expiresAt = Number(sessionStorage.getItem('osca_drive_token_exp') || 0);
    const { drive } = global.OSCA.store.state;
    if (token && Date.now() < expiresAt - 30000) {
      drive.accessToken = token;
      drive.tokenExpiresAt = expiresAt;
      drive.connected = true;
      onStatusChange(true);
      fetchGoogleUserProfile().catch(() => {});
    } else {
      clearSessionToken();
    }
  }

  function clearSessionToken() {
    sessionStorage.removeItem('osca_drive_token');
    sessionStorage.removeItem('osca_drive_token_exp');
    const { drive } = global.OSCA.store.state;
    drive.accessToken = null;
    drive.tokenExpiresAt = 0;
    drive.connected = false;
    drive.googleUser = null;
    folderIdCache.clear();
    pendingFolderPromises.clear();
    onStatusChange(false);
  }

  function getClientId() {
    return (global.OSCA.store.state.drive.clientId || '').trim();
  }

  function setClientId(clientId) {
    const clean = (clientId || '').trim();
    global.OSCA.store.state.drive.clientId = clean;
    if (clean) {
      localStorage.setItem('osca_google_client_id', clean);
    } else {
      localStorage.removeItem('osca_google_client_id');
    }
    tokenClient = null;
  }

  function ensureValidToken() {
    const { drive } = global.OSCA.store.state;
    if (!drive.accessToken || Date.now() >= drive.tokenExpiresAt - 15000) {
      return null;
    }
    return drive.accessToken;
  }

  async function fetchGoogleUserProfile() {
    if (!ensureValidToken()) return null;
    const res = await driveFetch(DRIVE_ABOUT_API);
    const data = await res.json();
    const user = data && data.user ? data.user : null;
    if (user) {
      global.OSCA.store.state.drive.googleUser = user;
      if (!global.OSCA.store.state.userName && user.displayName) {
        setUserName(user.displayName);
      }
      onUserLoaded(user);
    }
    return user;
  }

  function connect() {
    return new Promise((resolve, reject) => {
      const clientId = getClientId();
      if (!clientId) {
        reject(new Error('MISSING_CLIENT_ID'));
        return;
      }

      if (window.location.protocol === 'file:') {
        reject(new Error('Google Sign-In requires http://localhost or https:// (not file://).'));
        return;
      }

      if (!window.google || !window.google.accounts || !window.google.accounts.oauth2) {
        reject(new Error('Google Identity Services script is still loading or blocked offline.'));
        return;
      }

      tokenClient = window.google.accounts.oauth2.initTokenClient({
        client_id: clientId,
        scope: DRIVE_SCOPE,
        callback: async (tokenResponse) => {
          if (tokenResponse.error) {
            reject(new Error(tokenResponse.error_description || tokenResponse.error));
            return;
          }
          const expiresInSec = Number(tokenResponse.expires_in || 3500);
          const expiresAt = Date.now() + expiresInSec * 1000;
          const { drive } = global.OSCA.store.state;
          drive.accessToken = tokenResponse.access_token;
          drive.tokenExpiresAt = expiresAt;
          drive.connected = true;

          sessionStorage.setItem('osca_drive_token', tokenResponse.access_token);
          sessionStorage.setItem('osca_drive_token_exp', String(expiresAt));

          onStatusChange(true);
          await fetchGoogleUserProfile().catch(() => null);
          resolve(tokenResponse.access_token);
        },
        error_callback: (err) => {
          reject(new Error(err && err.message ? err.message : 'Google OAuth popup closed or blocked.'));
        }
      });

      tokenClient.requestAccessToken({ prompt: ensureValidToken() ? '' : 'consent' });
    });
  }

  function disconnect() {
    const token = ensureValidToken();
    if (token && window.google && window.google.accounts && window.google.accounts.oauth2) {
      try {
        window.google.accounts.oauth2.revoke(token, () => {});
      } catch (_err) {
        // Ignore revoke failure
      }
    }
    clearSessionToken();
  }

  async function driveFetch(url, options = {}) {
    const token = ensureValidToken();
    if (!token) {
      clearSessionToken();
      throw new Error('NOT_CONNECTED');
    }

    const headers = new Headers(options.headers || {});
    headers.set('Authorization', `Bearer ${token}`);

    const response = await fetch(url, { ...options, headers });
    if (response.status === 401) {
      clearSessionToken();
      throw new Error('Google Drive session expired. Please reconnect.');
    }
    if (!response.ok) {
      const text = await response.text().catch(() => '');
      throw new Error(`Drive API error (${response.status}): ${text || response.statusText}`);
    }
    return response;
  }

  async function findOrCreateFolder(folderName, parentId = null) {
    const safeName = sanitizeFolderName(folderName);
    const cacheKey = `${parentId || 'root'}::${safeName}`;
    if (folderIdCache.has(cacheKey)) {
      return folderIdCache.get(cacheKey);
    }
    if (pendingFolderPromises.has(cacheKey)) {
      return pendingFolderPromises.get(cacheKey);
    }

    const promise = (async () => {
      const escaped = safeName.replace(/'/g, "\\'");
      let queryStr = `name = '${escaped}' and mimeType = 'application/vnd.google-apps.folder' and trashed = false`;
      if (parentId) {
        queryStr += ` and '${parentId}' in parents`;
      }
      const query = encodeURIComponent(queryStr);
      const res = await driveFetch(`${DRIVE_FILES_API}?q=${query}&fields=files(id,name)&pageSize=10`);
      const data = await res.json();
      if (data.files && data.files.length > 0) {
        folderIdCache.set(cacheKey, data.files[0].id);
        return data.files[0].id;
      }

      const meta = {
        name: safeName,
        mimeType: 'application/vnd.google-apps.folder'
      };
      if (parentId) meta.parents = [parentId];

      const createRes = await driveFetch(DRIVE_FILES_API, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(meta)
      });
      const created = await createRes.json();
      folderIdCache.set(cacheKey, created.id);
      return created.id;
    })();

    pendingFolderPromises.set(cacheKey, promise);
    try {
      return await promise;
    } finally {
      pendingFolderPromises.delete(cacheKey);
    }
  }

  /**
   * Resolves OSCA_INDIA_STUDIO / <User Name> / <Date>_<Month> folder hierarchy
   */
  async function ensureUserDateFolder(userName, month, day) {
    const userFolderName = sanitizeFolderName(userName || getEffectiveUserName());
    const monthName = global.OSCA.calendar.getMonthName(month, 'en');
    const dateFolderName = `${day}_${monthName}`;

    const rootId = await findOrCreateFolder(STUDIO_FOLDER_NAME, null);
    const userFolderId = await findOrCreateFolder(userFolderName, rootId);
    const dateFolderId = await findOrCreateFolder(dateFolderName, userFolderId);

    return {
      rootId,
      userFolderId,
      dateFolderId,
      userFolderName,
      dateFolderName,
      displayPath: `${userFolderName}/${dateFolderName}`
    };
  }

  async function uploadMultipart(metadata, blob) {
    const form = new FormData();
    form.append('metadata', new Blob([JSON.stringify(metadata)], { type: 'application/json' }));
    form.append('file', blob);

    const res = await driveFetch(`${DRIVE_UPLOAD_API}&fields=id,name,createdTime`, {
      method: 'POST',
      body: form
    });
    return res.json();
  }

  async function uploadPoster(posterItem, userName = null) {
    if (!ensureValidToken()) return null;
    const effectiveUser = sanitizeFolderName(userName || getEffectiveUserName());
    const folderInfo = await ensureUserDateFolder(effectiveUser, posterItem.month, posterItem.day);
    const monthName = global.OSCA.calendar.getMonthName(posterItem.month, 'en');
    const filename = `POSTER_${posterItem.day}_${monthName}_${Date.now()}.png`;
    const pngBlob = posterItem.blob.type === 'image/png'
      ? posterItem.blob
      : await global.OSCA.canvasEngine.convertImageFileToPngBlob(posterItem.blob);

    const uploaded = await uploadMultipart({
      name: filename,
      parents: [folderInfo.dateFolderId],
      appProperties: {
        oscaType: 'poster',
        oscaUser: effectiveUser,
        oscaMonth: String(posterItem.month),
        oscaDay: String(posterItem.day)
      }
    }, pngBlob);

    await global.OSCA.store.updatePosterDriveId(posterItem.id, uploaded.id, uploaded.name);
    return { uploaded, path: folderInfo.displayPath };
  }

  async function uploadFrame(frameItem, ratio, userName = null, month = null, day = null) {
    if (!ensureValidToken()) return null;
    const { state } = global.OSCA.store;
    const m = month || state.selectedMonth;
    const d = day || state.selectedDay;
    const effectiveUser = sanitizeFolderName(userName || getEffectiveUserName());
    const folderInfo = await ensureUserDateFolder(effectiveUser, m, d);
    const ratioTag = String(ratio || '4:5').replace(':', 'x');
    const filename = `FRAME_OSCA_POSTER_${ratioTag}_${Date.now()}.png`;
    const pngBlob = frameItem.blob.type === 'image/png'
      ? frameItem.blob
      : await global.OSCA.canvasEngine.convertImageFileToPngBlob(frameItem.blob);

    const uploaded = await uploadMultipart({
      name: filename,
      parents: [folderInfo.dateFolderId],
      appProperties: {
        oscaType: 'frame',
        oscaUser: effectiveUser,
        oscaRatio: ratioTag,
        oscaMonth: String(m),
        oscaDay: String(d)
      }
    }, pngBlob);

    await global.OSCA.store.updateFrameDriveId(frameItem.id, uploaded.id, uploaded.name);
    return { uploaded, path: folderInfo.displayPath };
  }

  async function uploadDesignedPoster(blob, { userName = null, month, day, ratio = '4:5', ext = 'png' }) {
    if (!ensureValidToken()) return null;
    const effectiveUser = sanitizeFolderName(userName || getEffectiveUserName());
    const userToken = sanitizeFileToken(effectiveUser);
    const folderInfo = await ensureUserDateFolder(effectiveUser, month, day);
    const monthName = global.OSCA.calendar.getMonthName(month, 'en');
    const ratioTag = String(ratio).replace(':', 'x');
    const filename = `DESIGN_${userToken}_${day}_${monthName}_${ratioTag}_${Date.now()}.${ext}`;

    const uploaded = await uploadMultipart({
      name: filename,
      parents: [folderInfo.dateFolderId],
      appProperties: {
        oscaType: 'design',
        oscaUser: effectiveUser,
        oscaRatio: ratioTag,
        oscaMonth: String(month),
        oscaDay: String(day)
      }
    }, blob);

    return { uploaded, path: folderInfo.displayPath };
  }

  async function uploadDesignedFrame(blob, { userName = null, month, day, ratio = '4:5' }) {
    if (!ensureValidToken()) return null;
    const effectiveUser = sanitizeFolderName(userName || getEffectiveUserName());
    const folderInfo = await ensureUserDateFolder(effectiveUser, month, day);
    const ratioTag = String(ratio).replace(':', 'x');
    const filename = `FRAME_OSCA_POSTER_${ratioTag}_${Date.now()}.png`;

    const uploaded = await uploadMultipart({
      name: filename,
      parents: [folderInfo.dateFolderId],
      appProperties: {
        oscaType: 'frame',
        oscaUser: effectiveUser,
        oscaRatio: ratioTag,
        oscaMonth: String(month),
        oscaDay: String(day)
      }
    }, blob);

    return { uploaded, path: folderInfo.displayPath };
  }

  async function uploadHindiText(month, day, text, userName = null) {
    if (!ensureValidToken()) return null;
    const effectiveUser = sanitizeFolderName(userName || getEffectiveUserName());
    const folderInfo = await ensureUserDateFolder(effectiveUser, month, day);
    const monthName = global.OSCA.calendar.getMonthName(month, 'en');
    const filename = `HINDI_${day}_${monthName}_${Date.now()}.txt`;
    const blob = new Blob([text], { type: 'text/plain;charset=utf-8' });

    const uploaded = await uploadMultipart({
      name: filename,
      parents: [folderInfo.dateFolderId],
      appProperties: {
        oscaType: 'hindi',
        oscaUser: effectiveUser,
        oscaMonth: String(month),
        oscaDay: String(day)
      }
    }, blob);

    const dateKey = global.OSCA.calendar.getDateKey(month, day);
    await global.OSCA.store.saveCaption(dateKey, text, uploaded.id);
    return { uploaded, path: folderInfo.displayPath };
  }

  async function deleteFile(driveFileId) {
    if (!driveFileId || !ensureValidToken()) return;
    await driveFetch(`${DRIVE_FILES_API}/${encodeURIComponent(driveFileId)}`, {
      method: 'DELETE'
    });
  }

  function matchesActiveUser(file, activeUser) {
    const propUser = file.appProperties && file.appProperties.oscaUser;
    if (!propUser || !activeUser || activeUser === 'OSCA_User') return true;
    return propUser.trim().toLowerCase() === activeUser.trim().toLowerCase();
  }

  async function syncFromDrive() {
    if (!ensureValidToken()) {
      throw new Error('NOT_CONNECTED');
    }

    const { drive } = global.OSCA.store.state;
    drive.syncing = true;
    const activeUser = sanitizeFolderName(getEffectiveUserName());

    let importedPosters = 0;
    let importedFrames = 0;
    let importedDesigns = 0;
    let importedTexts = 0;

    try {
      const q = encodeURIComponent(
        "(name contains 'POSTER_' or name contains 'FRAME_' or name contains 'DESIGN_' or name contains 'HINDI_') and trashed = false"
      );
      const url = `${DRIVE_FILES_API}?q=${q}&fields=files(id,name,mimeType,createdTime,appProperties)&orderBy=createdTime asc&pageSize=1000`;
      const listRes = await driveFetch(url);
      const payload = await listRes.json();
      const files = payload.files || [];

      for (const file of files) {
        if (!matchesActiveUser(file, activeUser)) continue;

        const posterMatch = file.name.match(/^POSTER_(\d{1,2})_([A-Za-z0-9]+)_(\d+)\.(png|jpg|jpeg|webp)$/i);
        if (posterMatch) {
          if (global.OSCA.store.hasDriveFileId(file.id)) continue;
          const day = Math.max(1, Math.min(31, Number(posterMatch[1])));
          const month = global.OSCA.calendar.parseMonthToken(posterMatch[2])
            || (file.appProperties && Number(file.appProperties.oscaMonth))
            || null;
          if (!month) continue;

          const mediaRes = await driveFetch(`${DRIVE_FILES_API}/${encodeURIComponent(file.id)}?alt=media`);
          const blob = await mediaRes.blob();
          await global.OSCA.store.addPosterBlob({
            month,
            day,
            name: file.name,
            blob,
            driveFileId: file.id,
            createdAt: Number(posterMatch[3]) || Date.parse(file.createdTime) || Date.now()
          });
          importedPosters += 1;
          continue;
        }

        const designMatch = file.name.match(/^DESIGN_.+_(\d{1,2})_([A-Za-z0-9]+)_([^_]+)_(\d+)\.(png|jpg|jpeg|webp)$/i);
        if (designMatch) {
          if (global.OSCA.store.hasDriveFileId(file.id)) continue;
          const day = Math.max(1, Math.min(31, Number(designMatch[1])));
          const month = global.OSCA.calendar.parseMonthToken(designMatch[2])
            || (file.appProperties && Number(file.appProperties.oscaMonth))
            || null;
          if (!month) continue;

          const mediaRes = await driveFetch(`${DRIVE_FILES_API}/${encodeURIComponent(file.id)}?alt=media`);
          const blob = await mediaRes.blob();
          await global.OSCA.store.addPosterBlob({
            month,
            day,
            name: file.name,
            blob,
            driveFileId: file.id,
            createdAt: Number(designMatch[4]) || Date.parse(file.createdTime) || Date.now()
          });
          importedDesigns += 1;
          continue;
        }

        const frameMatch = file.name.match(/^FRAME_OSCA_POSTER_([^_]+)_(\d+)\.(png|webp)$/i)
          || file.name.match(/^FRAME_(.+)\.(png|webp)$/i);
        if (frameMatch) {
          if (global.OSCA.store.hasDriveFileId(file.id)) continue;
          const ratio = frameMatch[1] || '4x5';
          const ts = Number(frameMatch[2]) || Date.parse(file.createdTime) || Date.now();
          const mediaRes = await driveFetch(`${DRIVE_FILES_API}/${encodeURIComponent(file.id)}?alt=media`);
          const blob = await mediaRes.blob();
          await global.OSCA.store.addFrameBlob({
            name: file.name,
            ratio,
            blob,
            driveFileId: file.id,
            createdAt: ts
          });
          importedFrames += 1;
          continue;
        }

        const textMatch = file.name.match(/^HINDI_(\d{1,2})_([A-Za-z0-9]+)_(\d+)\.txt$/i);
        if (textMatch) {
          const day = Math.max(1, Math.min(31, Number(textMatch[1])));
          const month = global.OSCA.calendar.parseMonthToken(textMatch[2]);
          if (!month) continue;
          const dateKey = global.OSCA.calendar.getDateKey(month, day);
          const existing = global.OSCA.store.state.captionsByDate.get(dateKey);
          if (existing && existing.driveFileId === file.id) continue;

          const mediaRes = await driveFetch(`${DRIVE_FILES_API}/${encodeURIComponent(file.id)}?alt=media`);
          const text = await mediaRes.text();
          await global.OSCA.store.saveCaption(dateKey, text, file.id);
          importedTexts += 1;
        }
      }

      return {
        userFolder: activeUser,
        importedPosters,
        importedFrames,
        importedDesigns,
        importedTexts,
        totalChecked: files.length
      };
    } finally {
      drive.syncing = false;
    }
  }

  global.OSCA = global.OSCA || {};
  global.OSCA.driveSync = {
    init,
    getClientId,
    setClientId,
    getEffectiveUserName,
    setUserName,
    sanitizeFolderName,
    ensureUserDateFolder,
    fetchGoogleUserProfile,
    connect,
    disconnect,
    ensureValidToken,
    uploadPoster,
    uploadFrame,
    uploadDesignedPoster,
    uploadDesignedFrame,
    uploadHindiText,
    deleteFile,
    syncFromDrive
  };
})(window);
