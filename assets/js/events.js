(() => {
  'use strict';

  let lastDeletedEvent = null;

  function renderCategoryOptions(categories, selectedId, includeAll = false) {
    const { escapeHtml } = window.Momento.utils;
    const { t } = window.Momento.i18n;
    const opts = includeAll ? `<option value="all">${escapeHtml(t('allCategories'))}</option>` : '';
    return opts + (categories || []).map(c =>
      `<option value="${escapeHtml(c.id)}"${selectedId === c.id ? ' selected' : ''}>${escapeHtml(c.name)}</option>`
    ).join('');
  }

  function renderEventsList(ctx) {
    const { state, query = '', category = 'all', dateFilter = 'all', month = 0 } = ctx;
    const { escapeHtml, getTodayIn2027, pad } = window.Momento.utils;
    const { formatDateLocalized, monthName, t } = window.Momento.i18n;
    const { icon, calendar } = window.Momento;
    const q = query.trim().toLowerCase();
    const today = getTodayIn2027();
    const monthPrefix = `2027-${pad(month + 1)}`;

    let list = (state.events || []).slice();
    if (category !== 'all') list = list.filter(ev => ev.category === category);
    if (dateFilter === 'upcoming') list = list.filter(ev => (ev.endDate || ev.date) >= today && !ev.completed);
    else if (dateFilter === 'month') list = list.filter(ev => ev.date.startsWith(monthPrefix) || (ev.endDate && ev.endDate.startsWith(monthPrefix)));
    else if (dateFilter === 'completed') list = list.filter(ev => ev.completed);

    if (q) {
      list = list.filter(ev => {
        const cat = state.categories.find(c => c.id === ev.category);
        const hay = `${ev.title} ${ev.details} ${ev.location} ${ev.category} ${cat ? cat.name : ''} ${ev.date}`.toLowerCase();
        return hay.includes(q);
      });
    }

    list.sort((a, b) => a.date.localeCompare(b.date) || (a.startTime || '').localeCompare(b.startTime || '') || a.title.localeCompare(b.title));

    const summary = document.getElementById('eventCountLabel');
    if (summary) summary.textContent = t('eventsShown', { n: list.length });

    const container = document.getElementById('allEventsList');
    if (!container) return;

    if (!list.length) {
      container.innerHTML = `<div class="empty-state">${icon('search', 28)}<p>${escapeHtml(t('noMatchingEvents'))}</p></div>`;
      return;
    }

    container.innerHTML = list.map(ev => {
      const col = calendar.getEventColor(ev, state.categories);
      const cat = state.categories.find(c => c.id === ev.category);
      const day = ev.date.slice(8, 10).replace(/^0/, '');
      const mon = monthName(Number(ev.date.slice(5, 7)) - 1, true);
      const timeLabel = ev.allDay ? t('allDayLabel') : `${ev.startTime || ''}${ev.endTime ? '–' + ev.endTime : ''}`;
      const rangeLabel = ev.endDate && ev.endDate !== ev.date ? ` → ${formatDateLocalized(ev.endDate, { short: true })}` : '';
      return `<article class="event-row${ev.completed ? ' is-done' : ''}" style="--event-color:${col}">` +
        `<button type="button" class="event-datebox" data-open-day="${ev.date}" aria-label="Open ${escapeHtml(formatDateLocalized(ev.date))}"><strong>${day}</strong><small>${escapeHtml(mon)}</small></button>` +
        `<div class="event-row-copy">` +
        `<div class="event-row-title"><label class="inline-check"><input type="checkbox" data-toggle-event-done="${escapeHtml(ev.id)}" ${ev.completed ? 'checked' : ''} aria-label="Toggle completed"></label><strong>${escapeHtml(ev.title)}</strong>${ev.recurrence ? `<span class="mini-badge">${icon('repeat', 11)} ${escapeHtml(ev.recurrence.freq)}</span>` : ''}${ev.reminder && ev.reminder !== 'none' ? `<span class="mini-badge">${icon('bell', 11)}</span>` : ''}</div>` +
        `<p class="event-meta-line"><span class="category-dot" style="background:${col}"></span>${escapeHtml(formatDateLocalized(ev.date, { short: true }))}${escapeHtml(rangeLabel)} · ${escapeHtml(timeLabel)}${ev.location ? ' · ' + escapeHtml(ev.location) : ''}</p>` +
        (ev.details ? `<p class="event-details-preview">${escapeHtml(ev.details)}</p>` : '') +
        `</div>` +
        `<div class="event-row-meta">` +
        `<span class="cat-pill" style="--pill-color:${col}">${escapeHtml(cat ? cat.name : ev.category)}</span>` +
        `<div class="row-actions">` +
        `<button type="button" data-duplicate-event="${escapeHtml(ev.id)}" title="${escapeHtml(t('duplicate'))}" aria-label="Duplicate ${escapeHtml(ev.title)}">${icon('copy', 15)}</button>` +
        `<button type="button" data-edit-event="${escapeHtml(ev.id)}" title="Edit" aria-label="Edit ${escapeHtml(ev.title)}">${icon('edit', 15)}</button>` +
        `<button type="button" data-delete-event="${escapeHtml(ev.id)}" title="${escapeHtml(t('delete'))}" aria-label="Delete ${escapeHtml(ev.title)}">${icon('trash', 15)}</button>` +
        `</div></div></article>`;
    }).join('');
  }

  function openEventDialog(state, opts = {}) {
    const { id = '', date = '' } = opts;
    const ev = id ? state.events.find(item => item.id === id) : null;
    const { t } = window.Momento.i18n;
    const { pad, parseDate } = window.Momento.utils;
    const fallbackDate = parseDate(date, true) ? date : (state.selectedDate || `2027-${pad(state.month + 1)}-01`);

    const $ = elId => document.getElementById(elId);
    $('eventId').value = ev ? ev.id : '';
    $('dialogHeading').textContent = ev ? t('eventModalEdit') : t('eventModalNew');
    $('eventTitle').value = ev ? ev.title : '';
    $('eventDate').value = ev ? ev.date : fallbackDate;
    $('eventEndDate').value = ev ? (ev.endDate || ev.date) : fallbackDate;
    $('eventAllDay').checked = ev ? Boolean(ev.allDay) : true;
    $('eventStartTime').value = ev && ev.startTime ? ev.startTime : '09:00';
    $('eventEndTime').value = ev && ev.endTime ? ev.endTime : '10:00';
    $('eventCategory').innerHTML = renderCategoryOptions(state.categories, ev ? ev.category : 'Personal', false);
    $('eventColor').value = ev && ev.color ? ev.color : '';
    $('eventColorClear').hidden = !(ev && ev.color);
    $('eventLocation').value = ev ? ev.location : '';
    $('eventUrl').value = ev ? ev.url : '';
    $('eventDetails').value = ev ? ev.details : '';
    $('eventCompleted').checked = ev ? Boolean(ev.completed) : false;

    const rem = ev ? (ev.reminder || 'none') : (state.settings.defaultReminder || 'none');
    const presets = ['none', '0', '5', '15', '30', '60', '1440'];
    if (presets.includes(String(rem))) {
      $('eventReminder').value = String(rem);
      $('eventReminderCustom').value = '';
      $('eventReminderCustomWrap').hidden = true;
    } else {
      $('eventReminder').value = 'custom';
      $('eventReminderCustom').value = String(rem);
      $('eventReminderCustomWrap').hidden = false;
    }

    const rec = ev && ev.recurrence ? ev.recurrence : null;
    $('eventRepeat').value = rec ? rec.freq : 'none';
    $('eventRepeatInterval').value = rec ? rec.interval : 1;
    $('eventRepeatUntil').value = rec ? (rec.until || '') : '';
    $('eventRepeatCount').value = rec && rec.count ? rec.count : '';
    $('repeatOptionsWrap').hidden = !rec || rec.freq === 'none';

    syncTimeFieldsVisibility();
    $('eventFormError').textContent = '';
    $('eventFormError').hidden = true;
    $('deleteEventButton').hidden = !ev;
    $('duplicateEventButton').hidden = !ev;
    $('saveEventButton').textContent = ev ? t('saveChanges') : t('save');

    const dlg = $('eventDialog');
    if (typeof dlg.showModal === 'function') dlg.showModal();
    else dlg.setAttribute('open', '');
    setTimeout(() => $('eventTitle').focus(), 40);
  }

  function syncTimeFieldsVisibility() {
    const allDay = document.getElementById('eventAllDay').checked;
    document.getElementById('eventTimeFields').hidden = allDay;
  }

  function closeEventDialog() {
    const dlg = document.getElementById('eventDialog');
    if (dlg && typeof dlg.close === 'function' && dlg.open) dlg.close();
    else if (dlg) dlg.removeAttribute('open');
  }

  function showFormError(msg) {
    const el = document.getElementById('eventFormError');
    if (!el) return;
    el.textContent = msg;
    el.hidden = false;
  }

  function saveEventFromForm(state, onSaved) {
    const $ = elId => document.getElementById(elId);
    const { parseDate, normaliseEvent, sanitizeUrl, createId } = window.Momento.utils;
    const { t } = window.Momento.i18n;

    const title = $('eventTitle').value.trim();
    const date = $('eventDate').value;
    const endDate = $('eventEndDate').value || date;
    const allDay = $('eventAllDay').checked;
    const startTime = $('eventStartTime').value;
    const endTime = $('eventEndTime').value;
    const urlInput = $('eventUrl').value.trim();

    if (!title) return showFormError('Please enter an event title.');
    if (!parseDate(date, true)) return showFormError('Please choose a valid start date in 2027.');
    if (!parseDate(endDate, true) || endDate < date) return showFormError('End date must be on or after the start date within 2027.');
    if (!allDay && startTime && endTime && endDate === date && endTime < startTime) {
      return showFormError('End time must be after start time for single-day events.');
    }
    if (urlInput && !sanitizeUrl(urlInput)) {
      return showFormError('URL must start with https:// or http://');
    }

    const remSel = $('eventReminder').value;
    const reminder = remSel === 'custom'
      ? String(Math.max(0, Math.min(10080, Number($('eventReminderCustom').value) || 0)))
      : remSel;

    const freq = $('eventRepeat').value;
    const recurrence = freq !== 'none' ? {
      freq,
      interval: Math.max(1, Math.min(30, Number($('eventRepeatInterval').value) || 1)),
      until: $('eventRepeatUntil').value || '',
      count: $('eventRepeatCount').value ? Number($('eventRepeatCount').value) : null
    } : null;

    const id = $('eventId').value;
    const existing = id ? state.events.find(e => e.id === id) : null;
    const record = normaliseEvent({
      id: id || createId('evt'),
      date,
      endDate,
      title,
      allDay,
      startTime: allDay ? '' : startTime,
      endTime: allDay ? '' : endTime,
      category: $('eventCategory').value,
      color: $('eventColor').dataset.active === '1' ? $('eventColor').value : '',
      location: $('eventLocation').value,
      url: urlInput,
      details: $('eventDetails').value,
      reminder,
      recurrence,
      completed: $('eventCompleted').checked,
      createdAt: existing ? existing.createdAt : new Date().toISOString(),
      updatedAt: new Date().toISOString()
    }, state.categories);

    if (!record) return showFormError('Could not validate this event. Please check your entries.');

    if (id) state.events = state.events.map(e => e.id === id ? record : e);
    else state.events.push(record);

    closeEventDialog();
    onSaved(record, id ? t('eventUpdated') : t('eventSaved'));
  }

  function deleteEventById(state, id, callbacks) {
    const ev = state.events.find(e => e.id === id);
    if (!ev) return;
    const { t } = window.Momento.i18n;
    if (!window.confirm(t('confirmDeleteEvent', { title: ev.title }))) return;
    lastDeletedEvent = { ...ev };
    state.events = state.events.filter(e => e.id !== id);
    closeEventDialog();
    callbacks.onDeleted(ev, () => {
      if (!lastDeletedEvent) return;
      state.events.push(lastDeletedEvent);
      lastDeletedEvent = null;
      callbacks.onRestored();
    });
  }

  function duplicateEventById(state, id, onDuplicated) {
    const ev = state.events.find(e => e.id === id);
    if (!ev) return;
    const copy = {
      ...ev,
      id: window.Momento.utils.createId('evt'),
      title: `${ev.title} (copy)`.slice(0, 120),
      completed: false,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };
    state.events.push(copy);
    closeEventDialog();
    onDuplicated(copy);
  }

  function rescheduleEvent(state, id, newDate) {
    const { parseDate, diffDays, addDays } = window.Momento.utils;
    if (!parseDate(newDate, true)) return false;
    const idx = state.events.findIndex(e => e.id === id);
    if (idx === -1) return false;
    const ev = state.events[idx];
    const span = Math.max(0, diffDays(ev.date, ev.endDate || ev.date));
    let newEnd = addDays(newDate, span);
    if (!newEnd || newEnd > '2027-12-31') newEnd = '2027-12-31';
    state.events[idx] = { ...ev, date: newDate, endDate: newEnd, updatedAt: new Date().toISOString() };
    return true;
  }

  function renderCategoryManager(state) {
    const list = document.getElementById('categoryManagerList');
    if (!list) return;
    const { escapeHtml } = window.Momento.utils;
    const { icon } = window.Momento;
    list.innerHTML = state.categories.map(cat => {
      const count = state.events.filter(e => e.category === cat.id).length;
      return `<div class="cat-mgr-row" data-cat-id="${escapeHtml(cat.id)}">` +
        `<input type="color" class="colour-input small" data-cat-color="${escapeHtml(cat.id)}" value="${escapeHtml(cat.color)}" aria-label="Color for ${escapeHtml(cat.name)}">` +
        `<input type="text" class="text-input compact" data-cat-name="${escapeHtml(cat.id)}" value="${escapeHtml(cat.name)}" maxlength="32" aria-label="Name for ${escapeHtml(cat.name)}">` +
        `<span class="cat-mgr-count">${count}</span>` +
        (!cat.builtIn
          ? `<button type="button" class="icon-button small" data-delete-cat="${escapeHtml(cat.id)}" aria-label="Delete ${escapeHtml(cat.name)}">${icon('trash', 14)}</button>`
          : `<span class="built-in-tag">Default</span>`) +
        `</div>`;
    }).join('');
  }

  window.Momento = window.Momento || {};
  window.Momento.events = {
    renderCategoryOptions,
    renderEventsList,
    openEventDialog,
    closeEventDialog,
    syncTimeFieldsVisibility,
    saveEventFromForm,
    deleteEventById,
    duplicateEventById,
    rescheduleEvent,
    renderCategoryManager
  };
})();
