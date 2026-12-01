/**
 * OSCA INDIA STUDIO — Pro High-Definition Canvas Engine
 * Supports Studio Gradients, Fit/Cover Poster Scaling, Sepia/Hue/Vignette FX,
 * Layer Visibility & Z-Ordering, Text Outlines, 4-Side Frame Crop, and 2x UHD Export.
 */
(function (global) {
  'use strict';

  const RATIO_DIMENSIONS = {
    '4:5': { width: 1080, height: 1350, cssClass: 'ratio-4-5', fileTag: '4x5' },
    '1:1': { width: 1080, height: 1080, cssClass: 'ratio-1-1', fileTag: '1x1' },
    '9:16': { width: 1080, height: 1920, cssClass: 'ratio-9-16', fileTag: '9x16' }
  };

  const BG_GRADIENTS = {
    solid: null,
    saffron: ['#7c2d12', '#ea580c', '#1e1b4b'],
    royal: ['#0f172a', '#1e3a8a', '#312e81'],
    gold: ['#451a03', '#b45309', '#1e293b'],
    emerald: ['#022c22', '#065f46', '#0f172a'],
    crimson: ['#450a0a', '#991b1b', '#1e1b4b']
  };

  let canvas = null;
  let ctx = null;
  let onTransformChange = null;
  let onLockedAttempt = null;

  const activePointers = new Map();
  let lastSinglePoint = null;
  let lastPinchDist = null;
  let lastPinchMid = null;
  let didMutateDuringGesture = false;
  let isPointerDragging = false;
  let snapGuideX = false;
  let snapGuideY = false;
  let lastLockWarnTime = 0;

  function clamp(val, min, max) {
    return Math.max(min, Math.min(max, val));
  }

  function getDimensions(ratio) {
    return RATIO_DIMENSIONS[ratio] || RATIO_DIMENSIONS['4:5'];
  }

  function init(canvasEl, callbacks = {}) {
    canvas = canvasEl;
    ctx = canvas.getContext('2d');
    onTransformChange = callbacks.onTransformChange || (() => {});
    onLockedAttempt = callbacks.onLockedAttempt || (() => {});
    bindCanvasInteractions();
    syncCanvasResolution();
  }

  function syncCanvasResolution() {
    if (!canvas) return;
    const { aspectRatio } = global.OSCA.store.state;
    const dims = getDimensions(aspectRatio);
    if (canvas.width !== dims.width || canvas.height !== dims.height) {
      canvas.width = dims.width;
      canvas.height = dims.height;
    }
  }

  function warnLocked(layer) {
    const now = Date.now();
    if (now - lastLockWarnTime > 1800) {
      lastLockWarnTime = now;
      onLockedAttempt(layer);
    }
  }

  function buildFilterString(t) {
    const b = t.brightness ?? 100;
    const c = t.contrast ?? 100;
    const s = t.saturation ?? 100;
    const sep = t.sepia ?? 0;
    const hue = t.hueRotate ?? 0;
    const bl = t.blur || 0;
    if (b === 100 && c === 100 && s === 100 && sep === 0 && hue === 0 && bl === 0) return 'none';
    return `brightness(${b}%) contrast(${c}%) saturate(${s}%) sepia(${sep}%) hue-rotate(${hue}deg) blur(${bl}px)`;
  }

  function drawRoundedRectPath(targetCtx, x, y, w, h, r) {
    const radius = Math.min(r, w / 2, h / 2);
    targetCtx.beginPath();
    targetCtx.moveTo(x + radius, y);
    targetCtx.arcTo(x + w, y, x + w, y + h, radius);
    targetCtx.arcTo(x + w, y + h, x, y + h, radius);
    targetCtx.arcTo(x, y + h, x, y, radius);
    targetCtx.arcTo(x, y, x + w, y, radius);
    targetCtx.closePath();
  }

  function drawBackground(targetCtx, width, height, state) {
    const gradStops = BG_GRADIENTS[state.canvasBgPreset];
    if (gradStops) {
      const grad = targetCtx.createLinearGradient(0, 0, width, height);
      grad.addColorStop(0, gradStops[0]);
      grad.addColorStop(0.5, gradStops[1]);
      grad.addColorStop(1, gradStops[2]);
      targetCtx.fillStyle = grad;
      targetCtx.fillRect(0, 0, width, height);
    } else {
      targetCtx.fillStyle = state.canvasBgColor || '#0f172a';
      targetCtx.fillRect(0, 0, width, height);
    }
  }

  function drawPosterLayer(targetCtx, width, height, state, poster) {
    if (!poster || !poster.img || !state.layerVisibility.poster) return;
    const pt = state.posterTransform;
    const img = poster.img;
    const baseScale = pt.fitMode === 'cover'
      ? Math.max(width / img.naturalWidth, height / img.naturalHeight)
      : Math.min(width / img.naturalWidth, height / img.naturalHeight);
    const scaleFactor = baseScale * (pt.scale / 100);
    const drawW = img.naturalWidth * scaleFactor;
    const drawH = img.naturalHeight * scaleFactor;

    targetCtx.save();
    targetCtx.globalAlpha = clamp((pt.opacity ?? 100) / 100, 0, 1);
    if ('filter' in targetCtx) {
      targetCtx.filter = buildFilterString(pt);
    }
    targetCtx.translate(width / 2 + pt.x, height / 2 + pt.y);
    if (pt.rotation) targetCtx.rotate((pt.rotation * Math.PI) / 180);
    targetCtx.scale(pt.flipH ? -1 : 1, pt.flipV ? -1 : 1);
    targetCtx.drawImage(img, -drawW / 2, -drawH / 2, drawW, drawH);
    targetCtx.restore();

    if (pt.vignette > 0) {
      targetCtx.save();
      const rOuter = Math.hypot(width, height) * 0.56;
      const vig = targetCtx.createRadialGradient(width / 2, height / 2, rOuter * 0.3, width / 2, height / 2, rOuter);
      vig.addColorStop(0, 'rgba(0, 0, 0, 0)');
      vig.addColorStop(1, `rgba(0, 0, 0, ${clamp(pt.vignette / 100, 0, 0.85)})`);
      targetCtx.fillStyle = vig;
      targetCtx.fillRect(0, 0, width, height);
      targetCtx.restore();
    }
  }

  function drawExtraPhotoLayer(targetCtx, width, height, state) {
    const extraPhoto = state.extraPhoto;
    if (!extraPhoto || !extraPhoto.img || !state.layerVisibility.extraPhoto) return;

    const img = extraPhoto.img;
    const targetW = width * (extraPhoto.scale / 100);
    const aspect = img.naturalHeight / Math.max(1, img.naturalWidth);
    const drawW = targetW;
    const drawH = extraPhoto.shape === 'circle' ? targetW : targetW * aspect;

    targetCtx.save();
    targetCtx.globalAlpha = clamp((extraPhoto.opacity ?? 100) / 100, 0, 1);
    targetCtx.translate(width / 2 + extraPhoto.x, height / 2 + extraPhoto.y);
    if (extraPhoto.rotation) targetCtx.rotate((extraPhoto.rotation * Math.PI) / 180);

    if (extraPhoto.shadow) {
      targetCtx.save();
      targetCtx.shadowColor = 'rgba(0, 0, 0, 0.55)';
      targetCtx.shadowBlur = 24;
      targetCtx.shadowOffsetY = 8;
      targetCtx.fillStyle = '#000000';
      if (extraPhoto.shape === 'circle') {
        targetCtx.beginPath();
        targetCtx.arc(0, 0, drawW / 2, 0, Math.PI * 2);
        targetCtx.fill();
      } else if (extraPhoto.shape === 'rounded') {
        drawRoundedRectPath(targetCtx, -drawW / 2, -drawH / 2, drawW, drawH, 28);
        targetCtx.fill();
      } else {
        targetCtx.fillRect(-drawW / 2, -drawH / 2, drawW, drawH);
      }
      targetCtx.restore();
    }

    targetCtx.save();
    if (extraPhoto.shape === 'circle') {
      targetCtx.beginPath();
      targetCtx.arc(0, 0, drawW / 2, 0, Math.PI * 2);
      targetCtx.clip();
      const coverScale = Math.max(drawW / img.naturalWidth, drawW / img.naturalHeight);
      const cw = img.naturalWidth * coverScale;
      const ch = img.naturalHeight * coverScale;
      targetCtx.scale(extraPhoto.flipH ? -1 : 1, 1);
      targetCtx.drawImage(img, -cw / 2, -ch / 2, cw, ch);
    } else if (extraPhoto.shape === 'rounded') {
      drawRoundedRectPath(targetCtx, -drawW / 2, -drawH / 2, drawW, drawH, 28);
      targetCtx.clip();
      targetCtx.scale(extraPhoto.flipH ? -1 : 1, 1);
      targetCtx.drawImage(img, -drawW / 2, -drawH / 2, drawW, drawH);
    } else {
      targetCtx.scale(extraPhoto.flipH ? -1 : 1, 1);
      targetCtx.drawImage(img, -drawW / 2, -drawH / 2, drawW, drawH);
    }
    targetCtx.restore();

    if (extraPhoto.borderWidth > 0) {
      targetCtx.lineWidth = extraPhoto.borderWidth;
      targetCtx.strokeStyle = extraPhoto.borderColor || '#f97316';
      if (extraPhoto.shape === 'circle') {
        targetCtx.beginPath();
        targetCtx.arc(0, 0, drawW / 2, 0, Math.PI * 2);
        targetCtx.stroke();
      } else if (extraPhoto.shape === 'rounded') {
        drawRoundedRectPath(targetCtx, -drawW / 2, -drawH / 2, drawW, drawH, 28);
        targetCtx.stroke();
      } else {
        targetCtx.strokeRect(-drawW / 2, -drawH / 2, drawW, drawH);
      }
    }
    targetCtx.restore();
  }

  function drawFrameLayer(targetCtx, width, height, state, frame) {
    if (!frame || !frame.img || !state.layerVisibility.frame) return;
    const ft = state.frameTransform;
    const img = frame.img;
    const fw = img.naturalWidth;
    const fh = img.naturalHeight;
    const baseScale = Math.min(width / fw, height / fh);
    const scaleFactor = baseScale * (ft.scale / 100);
    const drawW = fw * scaleFactor;
    const drawH = fh * scaleFactor;

    let cropTop = clamp(ft.cropTop || 0, 0, 45);
    let cropBottom = clamp(ft.cropBottom || 0, 0, 45);
    if (cropTop + cropBottom > 90) cropBottom = 90 - cropTop;

    let cropLeft = clamp(ft.cropLeft || 0, 0, 45);
    let cropRight = clamp(ft.cropRight || 0, 0, 45);
    if (cropLeft + cropRight > 90) cropRight = 90 - cropLeft;

    const sx = fw * (cropLeft / 100);
    const sy = fh * (cropTop / 100);
    const sw = Math.max(1, fw * (1 - (cropLeft + cropRight) / 100));
    const sh = Math.max(1, fh * (1 - (cropTop + cropBottom) / 100));

    const dx = -drawW / 2 + drawW * (cropLeft / 100);
    const dy = -drawH / 2 + drawH * (cropTop / 100);
    const dw = drawW * (1 - (cropLeft + cropRight) / 100);
    const dh = drawH * (1 - (cropTop + cropBottom) / 100);

    targetCtx.save();
    targetCtx.globalAlpha = clamp((ft.opacity ?? 100) / 100, 0, 1);
    targetCtx.translate(width / 2 + ft.x, height / 2 + ft.y);
    if (ft.rotation) targetCtx.rotate((ft.rotation * Math.PI) / 180);
    targetCtx.scale(ft.flipH ? -1 : 1, ft.flipV ? -1 : 1);
    targetCtx.drawImage(img, sx, sy, sw, sh, dx, dy, dw, dh);
    targetCtx.restore();
  }

  function drawTextLayer(targetCtx, width, height, layer) {
    if (!layer || !layer.text || !layer.text.trim()) return;
    const lines = layer.text.split('\n');
    const weight = layer.bold ? '800' : '500';
    const fontSize = clamp(layer.fontSize || 48, 16, 160);
    const lineHeight = fontSize * 1.24;

    targetCtx.save();
    targetCtx.globalAlpha = clamp((layer.opacity ?? 100) / 100, 0, 1);
    targetCtx.translate(width / 2 + (layer.x || 0), height / 2 + (layer.y || 0));
    if (layer.rotation) {
      targetCtx.rotate((layer.rotation * Math.PI) / 180);
    }

    targetCtx.font = `${weight} ${fontSize}px ${layer.fontFamily || '"Noto Sans Devanagari", "Plus Jakarta Sans", sans-serif'}`;
    targetCtx.textBaseline = 'middle';
    targetCtx.textAlign = layer.align || 'center';

    let maxLineW = 0;
    for (const line of lines) {
      const m = targetCtx.measureText(line || ' ');
      if (m.width > maxLineW) maxLineW = m.width;
    }

    const totalH = lines.length * lineHeight;
    const padX = Math.round(fontSize * 0.55);
    const padY = Math.round(fontSize * 0.32);

    if (layer.hasBg) {
      const boxW = maxLineW + padX * 2;
      const boxH = totalH + padY * 2;
      let boxX = -boxW / 2;
      if (layer.align === 'left') boxX = -padX;
      else if (layer.align === 'right') boxX = -maxLineW - padX;
      const boxY = -boxH / 2;

      targetCtx.save();
      if (layer.shadow) {
        targetCtx.shadowColor = 'rgba(0, 0, 0, 0.42)';
        targetCtx.shadowBlur = 18;
        targetCtx.shadowOffsetY = 6;
      }
      targetCtx.fillStyle = layer.bgColor || '#f97316';
      drawRoundedRectPath(targetCtx, boxX, boxY, boxW, boxH, Math.min(24, boxH / 2));
      targetCtx.fill();
      targetCtx.restore();
    }

    targetCtx.fillStyle = layer.color || '#ffffff';
    if (layer.shadow && !layer.hasBg) {
      targetCtx.shadowColor = 'rgba(0, 0, 0, 0.75)';
      targetCtx.shadowBlur = 12;
      targetCtx.shadowOffsetY = 4;
    }

    const startY = -totalH / 2 + lineHeight / 2;
    lines.forEach((line, idx) => {
      const y = startY + idx * lineHeight;
      if (layer.strokeWidth > 0) {
        targetCtx.save();
        targetCtx.lineWidth = layer.strokeWidth * 2;
        targetCtx.lineJoin = 'round';
        targetCtx.strokeStyle = layer.strokeColor || '#0f172a';
        targetCtx.strokeText(line, 0, y);
        targetCtx.restore();
      }
      targetCtx.fillText(line, 0, y);
    });

    targetCtx.restore();
  }

  function renderToContext(targetCtx, width, height, includeLiveGuides = false) {
    const { state } = global.OSCA.store;
    const poster = global.OSCA.store.getActivePoster();
    const frame = global.OSCA.store.getActiveFrame();
    const extraPhoto = state.extraPhoto;
    const hasContent = Boolean(poster || extraPhoto || frame || state.textLayers.length || state.canvasBgPreset !== 'solid');

    targetCtx.clearRect(0, 0, width, height);
    targetCtx.imageSmoothingEnabled = true;
    targetCtx.imageSmoothingQuality = 'high';

    if (hasContent) {
      drawBackground(targetCtx, width, height, state);
    }

    drawPosterLayer(targetCtx, width, height, state, poster);

    if (state.extraPhotoAboveFrame) {
      drawFrameLayer(targetCtx, width, height, state, frame);
      drawExtraPhotoLayer(targetCtx, width, height, state);
    } else {
      drawExtraPhotoLayer(targetCtx, width, height, state);
      drawFrameLayer(targetCtx, width, height, state, frame);
    }

    if (state.layerVisibility.text) {
      for (const layer of state.textLayers) {
        drawTextLayer(targetCtx, width, height, layer);
      }
    }

    if (includeLiveGuides) {
      if (state.showGridGuides) {
        targetCtx.save();
        targetCtx.strokeStyle = 'rgba(248, 250, 252, 0.24)';
        targetCtx.lineWidth = 2;
        targetCtx.setLineDash([8, 8]);
        for (const frac of [1 / 3, 2 / 3]) {
          targetCtx.beginPath();
          targetCtx.moveTo(width * frac, 0);
          targetCtx.lineTo(width * frac, height);
          targetCtx.stroke();

          targetCtx.beginPath();
          targetCtx.moveTo(0, height * frac);
          targetCtx.lineTo(width, height * frac);
          targetCtx.stroke();
        }
        targetCtx.strokeStyle = 'rgba(249, 115, 22, 0.45)';
        targetCtx.strokeRect(44, 44, width - 88, height - 88);
        targetCtx.restore();
      }

      if (isPointerDragging && (snapGuideX || snapGuideY)) {
        targetCtx.save();
        targetCtx.strokeStyle = '#f97316';
        targetCtx.lineWidth = 3;
        targetCtx.setLineDash([10, 6]);
        if (snapGuideX) {
          targetCtx.beginPath();
          targetCtx.moveTo(width / 2, 0);
          targetCtx.lineTo(width / 2, height);
          targetCtx.stroke();
        }
        if (snapGuideY) {
          targetCtx.beginPath();
          targetCtx.moveTo(0, height / 2);
          targetCtx.lineTo(width, height / 2);
          targetCtx.stroke();
        }
        targetCtx.restore();
      }
    }
  }

  function render() {
    if (!canvas || !ctx) return;
    syncCanvasResolution();
    renderToContext(ctx, canvas.width, canvas.height, true);
  }

  function clientToCanvasPoint(clientX, clientY) {
    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / Math.max(1, rect.width);
    const scaleY = canvas.height / Math.max(1, rect.height);
    return {
      x: (clientX - rect.left) * scaleX,
      y: (clientY - rect.top) * scaleY
    };
  }

  function getActiveTarget() {
    const { state } = global.OSCA.store;
    if (state.dragMode === 'text' && global.OSCA.store.getActiveTextLayer()) return 'text';
    if (state.dragMode === 'extraPhoto' && state.extraPhoto) return 'extraPhoto';
    if (state.dragMode === 'photo') return 'poster';
    return 'frame';
  }

  function isTargetLocked(target) {
    const { state } = global.OSCA.store;
    if (target === 'poster') return state.posterTransform.locked;
    if (target === 'frame') return state.frameTransform.locked;
    return false;
  }

  function getTargetCoordsObject(target) {
    const { state } = global.OSCA.store;
    if (target === 'poster') return state.posterTransform;
    if (target === 'frame') return state.frameTransform;
    if (target === 'extraPhoto') return state.extraPhoto;
    if (target === 'text') return global.OSCA.store.getActiveTextLayer();
    return null;
  }

  function applyDeltaMove(target, dx, dy) {
    const { state } = global.OSCA.store;
    if (isTargetLocked(target)) {
      warnLocked(target);
      return false;
    }
    const obj = getTargetCoordsObject(target);
    if (!obj) return false;
    obj.x += dx;
    obj.y += dy;
    if (state.snapToCenter) {
      snapGuideX = Math.abs(obj.x) <= 6;
      snapGuideY = Math.abs(obj.y) <= 6;
    }
    return true;
  }

  function applyScaleMultiplier(target, factor) {
    const { state } = global.OSCA.store;
    if (isTargetLocked(target)) {
      warnLocked(target);
      return false;
    }
    if (target === 'poster') {
      state.posterTransform.scale = Math.round(clamp(state.posterTransform.scale * factor, 20, 300));
    } else if (target === 'frame') {
      state.frameTransform.scale = Math.round(clamp(state.frameTransform.scale * factor, 20, 250));
    } else if (target === 'extraPhoto' && state.extraPhoto) {
      state.extraPhoto.scale = Math.round(clamp(state.extraPhoto.scale * factor, 10, 150));
    } else if (target === 'text') {
      const txt = global.OSCA.store.getActiveTextLayer();
      if (txt) txt.fontSize = Math.round(clamp(txt.fontSize * factor, 16, 160));
    }
    return true;
  }

  function commitActiveGesture(target) {
    snapGuideX = false;
    snapGuideY = false;
    if (!didMutateDuringGesture) {
      render();
      return;
    }
    didMutateDuringGesture = false;
    if (target === 'poster') global.OSCA.store.commitPosterState();
    else if (target === 'frame') global.OSCA.store.commitFrameState();
    render();
    onTransformChange(target, true);
  }

  function bindCanvasInteractions() {
    if (!canvas) return;

    canvas.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      try {
        canvas.setPointerCapture(e.pointerId);
      } catch (_err) {
        // Safe ignore
      }
      isPointerDragging = true;
      const pt = clientToCanvasPoint(e.clientX, e.clientY);
      activePointers.set(e.pointerId, pt);

      if (activePointers.size === 1) {
        lastSinglePoint = pt;
        lastPinchDist = null;
        lastPinchMid = null;
      } else if (activePointers.size === 2) {
        const pts = Array.from(activePointers.values());
        lastPinchDist = Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y);
        lastPinchMid = { x: (pts[0].x + pts[1].x) / 2, y: (pts[0].y + pts[1].y) / 2 };
      }
    });

    canvas.addEventListener('pointermove', (e) => {
      if (!activePointers.has(e.pointerId)) return;
      const pt = clientToCanvasPoint(e.clientX, e.clientY);
      activePointers.set(e.pointerId, pt);
      const target = getActiveTarget();

      if (activePointers.size === 1 && lastSinglePoint) {
        const dx = pt.x - lastSinglePoint.x;
        const dy = pt.y - lastSinglePoint.y;
        lastSinglePoint = pt;
        if ((Math.abs(dx) > 0.01 || Math.abs(dy) > 0.01) && applyDeltaMove(target, dx, dy)) {
          didMutateDuringGesture = true;
          render();
          onTransformChange(target, false);
        }
      } else if (activePointers.size === 2) {
        const pts = Array.from(activePointers.values());
        const dist = Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y);
        const mid = { x: (pts[0].x + pts[1].x) / 2, y: (pts[0].y + pts[1].y) / 2 };
        let changed = false;
        if (lastPinchDist && lastPinchDist > 5 && dist > 5) {
          if (applyScaleMultiplier(target, dist / lastPinchDist)) changed = true;
        }
        if (lastPinchMid && applyDeltaMove(target, mid.x - lastPinchMid.x, mid.y - lastPinchMid.y)) {
          changed = true;
        }
        lastPinchDist = dist;
        lastPinchMid = mid;
        if (changed) {
          didMutateDuringGesture = true;
          render();
          onTransformChange(target, false);
        }
      }
    });

    const endPointer = (e) => {
      const target = getActiveTarget();
      activePointers.delete(e.pointerId);
      if (activePointers.size === 1) {
        lastSinglePoint = Array.from(activePointers.values())[0];
        lastPinchDist = null;
        lastPinchMid = null;
      } else if (activePointers.size === 0) {
        isPointerDragging = false;
        lastSinglePoint = null;
        lastPinchDist = null;
        lastPinchMid = null;
        commitActiveGesture(target);
      }
    };

    canvas.addEventListener('pointerup', endPointer);
    canvas.addEventListener('pointercancel', endPointer);

    canvas.addEventListener('wheel', (e) => {
      e.preventDefault();
      const target = getActiveTarget();
      const factor = e.deltaY < 0 ? 1.04 : 0.96;
      if (applyScaleMultiplier(target, factor)) {
        render();
        if (target === 'poster') global.OSCA.store.commitPosterState();
        else if (target === 'frame') global.OSCA.store.commitFrameState();
        onTransformChange(target, true);
      }
    }, { passive: false });
  }

  async function exportImageBlob(mimeType = 'image/png', scaleMultiplier = null) {
    const { aspectRatio, exportScale } = global.OSCA.store.state;
    const mult = scaleMultiplier || exportScale || 1;
    const dims = getDimensions(aspectRatio);
    const outW = dims.width * mult;
    const outH = dims.height * mult;

    const exportCanvas = document.createElement('canvas');
    exportCanvas.width = outW;
    exportCanvas.height = outH;
    const exportCtx = exportCanvas.getContext('2d');
    exportCtx.save();
    if (mult !== 1) exportCtx.scale(mult, mult);
    renderToContext(exportCtx, dims.width, dims.height, false);
    exportCtx.restore();

    return new Promise((resolve, reject) => {
      exportCanvas.toBlob((blob) => {
        if (blob) resolve(blob);
        else reject(new Error('Canvas export failed'));
      }, mimeType, mimeType === 'image/jpeg' ? 0.94 : 1.0);
    });
  }

  async function exportHDPngBlob() {
    return exportImageBlob('image/png');
  }

  async function exportDesignedFrameBlob() {
    const { state } = global.OSCA.store;
    const frame = global.OSCA.store.getActiveFrame();
    if (!frame || !frame.img) return null;

    const dims = getDimensions(state.aspectRatio);
    const exportCanvas = document.createElement('canvas');
    exportCanvas.width = dims.width;
    exportCanvas.height = dims.height;
    const exportCtx = exportCanvas.getContext('2d');
    exportCtx.clearRect(0, 0, dims.width, dims.height);
    exportCtx.imageSmoothingEnabled = true;
    exportCtx.imageSmoothingQuality = 'high';
    drawFrameLayer(exportCtx, dims.width, dims.height, state, frame);

    return new Promise((resolve, reject) => {
      exportCanvas.toBlob((blob) => {
        if (blob) resolve(blob);
        else reject(new Error('Frame PNG export failed'));
      }, 'image/png', 1.0);
    });
  }

  async function convertImageFileToPngBlob(file) {
    const url = URL.createObjectURL(file);
    try {
      const img = await global.OSCA.store.loadImageFromUrl(url);
      const offscreen = document.createElement('canvas');
      offscreen.width = img.naturalWidth;
      offscreen.height = img.naturalHeight;
      const octx = offscreen.getContext('2d');
      octx.drawImage(img, 0, 0);
      return await new Promise((resolve, reject) => {
        offscreen.toBlob((blob) => {
          if (blob) resolve(blob);
          else reject(new Error('Image conversion to PNG failed'));
        }, 'image/png', 1.0);
      });
    } finally {
      URL.revokeObjectURL(url);
    }
  }

  global.OSCA = global.OSCA || {};
  global.OSCA.canvasEngine = {
    RATIO_DIMENSIONS,
    BG_GRADIENTS,
    getDimensions,
    init,
    syncCanvasResolution,
    render,
    exportImageBlob,
    exportHDPngBlob,
    exportDesignedFrameBlob,
    convertImageFileToPngBlob
  };
})(window);
