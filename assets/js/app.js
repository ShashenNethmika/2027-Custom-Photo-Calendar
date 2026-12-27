(() => {
  'use strict';

  const M = window.Momento;
  const $ = id => document.getElementById(id);

  let state = null;
  let coverPhoto = '';
  let calIndex = { eventMap: new Map(), taskMap: new Map(), allOccurrences: [] };
  let toastTimer = null;
  let undoCallback = null;
  let deferredInstallPrompt = null;
  let waitingWorker = null;

  const ui = {
    page: 'calendar',
    view: 'month',
    month: 0,
    selectedDate: '2027-01-01',
    agendaQuery: '',
    agendaCategory: 'all',
    eventQuery: '',
    eventCategory: 'all',
    eventDateFilter: 'all',
    taskFilter: 'pending',
    taskSort: 'due',
    taskQuery: '',
    searchCategory: 'all',
    searchFrom: '',
    searchTo: ''
  };

  function getAppContext() {
    state.month = ui.month;
    state.selectedDate = ui.selectedDate;
    state.view = ui.view;
    state.coverPhoto = coverPhoto;
    return state;
  }

  function rebuildIndex() {
    calIndex = M.calendar.buildIndex(state.events, state.tasks);
  }

  function showToast(message, options = {}) {
    const el = $('toast');
    if (!el) return;
    undoCallback = typeof options.onUndo === 'function' ? options.onUndo : null;
    const { escapeHtml } = M.utils;
    el.innerHTML = `<span>${escapeHtml(message)}</span>` +
      (undoCallback ? `<button type="button" class="toast-undo" id="toastUndoBtn">${escapeHtml(M.i18n.t('undo'))}</button>` : '');
    if (undoCallback) {
      const ub = $('toastUndoBtn');
      if (ub) ub.addEventListener('click', () => {
        const fn = undoCallback;
        undoCallback = null;
        el.classList.remove('show');
        if (fn) fn();
      });
    }
    el.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.remove('show'), undoCallback ? 5500 : 3200);
  }

  function updateSaveIndicator(status, message, timestamp) {
    const dot = $('saveDot');
    const lbl = $('saveStatus');
    const lastEl = $('lastSavedTimestamp');
    if (dot) dot.dataset.state = status;
    if (lbl) {
      const t = M.i18n.t;
      lbl.textContent = status === 'saving' ? t('saving') : status === 'error' ? t('saveFailed') : t('savedLocally');
    }
    if (lastEl && timestamp) {
      lastEl.textContent = new Date(timestamp).toLocaleString();
    }
  }

  function persistNow(options) {
    return M.storage.saveAppDataNow(state, options);
  }

  function persistSoon(delay = 220, options) {
    M.storage.scheduleSave(state, delay, options);
  }

  function updateConnectionStatus() {
    const online = navigator.onLine;
    const { t } = M.i18n;
    const lbl = $('connectionLabel');
    const hint = $('connectionHint');
    const dot = $('onlineDot');
    if (lbl) lbl.textContent = online ? t('readyToPlan') : t('offlineTitle');
    if (hint) hint.textContent = online ? t('dataLocal') : t('offlineHint');
    if (dot) dot.classList.toggle('is-offline', !online);
  }

  function setPage(page) {
    const allowed = ['calendar', 'events', 'tasks', 'habits', 'statistics', 'design', 'backup'];
    if (!allowed.includes(page)) page = 'calendar';
    ui.page = page;
    document.querySelectorAll('.page').forEach(sec => sec.classList.toggle('active', sec.id === 'page-' + page));
    document.querySelectorAll('.nav-item').forEach(btn => btn.classList.toggle('active', btn.dataset.page === page));
    const labels = {
      calendar: 'navCalendar', events: 'navEvents', tasks: 'navTasks',
      habits: 'navHabits', statistics: 'navStats', design: 'navDesign', backup: 'navBackup'
    };
    const crumb = $('pageCrumb');
    if (crumb) crumb.textContent = M.i18n.t(labels[page]);
    $('sidebar').classList.remove('open');
    $('appOverlay').classList.remove('show');
    closeRemindersPopover();
    if (page === 'calendar') renderCalendarSection();
    if (page === 'events') renderEventsSection();
    if (page === 'tasks') renderTasksSection();
    if (page === 'habits') renderHabitsSection();
    if (page === 'statistics') M.statistics.renderStatistics(getAppContext(), calIndex);
    if (page === 'design') M.settings.renderPreview(getAppContext(), calIndex);
    if (page === 'backup') renderBackupSection();
    if (location.hash !== '#' + page) history.replaceState(null, '', '#' + page);
  }

  function setView(view) {
    if (!['day', 'week', 'month', 'year', 'agenda'].includes(view)) view = 'month';
    ui.view = view;
    if (ui.page !== 'calendar') setPage('calendar');
    else renderCalendarSection();
  }

  function openDay(dateStr) {
    const p = M.utils.parseDate(dateStr, true);
    if (!p) return;
    ui.selectedDate = dateStr;
    ui.month = p[1] - 1;
    ui.view = 'day';
    setPage('calendar');
  }

  function openMonth(monthIndex) {
    ui.month = Math.max(0, Math.min(11, Number(monthIndex) || 0));
    ui.selectedDate = `2027-${M.utils.pad(ui.month + 1)}-01`;
    ui.view = 'month';
    setPage('calendar');
  }

  function renderCalendarHeading() {
    const { monthName, formatDateLocalized, t } = M.i18n;
    const h = $('calendarHeading');
    if (!h) return;
    if (ui.view === 'year') h.textContent = t('fullYearLabel');
    else if (ui.view === 'agenda') h.textContent = `${t('viewAgenda')} · 2027`;
    else if (ui.view === 'day') h.textContent = formatDateLocalized(ui.selectedDate);
    else if (ui.view === 'week') {
      const wd = M.calendar.getWeekDates(ui.selectedDate, state.settings.weekStart);
      const a = wd[0] && wd[0] >= '2027-01-01' ? wd[0] : '2027-01-01';
      const b = wd[6] && wd[6] <= '2027-12-31' ? wd[6] : '2027-12-31';
      h.textContent = `${formatDateLocalized(a, { short: true })} – ${formatDateLocalized(b, { short: true })}`;
    } else {
      h.textContent = `${monthName(ui.month)} 2027`;
    }
  }

  function renderCalendarStats() {
    const { getTodayIn2027 } = M.utils;
    const { formatDateLocalized, monthName, t } = M.i18n;
    const today = getTodayIn2027();
    $('statEvents').textContent = String(state.events.length);
    const openTasks = state.tasks.filter(tk => !tk.completed).length;
    $('statTasks').textContent = String(openTasks);
    $('statMonth').textContent = ui.view === 'year' ? '2027' : monthName(ui.month);
    const nextOcc = calIndex.allOccurrences.find(o => !o.event.completed && o.date >= today);
    $('statNext').textContent = nextOcc ? formatDateLocalized(nextOcc.date, { short: true }) : t('noEvents');
  }

  function renderUpcomingSidebar() {
    const list = $('upcomingList');
    if (!list) return;
    const { escapeHtml, getTodayIn2027 } = M.utils;
    const { monthName, t } = M.i18n;
    const today = getTodayIn2027();
    const upcoming = calIndex.allOccurrences.filter(o => !o.event.completed && o.date >= today).slice(0, 5);
    if (!upcoming.length) {
      list.innerHTML = `<div class="empty-state compact"><p>${escapeHtml(t('noUpcoming'))}</p></div>`;
      return;
    }
    list.innerHTML = upcoming.map(occ => {
      const ev = occ.event;
      const col = M.calendar.getEventColor(ev, state.categories);
      const day = occ.date.slice(8, 10).replace(/^0/, '');
      const mon = monthName(Number(occ.date.slice(5, 7)) - 1, true);
      const cat = state.categories.find(c => c.id === ev.category);
      return `<button type="button" class="upcoming-item" data-edit-event="${escapeHtml(ev.id)}">` +
        `<span class="date-tile"><strong>${day}</strong><small>${escapeHtml(mon)}</small></span>` +
        `<span class="upcoming-info"><strong>${escapeHtml(ev.title)}</strong><small><i class="category-dot" style="background:${col}"></i>${escapeHtml(cat ? cat.name : ev.category)}${!ev.allDay && ev.startTime ? ' · ' + escapeHtml(ev.startTime) : ''}</small></span>` +
        `</button>`;
    }).join('');
  }

  function renderCalendarSection() {
    const ctx = { state: getAppContext(), index: calIndex, month: ui.month, agendaQuery: ui.agendaQuery, agendaCategory: ui.agendaCategory };
    renderCalendarHeading();
    document.querySelectorAll('[data-view]').forEach(btn => btn.classList.toggle('selected', btn.dataset.view === ui.view));
    const prevBtn = $('previousNav');
    const nextBtn = $('nextNav');
    if (prevBtn) prevBtn.disabled = ui.view === 'month' && ui.month === 0;
    if (nextBtn) nextBtn.disabled = ui.view === 'month' && ui.month === 11;
    const jp = $('quickDatePicker');
    if (jp && document.activeElement !== jp) jp.value = ui.selectedDate;

    const container = $('calendarView');
    if (container) {
      if (ui.view === 'year') container.innerHTML = M.calendar.renderYearView(ctx);
      else if (ui.view === 'week') container.innerHTML = M.calendar.renderWeekView(ctx);
      else if (ui.view === 'day') container.innerHTML = M.calendar.renderDayView(ctx);
      else if (ui.view === 'agenda') container.innerHTML = M.calendar.renderAgendaView(ctx);
      else container.innerHTML = M.calendar.renderMonthView(ctx);
    }

    renderCalendarStats();
    renderUpcomingSidebar();
    M.reminders.renderRemindersPanel(getAppContext(), calIndex);
  }

  function renderEventsSection() {
    const filterSel = $('eventFilter');
    if (filterSel) filterSel.innerHTML = M.events.renderCategoryOptions(state.categories, ui.eventCategory, true);
    M.events.renderEventsList({
      state: getAppContext(),
      query: ui.eventQuery,
      category: ui.eventCategory,
      dateFilter: ui.eventDateFilter,
      month: ui.month
    });
  }

  function renderTasksSection() {
    M.tasks.renderTasks(getAppContext(), ui.taskFilter, ui.taskSort, ui.taskQuery);
  }

  function renderHabitsSection() {
    M.habits.renderHabits(getAppContext());
  }

  function renderBackupSection() {
    const lastEl = $('lastSavedTimestamp');
    if (lastEl) lastEl.textContent = state.meta && state.meta.lastSavedAt ? new Date(state.meta.lastSavedAt).toLocaleString() : '—';
    const bkpEl = $('lastBackupTimestamp');
    if (bkpEl) bkpEl.textContent = state.settings.lastBackupAt ? new Date(state.settings.lastBackupAt).toLocaleString() : 'Never';
    const holMeta = $('holidaySourceNote');
    if (holMeta) holMeta.textContent = M.calendar.getHolidayMeta().source;
    const remBanner = $('backupReminderBanner');
    if (remBanner) {
      const hasData = state.events.length + state.tasks.length + state.habits.length > 0;
      const last = state.settings.lastBackupAt ? new Date(state.settings.lastBackupAt).getTime() : 0;
      remBanner.hidden = !(hasData && (!last || Date.now() - last > 14 * 86400000));
    }
    M.backup.renderSnapshotsList(async snap => {
      if (!snap || !snap.payload) return;
      state = M.storage.migrateFromObject(snap.payload, 'snapshot');
      await persistNow();
      refreshAll();
      showToast('Recovery snapshot restored');
    });
  }

  function refreshAll() {
    rebuildIndex();
    M.i18n.setLang(state.settings.language);
    M.i18n.applyTranslations();
    M.settings.applyDesignSettings(getAppContext());
    updateConnectionStatus();
    renderCalendarSection();
    if (ui.page === 'events') renderEventsSection();
    if (ui.page === 'tasks') renderTasksSection();
    if (ui.page === 'habits') renderHabitsSection();
    if (ui.page === 'statistics') M.statistics.renderStatistics(getAppContext(), calIndex);
    if (ui.page === 'design') M.settings.renderPreview(getAppContext(), calIndex);
    if (ui.page === 'backup') renderBackupSection();
  }

  function navigateStep(delta) {
    const { addDays, parseDate } = M.utils;
    if (ui.view === 'month') {
      ui.month = Math.max(0, Math.min(11, ui.month + delta));
      ui.selectedDate = `2027-${M.utils.pad(ui.month + 1)}-01`;
    } else if (ui.view === 'week') {
      const next = addDays(ui.selectedDate, delta * 7);
      if (next && next >= '2027-01-01' && next <= '2027-12-31') {
        ui.selectedDate = next;
        ui.month = parseDate(next, true)[1] - 1;
      }
    } else if (ui.view === 'day') {
      const next = addDays(ui.selectedDate, delta);
      if (next && next >= '2027-01-01' && next <= '2027-12-31') {
        ui.selectedDate = next;
        ui.month = parseDate(next, true)[1] - 1;
      }
    }
    renderCalendarSection();
  }

  function jumpToToday() {
    const real = M.utils.getRealTodayKey();
    if (real.startsWith('2027-')) {
      ui.selectedDate = real;
      ui.month = Number(real.slice(5, 7)) - 1;
      renderCalendarSection();
      showToast('Jumped to today');
    } else {
      ui.selectedDate = '2027-01-01';
      ui.month = 0;
      renderCalendarSection();
      showToast('Showing start of 2027 (today is ' + real + ')');
    }
  }

  // Global Search Palette
  function openSearchModal() {
    const dlg = $('searchDialog');
    const catSel = $('globalSearchCategory');
    if (catSel) catSel.innerHTML = M.events.renderCategoryOptions(state.categories, ui.searchCategory, true);
    renderGlobalSearchResults();
    if (dlg && typeof dlg.showModal === 'function') dlg.showModal();
    else if (dlg) dlg.setAttribute('open', '');
    setTimeout(() => { const inp = $('globalSearchInput'); if (inp) inp.focus(); }, 30);
  }

  function closeSearchModal() {
    const dlg = $('searchDialog');
    if (dlg && typeof dlg.close === 'function' && dlg.open) dlg.close();
    else if (dlg) dlg.removeAttribute('open');
  }

  function saveRecentSearch(q) {
    const clean = q.trim();
    if (clean.length < 2) return;
    state.recentSearches = [clean, ...(state.recentSearches || []).filter(s => s.toLowerCase() !== clean.toLowerCase())].slice(0, 6);
    persistSoon(500);
  }

  function renderGlobalSearchResults() {
    const input = $('globalSearchInput');
    const out = $('globalSearchResults');
    if (!input || !out) return;
    const { escapeHtml } = M.utils;
    const { formatDateLocalized, t } = M.i18n;
    const { icon, calendar } = M;
    const q = input.value.trim().toLowerCase();
    const cat = ui.searchCategory;
    const from = ui.searchFrom;
    const to = ui.searchTo;

    if (!q && cat === 'all' && !from && !to) {
      const recent = state.recentSearches || [];
      out.innerHTML = recent.length
        ? `<div class="recent-wrap"><h4>${escapeHtml(t('recentSearches'))}</h4><div class="recent-chips">${recent.map(r => `<button type="button" class="recent-chip" data-use-recent="${escapeHtml(r)}">${icon('history', 13)} ${escapeHtml(r)}</button>`).join('')}</div></div>`
        : `<div class="empty-state compact"><p>${escapeHtml(t('searchPlaceholder'))}</p></div>`;
      return;
    }

    const results = [];
    state.events.forEach(ev => {
      if (cat !== 'all' && ev.category !== cat) return;
      if (from && ev.date < from) return;
      if (to && ev.date > to) return;
      const hay = `${ev.title} ${ev.details} ${ev.location} ${ev.category} ${ev.date}`.toLowerCase();
      if (!q || hay.includes(q)) results.push({ kind: 'event', id: ev.id, title: ev.title, sub: `${formatDateLocalized(ev.date, { short: true })}${ev.location ? ' · ' + ev.location : ''}`, badge: ev.category, color: calendar.getEventColor(ev, state.categories) });
    });
    state.tasks.forEach(tk => {
      if (cat !== 'all' && tk.category !== cat) return;
      if (from && (!tk.dueDate || tk.dueDate < from)) return;
      if (to && (!tk.dueDate || tk.dueDate > to)) return;
      const hay = `${tk.title} ${tk.description} ${tk.category} ${tk.dueDate}`.toLowerCase();
      if (!q || hay.includes(q)) results.push({ kind: 'task', id: tk.id, title: tk.title, sub: tk.dueDate ? formatDateLocalized(tk.dueDate, { short: true }) : 'No due date', badge: 'Task', color: '#8f6b47' });
    });
    if (cat === 'all' && !from && !to) {
      state.habits.forEach(h => {
        if (q && `${h.name} ${h.description}`.toLowerCase().includes(q)) {
          results.push({ kind: 'habit', id: h.id, title: h.name, sub: h.description || h.frequency, badge: 'Habit', color: h.color });
        }
      });
    }

    if (!results.length) {
      out.innerHTML = `<div class="empty-state compact"><p>${escapeHtml(t('noSearchResults'))}</p></div>`;
      return;
    }

    out.innerHTML = results.slice(0, 30).map(r =>
      `<button type="button" class="search-res-row" data-sr-kind="${r.kind}" data-sr-id="${escapeHtml(r.id)}">` +
      `<span class="agenda-dot" style="background:${r.color}"></span>` +
      `<span class="sr-copy"><strong>${escapeHtml(r.title)}</strong><small>${escapeHtml(r.sub)}</small></span>` +
      `<span class="cat-pill" style="--pill-color:${r.color}">${escapeHtml(r.badge)}</span>` +
      `</button>`
    ).join('');
  }

  function toggleRemindersPopover() {
    const pop = $('remindersPopover');
    if (!pop) return;
    const isHidden = pop.hidden;
    pop.hidden = !isHidden;
    if (isHidden) M.reminders.renderRemindersPanel(getAppContext(), calIndex);
  }
  function closeRemindersPopover() {
    const pop = $('remindersPopover');
    if (pop) pop.hidden = true;
  }

  function updateSetting(key, value, opts = {}) {
    state.settings[key] = value;
    M.settings.applyDesignSettings(getAppContext());
    if (opts.i18n) {
      M.i18n.setLang(value);
      M.i18n.applyTranslations();
      updateConnectionStatus();
    }
    if (opts.immediate) persistNow();
    else persistSoon(220);
    if (!opts.skipCalendar) renderCalendarSection();
    if (ui.page === 'design' && !opts.skipPreview) M.settings.renderPreview(getAppContext(), calIndex);
    if (ui.page === 'habits') renderHabitsSection();
  }

  function setupDragAndDrop() {
    const cal = $('calendarView');
    if (!cal) return;
    let draggedId = null;

    cal.addEventListener('dragstart', e => {
      const btn = e.target.closest('[data-event-id]');
      if (!btn) return;
      draggedId = btn.dataset.eventId;
      e.dataTransfer.setData('text/plain', draggedId);
      e.dataTransfer.effectAllowed = 'move';
      btn.classList.add('is-dragging');
    });
    cal.addEventListener('dragend', e => {
      const btn = e.target.closest('[data-event-id]');
      if (btn) btn.classList.remove('is-dragging');
      cal.querySelectorAll('.drag-over').forEach(el => el.classList.remove('drag-over'));
      draggedId = null;
    });
    cal.addEventListener('dragover', e => {
      const cell = e.target.closest('.day-cell[data-date]');
      if (!cell || !draggedId) return;
      e.preventDefault();
      e.dataTransfer.dropEffect = 'move';
      cal.querySelectorAll('.drag-over').forEach(el => el.classList.remove('drag-over'));
      cell.classList.add('drag-over');
    });
    cal.addEventListener('drop', e => {
      const cell = e.target.closest('.day-cell[data-date]');
      if (!cell) return;
      e.preventDefault();
      cell.classList.remove('drag-over');
      const id = draggedId || e.dataTransfer.getData('text/plain');
      if (!id) return;
      if (M.events.rescheduleEvent(state, id, cell.dataset.date)) {
        persistNow();
        refreshAll();
        showToast(`Event moved to ${M.i18n.formatDateLocalized(cell.dataset.date, { short: true })}`);
      }
      draggedId = null;
    });
  }

  function bindEvents() {
    // Navigation
    document.querySelectorAll('.nav-item').forEach(btn => btn.addEventListener('click', () => setPage(btn.dataset.page)));
    document.querySelectorAll('[data-go]').forEach(btn => btn.addEventListener('click', () => setPage(btn.dataset.go)));
    $('mobileMenu').addEventListener('click', () => { $('sidebar').classList.add('open'); $('appOverlay').classList.add('show'); });
    $('appOverlay').addEventListener('click', () => { $('sidebar').classList.remove('open'); $('appOverlay').classList.remove('show'); closeRemindersPopover(); });

    // Topbar actions
    $('topAddEvent').addEventListener('click', () => M.events.openEventDialog(getAppContext(), { date: ui.selectedDate }));
    $('sideAddEvent').addEventListener('click', () => M.events.openEventDialog(getAppContext(), { date: ui.selectedDate }));
    $('eventsAddButton').addEventListener('click', () => M.events.openEventDialog(getAppContext(), { date: ui.selectedDate }));
    $('editCoverButton').addEventListener('click', () => setPage('design'));
    $('themeToggle').addEventListener('click', () => {
      const next = state.settings.theme === 'dark' ? 'light' : 'dark';
      updateSetting('theme', next, { immediate: true });
    });
    $('langToggle').addEventListener('click', () => {
      const next = state.settings.language === 'en' ? 'si' : 'en';
      updateSetting('language', next, { immediate: true, i18n: true });
      showToast(next === 'si' ? 'භාෂාව සිංහලට මාරු විය' : 'Language switched to English');
    });
    $('searchTrigger').addEventListener('click', openSearchModal);
    $('reminderTrigger').addEventListener('click', e => { e.stopPropagation(); toggleRemindersPopover(); });
    $('closeRemindersPopover').addEventListener('click', closeRemindersPopover);
    $('enableNotificationsBtn').addEventListener('click', () => {
      M.reminders.requestNotificationPermission(state, (granted, msg) => {
        persistNow();
        M.reminders.renderRemindersPanel(getAppContext(), calIndex);
        showToast(msg);
      });
    });

    // Calendar toolbar
    document.querySelectorAll('[data-view]').forEach(btn => btn.addEventListener('click', () => setView(btn.dataset.view)));
    $('previousNav').addEventListener('click', () => navigateStep(-1));
    $('nextNav').addEventListener('click', () => navigateStep(1));
    $('todayButton').addEventListener('click', jumpToToday);
    $('quickDatePicker').addEventListener('change', e => {
      if (M.utils.parseDate(e.target.value, true)) {
        ui.selectedDate = e.target.value;
        ui.month = Number(e.target.value.slice(5, 7)) - 1;
        renderCalendarSection();
      }
    });

    // Delegated Calendar View Clicks (Year View bug FIXED: year-day checked BEFORE open-month!)
    $('calendarView').addEventListener('click', e => {
      const evBtn = e.target.closest('[data-event-id]');
      if (evBtn) { e.stopPropagation(); M.events.openEventDialog(getAppContext(), { id: evBtn.dataset.eventId }); return; }

      const editBtn = e.target.closest('[data-edit-event]');
      if (editBtn) { e.stopPropagation(); M.events.openEventDialog(getAppContext(), { id: editBtn.dataset.editEvent }); return; }

      const dupBtn = e.target.closest('[data-duplicate-event]');
      if (dupBtn) {
        e.stopPropagation();
        M.events.duplicateEventById(state, dupBtn.dataset.duplicateEvent, () => {
          persistNow(); refreshAll(); showToast(M.i18n.t('eventDuplicated'));
        });
        return;
      }

      const addBtn = e.target.closest('[data-add-date]');
      if (addBtn) { e.stopPropagation(); M.events.openEventDialog(getAppContext(), { date: addBtn.dataset.addDate }); return; }

      const yearDay = e.target.closest('[data-year-day]');
      if (yearDay) { e.stopPropagation(); openDay(yearDay.dataset.yearDay); return; }

      const openDayBtn = e.target.closest('[data-open-day]');
      if (openDayBtn) { e.stopPropagation(); openDay(openDayBtn.dataset.openDay); return; }

      const openMonthBtn = e.target.closest('[data-open-month]');
      if (openMonthBtn) { e.stopPropagation(); openMonth(openMonthBtn.dataset.openMonth); return; }

      const cell = e.target.closest('.day-cell[data-date]');
      if (cell) {
        ui.selectedDate = cell.dataset.date;
        M.events.openEventDialog(getAppContext(), { date: cell.dataset.date });
      }
    });

    // Agenda inline search & filter
    $('calendarView').addEventListener('input', e => {
      if (e.target.id === 'agendaSearchInput') {
        ui.agendaQuery = e.target.value;
        const pos = e.target.selectionStart;
        renderCalendarSection();
        const inp = $('agendaSearchInput');
        if (inp) { inp.focus(); inp.setSelectionRange(pos, pos); }
      }
    });
    $('calendarView').addEventListener('change', e => {
      if (e.target.id === 'agendaCategoryFilter') { ui.agendaCategory = e.target.value; renderCalendarSection(); }
      if (e.target.dataset.toggleTask) {
        M.tasks.toggleTask(state, e.target.dataset.toggleTask);
        persistNow(); refreshAll();
      }
    });

    // Calendar keyboard navigation
    $('calendarView').addEventListener('keydown', e => {
      const cell = e.target.closest('[data-date]');
      if (!cell) return;
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        if (cell.dataset.yearDay) openDay(cell.dataset.yearDay);
        else M.events.openEventDialog(getAppContext(), { date: cell.dataset.date });
      } else if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(e.key)) {
        const delta = e.key === 'ArrowLeft' ? -1 : e.key === 'ArrowRight' ? 1 : e.key === 'ArrowUp' ? -7 : 7;
        const next = M.utils.addDays(cell.dataset.date, delta);
        if (next && next >= '2027-01-01' && next <= '2027-12-31') {
          e.preventDefault();
          const targetEl = $('calendarView').querySelector(`[data-date="${next}"]`);
          if (targetEl) targetEl.focus();
        }
      }
    });

    // Sidebar upcoming clicks
    $('upcomingList').addEventListener('click', e => {
      const item = e.target.closest('[data-edit-event]');
      if (item) M.events.openEventDialog(getAppContext(), { id: item.dataset.editEvent });
    });

    // Reminders popover clicks
    $('remindersPanelBody').addEventListener('click', e => {
      const item = e.target.closest('[data-edit-event]');
      if (item) { closeRemindersPopover(); M.events.openEventDialog(getAppContext(), { id: item.dataset.editEvent }); }
    });

    // Events page controls
    $('eventSearch').addEventListener('input', e => { ui.eventQuery = e.target.value; renderEventsSection(); });
    $('eventFilter').addEventListener('change', e => { ui.eventCategory = e.target.value; renderEventsSection(); });
    $('eventDateFilter').addEventListener('change', e => { ui.eventDateFilter = e.target.value; renderEventsSection(); });
    $('allEventsList').addEventListener('click', e => {
      const edit = e.target.closest('[data-edit-event]');
      const del = e.target.closest('[data-delete-event]');
      const dup = e.target.closest('[data-duplicate-event]');
      const openD = e.target.closest('[data-open-day]');
      if (openD) { openDay(openD.dataset.openDay); return; }
      if (edit) M.events.openEventDialog(getAppContext(), { id: edit.dataset.editEvent });
      if (dup) M.events.duplicateEventById(state, dup.dataset.duplicateEvent, () => { persistNow(); refreshAll(); showToast(M.i18n.t('eventDuplicated')); });
      if (del) M.events.deleteEventById(state, del.dataset.deleteEvent, {
        onDeleted: (_ev, undo) => { persistNow(); refreshAll(); showToast(M.i18n.t('eventDeleted'), { onUndo: undo }); },
        onRestored: () => { persistNow(); refreshAll(); showToast('Event restored'); }
      });
    });
    $('allEventsList').addEventListener('change', e => {
      if (e.target.dataset.toggleEventDone) {
        const ev = state.events.find(x => x.id === e.target.dataset.toggleEventDone);
        if (ev) { ev.completed = e.target.checked; ev.updatedAt = new Date().toISOString(); persistNow(); refreshAll(); }
      }
    });

    // Category Manager Dialog
    $('manageCategoriesBtn').addEventListener('click', () => {
      M.events.renderCategoryManager(state);
      const dlg = $('categoriesDialog');
      if (dlg.showModal) dlg.showModal();
    });
    $('closeCategoriesDialog').addEventListener('click', () => $('categoriesDialog').close());
    $('addCategoryForm').addEventListener('submit', e => {
      e.preventDefault();
      const name = $('newCategoryName').value.trim();
      const color = $('newCategoryColor').value;
      if (!name) return;
      const id = 'cat-' + name.toLowerCase().replace(/[^a-z0-9]+/g, '-').slice(0, 20) + '-' + Date.now().toString(36).slice(-3);
      state.categories.push({ id, name, color, builtIn: false });
      $('newCategoryName').value = '';
      persistNow();
      M.events.renderCategoryManager(state);
      refreshAll();
      showToast('Category added');
    });
    $('categoryManagerList').addEventListener('change', e => {
      if (e.target.dataset.catColor) {
        const cat = state.categories.find(c => c.id === e.target.dataset.catColor);
        if (cat) { cat.color = e.target.value; persistNow(); refreshAll(); }
      }
      if (e.target.dataset.catName) {
        const cat = state.categories.find(c => c.id === e.target.dataset.catName);
        if (cat && e.target.value.trim()) { cat.name = e.target.value.trim().slice(0, 32); persistNow(); refreshAll(); }
      }
    });
    $('categoryManagerList').addEventListener('click', e => {
      const del = e.target.closest('[data-delete-cat]');
      if (!del) return;
      const catId = del.dataset.deleteCat;
      state.events.forEach(ev => { if (ev.category === catId) ev.category = 'Personal'; });
      state.tasks.forEach(tk => { if (tk.category === catId) tk.category = 'Personal'; });
      state.categories = state.categories.filter(c => c.id !== catId);
      persistNow();
      M.events.renderCategoryManager(state);
      refreshAll();
      showToast('Category deleted');
    });

    // Event Dialog
    $('eventForm').addEventListener('submit', e => {
      e.preventDefault();
      M.events.saveEventFromForm(state, (_rec, msg) => {
        persistNow(); refreshAll(); showToast(msg);
      });
    });
    $('eventAllDay').addEventListener('change', M.events.syncTimeFieldsVisibility);
    $('eventColor').addEventListener('input', () => { $('eventColor').dataset.active = '1'; $('eventColorClear').hidden = false; });
    $('eventColorClear').addEventListener('click', () => { $('eventColor').dataset.active = '0'; $('eventColorClear').hidden = true; });
    $('eventReminder').addEventListener('change', e => { $('eventReminderCustomWrap').hidden = e.target.value !== 'custom'; });
    $('eventRepeat').addEventListener('change', e => { $('repeatOptionsWrap').hidden = e.target.value === 'none'; });
    $('closeEventDialog').addEventListener('click', M.events.closeEventDialog);
    $('cancelEventButton').addEventListener('click', M.events.closeEventDialog);
    $('deleteEventButton').addEventListener('click', () => M.events.deleteEventById(state, $('eventId').value, {
      onDeleted: (_ev, undo) => { persistNow(); refreshAll(); showToast(M.i18n.t('eventDeleted'), { onUndo: undo }); },
      onRestored: () => { persistNow(); refreshAll(); showToast('Event restored'); }
    }));
    $('duplicateEventButton').addEventListener('click', () => M.events.duplicateEventById(state, $('eventId').value, () => {
      persistNow(); refreshAll(); showToast(M.i18n.t('eventDuplicated'));
    }));

    // Tasks page & Dialog
    $('addTaskBtn').addEventListener('click', () => M.tasks.openTaskDialog(state));
    $('taskSearch').addEventListener('input', e => { ui.taskQuery = e.target.value; renderTasksSection(); });
    $('taskFilter').addEventListener('change', e => { ui.taskFilter = e.target.value; renderTasksSection(); });
    $('taskSort').addEventListener('change', e => { ui.taskSort = e.target.value; renderTasksSection(); });
    $('tasksList').addEventListener('click', e => {
      const openD = e.target.closest('[data-open-day]');
      if (openD) { openDay(openD.dataset.openDay); return; }
      const edit = e.target.closest('[data-edit-task]');
      if (edit) M.tasks.openTaskDialog(state, edit.dataset.editTask);
      const del = e.target.closest('[data-delete-task]');
      if (del && M.tasks.deleteTask(state, del.dataset.deleteTask)) { persistNow(); refreshAll(); showToast('Task deleted'); }
    });
    $('tasksList').addEventListener('change', e => {
      if (e.target.dataset.toggleTask) { M.tasks.toggleTask(state, e.target.dataset.toggleTask); persistNow(); refreshAll(); }
    });
    $('taskForm').addEventListener('submit', e => {
      e.preventDefault();
      M.tasks.saveTaskFromForm(state, (_tk, msg, isErr) => {
        if (isErr) return showToast(msg);
        persistNow(); refreshAll(); showToast(msg);
      });
    });
    $('closeTaskDialog').addEventListener('click', M.tasks.closeTaskDialog);
    $('cancelTaskDialog').addEventListener('click', M.tasks.closeTaskDialog);
    $('deleteTaskButton').addEventListener('click', () => {
      if (M.tasks.deleteTask(state, $('taskId').value)) { persistNow(); refreshAll(); showToast('Task deleted'); }
    });

    // Habits page & Dialog
    $('addHabitBtn').addEventListener('click', () => M.habits.openHabitDialog(state));
    $('enableHabitsNowBtn').addEventListener('click', () => updateSetting('enableHabits', true, { immediate: true }));
    $('habitsPrevMonth').addEventListener('click', () => { if (ui.month > 0) { ui.month--; renderHabitsSection(); } });
    $('habitsNextMonth').addEventListener('click', () => { if (ui.month < 11) { ui.month++; renderHabitsSection(); } });
    $('habitsList').addEventListener('click', e => {
      const toggle = e.target.closest('[data-toggle-habit]');
      if (toggle) {
        M.habits.toggleHabitDay(state, toggle.dataset.toggleHabit, toggle.dataset.habitDate);
        persistSoon(150);
        renderHabitsSection();
        return;
      }
      const edit = e.target.closest('[data-edit-habit]');
      if (edit) M.habits.openHabitDialog(state, edit.dataset.editHabit);
      const del = e.target.closest('[data-delete-habit]');
      if (del && M.habits.deleteHabit(state, del.dataset.deleteHabit)) { persistNow(); refreshAll(); showToast('Habit deleted'); }
    });
    $('habitForm').addEventListener('submit', e => {
      e.preventDefault();
      M.habits.saveHabitFromForm(state, (_h, msg, isErr) => {
        if (isErr) return showToast(msg);
        persistNow(); refreshAll(); showToast(msg);
      });
    });
    $('closeHabitDialog').addEventListener('click', M.habits.closeHabitDialog);
    $('cancelHabitDialog').addEventListener('click', M.habits.closeHabitDialog);
    $('deleteHabitButton').addEventListener('click', () => {
      if (M.habits.deleteHabit(state, $('habitId').value)) { persistNow(); refreshAll(); showToast('Habit deleted'); }
    });

    // Statistics clicks
    $('statsDeadlines').addEventListener('click', e => {
      const ev = e.target.closest('[data-edit-event]');
      const tk = e.target.closest('[data-edit-task]');
      if (ev) M.events.openEventDialog(getAppContext(), { id: ev.dataset.editEvent });
      if (tk) M.tasks.openTaskDialog(state, tk.dataset.editTask);
    });
    $('statsMonthlySummary').addEventListener('click', e => {
      const mBtn = e.target.closest('[data-open-month]');
      if (mBtn) openMonth(mBtn.dataset.openMonth);
    });

    // Design Studio controls (debounced text inputs!)
    $('calendarTitle').addEventListener('input', e => updateSetting('title', e.target.value, { skipCalendar: true }));
    $('calendarSubtitle').addEventListener('input', e => updateSetting('subtitle', e.target.value, { skipCalendar: true }));
    $('photoFit').addEventListener('change', e => updateSetting('photoFit', e.target.value, { immediate: true }));
    $('photoZoom').addEventListener('input', e => updateSetting('photoZoom', e.target.value, { skipCalendar: true }));
    $('photoPosX').addEventListener('input', e => updateSetting('photoPosX', e.target.value, { skipCalendar: true }));
    $('photoPosY').addEventListener('input', e => updateSetting('photoPosY', e.target.value, { skipCalendar: true }));
    $('resetPhotoPos').addEventListener('click', () => {
      state.settings.photoZoom = '100'; state.settings.photoPosX = '50'; state.settings.photoPosY = '50';
      M.settings.applyDesignSettings(getAppContext()); persistNow(); showToast('Photo framing reset');
    });
    $('coverUpload').addEventListener('change', async e => {
      const file = e.target.files && e.target.files[0];
      if (!file) return;
      try {
        showToast('Optimising cover photo…');
        const optimised = await M.storage.optimiseImageFile(file);
        await M.storage.saveCoverPhoto(optimised);
        coverPhoto = optimised;
        M.settings.applyDesignSettings(getAppContext());
        showToast('Cover photo saved locally');
      } catch (err) {
        showToast(err.message || 'Could not save photo.');
      }
      e.target.value = '';
    });
    $('removePhoto').addEventListener('click', async () => {
      await M.storage.deleteCoverPhoto();
      coverPhoto = '';
      M.settings.applyDesignSettings(getAppContext());
      showToast('Cover photo removed');
    });
    $('templateOptions').addEventListener('click', e => {
      const btn = e.target.closest('[data-template]');
      if (!btn) return;
      const tpl = M.settings.TEMPLATES.find(x => x.id === btn.dataset.template);
      if (!tpl) return;
      state.settings.template = tpl.id;
      state.settings.theme = tpl.theme;
      state.settings.accent = tpl.accent;
      state.settings.weekendColor = tpl.weekendColor;
      state.settings.fontFamily = tpl.fontFamily;
      M.settings.applyDesignSettings(getAppContext());
      M.settings.renderPreview(getAppContext(), calIndex);
      persistNow();
      showToast(`Applied ${tpl.name} template`);
    });
    $('colourOptions').addEventListener('click', e => {
      const btn = e.target.closest('[data-accent-swatch]');
      if (!btn) return;
      state.settings.accent = btn.dataset.accentSwatch;
      if (btn.dataset.weekendSwatch) state.settings.weekendColor = btn.dataset.weekendSwatch;
      M.settings.applyDesignSettings(getAppContext());
      M.settings.renderPreview(getAppContext(), calIndex);
      persistNow();
    });
    $('customAccent').addEventListener('input', e => updateSetting('accent', e.target.value, { skipCalendar: true }));
    $('weekendColorInput').addEventListener('input', e => updateSetting('weekendColor', e.target.value, { skipCalendar: true }));
    document.querySelectorAll('[data-theme-choice]').forEach(btn => btn.addEventListener('click', () => updateSetting('theme', btn.dataset.themeChoice, { immediate: true })));
    $('fontFamilySelect').addEventListener('change', e => updateSetting('fontFamily', e.target.value, { immediate: true }));
    $('fontSizeSelect').addEventListener('change', e => updateSetting('fontSize', e.target.value, { immediate: true }));
    $('weekStart').addEventListener('change', e => updateSetting('weekStart', e.target.value, { immediate: true }));
    $('languageSelect').addEventListener('change', e => updateSetting('language', e.target.value, { immediate: true, i18n: true }));
    $('showPoya').addEventListener('change', e => updateSetting('showPoya', e.target.checked, { immediate: true }));
    $('showHolidays').addEventListener('change', e => updateSetting('showHolidays', e.target.checked, { immediate: true }));
    $('showProvisionalBadge').addEventListener('change', e => updateSetting('showProvisionalBadge', e.target.checked, { immediate: true }));
    $('enableHabitsToggle').addEventListener('change', e => updateSetting('enableHabits', e.target.checked, { immediate: true }));
    $('compactCellsToggle').addEventListener('change', e => updateSetting('compactCells', e.target.checked, { immediate: true }));

    // Export Studio controls
    $('exportFormatSelect').addEventListener('change', e => {
      $('exportQualityWrap').hidden = e.target.value !== 'jpeg';
    });
    $('exportQualityRange').addEventListener('input', e => { $('exportQualityVal').textContent = e.target.value + '%'; });
    $('downloadImageButton').addEventListener('click', async () => {
      const btn = $('downloadImageButton');
      const orig = btn.innerHTML;
      btn.disabled = true;
      btn.textContent = 'Rendering…';
      try {
        const res = await M.exporter.exportImage(getAppContext(), calIndex, {
          view: $('exportViewSelect').value,
          format: $('exportFormatSelect').value,
          scale: Number($('exportScaleSelect').value) || 2,
          quality: (Number($('exportQualityRange').value) || 92) / 100
        });
        showToast(`Exported ${res.filename} (${res.width}×${res.height}px)`);
      } catch (err) {
        console.error('Export failed:', err);
        showToast(err.message || 'Export failed. Try Print / Save PDF.');
      } finally {
        btn.disabled = false;
        btn.innerHTML = orig;
      }
    });

    $('printScopeSelect').addEventListener('change', e => {
      $('printRangeWrap').hidden = e.target.value !== 'range';
    });
    $('printButton').addEventListener('click', () => {
      M.exporter.printCalendar(getAppContext(), calIndex, {
        paper: $('printPaperSelect').value,
        scope: $('printScopeSelect').value,
        fromMonth: $('printFromMonth').value,
        toMonth: $('printToMonth').value
      });
    });

    // Backup & Restore controls
    $('exportJsonButton').addEventListener('click', async () => {
      try {
        await M.backup.exportJsonBackup(getAppContext());
        await persistNow({ snapshot: true });
        renderBackupSection();
        showToast('JSON backup downloaded');
      } catch (err) {
        console.error(err);
        showToast('Could not create backup file.');
      }
    });
    $('importJsonButton').addEventListener('click', () => $('importJsonFile').click());
    $('importJsonFile').addEventListener('change', e => {
      const file = e.target.files && e.target.files[0];
      e.target.value = '';
      if (!file) return;
      const reader = new FileReader();
      reader.onload = () => {
        try {
          const parsed = M.backup.parseAndValidateBackup(reader.result, file.size, getAppContext());
          M.backup.showImportPreview(parsed, file.name);
        } catch (err) {
          showToast(err.message || M.i18n.t('invalidBackup'));
        }
      };
      reader.onerror = () => showToast('Could not read the selected file.');
      reader.readAsText(file);
    });
    $('importMergeBtn').addEventListener('click', () => M.backup.applyPendingImport(state, 'merge', async msg => {
      coverPhoto = await M.storage.loadCoverPhoto();
      await persistNow();
      refreshAll();
      showToast(msg);
    }));
    $('importReplaceBtn').addEventListener('click', () => M.backup.applyPendingImport(state, 'replace', async msg => {
      coverPhoto = await M.storage.loadCoverPhoto();
      await persistNow();
      refreshAll();
      showToast(msg);
    }));
    $('cancelImportBtn').addEventListener('click', M.backup.closeImportPreview);
    $('closeImportPreview').addEventListener('click', M.backup.closeImportPreview);

    $('resetAppButton').addEventListener('click', async () => {
      if (!window.confirm(M.i18n.t('confirmReset'))) return;
      await M.storage.resetAllStorage();
      state = M.storage.createEmptyState();
      coverPhoto = '';
      refreshAll();
      showToast('Local calendar reset');
    });

    // Global Search modal
    $('globalSearchInput').addEventListener('input', renderGlobalSearchResults);
    $('globalSearchInput').addEventListener('keydown', e => {
      if (e.key === 'Enter') saveRecentSearch(e.target.value);
    });
    $('globalSearchCategory').addEventListener('change', e => { ui.searchCategory = e.target.value; renderGlobalSearchResults(); });
    $('globalSearchFrom').addEventListener('change', e => { ui.searchFrom = e.target.value; renderGlobalSearchResults(); });
    $('globalSearchTo').addEventListener('change', e => { ui.searchTo = e.target.value; renderGlobalSearchResults(); });
    $('clearGlobalSearch').addEventListener('click', () => {
      $('globalSearchInput').value = '';
      ui.searchCategory = 'all'; ui.searchFrom = ''; ui.searchTo = '';
      $('globalSearchCategory').value = 'all'; $('globalSearchFrom').value = ''; $('globalSearchTo').value = '';
      renderGlobalSearchResults();
    });
    $('closeSearchDialog').addEventListener('click', closeSearchModal);
    $('globalSearchResults').addEventListener('click', e => {
      const rec = e.target.closest('[data-use-recent]');
      if (rec) { $('globalSearchInput').value = rec.dataset.useRecent; renderGlobalSearchResults(); return; }
      const row = e.target.closest('[data-sr-kind]');
      if (!row) return;
      saveRecentSearch($('globalSearchInput').value);
      closeSearchModal();
      const { srKind, srId } = row.dataset;
      if (srKind === 'event') M.events.openEventDialog(getAppContext(), { id: srId });
      else if (srKind === 'task') { setPage('tasks'); M.tasks.openTaskDialog(state, srId); }
      else if (srKind === 'habit') { setPage('habits'); M.habits.openHabitDialog(state, srId); }
    });

    // Global keyboard shortcuts
    document.addEventListener('keydown', e => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        openSearchModal();
      } else if (e.key === 'Escape') {
        closeRemindersPopover();
        $('sidebar').classList.remove('open');
        $('appOverlay').classList.remove('show');
      } else if (!/input|textarea|select/i.test(e.target.tagName) && !e.ctrlKey && !e.metaKey && !e.altKey) {
        if (e.key.toLowerCase() === 't' && ui.page === 'calendar') jumpToToday();
        if (e.key.toLowerCase() === 'n') M.events.openEventDialog(getAppContext(), { date: ui.selectedDate });
      }
    });

    document.addEventListener('click', e => {
      const pop = $('remindersPopover');
      if (pop && !pop.hidden && !pop.contains(e.target) && !$('reminderTrigger').contains(e.target)) {
        closeRemindersPopover();
      }
    });

    // Dialog backdrop close
    document.querySelectorAll('dialog').forEach(dlg => {
      dlg.addEventListener('click', e => { if (e.target === dlg) dlg.close(); });
    });

    // Flush pending debounced saves before leaving page
    window.addEventListener('beforeunload', () => { M.storage.flushSave(state); });
    window.addEventListener('online', updateConnectionStatus);
    window.addEventListener('offline', updateConnectionStatus);
    window.addEventListener('hashchange', () => setPage(location.hash.slice(1)));
  }

  function setupPWA() {
    const installBtn = $('installAppButton');
    const isIOS = /iphone|ipad|ipod/i.test(navigator.userAgent) && !window.navigator.standalone;
    if (isIOS && installBtn) installBtn.hidden = false;

    window.addEventListener('beforeinstallprompt', e => {
      e.preventDefault();
      deferredInstallPrompt = e;
      if (installBtn) installBtn.hidden = false;
    });
    if (installBtn) {
      installBtn.addEventListener('click', async () => {
        if (!deferredInstallPrompt) {
          showToast(isIOS ? M.i18n.t('iosInstallHint') : 'Use your browser menu to install Momento.');
          return;
        }
        deferredInstallPrompt.prompt();
        await deferredInstallPrompt.userChoice;
        deferredInstallPrompt = null;
        installBtn.hidden = true;
      });
    }
    window.addEventListener('appinstalled', () => {
      if (installBtn) installBtn.hidden = true;
      showToast('Momento installed successfully');
    });

    const updateBanner = $('swUpdateBanner');
    const updateBtn = $('swUpdateNowBtn');
    if (updateBtn) {
      updateBtn.addEventListener('click', () => {
        if (waitingWorker) waitingWorker.postMessage({ type: 'SKIP_WAITING' });
        else location.reload();
      });
    }

    const canSW = 'serviceWorker' in navigator &&
      (location.protocol === 'https:' || location.hostname === 'localhost' || location.hostname === '127.0.0.1' || location.hostname === '[::1]');
    if (canSW) {
      navigator.serviceWorker.register('./sw.js').then(reg => {
        if (reg.waiting) {
          waitingWorker = reg.waiting;
          if (updateBanner) updateBanner.hidden = false;
        }
        reg.addEventListener('updatefound', () => {
          const nw = reg.installing;
          if (!nw) return;
          nw.addEventListener('statechange', () => {
            if (nw.state === 'installed' && navigator.serviceWorker.controller) {
              waitingWorker = nw;
              if (updateBanner) updateBanner.hidden = false;
            }
          });
        });
      }).catch(err => console.warn('SW registration skipped:', err));

      let refreshing = false;
      navigator.serviceWorker.addEventListener('controllerchange', () => {
        if (refreshing) return;
        refreshing = true;
        location.reload();
      });
    }
  }

  async function init() {
    M.hydrateIcons();
    M.settings.renderTemplatesAndSwatches();
    M.storage.setStatusCallback(updateSaveIndicator);

    const [loaded] = await Promise.all([
      M.storage.loadAppData(),
      M.calendar.loadHolidays()
    ]);
    state = loaded.state;
    coverPhoto = loaded.coverPhoto;

    // Smart initial month
    const real = M.utils.getRealTodayKey();
    if (real.startsWith('2027-')) {
      ui.selectedDate = real;
      ui.month = Number(real.slice(5, 7)) - 1;
    }

    // Populate month dropdowns in Print studio
    const fillMonthSelect = id => {
      const sel = $(id);
      if (!sel) return;
      sel.innerHTML = M.i18n.MONTHS_EN.map((n, i) => `<option value="${i}">${n}</option>`).join('');
    };
    fillMonthSelect('printFromMonth');
    fillMonthSelect('printToMonth');

    bindEvents();
    setupDragAndDrop();
    refreshAll();
    setupPWA();

    if (state.meta && state.meta.migratedFrom) {
      await persistNow({ snapshot: true });
      showToast(`Migrated previous data (${state.events.length} event(s)) safely`);
    }

    M.reminders.startScheduler(() => {
      M.reminders.checkAndFireReminders(getAppContext(), calIndex, msg => showToast(msg), () => persistSoon(400));
    });

    const requested = location.hash.slice(1);
    if (requested) setPage(requested);
  }

  // Expose minimal debug/test hook safely
  window.Momento.app = {
    getState: () => state,
    getIndex: () => calIndex,
    setPage,
    setView,
    openDay,
    openMonth,
    refreshAll
  };

  init().catch(err => {
    console.error('Momento startup error:', err);
    showToast('Momento could not start cleanly. Please refresh.');
  });
})();
