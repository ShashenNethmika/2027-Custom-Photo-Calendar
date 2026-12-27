(() => {
  'use strict';

  const MAX_BACKUP_BYTES = 25 * 1024 * 1024;
  let pendingImport = null;

  function downloadBlob(blob, filename) {
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    link.style.display = 'none';
    document.body.appendChild(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 45000);
  }

  async function exportJsonBackup(state) {
    const { SCHEMA_VERSION } = window.Momento.constants;
    let coverPhoto = state.coverPhoto || '';
    if (!coverPhoto) {
      coverPhoto = await window.Momento.storage.loadCoverPhoto().catch(() => '');
    }
    const nowIso = new Date().toISOString();
    const backup = {
      format: 'momento-calendar-backup',
      version: SCHEMA_VERSION,
      year: 2027,
      exportedAt: nowIso,
      categories: state.categories,
      events: state.events,
      tasks: state.tasks,
      habits: state.habits,
      settings: state.settings,
      remindersLog: state.remindersLog || {},
      coverPhoto: coverPhoto || null
    };
    const stamp = nowIso.slice(0, 10);
    downloadBlob(
      new Blob([JSON.stringify(backup, null, 2)], { type: 'application/json' }),
      `momento-2027-backup-${stamp}.json`
    );
    state.settings.lastBackupAt = nowIso;
    return nowIso;
  }

  function eventSignature(ev) {
    return `${ev.date}|${(ev.title || '').trim().toLowerCase()}|${ev.startTime || ''}`;
  }

  function taskSignature(tk) {
    return `${(tk.title || '').trim().toLowerCase()}|${tk.dueDate || ''}`;
  }

  function parseAndValidateBackup(rawText, fileSize, currentState) {
    if (fileSize > MAX_BACKUP_BYTES) {
      throw new Error('Backup file is larger than 25 MB.');
    }
    let data;
    try {
      data = JSON.parse(rawText);
    } catch {
      throw new Error('The file contains invalid JSON.');
    }
    if (!data || typeof data !== 'object' || Array.isArray(data)) {
      throw new Error('Backup root must be a JSON object.');
    }
    if (data.year !== undefined && Number(data.year) !== 2027) {
      throw new Error(`This backup is for year ${data.year}, not 2027.`);
    }

    const isLegacyV1 = data.format === 'custom-photo-calendar' ||
      (!Array.isArray(data.events) && data.notes && typeof data.notes === 'object');
    const isMomento = data.format === 'momento-calendar-backup' || Array.isArray(data.events);
    if (!isLegacyV1 && !isMomento) {
      throw new Error('Unrecognised backup format. Expected a Momento v2/v3 or custom-photo-calendar v1 file.');
    }

    const {
      mergeCategories,
      normaliseEvent,
      normaliseTask,
      normaliseHabit,
      normaliseSettings,
      sanitizeImageDataUrl,
      parseDate
    } = window.Momento.utils;

    const mergedCats = mergeCategories([...(currentState.categories || []), ...(Array.isArray(data.categories) ? data.categories : [])]);
    const incomingCats = Array.isArray(data.categories) ? mergeCategories(data.categories) : mergeCategories([]);

    // Events (support legacy `notes` object)
    let rawEvents = [];
    let invalidEventCount = 0;
    if (Array.isArray(data.events)) {
      rawEvents = data.events;
    } else if (data.notes && typeof data.notes === 'object' && !Array.isArray(data.notes)) {
      rawEvents = Object.entries(data.notes).map(([date, title]) => ({
        date,
        title: typeof title === 'string' ? title : (title && title.title ? title.title : ''),
        category: 'Personal',
        allDay: true
      }));
    }

    const events = [];
    rawEvents.forEach(item => {
      const norm = normaliseEvent(item, mergedCats);
      if (norm) events.push(norm);
      else if (item && (!parseDate(item.date || item.startDate, true) || !(item.title || '').trim())) invalidEventCount++;
    });

    const tasks = Array.isArray(data.tasks) ? data.tasks.map(tk => normaliseTask(tk, mergedCats)).filter(Boolean) : [];
    const habits = Array.isArray(data.habits) ? data.habits.map(h => normaliseHabit(h)).filter(Boolean) : [];

    // Cover photo (supports multiple legacy field names)
    const rawCover = data.coverPhoto || data.cover || data.coverImage || data.photo || data.backgroundImage || '';
    const coverPhoto = typeof rawCover === 'string' ? sanitizeImageDataUrl(rawCover) : '';
    const hasExplicitNullCover = data.coverPhoto === null;

    // Duplicate calculations for Merge preview
    const existingEvIds = new Set(currentState.events.map(e => e.id));
    const existingEvSigs = new Set(currentState.events.map(eventSignature));
    let evAdd = 0, evSkip = 0;
    events.forEach(e => {
      if (existingEvIds.has(e.id) || existingEvSigs.has(eventSignature(e))) evSkip++;
      else evAdd++;
    });

    const existingTkIds = new Set(currentState.tasks.map(t => t.id));
    const existingTkSigs = new Set(currentState.tasks.map(taskSignature));
    let tkAdd = 0, tkSkip = 0;
    tasks.forEach(t => {
      if (existingTkIds.has(t.id) || existingTkSigs.has(taskSignature(t))) tkSkip++;
      else tkAdd++;
    });

    const existingHbIds = new Set(currentState.habits.map(h => h.id));
    let hbAdd = 0, hbSkip = 0;
    habits.forEach(h => {
      if (existingHbIds.has(h.id)) hbSkip++;
      else hbAdd++;
    });

    const formatLabel = isLegacyV1
      ? 'Legacy custom-photo-calendar (v1)'
      : `Momento backup (v${data.version || 2})`;

    return {
      formatLabel,
      exportedAt: data.exportedAt || null,
      events,
      tasks,
      habits,
      categories: incomingCats,
      mergedCategories: mergedCats,
      settings: data.settings ? normaliseSettings(data.settings) : null,
      remindersLog: data.remindersLog && typeof data.remindersLog === 'object' ? data.remindersLog : null,
      coverPhoto,
      hasExplicitNullCover,
      invalidEventCount,
      stats: { evAdd, evSkip, tkAdd, tkSkip, hbAdd, hbSkip }
    };
  }

  function showImportPreview(parsed, filename) {
    pendingImport = parsed;
    const { escapeHtml } = window.Momento.utils;
    const body = document.getElementById('importPreviewBody');
    if (body) {
      const dateStr = parsed.exportedAt ? new Date(parsed.exportedAt).toLocaleString() : 'Unknown';
      body.innerHTML =
        `<div class="import-meta">` +
        `<div><span>File</span><strong>${escapeHtml(filename)}</strong></div>` +
        `<div><span>Format</span><strong>${escapeHtml(parsed.formatLabel)}</strong></div>` +
        `<div><span>Exported</span><strong>${escapeHtml(dateStr)}</strong></div>` +
        `</div>` +
        `<div class="import-stats-grid">` +
        `<div class="imp-stat"><strong>${parsed.events.length}</strong><small>Events</small><span>+${parsed.stats.evAdd} new · ${parsed.stats.evSkip} dup</span></div>` +
        `<div class="imp-stat"><strong>${parsed.tasks.length}</strong><small>Tasks</small><span>+${parsed.stats.tkAdd} new · ${parsed.stats.tkSkip} dup</span></div>` +
        `<div class="imp-stat"><strong>${parsed.habits.length}</strong><small>Habits</small><span>+${parsed.stats.hbAdd} new · ${parsed.stats.hbSkip} dup</span></div>` +
        `<div class="imp-stat"><strong>${parsed.coverPhoto ? 'Yes' : 'No'}</strong><small>Cover photo</small><span>${parsed.settings ? 'Includes settings' : 'No settings'}</span></div>` +
        `</div>` +
        (parsed.invalidEventCount > 0 ? `<p class="import-warn">${parsed.invalidEventCount} invalid/out-of-2027 item(s) will be skipped.</p>` : '');
    }
    const dlg = document.getElementById('importPreviewDialog');
    if (dlg && typeof dlg.showModal === 'function') dlg.showModal();
    else if (dlg) dlg.setAttribute('open', '');
  }

  function closeImportPreview() {
    pendingImport = null;
    const dlg = document.getElementById('importPreviewDialog');
    if (dlg && typeof dlg.close === 'function' && dlg.open) dlg.close();
    else if (dlg) dlg.removeAttribute('open');
  }

  async function applyPendingImport(state, mode, onApplied) {
    if (!pendingImport) return;
    const p = pendingImport;
    // Save a recovery snapshot before modifying user data!
    await window.Momento.storage.createSnapshot({
      schemaVersion: window.Momento.constants.SCHEMA_VERSION,
      categories: state.categories,
      events: state.events,
      tasks: state.tasks,
      habits: state.habits,
      settings: state.settings,
      remindersLog: state.remindersLog,
      recentSearches: state.recentSearches
    }).catch(() => {});

    let summaryMsg = '';
    if (mode === 'replace') {
      state.categories = p.categories;
      state.events = p.events;
      state.tasks = p.tasks;
      state.habits = p.habits;
      if (p.settings) state.settings = p.settings;
      if (p.remindersLog) state.remindersLog = p.remindersLog;
      if (p.coverPhoto) {
        await window.Momento.storage.saveCoverPhoto(p.coverPhoto).catch(() => {});
        state.coverPhoto = p.coverPhoto;
      } else if (p.hasExplicitNullCover) {
        await window.Momento.storage.deleteCoverPhoto().catch(() => {});
        state.coverPhoto = '';
      }
      summaryMsg = `Restored ${p.events.length} event(s), ${p.tasks.length} task(s), ${p.habits.length} habit(s).`;
    } else {
      // Merge mode: keep existing items, add only non-duplicates
      state.categories = p.mergedCategories;
      const evIds = new Set(state.events.map(e => e.id));
      const evSigs = new Set(state.events.map(eventSignature));
      let addedEv = 0;
      p.events.forEach(ev => {
        if (!evIds.has(ev.id) && !evSigs.has(eventSignature(ev))) {
          state.events.push(ev);
          evIds.add(ev.id);
          evSigs.add(eventSignature(ev));
          addedEv++;
        }
      });

      const tkIds = new Set(state.tasks.map(t => t.id));
      const tkSigs = new Set(state.tasks.map(taskSignature));
      let addedTk = 0;
      p.tasks.forEach(tk => {
        if (!tkIds.has(tk.id) && !tkSigs.has(taskSignature(tk))) {
          state.tasks.push(tk);
          tkIds.add(tk.id);
          tkSigs.add(taskSignature(tk));
          addedTk++;
        }
      });

      const hbIds = new Set(state.habits.map(h => h.id));
      let addedHb = 0;
      p.habits.forEach(h => {
        if (!hbIds.has(h.id)) {
          state.habits.push(h);
          hbIds.add(h.id);
          addedHb++;
        }
      });

      if (p.coverPhoto && !state.coverPhoto) {
        await window.Momento.storage.saveCoverPhoto(p.coverPhoto).catch(() => {});
        state.coverPhoto = p.coverPhoto;
      }
      summaryMsg = `Merged: +${addedEv} event(s), +${addedTk} task(s), +${addedHb} habit(s) (${p.stats.evSkip} duplicate(s) skipped).`;
    }

    closeImportPreview();
    onApplied(summaryMsg);
  }

  async function renderSnapshotsList(onRestore) {
    const listEl = document.getElementById('snapshotsList');
    if (!listEl) return;
    const { escapeHtml } = window.Momento.utils;
    const { t } = window.Momento.i18n;
    const snaps = await window.Momento.storage.listSnapshots();
    if (!snaps.length) {
      listEl.innerHTML = `<p class="muted-note">${escapeHtml(t('noSnapshots'))}</p>`;
      return;
    }
    listEl.innerHTML = snaps.map(snap =>
      `<div class="snapshot-row">` +
      `<div><strong>${escapeHtml(new Date(snap.createdAt).toLocaleString())}</strong>` +
      `<small>${snap.eventCount} events · ${snap.taskCount} tasks · ${snap.habitCount} habits</small></div>` +
      `<button type="button" class="button button-outline small" data-restore-snap="${escapeHtml(snap.id)}">${escapeHtml(t('restoreSnapshot'))}</button>` +
      `</div>`
    ).join('');
    listEl.querySelectorAll('[data-restore-snap]').forEach(btn => {
      btn.addEventListener('click', () => {
        const snap = snaps.find(s => s.id === btn.dataset.restoreSnap);
        if (snap && window.confirm('Restore this local recovery snapshot? Current unsaved changes will be replaced.')) {
          onRestore(snap);
        }
      });
    });
  }

  window.Momento = window.Momento || {};
  window.Momento.backup = {
    downloadBlob,
    exportJsonBackup,
    parseAndValidateBackup,
    showImportPreview,
    closeImportPreview,
    applyPendingImport,
    renderSnapshotsList,
    MAX_BACKUP_BYTES
  };
})();
