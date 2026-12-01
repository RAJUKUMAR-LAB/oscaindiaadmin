/**
 * OSCA INDIA STUDIO — Zero-Scroll, Button-Driven Pro Studio Controller
 */
(function (global) {
  'use strict';

  const els = {};
  let activeStudioTab = 'library';
  let posterPage = 0;
  let framePage = 0;

  const FX_PRESETS = {
    normal: { brightness: 100, contrast: 100, saturation: 100, sepia: 0, blur: 0, vignette: 0 },
    vibrant: { brightness: 106, contrast: 114, saturation: 145, sepia: 0, blur: 0, vignette: 10 },
    warm: { brightness: 108, contrast: 106, saturation: 120, sepia: 35, blur: 0, vignette: 15 },
    crisp: { brightness: 102, contrast: 124, saturation: 112, sepia: 0, blur: 0, vignette: 0 },
    bw: { brightness: 104, contrast: 118, saturation: 0, sepia: 0, blur: 0, vignette: 20 },
    softbg: { brightness: 94, contrast: 96, saturation: 105, sepia: 0, blur: 4, vignette: 25 }
  };

  function cacheElements() {
    const ids = [
      'studioMain', 'driveStatusPill', 'driveStatusText', 'btnConnectDrive', 'btnClientId', 'btnSyncDrive', 'syncIcon',
      'btnPrevPoster', 'btnNextPoster', 'posterIndicator', 'btnToggleGrid', 'btnPreviewFullscreen',
      'canvasStageWrap', 'canvasViewport', 'studioCanvas', 'canvasEmptyState', 'btnEmptyUpload', 'btnLoadDemo',
      'hudActiveTarget', 'hudResolution',
      'dragModeSelect', 'btnAddPhoto', 'btnQuickAddText', 'btnExport2x', 'btnSaveDesignDrive', 'btnDownloadHd', 'btnDownloadJpg',
      'studioTabsBar', 'dateFestivalBadge', 'festivalPresetSelect', 'btnAutoHindi',
      'btnSaveContentDrive', 'captionTextarea', 'btnCopyHindi', 'btnDownloadTxt',
      'studioUserNameInput', 'monthSelect', 'dateSelect', 'driveFolderHint', 'posterCountBadge', 'btnUploadPosters', 'btnDeleteActivePoster',
      'posterThumbStrip', 'posterPagerBar', 'btnPosterPagePrev', 'posterPageLabel', 'btnPosterPageNext',
      'chkLockPoster', 'posterLockStatus', 'btnPosterFitContain', 'btnPosterFitCover',
      'btnPosterUndo', 'btnPosterRedo', 'btnPosterReset',
      'posterZoomSlider', 'posterZoomValue', 'posterRotateSlider', 'posterRotateValue',
      'posterOpacitySlider', 'posterOpacityValue', 'btnPosterFlipH', 'btnPosterFlipV',
      'frameCountBadge', 'btnUploadFrames', 'btnDeleteActiveFrame', 'btnNoneFrame',
      'chkLockFrame', 'frameLockStatus', 'frameThumbGrid',
      'framePagerBar', 'btnFramePagePrev', 'framePageLabel', 'btnFramePageNext',
      'btnSaveFrameDrive', 'btnFrameUndo', 'btnFrameRedo', 'btnFrameReset', 'btnFrameFitCanvas',
      'frameScaleSlider', 'frameScaleValue', 'frameRotateSlider', 'frameRotateValue',
      'frameOpacitySlider', 'frameOpacityValue', 'btnFrameFlipH', 'btnFrameFlipV',
      'frameCropTopSlider', 'frameCropTopValue', 'frameCropBottomSlider', 'frameCropBottomValue',
      'frameCropLeftSlider', 'frameCropLeftValue', 'frameCropRightSlider', 'frameCropRightValue',
      'btnResetFx', 'fxBrightnessSlider', 'fxBrightnessValue', 'fxContrastSlider', 'fxContrastValue',
      'fxSaturationSlider', 'fxSaturationValue', 'fxVignetteSlider', 'fxVignetteValue',
      'fxSepiaSlider', 'fxSepiaValue', 'fxBlurSlider', 'fxBlurValue',
      'canvasBgInput', 'extraPhotoEmptyHint', 'extraPhotoProBox', 'btnExtraFlipH',
      'btnCenterExtraPhoto', 'btnRemoveExtraPhoto', 'extraPhotoScale', 'extraPhotoScaleVal',
      'extraBorderSlider', 'extraBorderValue', 'extraRotateSlider', 'extraRotateValue',
      'extraBorderColor', 'chkExtraShadow',
      'btnAddTextLayer', 'btnDuplicateText', 'textLayersList', 'textEditorBox', 'textContentInput',
      'textFontSelect', 'textSizeSlider', 'textSizeValue', 'textStrokeSlider', 'textStrokeValue',
      'textColorInput', 'chkTextHasBg', 'textBgColorInput', 'textStrokeColorInput',
      'chkTextBold', 'chkTextShadow', 'btnTextCenter', 'btnDeleteTextLayer',
      'btnResetAllCanvas', 'layerTextCount', 'btnVisText', 'btnVisFrame', 'btnExtraZOrder',
      'btnVisExtra', 'btnVisPoster',
      'inputPosterFiles', 'inputFrameFiles', 'inputExtraPhotoFile',
      'clientIdModal', 'btnCloseClientIdModal', 'modalUserNameInput', 'clientIdInput', 'currentOriginCode',
      'btnCopyOrigin', 'btnClearClientId', 'btnSaveClientId', 'toastContainer'
    ];
    ids.forEach((id) => {
      els[id] = document.getElementById(id);
    });
  }

  function showToast(message, type = 'info') {
    const toast = document.createElement('div');
    toast.className = `toast toast-${type}`;
    toast.textContent = message;
    els.toastContainer.appendChild(toast);
    setTimeout(() => {
      toast.style.opacity = '0';
      toast.style.transform = 'translateY(8px)';
      toast.style.transition = 'opacity 180ms ease, transform 180ms ease';
      setTimeout(() => toast.remove(), 200);
    }, 2800);
  }

  function getThumbsPerPage() {
    return window.innerWidth >= 960 ? 8 : 4;
  }

  function applyStudioTab(tabName) {
    activeStudioTab = tabName;
    document.querySelectorAll('.studio-tab[data-tab]').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.tab === tabName);
    });
    document.querySelectorAll('.studio-panel[data-panel]').forEach((panel) => {
      panel.setAttribute('data-panel-hidden', panel.dataset.panel === tabName ? 'false' : 'true');
    });
  }

  function applySubmode(group, mode) {
    document.querySelectorAll(`.submode-btn[data-subgroup="${group}"]`).forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.submode === mode);
    });
    document.querySelectorAll(`.submode-pane[data-subpane-group="${group}"]`).forEach((pane) => {
      pane.classList.toggle('hidden', pane.dataset.subpane !== mode);
    });
  }

  function updateRangeSliderFill(slider) {
    if (!slider) return;
    const min = Number(slider.min || 0);
    const max = Number(slider.max || 100);
    const val = Number(slider.value || 0);
    const pct = Math.max(0, Math.min(100, ((val - min) / Math.max(1, max - min)) * 100));
    slider.style.background = `linear-gradient(to right, #f97316 ${pct}%, #0b1220 ${pct}%)`;
  }

  function updateAllSliderFills() {
    document.querySelectorAll('input.range-slider').forEach(updateRangeSliderFill);
  }

  function syncUserFolderUI() {
    const { state } = global.OSCA.store;
    const effective = global.OSCA.driveSync.getEffectiveUserName();
    const safeUser = global.OSCA.driveSync.sanitizeFolderName(effective);
    const monthName = global.OSCA.calendar.getMonthName(state.selectedMonth, 'en');
    const dateFolder = `${state.selectedDay}_${monthName}`;

    if (els.studioUserNameInput && els.studioUserNameInput.value !== state.userName) {
      els.studioUserNameInput.value = state.userName || (state.drive.googleUser ? state.drive.googleUser.displayName : '');
    }
    if (els.driveFolderHint) {
      els.driveFolderHint.textContent = `Drive Folder: OSCA_INDIA_STUDIO / ${safeUser} / ${dateFolder}`;
    }
  }

  function populateDateSelectors() {
    const { MONTHS_EN } = global.OSCA.calendar;
    const { state } = global.OSCA.store;

    els.monthSelect.innerHTML = MONTHS_EN.map((name, idx) => (
      `<option value="${idx + 1}">${name}</option>`
    )).join('');
    els.monthSelect.value = String(state.selectedMonth);

    let daysHtml = '';
    for (let d = 1; d <= 31; d += 1) {
      daysHtml += `<option value="${d}">${d}</option>`;
    }
    els.dateSelect.innerHTML = daysHtml;
    els.dateSelect.value = String(state.selectedDay);
    syncUserFolderUI();
  }

  function populateFestivalPresets() {
    const presets = global.OSCA.calendar.getPresets();
    const options = ['<option value="">Festival Preset...</option>']
      .concat(presets.map((p) => `<option value="${p.id}">${p.label}</option>`));
    els.festivalPresetSelect.innerHTML = options.join('');
  }

  function updateDriveStatusUI(connected) {
    els.driveStatusPill.classList.toggle('status-connected', connected);
    els.driveStatusPill.classList.toggle('status-disconnected', !connected);
    els.driveStatusText.textContent = connected ? '5TB Drive Connected' : 'Drive Disconnected';

    const connectSpan = els.btnConnectDrive.querySelector('span');
    if (connectSpan) {
      connectSpan.innerHTML = connected
        ? 'Disconnect<span class="btn-mobile-hide"> Drive</span>'
        : 'Connect <span class="btn-mobile-hide">Google </span>Drive';
    }
  }

  function syncAspectRatioUI() {
    const { aspectRatio, exportScale } = global.OSCA.store.state;
    const dims = global.OSCA.canvasEngine.getDimensions(aspectRatio);

    els.canvasViewport.classList.remove('ratio-4-5', 'ratio-1-1', 'ratio-9-16');
    els.canvasViewport.classList.add(dims.cssClass);
    const mult = exportScale || 1;
    els.hudResolution.textContent = `${dims.width * mult}×${dims.height * mult}${mult === 2 ? ' • 2x' : ''}`;

    document.querySelectorAll('.ratio-btn[data-ratio]').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.ratio === aspectRatio);
    });

    global.OSCA.canvasEngine.render();
  }

  function syncDragModeDropdown() {
    const { state } = global.OSCA.store;
    const select = els.dragModeSelect;
    const hasExtra = Boolean(state.extraPhoto);
    const hasText = state.textLayers.length > 0;

    let extraOption = select.querySelector('option[value="extraPhoto"]');
    if (hasExtra && !extraOption) {
      extraOption = document.createElement('option');
      extraOption.value = 'extraPhoto';
      extraOption.textContent = 'Drag: Extra Photo';
      select.appendChild(extraOption);
    } else if (!hasExtra && extraOption) {
      extraOption.remove();
    }

    let textOption = select.querySelector('option[value="text"]');
    if (hasText && !textOption) {
      textOption = document.createElement('option');
      textOption.value = 'text';
      textOption.textContent = 'Drag: Text Layer';
      select.appendChild(textOption);
    } else if (!hasText && textOption) {
      textOption.remove();
    }

    if (state.dragMode === 'extraPhoto' && !hasExtra) {
      state.dragMode = state.frameTransform.locked ? 'photo' : 'frame';
    }
    if (state.dragMode === 'text' && !hasText) {
      state.dragMode = state.frameTransform.locked ? 'photo' : 'frame';
    }

    select.value = state.dragMode;

    const hudLabels = {
      frame: 'Drag: Frame',
      photo: 'Drag: Photo',
      extraPhoto: 'Drag: Extra',
      text: 'Drag: Text'
    };
    els.hudActiveTarget.textContent = hudLabels[state.dragMode] || 'Drag: Frame';

    els.extraPhotoEmptyHint.classList.toggle('hidden', hasExtra);
    els.extraPhotoProBox.classList.toggle('hidden', !hasExtra);

    if (state.extraPhoto) {
      const ep = state.extraPhoto;
      els.extraPhotoScale.value = String(ep.scale);
      els.extraPhotoScaleVal.textContent = `${ep.scale}%`;
      els.extraBorderSlider.value = String(ep.borderWidth);
      els.extraBorderValue.textContent = `${ep.borderWidth}px`;
      els.extraRotateSlider.value = String(ep.rotation);
      els.extraRotateValue.textContent = `${ep.rotation}°`;
      els.extraBorderColor.value = ep.borderColor;
      els.chkExtraShadow.checked = ep.shadow;
      els.btnExtraFlipH.classList.toggle('active', ep.flipH);

      document.querySelectorAll('.shape-btn[data-extra-shape]').forEach((btn) => {
        btn.classList.toggle('active', btn.dataset.extraShape === ep.shape);
      });
    }
    updateAllSliderFills();
  }

  function updateLayersPanelUI() {
    const { state } = global.OSCA.store;
    const lv = state.layerVisibility;
    els.layerTextCount.textContent = String(state.textLayers.length);

    const setVis = (btn, visible) => {
      btn.classList.toggle('active', visible);
      btn.textContent = visible ? 'Shown' : 'Hidden';
    };
    setVis(els.btnVisText, lv.text);
    setVis(els.btnVisFrame, lv.frame);
    setVis(els.btnVisExtra, lv.extraPhoto);
    setVis(els.btnVisPoster, lv.poster);

    els.btnExtraZOrder.textContent = state.extraPhotoAboveFrame ? 'Above Frame' : 'Below Frame';
    els.btnExtraZOrder.classList.toggle('active', state.extraPhotoAboveFrame);
  }

  function updateTransformControlsUI() {
    const { state } = global.OSCA.store;

    // Poster Controls
    const pt = state.posterTransform;
    els.chkLockPoster.checked = pt.locked;
    els.posterLockStatus.textContent = pt.locked ? 'Locked' : 'Unlocked';
    els.posterLockStatus.className = `lock-badge ${pt.locked ? 'locked' : 'unlocked'}`;
    els.btnPosterFitContain.classList.toggle('active', pt.fitMode !== 'cover');
    els.btnPosterFitCover.classList.toggle('active', pt.fitMode === 'cover');
    els.posterZoomSlider.value = String(Math.round(pt.scale));
    els.posterZoomValue.textContent = `${Math.round(pt.scale)}%`;
    els.posterRotateSlider.value = String(Math.round(pt.rotation));
    els.posterRotateValue.textContent = `${Math.round(pt.rotation)}°`;
    els.posterOpacitySlider.value = String(Math.round(pt.opacity));
    els.posterOpacityValue.textContent = `${Math.round(pt.opacity)}%`;
    els.btnPosterFlipH.classList.toggle('active', pt.flipH);
    els.btnPosterFlipV.classList.toggle('active', pt.flipV);
    els.btnPosterUndo.disabled = state.posterHistory.index <= 0;
    els.btnPosterRedo.disabled = state.posterHistory.index >= state.posterHistory.stack.length - 1;

    // Pro FX sliders
    els.fxBrightnessSlider.value = String(pt.brightness);
    els.fxBrightnessValue.textContent = `${pt.brightness}%`;
    els.fxContrastSlider.value = String(pt.contrast);
    els.fxContrastValue.textContent = `${pt.contrast}%`;
    els.fxSaturationSlider.value = String(pt.saturation);
    els.fxSaturationValue.textContent = `${pt.saturation}%`;
    els.fxVignetteSlider.value = String(pt.vignette || 0);
    els.fxVignetteValue.textContent = `${pt.vignette || 0}%`;
    els.fxSepiaSlider.value = String(pt.sepia || 0);
    els.fxSepiaValue.textContent = `${pt.sepia || 0}%`;
    els.fxBlurSlider.value = String(pt.blur);
    els.fxBlurValue.textContent = `${pt.blur}px`;
    document.querySelectorAll('.preset-chip[data-fx-preset]').forEach((chip) => {
      chip.classList.toggle('active', chip.dataset.fxPreset === pt.preset);
    });

    // BG Studio swatches
    document.querySelectorAll('.bg-swatch-btn[data-bg-preset]').forEach((btn) => {
      btn.classList.toggle('active', state.canvasBgPreset === btn.dataset.bgPreset);
    });
    document.querySelectorAll('.bg-swatch-btn[data-bg-solid]').forEach((btn) => {
      btn.classList.toggle(
        'active',
        state.canvasBgPreset === 'solid' && state.canvasBgColor.toLowerCase() === btn.dataset.bgSolid.toLowerCase()
      );
    });

    // Frame Controls
    const ft = state.frameTransform;
    els.chkLockFrame.checked = ft.locked;
    els.frameLockStatus.textContent = ft.locked ? 'Locked' : 'Unlocked';
    els.frameLockStatus.className = `lock-badge ${ft.locked ? 'locked' : 'unlocked'}`;
    els.frameScaleSlider.value = String(Math.round(ft.scale));
    els.frameScaleValue.textContent = `${Math.round(ft.scale)}%`;
    els.frameRotateSlider.value = String(Math.round(ft.rotation));
    els.frameRotateValue.textContent = `${Math.round(ft.rotation)}°`;
    els.frameOpacitySlider.value = String(Math.round(ft.opacity));
    els.frameOpacityValue.textContent = `${Math.round(ft.opacity)}%`;
    els.btnFrameFlipH.classList.toggle('active', ft.flipH);
    els.btnFrameFlipV.classList.toggle('active', ft.flipV);

    els.frameCropTopSlider.value = String(Math.round(ft.cropTop));
    els.frameCropTopValue.textContent = `${Math.round(ft.cropTop)}%`;
    els.frameCropBottomSlider.value = String(Math.round(ft.cropBottom));
    els.frameCropBottomValue.textContent = `${Math.round(ft.cropBottom)}%`;
    els.frameCropLeftSlider.value = String(Math.round(ft.cropLeft));
    els.frameCropLeftValue.textContent = `${Math.round(ft.cropLeft)}%`;
    els.frameCropRightSlider.value = String(Math.round(ft.cropRight));
    els.frameCropRightValue.textContent = `${Math.round(ft.cropRight)}%`;
    els.btnFrameUndo.disabled = state.frameHistory.index <= 0;
    els.btnFrameRedo.disabled = state.frameHistory.index >= state.frameHistory.stack.length - 1;

    // Canvas Aids
    els.btnToggleGrid.classList.toggle('active', state.showGridGuides);
    els.btnPreviewFullscreen.classList.toggle('active', state.previewFullscreen);
    els.btnPreviewFullscreen.textContent = state.previewFullscreen ? 'Edit' : 'Full';
    els.studioMain.classList.toggle('preview-fullscreen', state.previewFullscreen);
    els.btnExport2x.classList.toggle('active', state.exportScale === 2);
    els.canvasBgInput.value = state.canvasBgColor;

    updateLayersPanelUI();
    updateAllSliderFills();
  }

  function renderTextLayersUI() {
    const { state } = global.OSCA.store;
    const active = global.OSCA.store.getActiveTextLayer();

    if (!state.textLayers.length) {
      els.textLayersList.innerHTML = '<span class="sub-label">Tap "+ Add Text" or a preset pill to add Hindi/English text on poster.</span>';
      els.textEditorBox.classList.add('hidden');
      els.btnDuplicateText.classList.add('hidden');
    } else {
      els.btnDuplicateText.classList.remove('hidden');
      els.textLayersList.innerHTML = state.textLayers.map((t, idx) => `
        <button type="button" class="text-pill ${t.id === state.activeTextId ? 'active' : ''}" data-select-text-id="${t.id}">
          #${idx + 1} ${(t.text || 'Text').replace(/\n/g, ' ')}
        </button>
      `).join('');

      if (active) {
        els.textEditorBox.classList.remove('hidden');
        els.textContentInput.value = active.text;
        els.textFontSelect.value = active.fontFamily || '"Noto Sans Devanagari", "Plus Jakarta Sans", sans-serif';
        els.textSizeSlider.value = String(active.fontSize);
        els.textSizeValue.textContent = `${active.fontSize}px`;
        els.textStrokeSlider.value = String(active.strokeWidth || 0);
        els.textStrokeValue.textContent = `${active.strokeWidth || 0}px`;
        els.textColorInput.value = active.color;
        els.textBgColorInput.value = active.bgColor;
        els.textStrokeColorInput.value = active.strokeColor || '#0f172a';
        els.chkTextHasBg.checked = active.hasBg;
        els.chkTextBold.checked = active.bold;
        els.chkTextShadow.checked = active.shadow;
        document.querySelectorAll('.text-align-btn[data-text-align]').forEach((b) => {
          b.classList.toggle('active', b.dataset.textAlign === active.align);
        });
      }
    }

    syncDragModeDropdown();
    updateLayersPanelUI();
    updateEmptyOverlayVisibility();
    global.OSCA.canvasEngine.render();
  }

  function renderPosterLibraryUI() {
    const { state } = global.OSCA.store;
    const posters = global.OSCA.store.getPostersForSelectedDate();
    const shortMonth = global.OSCA.calendar.getMonthName(state.selectedMonth, 'short');
    const total = posters.length;

    if (total > 0 && state.activePosterIndex >= total) {
      state.activePosterIndex = total - 1;
    }

    const currentNum = total > 0 ? state.activePosterIndex + 1 : 0;
    els.posterIndicator.textContent = `${state.selectedDay} ${shortMonth} • Poster #${currentNum} of ${total}`;
    els.posterCountBadge.textContent = `${total} ${total === 1 ? 'Poster' : 'Posters'}`;
    els.btnDeleteActivePoster.disabled = total === 0;
    els.btnPrevPoster.disabled = total <= 1;
    els.btnNextPoster.disabled = total <= 1;

    const perPage = getThumbsPerPage();
    const totalPages = Math.max(1, Math.ceil(total / perPage));
    if (posterPage >= totalPages) posterPage = totalPages - 1;

    if (total === 0) {
      els.posterThumbStrip.innerHTML = '<div class="strip-empty">No posters uploaded for this date yet.</div>';
      els.posterPagerBar.classList.add('hidden');
    } else {
      const start = posterPage * perPage;
      const slice = posters.slice(start, start + perPage);
      els.posterThumbStrip.innerHTML = slice.map((p, offset) => {
        const idx = start + offset;
        return `
          <div class="thumb-item ${idx === state.activePosterIndex ? 'active' : ''}" role="listitem" data-poster-index="${idx}" title="${p.name}">
            <img src="${p.url}" alt="Poster #${idx + 1}" loading="lazy" />
            <span class="thumb-number">#${idx + 1}</span>
            <button type="button" class="thumb-del-btn" data-delete-poster-id="${p.id}" aria-label="Delete poster #${idx + 1}">&times;</button>
          </div>
        `;
      }).join('');

      els.posterPagerBar.classList.toggle('hidden', totalPages <= 1);
      els.posterPageLabel.textContent = `Page ${posterPage + 1}/${totalPages}`;
      els.btnPosterPagePrev.disabled = posterPage <= 0;
      els.btnPosterPageNext.disabled = posterPage >= totalPages - 1;
    }

    updateEmptyOverlayVisibility();
    global.OSCA.canvasEngine.render();
  }

  function renderFramesGalleryUI() {
    const { state } = global.OSCA.store;
    const frames = state.frames;
    const total = frames.length;

    els.frameCountBadge.textContent = `${total} ${total === 1 ? 'Frame' : 'Frames'}`;
    els.btnDeleteActiveFrame.disabled = !state.activeFrameId;

    const perPage = getThumbsPerPage();
    const totalPages = Math.max(1, Math.ceil(total / perPage));
    if (framePage >= totalPages) framePage = totalPages - 1;

    if (total === 0) {
      els.frameThumbGrid.innerHTML = '<div class="strip-empty">No transparent PNG frames uploaded yet.</div>';
      els.framePagerBar.classList.add('hidden');
    } else {
      const start = framePage * perPage;
      const slice = frames.slice(start, start + perPage);
      els.frameThumbGrid.innerHTML = slice.map((f, offset) => {
        const idx = start + offset;
        return `
          <div class="frame-thumb ${f.id === state.activeFrameId ? 'active' : ''}" role="listitem" data-frame-id="${f.id}" title="${f.name}">
            <img src="${f.url}" alt="Frame #${idx + 1}" loading="lazy" />
            <span class="thumb-number">#${idx + 1}</span>
            <button type="button" class="thumb-del-btn" data-delete-frame-id="${f.id}" aria-label="Delete frame #${idx + 1}">&times;</button>
          </div>
        `;
      }).join('');

      els.framePagerBar.classList.toggle('hidden', totalPages <= 1);
      els.framePageLabel.textContent = `Page ${framePage + 1}/${totalPages}`;
      els.btnFramePagePrev.disabled = framePage <= 0;
      els.btnFramePageNext.disabled = framePage >= totalPages - 1;
    }

    updateEmptyOverlayVisibility();
    global.OSCA.canvasEngine.render();
  }

  function updateEmptyOverlayVisibility() {
    const poster = global.OSCA.store.getActivePoster();
    const frame = global.OSCA.store.getActiveFrame();
    const extra = global.OSCA.store.state.extraPhoto;
    const hasText = global.OSCA.store.state.textLayers.length > 0;
    const isEmpty = !poster && !frame && !extra && !hasText;
    els.canvasEmptyState.classList.toggle('hidden', !isEmpty);
  }

  function loadCaptionForSelectedDate(forceAuto = false) {
    const { state } = global.OSCA.store;
    const dateKey = global.OSCA.store.getSelectedDateKey();
    const autoData = global.OSCA.calendar.getContentForDate(state.selectedMonth, state.selectedDay);

    els.dateFestivalBadge.textContent = autoData.badgeTitle;

    const saved = state.captionsByDate.get(dateKey);
    if (!forceAuto && saved && saved.text) {
      els.captionTextarea.value = saved.text;
    } else {
      els.captionTextarea.value = autoData.text;
      global.OSCA.store.saveCaption(dateKey, autoData.text);
    }
  }

  async function handlePosterUpload(files) {
    if (!files || !files.length) return;
    const { state } = global.OSCA.store;
    const month = state.selectedMonth;
    const day = state.selectedDay;
    let uploadedCount = 0;
    let driveSavedCount = 0;

    for (const file of Array.from(files)) {
      if (!file.type.startsWith('image/')) continue;
      const monthName = global.OSCA.calendar.getMonthName(month, 'en');
      const stdName = `POSTER_${day}_${monthName}_${Date.now()}.png`;
      const posterItem = await global.OSCA.store.addPosterBlob({
        month,
        day,
        name: stdName,
        blob: file
      });
      uploadedCount += 1;

      if (global.OSCA.driveSync.ensureValidToken()) {
        try {
          await global.OSCA.driveSync.uploadPoster(posterItem);
          driveSavedCount += 1;
        } catch (err) {
          showToast(`Drive upload failed: ${err.message}`, 'error');
        }
      }
    }

    if (uploadedCount > 0) {
      const list = global.OSCA.store.getPostersForSelectedDate();
      state.activePosterIndex = Math.max(0, list.length - 1);
      posterPage = Math.floor(state.activePosterIndex / getThumbsPerPage());
      renderPosterLibraryUI();

      if (driveSavedCount > 0) {
        const text = els.captionTextarea.value.trim();
        if (text) {
          await global.OSCA.driveSync.uploadHindiText(month, day, text).catch(() => {});
        }
        showToast('Poster & Auto Hindi saved to 5TB Drive!', 'success');
      } else {
        showToast(`${uploadedCount} poster(s) added to ${day} ${global.OSCA.calendar.getMonthName(month, 'short')}.`, 'success');
      }
    }
  }

  async function handleFrameUpload(files) {
    if (!files || !files.length) return;
    const { state } = global.OSCA.store;
    let uploadedCount = 0;
    let driveSavedCount = 0;

    for (const file of Array.from(files)) {
      if (!file.type.startsWith('image/')) continue;
      const ratioTag = state.aspectRatio.replace(':', 'x');
      const stdName = `FRAME_OSCA_POSTER_${ratioTag}_${Date.now()}.png`;
      const frameItem = await global.OSCA.store.addFrameBlob({
        name: stdName,
        ratio: ratioTag,
        blob: file
      });
      uploadedCount += 1;

      if (global.OSCA.driveSync.ensureValidToken()) {
        try {
          await global.OSCA.driveSync.uploadFrame(frameItem, state.aspectRatio);
          driveSavedCount += 1;
        } catch (err) {
          showToast(`Frame Drive upload failed: ${err.message}`, 'error');
        }
      }
    }

    if (uploadedCount > 0) {
      framePage = Math.floor(Math.max(0, state.frames.length - 1) / getThumbsPerPage());
      renderFramesGalleryUI();
      if (driveSavedCount > 0) {
        showToast('Frame saved to 5TB Drive!', 'success');
      } else {
        showToast(`${uploadedCount} PNG frame(s) added.`, 'success');
      }
    }
  }

  async function handleDeletePosterById(posterId) {
    const dateKey = global.OSCA.store.getSelectedDateKey();
    const removed = await global.OSCA.store.removePoster(dateKey, posterId);
    if (!removed) return;
    if (removed.driveFileId && global.OSCA.driveSync.ensureValidToken()) {
      global.OSCA.driveSync.deleteFile(removed.driveFileId).catch(() => {});
    }
    renderPosterLibraryUI();
    showToast('Poster removed.', 'info');
  }

  async function handleDeleteFrameById(frameId) {
    const removed = await global.OSCA.store.removeFrame(frameId);
    if (!removed) return;
    if (removed.driveFileId && global.OSCA.driveSync.ensureValidToken()) {
      global.OSCA.driveSync.deleteFile(removed.driveFileId).catch(() => {});
    }
    renderFramesGalleryUI();
    showToast('Frame removed.', 'info');
  }

  function nudgeLayer(target, dir, step = 16) {
    const { state } = global.OSCA.store;

    if (target === 'poster') {
      if (state.posterTransform.locked) {
        showToast('Main Poster is Locked! Unlock to slide.', 'warn');
        return;
      }
      if (dir === 'up') state.posterTransform.y -= step;
      else if (dir === 'down') state.posterTransform.y += step;
      else if (dir === 'left') state.posterTransform.x -= step;
      else if (dir === 'right') state.posterTransform.x += step;
      else if (dir === 'center') {
        state.posterTransform.x = 0;
        state.posterTransform.y = 0;
      }
      global.OSCA.store.commitPosterState();
    } else if (target === 'frame') {
      if (state.frameTransform.locked) {
        showToast('Frame is Locked! Unlock to slide.', 'warn');
        return;
      }
      if (dir === 'up') state.frameTransform.y -= step;
      else if (dir === 'down') state.frameTransform.y += step;
      else if (dir === 'left') state.frameTransform.x -= step;
      else if (dir === 'right') state.frameTransform.x += step;
      else if (dir === 'center') {
        state.frameTransform.x = 0;
        state.frameTransform.y = 0;
      }
      global.OSCA.store.commitFrameState();
    } else if (target === 'extraPhoto' && state.extraPhoto) {
      if (dir === 'up') state.extraPhoto.y -= step;
      else if (dir === 'down') state.extraPhoto.y += step;
      else if (dir === 'left') state.extraPhoto.x -= step;
      else if (dir === 'right') state.extraPhoto.x += step;
    } else if (target === 'text') {
      const txt = global.OSCA.store.getActiveTextLayer();
      if (txt) {
        if (dir === 'up') txt.y -= step;
        else if (dir === 'down') txt.y += step;
        else if (dir === 'left') txt.x -= step;
        else if (dir === 'right') txt.x += step;
      }
    }

    updateTransformControlsUI();
    global.OSCA.canvasEngine.render();
  }

  function setupHoldButtons() {
    let repeatTimer = null;
    let repeatInterval = null;

    const clearHold = () => {
      clearTimeout(repeatTimer);
      clearInterval(repeatInterval);
    };

    document.querySelectorAll('.dpad-btn[data-target][data-dir]').forEach((btn) => {
      const target = btn.dataset.target;
      const dir = btn.dataset.dir;

      btn.addEventListener('pointerdown', (e) => {
        e.preventDefault();
        nudgeLayer(target, dir);
        if (dir === 'center') return;
        clearHold();
        repeatTimer = setTimeout(() => {
          repeatInterval = setInterval(() => nudgeLayer(target, dir), 75);
        }, 280);
      });

      btn.addEventListener('pointerup', clearHold);
      btn.addEventListener('pointerleave', clearHold);
      btn.addEventListener('pointercancel', clearHold);
    });

    // Reusable [-]/[+] Button Stepper Handler
    document.querySelectorAll('.step-btn[data-step-slider][data-step-delta]').forEach((btn) => {
      const sliderId = btn.dataset.stepSlider;
      const delta = Number(btn.dataset.stepDelta);

      const applyStep = () => {
        const slider = document.getElementById(sliderId);
        if (!slider) return;
        const min = Number(slider.min || 0);
        const max = Number(slider.max || 100);
        const nextVal = Math.max(min, Math.min(max, Number(slider.value) + delta));
        slider.value = String(nextVal);
        slider.dispatchEvent(new Event('input', { bubbles: true }));
        updateRangeSliderFill(slider);
      };

      btn.addEventListener('pointerdown', (e) => {
        e.preventDefault();
        applyStep();
        clearHold();
        repeatTimer = setTimeout(() => {
          repeatInterval = setInterval(applyStep, 85);
        }, 300);
      });

      const endStep = () => {
        clearHold();
        const slider = document.getElementById(sliderId);
        if (slider) slider.dispatchEvent(new Event('change', { bubbles: true }));
      };

      btn.addEventListener('pointerup', endStep);
      btn.addEventListener('pointerleave', clearHold);
      btn.addEventListener('pointercancel', clearHold);
    });
  }

  function openClientIdModal() {
    els.modalUserNameInput.value = global.OSCA.store.state.userName || global.OSCA.driveSync.getEffectiveUserName();
    els.clientIdInput.value = global.OSCA.driveSync.getClientId();
    els.currentOriginCode.textContent = window.location.origin || 'http://localhost:3000';
    els.clientIdModal.classList.remove('hidden');
  }

  function closeClientIdModal() {
    els.clientIdModal.classList.add('hidden');
  }

  async function runSyncDrive(showEmptyNotice = true) {
    if (!global.OSCA.driveSync.ensureValidToken()) {
      showToast('Connect Google Drive first to sync.', 'warn');
      return;
    }

    els.syncIcon.classList.add('spinning');
    els.btnSyncDrive.disabled = true;

    try {
      const res = await global.OSCA.driveSync.syncFromDrive();
      renderPosterLibraryUI();
      renderFramesGalleryUI();
      loadCaptionForSelectedDate(false);

      const added = res.importedPosters + res.importedFrames + res.importedTexts;
      if (added > 0 || showEmptyNotice) {
        showToast(
          `Synced 5TB Drive: ${res.importedPosters} posters, ${res.importedFrames} frames, ${res.importedTexts} texts.`,
          'success'
        );
      }
    } catch (err) {
      showToast(`Sync failed: ${err.message}`, 'error');
    } finally {
      els.syncIcon.classList.remove('spinning');
      els.btnSyncDrive.disabled = false;
    }
  }

  async function loadDemoPack() {
    const { state } = global.OSCA.store;
    const [posterBlob, frameBlob] = await Promise.all([
      global.OSCA.demoAssets.createDemoPosterBlob(state.selectedMonth, state.selectedDay),
      global.OSCA.demoAssets.createDemoFrameBlob()
    ]);

    const monthName = global.OSCA.calendar.getMonthName(state.selectedMonth, 'en');
    await global.OSCA.store.addPosterBlob({
      month: state.selectedMonth,
      day: state.selectedDay,
      name: `POSTER_${state.selectedDay}_${monthName}_${Date.now()}.png`,
      blob: posterBlob
    });
    state.activePosterIndex = global.OSCA.store.getPostersForSelectedDate().length - 1;

    await global.OSCA.store.addFrameBlob({
      name: `FRAME_OSCA_POSTER_4x5_${Date.now()}.png`,
      ratio: '4x5',
      blob: frameBlob
    });

    renderPosterLibraryUI();
    renderFramesGalleryUI();
    showToast('Demo Poster & Readymade Frame loaded!', 'success');
  }

  function downloadBlob(blob, filename) {
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1500);
  }

  async function saveComposedDesignToDrive(blob, ext = 'png') {
    if (!global.OSCA.driveSync.ensureValidToken()) return null;
    const { selectedDay, selectedMonth, aspectRatio } = global.OSCA.store.state;
    const userName = global.OSCA.driveSync.getEffectiveUserName();
    return global.OSCA.driveSync.uploadDesignedPoster(blob, {
      userName,
      month: selectedMonth,
      day: selectedDay,
      ratio: aspectRatio,
      ext
    });
  }

  async function handleSaveDesignToDrive() {
    const poster = global.OSCA.store.getActivePoster();
    const frame = global.OSCA.store.getActiveFrame();
    const extra = global.OSCA.store.state.extraPhoto;
    const hasText = global.OSCA.store.state.textLayers.length > 0;
    if (!poster && !frame && !extra && !hasText) {
      return showToast('Design a poster or frame first!', 'warn');
    }
    if (!global.OSCA.driveSync.ensureValidToken()) {
      openClientIdModal();
      return showToast('Connect Google Drive to upload design.', 'warn');
    }
    try {
      els.btnSaveDesignDrive.disabled = true;
      const blob = await global.OSCA.canvasEngine.exportImageBlob('image/png');
      const res = await saveComposedDesignToDrive(blob, 'png');
      const text = els.captionTextarea.value.trim();
      if (text) {
        const { selectedMonth, selectedDay } = global.OSCA.store.state;
        await global.OSCA.driveSync.uploadHindiText(selectedMonth, selectedDay, text).catch(() => {});
      }
      showToast(`Design saved to Drive: ${res.path}!`, 'success');
    } catch (err) {
      showToast(`Drive upload failed: ${err.message}`, 'error');
    } finally {
      els.btnSaveDesignDrive.disabled = false;
    }
  }

  async function handleSaveFrameToDrive() {
    const frame = global.OSCA.store.getActiveFrame();
    if (!frame) return showToast('Select or upload a PNG frame first!', 'warn');
    if (!global.OSCA.driveSync.ensureValidToken()) {
      openClientIdModal();
      return showToast('Connect Google Drive to upload frame.', 'warn');
    }
    try {
      els.btnSaveFrameDrive.disabled = true;
      const blob = await global.OSCA.canvasEngine.exportDesignedFrameBlob();
      const { selectedDay, selectedMonth, aspectRatio } = global.OSCA.store.state;
      const res = await global.OSCA.driveSync.uploadDesignedFrame(blob, {
        userName: global.OSCA.driveSync.getEffectiveUserName(),
        month: selectedMonth,
        day: selectedDay,
        ratio: aspectRatio
      });
      showToast(`Frame saved to Drive: ${res.path}!`, 'success');
    } catch (err) {
      showToast(`Frame upload failed: ${err.message}`, 'error');
    } finally {
      els.btnSaveFrameDrive.disabled = false;
    }
  }

  async function handleExport(mimeType) {
    const poster = global.OSCA.store.getActivePoster();
    const frame = global.OSCA.store.getActiveFrame();
    const extra = global.OSCA.store.state.extraPhoto;
    const hasText = global.OSCA.store.state.textLayers.length > 0;
    if (!poster && !frame && !extra && !hasText) {
      showToast('Upload a poster or frame first!', 'warn');
      return;
    }
    try {
      const blob = await global.OSCA.canvasEngine.exportImageBlob(mimeType);
      const { selectedDay, selectedMonth, aspectRatio, exportScale } = global.OSCA.store.state;
      const shortMonth = global.OSCA.calendar.getMonthName(selectedMonth, 'short');
      const ratioTag = aspectRatio.replace(':', 'x');
      const ext = mimeType === 'image/jpeg' ? 'jpg' : 'png';
      const hdTag = exportScale === 2 ? '_2xUHD' : '';
      downloadBlob(blob, `OSCA_STUDIO_${selectedDay}_${shortMonth}_${ratioTag}${hdTag}_${Date.now()}.${ext}`);
      showToast(`${exportScale === 2 ? '2x Ultra HD ' : 'HD '}${ext.toUpperCase()} exported!`, 'success');

      if (global.OSCA.driveSync.ensureValidToken()) {
        saveComposedDesignToDrive(blob, ext)
          .then((res) => {
            if (res) showToast(`Auto-uploaded to Drive (${res.path})!`, 'info');
          })
          .catch(() => {});
      }
    } catch (err) {
      showToast(`Export error: ${err.message}`, 'error');
    }
  }

  function bindEvents() {
    // 4x2 Visible Tool Tabs
    els.studioTabsBar.addEventListener('click', (e) => {
      const tabBtn = e.target.closest('.studio-tab[data-tab]');
      if (!tabBtn) return;
      if (global.OSCA.store.state.previewFullscreen) {
        global.OSCA.store.state.previewFullscreen = false;
        updateTransformControlsUI();
      }
      applyStudioTab(tabBtn.dataset.tab);
    });

    // Sub-Mode Toggle Buttons
    document.addEventListener('click', (e) => {
      const subBtn = e.target.closest('.submode-btn[data-subgroup][data-submode]');
      if (subBtn) {
        applySubmode(subBtn.dataset.subgroup, subBtn.dataset.submode);
      }
    });

    window.addEventListener('resize', () => {
      renderPosterLibraryUI();
      renderFramesGalleryUI();
    });

    // Header Drive Controls
    els.btnClientId.addEventListener('click', openClientIdModal);
    els.btnCloseClientIdModal.addEventListener('click', closeClientIdModal);
    els.clientIdModal.addEventListener('click', (e) => {
      if (e.target === els.clientIdModal) closeClientIdModal();
    });

    els.btnCopyOrigin.addEventListener('click', async () => {
      const origin = els.currentOriginCode.textContent;
      try {
        await navigator.clipboard.writeText(origin);
        showToast('Origin copied to clipboard!', 'success');
      } catch (_err) {
        showToast(`Origin: ${origin}`, 'info');
      }
    });

    els.btnSaveClientId.addEventListener('click', () => {
      const userVal = els.modalUserNameInput.value.trim();
      global.OSCA.driveSync.setUserName(userVal);
      syncUserFolderUI();

      const val = els.clientIdInput.value.trim();
      if (!val) return showToast('User Name saved! Paste Google OAuth Client ID to connect Drive.', 'warn');
      global.OSCA.driveSync.setClientId(val);
      closeClientIdModal();
      showToast('Client ID & User Name saved!', 'success');
    });

    els.btnClearClientId.addEventListener('click', () => {
      els.clientIdInput.value = '';
      global.OSCA.driveSync.setClientId('');
      showToast('Client ID cleared.', 'info');
    });

    els.btnConnectDrive.addEventListener('click', async () => {
      if (global.OSCA.store.state.drive.connected) {
        global.OSCA.driveSync.disconnect();
        showToast('Disconnected from Google Drive.', 'info');
        return;
      }
      try {
        await global.OSCA.driveSync.connect();
        showToast('5TB Google Drive Connected!', 'success');
        await runSyncDrive(true);
      } catch (err) {
        if (err.message === 'MISSING_CLIENT_ID') {
          openClientIdModal();
          showToast('Set your Google OAuth Client ID first.', 'warn');
        } else {
          showToast(err.message, 'error');
        }
      }
    });

    els.btnSyncDrive.addEventListener('click', () => runSyncDrive(true));

    // Aspect Ratio & Canvas Aids
    document.querySelectorAll('.ratio-btn[data-ratio]').forEach((btn) => {
      btn.addEventListener('click', () => {
        global.OSCA.store.state.aspectRatio = btn.dataset.ratio;
        localStorage.setItem('osca_aspect_ratio', btn.dataset.ratio);
        syncAspectRatioUI();
      });
    });

    els.btnToggleGrid.addEventListener('click', () => {
      const { state } = global.OSCA.store;
      state.showGridGuides = !state.showGridGuides;
      localStorage.setItem('osca_show_grid', String(state.showGridGuides));
      updateTransformControlsUI();
      global.OSCA.canvasEngine.render();
    });

    els.btnPreviewFullscreen.addEventListener('click', () => {
      const { state } = global.OSCA.store;
      state.previewFullscreen = !state.previewFullscreen;
      updateTransformControlsUI();
    });

    // Prev / Next Poster
    els.btnPrevPoster.addEventListener('click', () => {
      const list = global.OSCA.store.getPostersForSelectedDate();
      if (list.length <= 1) return;
      const { state } = global.OSCA.store;
      state.activePosterIndex = (state.activePosterIndex - 1 + list.length) % list.length;
      posterPage = Math.floor(state.activePosterIndex / getThumbsPerPage());
      renderPosterLibraryUI();
    });

    els.btnNextPoster.addEventListener('click', () => {
      const list = global.OSCA.store.getPostersForSelectedDate();
      if (list.length <= 1) return;
      const { state } = global.OSCA.store;
      state.activePosterIndex = (state.activePosterIndex + 1) % list.length;
      posterPage = Math.floor(state.activePosterIndex / getThumbsPerPage());
      renderPosterLibraryUI();
    });

    // Empty State & Quick Action Bar
    els.btnEmptyUpload.addEventListener('click', () => els.inputPosterFiles.click());
    els.btnLoadDemo.addEventListener('click', loadDemoPack);

    els.dragModeSelect.addEventListener('change', (e) => {
      global.OSCA.store.state.dragMode = e.target.value;
      syncDragModeDropdown();
    });

    els.btnAddPhoto.addEventListener('click', () => els.inputExtraPhotoFile.click());
    els.inputExtraPhotoFile.addEventListener('change', async (e) => {
      const file = e.target.files && e.target.files[0];
      e.target.value = '';
      if (!file) return;
      await global.OSCA.store.setExtraPhotoBlob(file);
      global.OSCA.store.state.dragMode = 'extraPhoto';
      applyStudioTab('pro-fx');
      applySubmode('fx', 'extra');
      syncDragModeDropdown();
      updateEmptyOverlayVisibility();
      updateLayersPanelUI();
      global.OSCA.canvasEngine.render();
      showToast('Extra photo added! Drag or switch Circle/Rounded cutout.', 'success');
    });

    els.btnQuickAddText.addEventListener('click', () => {
      global.OSCA.store.addTextLayer();
      global.OSCA.store.state.dragMode = 'text';
      applyStudioTab('text');
      applySubmode('text', 'content');
      renderTextLayersUI();
      showToast('Text badge added! Drag directly on canvas.', 'success');
    });

    els.btnExport2x.addEventListener('click', () => {
      const { state } = global.OSCA.store;
      state.exportScale = state.exportScale === 2 ? 1 : 2;
      localStorage.setItem('osca_export_scale', String(state.exportScale));
      updateTransformControlsUI();
      syncAspectRatioUI();
      showToast(state.exportScale === 2 ? '2x Ultra HD Export Enabled!' : 'Standard 1x HD Export.', 'info');
    });

    els.btnSaveDesignDrive.addEventListener('click', handleSaveDesignToDrive);
    els.btnSaveFrameDrive.addEventListener('click', handleSaveFrameToDrive);
    els.btnDownloadHd.addEventListener('click', () => handleExport('image/png'));
    els.btnDownloadJpg.addEventListener('click', () => handleExport('image/jpeg'));

    // Section 1: User Name, Date & 365-Day Poster Library
    els.studioUserNameInput.addEventListener('input', (e) => {
      global.OSCA.driveSync.setUserName(e.target.value);
      syncUserFolderUI();
    });

    const onDateChange = () => {
      const { state } = global.OSCA.store;
      state.selectedMonth = Number(els.monthSelect.value);
      state.selectedDay = Number(els.dateSelect.value);
      state.activePosterIndex = 0;
      posterPage = 0;
      syncUserFolderUI();
      renderPosterLibraryUI();
      loadCaptionForSelectedDate(false);
    };
    els.monthSelect.addEventListener('change', onDateChange);
    els.dateSelect.addEventListener('change', onDateChange);

    els.btnUploadPosters.addEventListener('click', () => els.inputPosterFiles.click());
    els.inputPosterFiles.addEventListener('change', async (e) => {
      await handlePosterUpload(e.target.files);
      e.target.value = '';
    });

    els.btnDeleteActivePoster.addEventListener('click', () => {
      const active = global.OSCA.store.getActivePoster();
      if (active) handleDeletePosterById(active.id);
    });

    els.btnPosterPagePrev.addEventListener('click', () => {
      if (posterPage > 0) {
        posterPage -= 1;
        renderPosterLibraryUI();
      }
    });

    els.btnPosterPageNext.addEventListener('click', () => {
      posterPage += 1;
      renderPosterLibraryUI();
    });

    els.posterThumbStrip.addEventListener('click', (e) => {
      const delBtn = e.target.closest('[data-delete-poster-id]');
      if (delBtn) {
        e.stopPropagation();
        handleDeletePosterById(delBtn.dataset.deletePosterId);
        return;
      }
      const item = e.target.closest('[data-poster-index]');
      if (item) {
        global.OSCA.store.state.activePosterIndex = Number(item.dataset.posterIndex);
        renderPosterLibraryUI();
      }
    });

    // Section 2: Main Poster Controls
    els.chkLockPoster.addEventListener('change', (e) => {
      global.OSCA.store.state.posterTransform.locked = e.target.checked;
      updateTransformControlsUI();
      showToast(e.target.checked ? 'Main Poster Locked!' : 'Main Poster Unlocked.', 'info');
    });

    els.btnPosterFitContain.addEventListener('click', () => {
      const pt = global.OSCA.store.state.posterTransform;
      pt.fitMode = 'contain';
      pt.x = 0;
      pt.y = 0;
      pt.scale = 100;
      global.OSCA.store.commitPosterState();
      updateTransformControlsUI();
      global.OSCA.canvasEngine.render();
    });

    els.btnPosterFitCover.addEventListener('click', () => {
      const pt = global.OSCA.store.state.posterTransform;
      pt.fitMode = 'cover';
      pt.x = 0;
      pt.y = 0;
      pt.scale = 100;
      global.OSCA.store.commitPosterState();
      updateTransformControlsUI();
      global.OSCA.canvasEngine.render();
    });

    const bindPosterSlider = (sliderEl, prop, suffix, valueEl) => {
      sliderEl.addEventListener('input', (e) => {
        const { state } = global.OSCA.store;
        if (state.posterTransform.locked) {
          e.target.value = String(state.posterTransform[prop]);
          showToast('Main Poster is Locked! Unlock to adjust.', 'warn');
          return;
        }
        state.posterTransform[prop] = Number(e.target.value);
        valueEl.textContent = `${state.posterTransform[prop]}${suffix}`;
        global.OSCA.canvasEngine.render();
      });
      sliderEl.addEventListener('change', () => {
        global.OSCA.store.commitPosterState();
        updateTransformControlsUI();
      });
    };

    bindPosterSlider(els.posterZoomSlider, 'scale', '%', els.posterZoomValue);
    bindPosterSlider(els.posterRotateSlider, 'rotation', '°', els.posterRotateValue);
    bindPosterSlider(els.posterOpacitySlider, 'opacity', '%', els.posterOpacityValue);

    els.btnPosterFlipH.addEventListener('click', () => {
      const pt = global.OSCA.store.state.posterTransform;
      if (pt.locked) return showToast('Main Poster is Locked!', 'warn');
      pt.flipH = !pt.flipH;
      global.OSCA.store.commitPosterState();
      updateTransformControlsUI();
      global.OSCA.canvasEngine.render();
    });

    els.btnPosterFlipV.addEventListener('click', () => {
      const pt = global.OSCA.store.state.posterTransform;
      if (pt.locked) return showToast('Main Poster is Locked!', 'warn');
      pt.flipV = !pt.flipV;
      global.OSCA.store.commitPosterState();
      updateTransformControlsUI();
      global.OSCA.canvasEngine.render();
    });

    els.btnPosterUndo.addEventListener('click', () => {
      if (global.OSCA.store.undoPoster()) {
        updateTransformControlsUI();
        global.OSCA.canvasEngine.render();
      }
    });

    els.btnPosterRedo.addEventListener('click', () => {
      if (global.OSCA.store.redoPoster()) {
        updateTransformControlsUI();
        global.OSCA.canvasEngine.render();
      }
    });

    els.btnPosterReset.addEventListener('click', () => {
      global.OSCA.store.resetPoster();
      updateTransformControlsUI();
      global.OSCA.canvasEngine.render();
      showToast('Poster position, zoom & FX reset.', 'info');
    });

    // Section 3: Readymade Frames & Pagination
    els.btnUploadFrames.addEventListener('click', () => els.inputFrameFiles.click());
    els.inputFrameFiles.addEventListener('change', async (e) => {
      await handleFrameUpload(e.target.files);
      e.target.value = '';
    });

    els.btnDeleteActiveFrame.addEventListener('click', () => {
      const activeId = global.OSCA.store.state.activeFrameId;
      if (activeId) handleDeleteFrameById(activeId);
    });

    els.btnNoneFrame.addEventListener('click', () => {
      global.OSCA.store.state.activeFrameId = null;
      renderFramesGalleryUI();
      showToast('Active frame cleared.', 'info');
    });

    els.chkLockFrame.addEventListener('change', (e) => {
      const { state } = global.OSCA.store;
      state.frameTransform.locked = e.target.checked;
      if (e.target.checked) {
        state.dragMode = 'photo';
        syncDragModeDropdown();
        showToast('Frame Locked! Drag switched to Photo.', 'success');
      } else {
        showToast('Frame Unlocked.', 'info');
      }
      updateTransformControlsUI();
    });

    els.btnFramePagePrev.addEventListener('click', () => {
      if (framePage > 0) {
        framePage -= 1;
        renderFramesGalleryUI();
      }
    });

    els.btnFramePageNext.addEventListener('click', () => {
      framePage += 1;
      renderFramesGalleryUI();
    });

    els.frameThumbGrid.addEventListener('click', (e) => {
      const delBtn = e.target.closest('[data-delete-frame-id]');
      if (delBtn) {
        e.stopPropagation();
        handleDeleteFrameById(delBtn.dataset.deleteFrameId);
        return;
      }
      const item = e.target.closest('[data-frame-id]');
      if (item) {
        global.OSCA.store.state.activeFrameId = item.dataset.frameId;
        renderFramesGalleryUI();
      }
    });

    // Section 4: Frame Slide, Crop & Undo/Redo
    const bindFrameSlider = (sliderEl, prop, suffix, valueEl) => {
      sliderEl.addEventListener('input', (e) => {
        const { state } = global.OSCA.store;
        if (state.frameTransform.locked) {
          e.target.value = String(state.frameTransform[prop]);
          showToast('Frame is Locked! Unlock to adjust.', 'warn');
          return;
        }
        state.frameTransform[prop] = Number(e.target.value);
        valueEl.textContent = `${state.frameTransform[prop]}${suffix}`;
        global.OSCA.canvasEngine.render();
      });
      sliderEl.addEventListener('change', () => {
        global.OSCA.store.commitFrameState();
        updateTransformControlsUI();
      });
    };

    bindFrameSlider(els.frameScaleSlider, 'scale', '%', els.frameScaleValue);
    bindFrameSlider(els.frameRotateSlider, 'rotation', '°', els.frameRotateValue);
    bindFrameSlider(els.frameOpacitySlider, 'opacity', '%', els.frameOpacityValue);
    bindFrameSlider(els.frameCropTopSlider, 'cropTop', '%', els.frameCropTopValue);
    bindFrameSlider(els.frameCropBottomSlider, 'cropBottom', '%', els.frameCropBottomValue);
    bindFrameSlider(els.frameCropLeftSlider, 'cropLeft', '%', els.frameCropLeftValue);
    bindFrameSlider(els.frameCropRightSlider, 'cropRight', '%', els.frameCropRightValue);

    els.btnFrameFitCanvas.addEventListener('click', () => {
      const ft = global.OSCA.store.state.frameTransform;
      if (ft.locked) return showToast('Frame is Locked!', 'warn');
      ft.x = 0;
      ft.y = 0;
      ft.scale = 100;
      ft.rotation = 0;
      global.OSCA.store.commitFrameState();
      updateTransformControlsUI();
      global.OSCA.canvasEngine.render();
    });

    els.btnFrameFlipH.addEventListener('click', () => {
      const ft = global.OSCA.store.state.frameTransform;
      if (ft.locked) return showToast('Frame is Locked!', 'warn');
      ft.flipH = !ft.flipH;
      global.OSCA.store.commitFrameState();
      updateTransformControlsUI();
      global.OSCA.canvasEngine.render();
    });

    els.btnFrameFlipV.addEventListener('click', () => {
      const ft = global.OSCA.store.state.frameTransform;
      if (ft.locked) return showToast('Frame is Locked!', 'warn');
      ft.flipV = !ft.flipV;
      global.OSCA.store.commitFrameState();
      updateTransformControlsUI();
      global.OSCA.canvasEngine.render();
    });

    els.btnFrameUndo.addEventListener('click', () => {
      if (global.OSCA.store.undoFrame()) {
        updateTransformControlsUI();
        global.OSCA.canvasEngine.render();
      }
    });

    els.btnFrameRedo.addEventListener('click', () => {
      if (global.OSCA.store.redoFrame()) {
        updateTransformControlsUI();
        global.OSCA.canvasEngine.render();
      }
    });

    els.btnFrameReset.addEventListener('click', () => {
      global.OSCA.store.resetFrame();
      updateTransformControlsUI();
      global.OSCA.canvasEngine.render();
      showToast('Frame position, scale & crop reset.', 'info');
    });

    // Section 5: Pro FX, Color, Vignette, BG Studio & Extra Photo
    document.querySelectorAll('.preset-chip[data-fx-preset]').forEach((chip) => {
      chip.addEventListener('click', () => {
        const pt = global.OSCA.store.state.posterTransform;
        const presetKey = chip.dataset.fxPreset;
        const fx = FX_PRESETS[presetKey];
        if (!fx) return;
        Object.assign(pt, fx, { preset: presetKey });
        global.OSCA.store.commitPosterState();
        updateTransformControlsUI();
        global.OSCA.canvasEngine.render();
      });
    });

    const bindFxSlider = (sliderEl, prop, suffix, valueEl) => {
      sliderEl.addEventListener('input', (e) => {
        const pt = global.OSCA.store.state.posterTransform;
        pt[prop] = Number(e.target.value);
        pt.preset = 'custom';
        valueEl.textContent = `${pt[prop]}${suffix}`;
        updateTransformControlsUI();
        global.OSCA.canvasEngine.render();
      });
      sliderEl.addEventListener('change', () => {
        global.OSCA.store.commitPosterState();
        updateTransformControlsUI();
      });
    };

    bindFxSlider(els.fxBrightnessSlider, 'brightness', '%', els.fxBrightnessValue);
    bindFxSlider(els.fxContrastSlider, 'contrast', '%', els.fxContrastValue);
    bindFxSlider(els.fxSaturationSlider, 'saturation', '%', els.fxSaturationValue);
    bindFxSlider(els.fxVignetteSlider, 'vignette', '%', els.fxVignetteValue);
    bindFxSlider(els.fxSepiaSlider, 'sepia', '%', els.fxSepiaValue);
    bindFxSlider(els.fxBlurSlider, 'blur', 'px', els.fxBlurValue);

    els.btnResetFx.addEventListener('click', () => {
      const pt = global.OSCA.store.state.posterTransform;
      Object.assign(pt, FX_PRESETS.normal, { preset: 'normal' });
      global.OSCA.store.commitPosterState();
      updateTransformControlsUI();
      global.OSCA.canvasEngine.render();
      showToast('Color filters reset.', 'info');
    });

    // BG Studio Presets
    document.querySelectorAll('.bg-swatch-btn[data-bg-preset]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const { state } = global.OSCA.store;
        state.canvasBgPreset = btn.dataset.bgPreset;
        if (state.canvasBgPreset === 'solid') state.canvasBgColor = '#0f172a';
        localStorage.setItem('osca_canvas_bg_preset', state.canvasBgPreset);
        localStorage.setItem('osca_canvas_bg', state.canvasBgColor);
        updateTransformControlsUI();
        global.OSCA.canvasEngine.render();
      });
    });

    document.querySelectorAll('.bg-swatch-btn[data-bg-solid]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const { state } = global.OSCA.store;
        state.canvasBgPreset = 'solid';
        state.canvasBgColor = btn.dataset.bgSolid;
        localStorage.setItem('osca_canvas_bg_preset', 'solid');
        localStorage.setItem('osca_canvas_bg', state.canvasBgColor);
        updateTransformControlsUI();
        global.OSCA.canvasEngine.render();
      });
    });

    els.canvasBgInput.addEventListener('input', (e) => {
      const { state } = global.OSCA.store;
      state.canvasBgPreset = 'solid';
      state.canvasBgColor = e.target.value;
      localStorage.setItem('osca_canvas_bg_preset', 'solid');
      localStorage.setItem('osca_canvas_bg', state.canvasBgColor);
      updateTransformControlsUI();
      global.OSCA.canvasEngine.render();
    });

    // Extra Photo Pro Styling
    els.extraPhotoScale.addEventListener('input', (e) => {
      if (!global.OSCA.store.state.extraPhoto) return;
      global.OSCA.store.state.extraPhoto.scale = Number(e.target.value);
      els.extraPhotoScaleVal.textContent = `${e.target.value}%`;
      global.OSCA.canvasEngine.render();
    });

    document.querySelectorAll('.shape-btn[data-extra-shape]').forEach((btn) => {
      btn.addEventListener('click', () => {
        if (!global.OSCA.store.state.extraPhoto) return;
        global.OSCA.store.state.extraPhoto.shape = btn.dataset.extraShape;
        syncDragModeDropdown();
        global.OSCA.canvasEngine.render();
      });
    });

    els.extraBorderSlider.addEventListener('input', (e) => {
      if (!global.OSCA.store.state.extraPhoto) return;
      global.OSCA.store.state.extraPhoto.borderWidth = Number(e.target.value);
      els.extraBorderValue.textContent = `${e.target.value}px`;
      global.OSCA.canvasEngine.render();
    });

    els.extraRotateSlider.addEventListener('input', (e) => {
      if (!global.OSCA.store.state.extraPhoto) return;
      global.OSCA.store.state.extraPhoto.rotation = Number(e.target.value);
      els.extraRotateValue.textContent = `${e.target.value}°`;
      global.OSCA.canvasEngine.render();
    });

    els.extraBorderColor.addEventListener('input', (e) => {
      if (!global.OSCA.store.state.extraPhoto) return;
      global.OSCA.store.state.extraPhoto.borderColor = e.target.value;
      global.OSCA.canvasEngine.render();
    });

    els.chkExtraShadow.addEventListener('change', (e) => {
      if (!global.OSCA.store.state.extraPhoto) return;
      global.OSCA.store.state.extraPhoto.shadow = e.target.checked;
      global.OSCA.canvasEngine.render();
    });

    els.btnExtraFlipH.addEventListener('click', () => {
      if (!global.OSCA.store.state.extraPhoto) return;
      global.OSCA.store.state.extraPhoto.flipH = !global.OSCA.store.state.extraPhoto.flipH;
      syncDragModeDropdown();
      global.OSCA.canvasEngine.render();
    });

    els.btnCenterExtraPhoto.addEventListener('click', () => {
      if (!global.OSCA.store.state.extraPhoto) return;
      global.OSCA.store.state.extraPhoto.x = 0;
      global.OSCA.store.state.extraPhoto.y = 0;
      global.OSCA.canvasEngine.render();
    });

    els.btnRemoveExtraPhoto.addEventListener('click', () => {
      global.OSCA.store.clearExtraPhoto();
      syncDragModeDropdown();
      updateEmptyOverlayVisibility();
      updateLayersPanelUI();
      global.OSCA.canvasEngine.render();
      showToast('Extra photo removed.', 'info');
    });

    // Section 6: Custom Text & Badge Overlay
    els.btnAddTextLayer.addEventListener('click', () => {
      global.OSCA.store.addTextLayer();
      global.OSCA.store.state.dragMode = 'text';
      renderTextLayersUI();
      showToast('Text badge added! Drag on canvas.', 'success');
    });

    els.btnDuplicateText.addEventListener('click', () => {
      if (global.OSCA.store.duplicateActiveTextLayer()) {
        renderTextLayersUI();
        showToast('Text layer duplicated.', 'info');
      }
    });

    document.querySelectorAll('.text-preset-btn[data-text-preset]').forEach((btn) => {
      btn.addEventListener('click', () => {
        global.OSCA.store.addTextLayer({ text: btn.dataset.textPreset });
        global.OSCA.store.state.dragMode = 'text';
        renderTextLayersUI();
      });
    });

    els.textLayersList.addEventListener('click', (e) => {
      const pill = e.target.closest('[data-select-text-id]');
      if (!pill) return;
      global.OSCA.store.state.activeTextId = pill.dataset.selectTextId;
      global.OSCA.store.state.dragMode = 'text';
      renderTextLayersUI();
    });

    els.textContentInput.addEventListener('input', (e) => {
      global.OSCA.store.updateActiveTextLayer({ text: e.target.value });
      renderTextLayersUI();
    });

    els.textFontSelect.addEventListener('change', (e) => {
      global.OSCA.store.updateActiveTextLayer({ fontFamily: e.target.value });
      global.OSCA.canvasEngine.render();
    });

    els.textSizeSlider.addEventListener('input', (e) => {
      const val = Number(e.target.value);
      global.OSCA.store.updateActiveTextLayer({ fontSize: val });
      els.textSizeValue.textContent = `${val}px`;
      global.OSCA.canvasEngine.render();
    });

    els.textStrokeSlider.addEventListener('input', (e) => {
      const val = Number(e.target.value);
      global.OSCA.store.updateActiveTextLayer({ strokeWidth: val });
      els.textStrokeValue.textContent = `${val}px`;
      global.OSCA.canvasEngine.render();
    });

    els.textColorInput.addEventListener('input', (e) => {
      global.OSCA.store.updateActiveTextLayer({ color: e.target.value });
      global.OSCA.canvasEngine.render();
    });

    els.textBgColorInput.addEventListener('input', (e) => {
      global.OSCA.store.updateActiveTextLayer({ bgColor: e.target.value });
      global.OSCA.canvasEngine.render();
    });

    els.textStrokeColorInput.addEventListener('input', (e) => {
      global.OSCA.store.updateActiveTextLayer({ strokeColor: e.target.value });
      global.OSCA.canvasEngine.render();
    });

    els.chkTextHasBg.addEventListener('change', (e) => {
      global.OSCA.store.updateActiveTextLayer({ hasBg: e.target.checked });
      global.OSCA.canvasEngine.render();
    });

    els.chkTextBold.addEventListener('change', (e) => {
      global.OSCA.store.updateActiveTextLayer({ bold: e.target.checked });
      global.OSCA.canvasEngine.render();
    });

    els.chkTextShadow.addEventListener('change', (e) => {
      global.OSCA.store.updateActiveTextLayer({ shadow: e.target.checked });
      global.OSCA.canvasEngine.render();
    });

    document.querySelectorAll('.text-align-btn[data-text-align]').forEach((btn) => {
      btn.addEventListener('click', () => {
        global.OSCA.store.updateActiveTextLayer({ align: btn.dataset.textAlign });
        renderTextLayersUI();
      });
    });

    els.btnTextCenter.addEventListener('click', () => {
      global.OSCA.store.updateActiveTextLayer({ x: 0, y: 0 });
      global.OSCA.canvasEngine.render();
    });

    els.btnDeleteTextLayer.addEventListener('click', () => {
      const activeId = global.OSCA.store.state.activeTextId;
      if (activeId) {
        global.OSCA.store.removeTextLayer(activeId);
        renderTextLayersUI();
        showToast('Text layer deleted.', 'info');
      }
    });

    // Section 7: Layers Manager
    const toggleVisibility = (key) => {
      const lv = global.OSCA.store.state.layerVisibility;
      lv[key] = !lv[key];
      updateLayersPanelUI();
      global.OSCA.canvasEngine.render();
    };
    els.btnVisText.addEventListener('click', () => toggleVisibility('text'));
    els.btnVisFrame.addEventListener('click', () => toggleVisibility('frame'));
    els.btnVisExtra.addEventListener('click', () => toggleVisibility('extraPhoto'));
    els.btnVisPoster.addEventListener('click', () => toggleVisibility('poster'));

    els.btnExtraZOrder.addEventListener('click', () => {
      const { state } = global.OSCA.store;
      state.extraPhotoAboveFrame = !state.extraPhotoAboveFrame;
      updateLayersPanelUI();
      global.OSCA.canvasEngine.render();
      showToast(state.extraPhotoAboveFrame ? 'Extra Photo moved Above Frame.' : 'Extra Photo moved Below Frame.', 'info');
    });

    document.querySelectorAll('[data-select-drag]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const mode = btn.dataset.selectDrag;
        if (mode === 'extraPhoto' && !global.OSCA.store.state.extraPhoto) {
          return showToast('Add an Extra Photo first.', 'warn');
        }
        if (mode === 'text' && !global.OSCA.store.state.textLayers.length) {
          return showToast('Add a Text layer first.', 'warn');
        }
        global.OSCA.store.state.dragMode = mode;
        syncDragModeDropdown();
        showToast(`Canvas Drag set to ${mode}.`, 'info');
      });
    });

    els.btnResetAllCanvas.addEventListener('click', () => {
      const { state } = global.OSCA.store;
      global.OSCA.store.resetPoster();
      global.OSCA.store.resetFrame();
      state.layerVisibility = { poster: true, extraPhoto: true, frame: true, text: true };
      state.canvasBgPreset = 'solid';
      state.canvasBgColor = '#0f172a';
      updateTransformControlsUI();
      global.OSCA.canvasEngine.render();
      showToast('Canvas transforms & filters reset.', 'info');
    });

    // Section 8: Hindi Content & Hashtags Controls
    els.festivalPresetSelect.addEventListener('change', (e) => {
      const preset = global.OSCA.calendar.getPresetById(e.target.value);
      if (!preset) return;
      els.captionTextarea.value = preset.hi;
      els.dateFestivalBadge.textContent = preset.label;
      global.OSCA.store.saveCaption(global.OSCA.store.getSelectedDateKey(), preset.hi);
      showToast(`Applied ${preset.label} template.`, 'info');
    });

    els.btnAutoHindi.addEventListener('click', () => {
      loadCaptionForSelectedDate(true);
      showToast('Auto Hindi content & hashtags generated!', 'success');
    });

    let captionSaveTimer = null;
    els.captionTextarea.addEventListener('input', () => {
      clearTimeout(captionSaveTimer);
      captionSaveTimer = setTimeout(() => {
        const key = global.OSCA.store.getSelectedDateKey();
        global.OSCA.store.saveCaption(key, els.captionTextarea.value);
      }, 300);
    });

    els.btnSaveContentDrive.addEventListener('click', async () => {
      const text = els.captionTextarea.value.trim();
      if (!text) return showToast('Caption cannot be empty.', 'warn');
      if (!global.OSCA.driveSync.ensureValidToken()) {
        openClientIdModal();
        showToast('Connect Google Drive to save to 5TB Drive.', 'warn');
        return;
      }
      const { selectedMonth, selectedDay } = global.OSCA.store.state;
      try {
        const activePoster = global.OSCA.store.getActivePoster();
        if (activePoster && !activePoster.driveFileId) {
          await global.OSCA.driveSync.uploadPoster(activePoster);
        }
        await global.OSCA.driveSync.uploadHindiText(selectedMonth, selectedDay, text);
        showToast('Poster & Auto Hindi saved to 5TB Drive!', 'success');
      } catch (err) {
        showToast(`Save failed: ${err.message}`, 'error');
      }
    });

    els.btnCopyHindi.addEventListener('click', async () => {
      const text = els.captionTextarea.value;
      if (!text.trim()) return showToast('Nothing to copy.', 'warn');
      try {
        await navigator.clipboard.writeText(text);
        showToast('Hindi content & hashtags copied!', 'success');
      } catch (_err) {
        els.captionTextarea.select();
        document.execCommand('copy');
        showToast('Hindi content & hashtags copied!', 'success');
      }
    });

    els.btnDownloadTxt.addEventListener('click', () => {
      const text = els.captionTextarea.value;
      const { selectedDay, selectedMonth } = global.OSCA.store.state;
      const monthName = global.OSCA.calendar.getMonthName(selectedMonth, 'en');
      const blob = new Blob(['\uFEFF' + text], { type: 'text/plain;charset=utf-8' });
      downloadBlob(blob, `HINDI_${selectedDay}_${monthName}_${Date.now()}.txt`);
      showToast('Downloaded .txt caption file!', 'success');
    });

    // Global Live Slider Fill Updater + Keyboard Shortcuts
    document.addEventListener('input', (e) => {
      if (e.target && e.target.classList && e.target.classList.contains('range-slider')) {
        updateRangeSliderFill(e.target);
      }
    });

    document.addEventListener('keydown', (e) => {
      const tag = (document.activeElement && document.activeElement.tagName) || '';
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;

      const { state } = global.OSCA.store;
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') {
        e.preventDefault();
        if (state.dragMode === 'photo') global.OSCA.store.undoPoster();
        else global.OSCA.store.undoFrame();
        updateTransformControlsUI();
        global.OSCA.canvasEngine.render();
        return;
      }
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'y') {
        e.preventDefault();
        if (state.dragMode === 'photo') global.OSCA.store.redoPoster();
        else global.OSCA.store.redoFrame();
        updateTransformControlsUI();
        global.OSCA.canvasEngine.render();
        return;
      }

      const dirMap = { ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right' };
      if (dirMap[e.key]) {
        e.preventDefault();
        const target = state.dragMode === 'photo' ? 'poster' : state.dragMode;
        nudgeLayer(target, dirMap[e.key], e.shiftKey ? 18 : 4);
      }
    });

    setupHoldButtons();
  }

  async function bootstrap() {
    cacheElements();

    await Promise.all([
      global.OSCA.calendar.init(),
      global.OSCA.store.hydrateFromDB()
    ]);

    populateDateSelectors();
    populateFestivalPresets();

    global.OSCA.canvasEngine.init(els.studioCanvas, {
      onTransformChange: () => {
        updateTransformControlsUI();
        syncDragModeDropdown();
        if (global.OSCA.store.state.dragMode === 'text') renderTextLayersUI();
      },
      onLockedAttempt: (target) => {
        if (target === 'frame') {
          showToast('Frame is Locked! Unlock or switch drag mode to Photo.', 'warn');
        } else {
          showToast('Main Poster is Locked! Unlock to adjust.', 'warn');
        }
      }
    });

    global.OSCA.driveSync.init({
      onStatusChange: (connected) => updateDriveStatusUI(connected),
      onUserLoaded: (user) => {
        syncUserFolderUI();
        if (user && user.displayName) {
          showToast(`Drive User: ${user.displayName}`, 'info');
        }
      }
    });

    bindEvents();

    applyStudioTab(activeStudioTab);
    updateDriveStatusUI(global.OSCA.store.state.drive.connected);
    syncDragModeDropdown();
    updateTransformControlsUI();
    syncAspectRatioUI();
    renderPosterLibraryUI();
    renderFramesGalleryUI();
    renderTextLayersUI();
    loadCaptionForSelectedDate(false);

    if (global.OSCA.driveSync.ensureValidToken()) {
      runSyncDrive(false);
    }
  }

  document.addEventListener('DOMContentLoaded', bootstrap);

  global.OSCA = global.OSCA || {};
  global.OSCA.app = { showToast, loadDemoPack };
})(window);
