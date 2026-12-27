(() => {
  'use strict';

  let intervalId = null;

  function eventTriggerTimestamp(occ) {
    const ev = occ.event;
    if (!ev.reminder || ev.reminder === 'none') return null;
    const minsBefore = Number(ev.reminder);
    if (!Number.isFinite(minsBefore) || minsBefore < 0) return null;
    const p = window.Momento.utils.parseDate(occ.date, true);
    if (!p) return null;
    const timeStr = !ev.allDay && ev.startTime ? ev.startTime : '09:00';
    const [hh, mm] = timeStr.split(':').map(Number);
    const startMs = new Date(p[0], p[1] - 1, p[2], hh, mm, 0, 0).getTime();
    return startMs - minsBefore * 60000;
  }

  function getUpcomingAndMissed(state, index) {
    const now = Date.now();
    const horizon = now + 7 * 24 * 60 * 60 * 1000;
    const missedCutoff = now - 24 * 60 * 60 * 1000;
    const upcoming = [];
    const dueNow = [];
    const missed = [];

    index.allOccurrences.forEach(occ => {
      const ev = occ.event;
      if (ev.completed || !ev.reminder || ev.reminder === 'none') return;
      const triggerAt = eventTriggerTimestamp(occ);
      if (triggerAt == null) return;
      const logKey = `${ev.id}|${occ.date}|${ev.reminder}`;
      const alreadyFired = Boolean(state.remindersLog && state.remindersLog[logKey]);

      if (triggerAt <= now && triggerAt >= missedCutoff) {
        if (!alreadyFired) dueNow.push({ occ, triggerAt, logKey });
        else missed.push({ occ, triggerAt, logKey, seen: true });
      } else if (triggerAt < missedCutoff) {
        if (!alreadyFired && triggerAt >= now - 7 * 86400000) {
          missed.push({ occ, triggerAt, logKey, seen: false });
        }
      } else if (triggerAt > now && triggerAt <= horizon) {
        upcoming.push({ occ, triggerAt, logKey });
      }
    });

    upcoming.sort((a, b) => a.triggerAt - b.triggerAt);
    dueNow.sort((a, b) => a.triggerAt - b.triggerAt);
    missed.sort((a, b) => b.triggerAt - a.triggerAt);
    return { upcoming, dueNow, missed };
  }

  function checkAndFireReminders(state, index, notifyToast, saveFn) {
    const { dueNow } = getUpcomingAndMissed(state, index);
    if (!dueNow.length) return 0;

    state.remindersLog = state.remindersLog || {};
    let fired = 0;

    dueNow.forEach(item => {
      const ev = item.occ.event;
      state.remindersLog[item.logKey] = new Date().toISOString();
      fired++;
      const msg = `${ev.title} (${ev.allDay ? 'All day' : ev.startTime || ''})`;
      if (notifyToast) notifyToast(`Reminder: ${msg}`);
      if (state.settings.notificationsEnabled && 'Notification' in window && Notification.permission === 'granted') {
        try {
          new Notification('Momento Reminder', {
            body: msg + (ev.location ? ` · ${ev.location}` : ''),
            icon: './assets/icons/icon-192.png',
            tag: item.logKey
          });
        } catch (err) {
          console.warn('Notification error:', err);
        }
      }
    });

    if (fired > 0 && saveFn) saveFn();
    return fired;
  }

  async function requestNotificationPermission(state, onDone) {
    if (!('Notification' in window)) {
      onDone(false, 'Browser notifications are not supported on this device.');
      return;
    }
    if (Notification.permission === 'granted') {
      state.settings.notificationsEnabled = true;
      onDone(true, window.Momento.i18n.t('notificationsEnabled'));
      return;
    }
    if (Notification.permission === 'denied') {
      state.settings.notificationsEnabled = false;
      onDone(false, window.Momento.i18n.t('notificationsBlocked'));
      return;
    }
    try {
      const result = await Notification.requestPermission();
      const granted = result === 'granted';
      state.settings.notificationsEnabled = granted;
      onDone(granted, granted ? window.Momento.i18n.t('notificationsEnabled') : 'Notification permission was not granted.');
    } catch {
      onDone(false, 'Could not request notification permission.');
    }
  }

  function formatReminderOffset(rem) {
    if (rem === '0') return 'At start';
    const m = Number(rem);
    if (m === 1440) return '1 day before';
    if (m % 60 === 0 && m >= 60) return `${m / 60} hr before`;
    return `${m} min before`;
  }

  function renderRemindersPanel(state, index) {
    const container = document.getElementById('remindersPanelBody');
    const badge = document.getElementById('reminderBadge');
    const permStatus = document.getElementById('notificationStatusText');
    const permBtn = document.getElementById('enableNotificationsBtn');

    const { upcoming, dueNow, missed } = getUpcomingAndMissed(state, index);
    const activeCount = dueNow.length + upcoming.length;
    if (badge) {
      badge.textContent = String(activeCount);
      badge.hidden = activeCount === 0;
    }

    const { t, formatDateLocalized } = window.Momento.i18n;
    const { escapeHtml } = window.Momento.utils;
    const { icon } = window.Momento;

    if (permStatus && permBtn) {
      if (!('Notification' in window)) {
        permStatus.textContent = 'Notifications API unavailable in this browser.';
        permBtn.disabled = true;
      } else if (Notification.permission === 'granted' && state.settings.notificationsEnabled) {
        permStatus.textContent = t('notificationsEnabled');
        permBtn.textContent = 'Enabled';
      } else if (Notification.permission === 'denied') {
        permStatus.textContent = t('notificationsBlocked');
        permBtn.disabled = true;
      } else {
        permStatus.textContent = t('notificationsNote');
        permBtn.disabled = false;
        permBtn.textContent = t('notificationsEnable');
      }
    }

    if (!container) return;

    const allWithRem = index.allOccurrences.filter(o => !o.event.completed && o.event.reminder && o.event.reminder !== 'none');
    if (!upcoming.length && !missed.length && !allWithRem.length) {
      container.innerHTML = `<div class="empty-state">${icon('bell', 24)}<p>No reminders set. Add a reminder when creating or editing an event.</p></div>`;
      return;
    }

    const renderRow = (item, kind) => {
      const ev = item.occ.event;
      const col = window.Momento.calendar.getEventColor(ev, state.categories);
      return `<button type="button" class="rem-item rem-${kind}" data-edit-event="${escapeHtml(ev.id)}">` +
        `<span class="agenda-dot" style="background:${col}"></span>` +
        `<span class="rem-copy"><strong>${escapeHtml(ev.title)}</strong><small>${escapeHtml(formatDateLocalized(item.occ.date, { short: true }))}${ev.startTime ? ' · ' + escapeHtml(ev.startTime) : ''} · ${escapeHtml(formatReminderOffset(ev.reminder))}</small></span>` +
        `<span class="rem-tag">${kind === 'missed' ? 'Missed' : 'Scheduled'}</span>` +
        `</button>`;
    };

    const sections = [];
    if (upcoming.length) {
      sections.push(`<h4 class="rem-section-title">Next 7 days (${upcoming.length})</h4>` + upcoming.map(i => renderRow(i, 'upcoming')).join(''));
    }
    if (missed.length) {
      sections.push(`<h4 class="rem-section-title">Recent / Missed (${missed.length})</h4>` + missed.slice(0, 6).map(i => renderRow(i, 'missed')).join(''));
    }
    if (!upcoming.length && !missed.length && allWithRem.length) {
      sections.push(`<h4 class="rem-section-title">All scheduled reminders (${allWithRem.length})</h4>` +
        allWithRem.slice(0, 12).map(occ => renderRow({ occ }, 'scheduled')).join(''));
    }

    container.innerHTML = sections.join('');
  }

  function startScheduler(tickFn) {
    stopScheduler();
    intervalId = setInterval(tickFn, 30000);
  }

  function stopScheduler() {
    if (intervalId) {
      clearInterval(intervalId);
      intervalId = null;
    }
  }

  window.Momento = window.Momento || {};
  window.Momento.reminders = {
    getUpcomingAndMissed,
    checkAndFireReminders,
    requestNotificationPermission,
    renderRemindersPanel,
    startScheduler,
    stopScheduler
  };
})();
