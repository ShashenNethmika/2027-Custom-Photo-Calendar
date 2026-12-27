(() => {
  'use strict';

  const SCHEMA_VERSION = 3;
  const DB_NAME = 'momento-calendar';
  const DB_VERSION = 2;
  const STORE_DATA = 'data';
  const STORE_MEDIA = 'media';
  const STORE_SNAPSHOTS = 'snapshots';

  const APP_KEY_V2 = 'momento.calendar.2027.v2';
  const PREFS_KEY = 'momento.prefs.v3';
  const LEGACY_NOTES_KEY = 'customPhotoCalendar2027.notes.v1';
  const LEGACY_SETTINGS_KEY = 'customPhotoCalendar2027.settings.v1';
  const LEGACY_COVER_KEY = 'customPhotoCalendar2027.cover.v1';
  const MAX_SNAPSHOTS = 5;
  const MAX_IMAGE_BYTES = 15 * 1024 * 1024;

  const DEFAULT_CATEGORIES = [
    { id: 'Personal', name: 'Personal', color: '#c87554', builtIn: true },
    { id: 'Birthday', name: 'Birthday', color: '#b66d85', builtIn: true },
    { id: 'Study', name: 'Study', color: '#5c72a8', builtIn: true },
    { id: 'University', name: 'University', color: '#4d6599', builtIn: true },
    { id: 'Assignment', name: 'Assignment', color: '#9a6b3e', builtIn: true },
    { id: 'Examination', name: 'Examination', color: '#b55450', builtIn: true },
    { id: 'Work', name: 'Work', color: '#557b66', builtIn: true },
    { id: 'Meeting', name: 'Meeting', color: '#3b6a7a', builtIn: true },
    { id: 'Travel', name: 'Travel', color: '#c2883a', builtIn: true },
    { id: 'Family', name: 'Family', color: '#a86a7a', builtIn: true },
    { id: 'Holiday', name: 'Holiday', color: '#b85c52', builtIn: true },
    { id: 'Other', name: 'Other', color: '#7b8391', builtIn: true }
  ];

  const DEFAULT_SETTINGS = {
    title: 'Make room for what matters.',
    subtitle: '365 new chances to make it count.',
    template: 'minimal',
    accent: '#c87554',
    theme: 'light',
    palette: 'terracotta',
    weekendColor: '#b85d4c',
    fontFamily: 'system',
    fontSize: 'md',
    compactCells: false,
    weekStart: '0',
    showPoya: true,
    showHolidays: true,
    showProvisionalBadge: true,
    enableHabits: true,
    language: 'en',
    photoFit: 'cover',
    photoZoom: '100',
    photoPosX: '50',
    photoPosY: '50',
    defaultReminder: 'none',
    notificationsEnabled: false,
    lastBackupAt: null
  };

  const escapeHtml = value => String(value == null ? '' : value)
    .replace(/[&<>"']/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));

  const pad = n => String(n).padStart(2, '0');
  const dateKey = (year, month, day) => `${year}-${pad(month + 1)}-${pad(day)}`;
  const isLeapYear = year => (year % 4 === 0 && year % 100 !== 0) || (year % 400 === 0);
  const daysInMonth = (year, month) => new Date(year, month + 1, 0, 12).getDate();

  function parseDate(value, yearOnly2027 = true) {
    const s = String(value || '');
    const re = yearOnly2027
      ? /^2027-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/
      : /^(\d{4})-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/;
    if (!re.test(s)) return null;
    const [y, m, d] = s.split('-').map(Number);
    const test = new Date(Date.UTC(y, m - 1, d));
    return (test.getUTCFullYear() === y && test.getUTCMonth() === m - 1 && test.getUTCDate() === d)
      ? [y, m, d]
      : null;
  }

  function sanitizeHex(value, fallback = '#c87554') {
    return /^#[0-9a-f]{6}$/i.test(String(value || '')) ? String(value).toLowerCase() : fallback;
  }

  function sanitizeUrl(value) {
    const s = String(value || '').trim();
    if (!s) return '';
    try {
      const parsed = new URL(s);
      if (parsed.protocol === 'https:' || parsed.protocol === 'http:') return parsed.href;
      return '';
    } catch {
      return '';
    }
  }

  function sanitizeImageDataUrl(value) {
    const s = String(value || '');
    return /^data:image\/(png|jpeg|jpg|webp|gif);base64,[A-Za-z0-9+/=]+$/i.test(s) ? s : '';
  }

  function createId(prefix = 'id') {
    if (window.crypto && typeof crypto.randomUUID === 'function') {
      return `${prefix}-${crypto.randomUUID()}`;
    }
    return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 9)}`;
  }

  function hexToRgb(hex) {
    const clean = sanitizeHex(hex).slice(1);
    return [
      parseInt(clean.slice(0, 2), 16),
      parseInt(clean.slice(2, 4), 16),
      parseInt(clean.slice(4, 6), 16)
    ].join(',');
  }

  function clamp(num, min, max, fallback) {
    const n = Number(num);
    if (!Number.isFinite(n)) return fallback;
    return Math.min(max, Math.max(min, n));
  }

  function addDays(dateStr, days) {
    const p = parseDate(dateStr, false);
    if (!p) return null;
    const d = new Date(Date.UTC(p[0], p[1] - 1, p[2] + days));
    return dateKey(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate());
  }

  function diffDays(aStr, bStr) {
    const a = parseDate(aStr, false), b = parseDate(bStr, false);
    if (!a || !b) return 0;
    const ua = Date.UTC(a[0], a[1] - 1, a[2]);
    const ub = Date.UTC(b[0], b[1] - 1, b[2]);
    return Math.round((ub - ua) / 86400000);
  }

  function getTodayIn2027() {
    const now = new Date();
    const y = now.getFullYear();
    const key = dateKey(y, now.getMonth(), now.getDate());
    return y === 2027 ? key : '2027-01-01';
  }

  function getRealTodayKey() {
    const now = new Date();
    return dateKey(now.getFullYear(), now.getMonth(), now.getDate());
  }

  function isValidTime(value) {
    return /^([01]\d|2[0-3]):[0-5]\d$/.test(String(value || ''));
  }

  function normaliseCategory(cat) {
    if (!cat || typeof cat !== 'object') return null;
    const name = String(cat.name || cat.id || '').trim().slice(0, 32);
    if (!name) return null;
    const id = String(cat.id || name).trim().slice(0, 40);
    return {
      id,
      name,
      color: sanitizeHex(cat.color, '#7b8391'),
      builtIn: Boolean(cat.builtIn)
    };
  }

  function normaliseRecurrence(rec) {
    if (!rec || typeof rec !== 'object') return null;
    const freq = ['none', 'daily', 'weekly', 'monthly', 'yearly'].includes(rec.freq) ? rec.freq : 'none';
    if (freq === 'none') return null;
    const interval = clamp(rec.interval, 1, 30, 1);
    const until = parseDate(rec.until, true) ? rec.until : '';
    const count = rec.count !== '' && rec.count != null ? clamp(rec.count, 1, 366, null) : null;
    return { freq, interval, until, count };
  }

  function normaliseEvent(raw, categories) {
    if (!raw || typeof raw !== 'object') return null;
    const date = raw.startDate || raw.date;
    if (!parseDate(date, true)) return null;
    const title = String(raw.title || '').trim().slice(0, 120);
    if (!title) return null;
    const endDate = raw.endDate && parseDate(raw.endDate, true) && raw.endDate >= date ? raw.endDate : date;
    const allDay = raw.allDay === undefined ? !(isValidTime(raw.startTime)) : Boolean(raw.allDay);
    const startTime = !allDay && isValidTime(raw.startTime) ? raw.startTime : '';
    const endTime = !allDay && isValidTime(raw.endTime) ? raw.endTime : '';
    const catList = Array.isArray(categories) && categories.length ? categories : DEFAULT_CATEGORIES;
    const matchedCat = catList.find(c => c.id === raw.category || c.name.toLowerCase() === String(raw.category || '').toLowerCase());
    const category = matchedCat ? matchedCat.id : 'Personal';
    const color = raw.color ? sanitizeHex(raw.color, '') : '';
    const reminderRaw = raw.reminder;
    let reminder = 'none';
    if (reminderRaw === 'at' || reminderRaw === '0') reminder = '0';
    else if (['5', '15', '30', '60', '1440'].includes(String(reminderRaw))) reminder = String(reminderRaw);
    else if (reminderRaw && reminderRaw !== 'none' && Number.isFinite(Number(reminderRaw)) && Number(reminderRaw) >= 0 && Number(reminderRaw) <= 10080) {
      reminder = String(Math.round(Number(reminderRaw)));
    }
    const nowIso = new Date().toISOString();
    return {
      id: typeof raw.id === 'string' && raw.id.trim() ? raw.id.trim().slice(0, 80) : createId('evt'),
      date,
      endDate,
      title,
      allDay,
      startTime,
      endTime,
      category,
      color,
      location: String(raw.location || '').trim().slice(0, 140),
      url: sanitizeUrl(raw.url),
      details: String(raw.details || '').trim().slice(0, 1000),
      reminder,
      recurrence: normaliseRecurrence(raw.recurrence),
      completed: Boolean(raw.completed),
      createdAt: typeof raw.createdAt === 'string' ? raw.createdAt : nowIso,
      updatedAt: typeof raw.updatedAt === 'string' ? raw.updatedAt : nowIso
    };
  }

  function normaliseTask(raw, categories) {
    if (!raw || typeof raw !== 'object') return null;
    const title = String(raw.title || '').trim().slice(0, 120);
    if (!title) return null;
    const dueDate = raw.dueDate && parseDate(raw.dueDate, true) ? raw.dueDate : '';
    const priority = ['low', 'medium', 'high', 'urgent'].includes(raw.priority) ? raw.priority : 'medium';
    const catList = Array.isArray(categories) && categories.length ? categories : DEFAULT_CATEGORIES;
    const matchedCat = catList.find(c => c.id === raw.category || c.name.toLowerCase() === String(raw.category || '').toLowerCase());
    const nowIso = new Date().toISOString();
    return {
      id: typeof raw.id === 'string' && raw.id.trim() ? raw.id.trim().slice(0, 80) : createId('tsk'),
      title,
      description: String(raw.description || '').trim().slice(0, 600),
      dueDate,
      priority,
      category: matchedCat ? matchedCat.id : 'Personal',
      completed: Boolean(raw.completed),
      completedAt: raw.completed && typeof raw.completedAt === 'string' ? raw.completedAt : (raw.completed ? nowIso : null),
      createdAt: typeof raw.createdAt === 'string' ? raw.createdAt : nowIso,
      updatedAt: typeof raw.updatedAt === 'string' ? raw.updatedAt : nowIso
    };
  }

  function normaliseHabit(raw) {
    if (!raw || typeof raw !== 'object') return null;
    const name = String(raw.name || raw.title || '').trim().slice(0, 80);
    if (!name) return null;
    const frequency = ['daily', 'weekdays', 'weekends', 'weekly'].includes(raw.frequency) ? raw.frequency : 'daily';
    const completions = {};
    if (raw.completions && typeof raw.completions === 'object') {
      Object.entries(raw.completions).forEach(([k, v]) => {
        if (v && parseDate(k, true)) completions[k] = true;
      });
    }
    return {
      id: typeof raw.id === 'string' && raw.id.trim() ? raw.id.trim().slice(0, 80) : createId('hab'),
      name,
      description: String(raw.description || '').trim().slice(0, 240),
      color: sanitizeHex(raw.color, '#557b66'),
      frequency,
      goalPerWeek: clamp(raw.goalPerWeek, 1, 7, frequency === 'daily' ? 7 : frequency === 'weekdays' ? 5 : 3),
      completions,
      createdAt: typeof raw.createdAt === 'string' ? raw.createdAt : new Date().toISOString()
    };
  }

  function normaliseSettings(raw) {
    const merged = { ...DEFAULT_SETTINGS, ...(raw && typeof raw === 'object' ? raw : {}) };
    if (raw && raw.fit && !raw.photoFit) merged.photoFit = raw.fit;
    if (raw && raw.zoom && !raw.photoZoom) merged.photoZoom = String(raw.zoom);
    merged.title = String(merged.title ?? DEFAULT_SETTINGS.title).slice(0, 80);
    merged.subtitle = String(merged.subtitle ?? DEFAULT_SETTINGS.subtitle).slice(0, 120);
    merged.accent = sanitizeHex(merged.accent, DEFAULT_SETTINGS.accent);
    merged.weekendColor = sanitizeHex(merged.weekendColor, DEFAULT_SETTINGS.weekendColor);
    if (!['light', 'cream', 'dark'].includes(merged.theme)) merged.theme = 'light';
    if (!['minimal', 'elegant', 'modern', 'classic', 'photography', 'academic', 'dark-premium'].includes(merged.template)) {
      merged.template = 'minimal';
    }
    if (!['system', 'serif', 'rounded', 'humanist'].includes(merged.fontFamily)) merged.fontFamily = 'system';
    if (!['sm', 'md', 'lg'].includes(merged.fontSize)) merged.fontSize = 'md';
    if (!['0', '1'].includes(String(merged.weekStart))) merged.weekStart = '0';
    merged.weekStart = String(merged.weekStart);
    merged.photoFit = merged.photoFit === 'contain' ? 'contain' : 'cover';
    merged.photoZoom = String(clamp(merged.photoZoom, 60, 220, 100));
    merged.photoPosX = String(clamp(merged.photoPosX, 0, 100, 50));
    merged.photoPosY = String(clamp(merged.photoPosY, 0, 100, 50));
    merged.language = merged.language === 'si' ? 'si' : 'en';
    merged.showPoya = Boolean(merged.showPoya);
    merged.showHolidays = Boolean(merged.showHolidays);
    merged.showProvisionalBadge = Boolean(merged.showProvisionalBadge);
    merged.enableHabits = merged.enableHabits !== false;
    merged.compactCells = Boolean(merged.compactCells);
    merged.notificationsEnabled = Boolean(merged.notificationsEnabled);
    return merged;
  }

  function mergeCategories(input) {
    const map = new Map();
    DEFAULT_CATEGORIES.forEach(c => map.set(c.id, { ...c }));
    if (Array.isArray(input)) {
      input.forEach(raw => {
        const c = normaliseCategory(raw);
        if (!c) return;
        const existing = map.get(c.id);
        map.set(c.id, existing ? { ...existing, name: c.name, color: c.color } : { ...c, builtIn: false });
      });
    }
    return Array.from(map.values());
  }

  let dbInstance = null;
  let saveTimer = null;
  let lastSnapshotAt = 0;
  let statusCallback = null;
  let storageHealthy = true;

  function setStatusCallback(cb) {
    statusCallback = typeof cb === 'function' ? cb : null;
  }

  function emitStatus(status, message, timestamp) {
    if (statusCallback) statusCallback(status, message, timestamp);
  }

  function openDB() {
    if (dbInstance) return Promise.resolve(dbInstance);
    if (!('indexedDB' in window)) return Promise.reject(new Error('IndexedDB unavailable'));
    return new Promise((resolve, reject) => {
      const req = indexedDB.open(DB_NAME, DB_VERSION);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains(STORE_MEDIA)) db.createObjectStore(STORE_MEDIA);
        if (!db.objectStoreNames.contains(STORE_DATA)) db.createObjectStore(STORE_DATA);
        if (!db.objectStoreNames.contains(STORE_SNAPSHOTS)) db.createObjectStore(STORE_SNAPSHOTS, { keyPath: 'id' });
      };
      req.onsuccess = () => {
        dbInstance = req.result;
        dbInstance.onversionchange = () => {
          dbInstance.close();
          dbInstance = null;
        };
        resolve(dbInstance);
      };
      req.onerror = () => reject(req.error || new Error('Could not open IndexedDB'));
      req.onblocked = () => reject(new Error('Database upgrade blocked by another tab'));
    });
  }

  async function idbGet(storeName, key) {
    const db = await openDB();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(storeName, 'readonly');
      const req = tx.objectStore(storeName).get(key);
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });
  }

  async function idbPut(storeName, key, value) {
    const db = await openDB();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(storeName, 'readwrite');
      const store = tx.objectStore(storeName);
      if (key === null) store.put(value);
      else store.put(value, key);
      tx.oncomplete = () => resolve(true);
      tx.onerror = () => reject(tx.error || new Error('Write failed'));
      tx.onabort = () => reject(tx.error || new Error('Write aborted'));
    });
  }

  async function idbDelete(storeName, key) {
    const db = await openDB();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(storeName, 'readwrite');
      tx.objectStore(storeName).delete(key);
      tx.oncomplete = () => resolve(true);
      tx.onerror = () => reject(tx.error);
    });
  }

  async function idbGetAll(storeName) {
    const db = await openDB();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(storeName, 'readonly');
      const req = tx.objectStore(storeName).getAll();
      req.onsuccess = () => resolve(req.result || []);
      req.onerror = () => reject(req.error);
    });
  }

  function safeLocalGet(key) {
    try { return localStorage.getItem(key); } catch { return null; }
  }
  function safeLocalSet(key, val) {
    try { localStorage.setItem(key, val); return true; } catch { return false; }
  }
  function safeLocalRemove(key) {
    try { localStorage.removeItem(key); } catch { /* ignore */ }
  }

  function createEmptyState() {
    return {
      schemaVersion: SCHEMA_VERSION,
      categories: mergeCategories([]),
      events: [],
      tasks: [],
      habits: [],
      settings: normaliseSettings({}),
      remindersLog: {},
      recentSearches: [],
      meta: { createdAt: new Date().toISOString(), lastSavedAt: null, migratedFrom: null }
    };
  }

  function migrateFromObject(raw, sourceLabel) {
    const out = createEmptyState();
    out.meta.migratedFrom = sourceLabel;
    if (!raw || typeof raw !== 'object') return out;
    out.categories = mergeCategories(raw.categories);
    out.settings = normaliseSettings(raw.settings || {});
    if (Array.isArray(raw.events)) {
      out.events = raw.events.map(e => normaliseEvent(e, out.categories)).filter(Boolean);
    } else if (raw.notes && typeof raw.notes === 'object' && !Array.isArray(raw.notes)) {
      Object.entries(raw.notes).forEach(([date, title]) => {
        if (parseDate(date, true) && typeof title === 'string' && title.trim()) {
          const ev = normaliseEvent({ date, title: title.trim(), category: 'Personal', allDay: true }, out.categories);
          if (ev) out.events.push(ev);
        }
      });
    }
    if (Array.isArray(raw.tasks)) {
      out.tasks = raw.tasks.map(t => normaliseTask(t, out.categories)).filter(Boolean);
    }
    if (Array.isArray(raw.habits)) {
      out.habits = raw.habits.map(h => normaliseHabit(h)).filter(Boolean);
    }
    if (raw.remindersLog && typeof raw.remindersLog === 'object') {
      out.remindersLog = { ...raw.remindersLog };
    }
    if (Array.isArray(raw.recentSearches)) {
      out.recentSearches = raw.recentSearches.filter(s => typeof s === 'string').slice(0, 8);
    }
    return out;
  }

  async function loadAppData() {
    let payload = null;
    let coverPhoto = '';
    try {
      payload = await idbGet(STORE_DATA, 'state');
      storageHealthy = true;
    } catch (err) {
      console.warn('IndexedDB read unavailable, trying localStorage:', err);
      storageHealthy = false;
    }

    let state;
    if (payload && typeof payload === 'object' && payload.schemaVersion >= 3) {
      state = migrateFromObject(payload, payload.meta ? payload.meta.migratedFrom : null);
      state.meta = { ...state.meta, ...(payload.meta || {}) };
    } else {
      // Check Momento v2 localStorage
      const v2Raw = safeLocalGet(APP_KEY_V2);
      if (v2Raw) {
        try {
          state = migrateFromObject(JSON.parse(v2Raw), 'momento-v2');
        } catch (err) {
          console.warn('Could not parse v2 localStorage:', err);
          state = createEmptyState();
        }
      } else {
        // Check legacy custom-photo-calendar v1 keys
        const oldNotesRaw = safeLocalGet(LEGACY_NOTES_KEY);
        const oldSettingsRaw = safeLocalGet(LEGACY_SETTINGS_KEY);
        if (oldNotesRaw || oldSettingsRaw) {
          try {
            const notes = oldNotesRaw ? JSON.parse(oldNotesRaw) : {};
            const settings = oldSettingsRaw ? JSON.parse(oldSettingsRaw) : {};
            state = migrateFromObject({ notes, settings }, 'legacy-v1');
          } catch (err) {
            console.warn('Could not parse legacy v1 localStorage:', err);
            state = createEmptyState();
          }
        } else {
          state = createEmptyState();
        }
      }
      // Check quick prefs fallback
      const prefsRaw = safeLocalGet(PREFS_KEY);
      if (prefsRaw) {
        try {
          const prefs = JSON.parse(prefsRaw);
          if (prefs && !state.meta.migratedFrom) {
            if (prefs.theme) state.settings.theme = prefs.theme;
            if (prefs.language) state.settings.language = prefs.language;
          }
        } catch { /* ignore */ }
      }
    }

    // Load cover photo from IndexedDB or legacy localStorage key
    try {
      const savedCover = await idbGet(STORE_MEDIA, 'cover');
      if (typeof savedCover === 'string' && sanitizeImageDataUrl(savedCover)) {
        coverPhoto = savedCover;
      }
    } catch { /* ignore */ }
    if (!coverPhoto) {
      const legacyCover = safeLocalGet(LEGACY_COVER_KEY);
      if (legacyCover && sanitizeImageDataUrl(legacyCover)) {
        coverPhoto = legacyCover;
        await idbPut(STORE_MEDIA, 'cover', coverPhoto).catch(() => {});
      }
    }

    return { state, coverPhoto, storageHealthy };
  }

  async function saveAppDataNow(state, options = {}) {
    const nowIso = new Date().toISOString();
    const record = {
      schemaVersion: SCHEMA_VERSION,
      categories: state.categories,
      events: state.events,
      tasks: state.tasks,
      habits: state.habits,
      settings: state.settings,
      remindersLog: state.remindersLog || {},
      recentSearches: (state.recentSearches || []).slice(0, 8),
      meta: { ...(state.meta || {}), lastSavedAt: nowIso }
    };
    state.meta = record.meta;

    // Persist tiny prefs in localStorage for fast boot
    safeLocalSet(PREFS_KEY, JSON.stringify({
      theme: state.settings.theme,
      language: state.settings.language,
      lastSavedAt: nowIso
    }));

    emitStatus('saving', 'Saving…', nowIso);
    let ok = false;
    try {
      await idbPut(STORE_DATA, 'state', record);
      storageHealthy = true;
      ok = true;
    } catch (err) {
      console.error('IndexedDB save failed:', err);
      storageHealthy = false;
      // Fallback attempt to localStorage (only if small enough)
      try {
        localStorage.setItem(APP_KEY_V2, JSON.stringify(record));
        ok = true;
      } catch (lsErr) {
        console.error('localStorage fallback save failed:', lsErr);
        emitStatus('error', 'Save failed', null);
        return false;
      }
    }

    // Automatic local recovery snapshot (throttled to at most once every 5 min or on explicit request)
    if (ok && (options.snapshot || Date.now() - lastSnapshotAt > 5 * 60 * 1000)) {
      if (state.events.length || state.tasks.length || state.habits.length) {
        await createSnapshot(record).catch(() => {});
        lastSnapshotAt = Date.now();
      }
    }
    emitStatus('saved', 'Saved locally', nowIso);
    return ok;
  }

  function scheduleSave(state, delay = 220, options = {}) {
    emitStatus('saving', 'Saving…', null);
    clearTimeout(saveTimer);
    saveTimer = setTimeout(() => {
      saveAppDataNow(state, options);
    }, delay);
  }

  async function flushSave(state) {
    if (saveTimer) {
      clearTimeout(saveTimer);
      saveTimer = null;
      return saveAppDataNow(state);
    }
    return true;
  }

  async function createSnapshot(record) {
    const id = 'snap-' + Date.now();
    const snap = {
      id,
      createdAt: new Date().toISOString(),
      eventCount: (record.events || []).length,
      taskCount: (record.tasks || []).length,
      habitCount: (record.habits || []).length,
      payload: record
    };
    await idbPut(STORE_SNAPSHOTS, null, snap);
    const all = await idbGetAll(STORE_SNAPSHOTS);
    all.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    for (const old of all.slice(MAX_SNAPSHOTS)) {
      await idbDelete(STORE_SNAPSHOTS, old.id).catch(() => {});
    }
    return snap;
  }

  async function listSnapshots() {
    try {
      const all = await idbGetAll(STORE_SNAPSHOTS);
      return all.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    } catch {
      return [];
    }
  }

  async function saveCoverPhoto(dataUrl) {
    const clean = sanitizeImageDataUrl(dataUrl);
    if (!clean) throw new Error('Invalid image format');
    await idbPut(STORE_MEDIA, 'cover', clean);
    return clean;
  }

  async function loadCoverPhoto() {
    try {
      const val = await idbGet(STORE_MEDIA, 'cover');
      return typeof val === 'string' ? sanitizeImageDataUrl(val) : '';
    } catch {
      return '';
    }
  }

  async function deleteCoverPhoto() {
    await idbDelete(STORE_MEDIA, 'cover').catch(() => {});
    safeLocalRemove(LEGACY_COVER_KEY);
  }

  async function resetAllStorage() {
    clearTimeout(saveTimer);
    saveTimer = null;
    safeLocalRemove(APP_KEY_V2);
    safeLocalRemove(PREFS_KEY);
    safeLocalRemove(LEGACY_NOTES_KEY);
    safeLocalRemove(LEGACY_SETTINGS_KEY);
    safeLocalRemove(LEGACY_COVER_KEY);
    try {
      await idbDelete(STORE_DATA, 'state');
      await idbDelete(STORE_MEDIA, 'cover');
      const snaps = await listSnapshots();
      for (const s of snaps) await idbDelete(STORE_SNAPSHOTS, s.id).catch(() => {});
    } catch (err) {
      console.warn('Reset IndexedDB error:', err);
    }
  }

  async function optimiseImageFile(file) {
    if (!file) throw new Error('No file selected');
    const allowedTypes = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];
    if (!allowedTypes.includes(file.type)) {
      throw new Error('Unsupported image format. Please choose JPG, PNG, WebP, or GIF.');
    }
    if (file.size > MAX_IMAGE_BYTES) {
      throw new Error('Image is larger than 15 MB. Please choose a smaller photo.');
    }
    // Magic-byte validation to ensure real image content
    const head = new Uint8Array(await file.slice(0, 12).arrayBuffer());
    const isJpeg = head[0] === 0xff && head[1] === 0xd8 && head[2] === 0xff;
    const isPng = head[0] === 0x89 && head[1] === 0x50 && head[2] === 0x4e && head[3] === 0x47;
    const isGif = head[0] === 0x47 && head[1] === 0x49 && head[2] === 0x46;
    const isWebp = head[0] === 0x52 && head[1] === 0x49 && head[2] === 0x46 && head[3] === 0x46 &&
                   head[8] === 0x57 && head[9] === 0x45 && head[10] === 0x42 && head[11] === 0x50;
    if (!isJpeg && !isPng && !isGif && !isWebp) {
      throw new Error('The selected file does not appear to be a valid image.');
    }

    const src = await new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result);
      reader.onerror = () => reject(new Error('Could not read the image file.'));
      reader.readAsDataURL(file);
    });
    const img = await new Promise((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error('The selected image could not be decoded.'));
      el.src = src;
    });
    const maxDim = 2000;
    const scale = Math.min(1, maxDim / Math.max(img.naturalWidth || 1, img.naturalHeight || 1));
    const w = Math.max(1, Math.round(img.naturalWidth * scale));
    const h = Math.max(1, Math.round(img.naturalHeight * scale));
    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, w, h);
    ctx.drawImage(img, 0, 0, w, h);
    let dataUrl = canvas.toDataURL('image/jpeg', 0.85);
    if (dataUrl.length > 3.5 * 1024 * 1024) {
      dataUrl = canvas.toDataURL('image/jpeg', 0.72);
    }
    return dataUrl;
  }

  window.Momento = window.Momento || {};
  window.Momento.constants = {
    SCHEMA_VERSION,
    DEFAULT_CATEGORIES,
    DEFAULT_SETTINGS,
    MAX_IMAGE_BYTES
  };
  window.Momento.utils = {
    escapeHtml,
    pad,
    dateKey,
    isLeapYear,
    daysInMonth,
    parseDate,
    sanitizeHex,
    sanitizeUrl,
    sanitizeImageDataUrl,
    createId,
    hexToRgb,
    clamp,
    addDays,
    diffDays,
    getTodayIn2027,
    getRealTodayKey,
    isValidTime,
    normaliseCategory,
    normaliseRecurrence,
    normaliseEvent,
    normaliseTask,
    normaliseHabit,
    normaliseSettings,
    mergeCategories
  };
  window.Momento.storage = {
    loadAppData,
    saveAppDataNow,
    scheduleSave,
    flushSave,
    createSnapshot,
    listSnapshots,
    saveCoverPhoto,
    loadCoverPhoto,
    deleteCoverPhoto,
    resetAllStorage,
    optimiseImageFile,
    setStatusCallback,
    isHealthy: () => storageHealthy,
    migrateFromObject,
    createEmptyState
  };
})();
