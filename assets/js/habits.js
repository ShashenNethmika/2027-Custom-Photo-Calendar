(() => {
  'use strict';

  function computeStreaks(habit, refDate) {
    const { addDays } = window.Momento.utils;
    const comps = habit.completions || {};
    const keys = Object.keys(comps).filter(k => comps[k]).sort();
    if (!keys.length) return { current: 0, longest: 0, total: 0 };

    // Longest streak across 2027
    let longest = 1, run = 1;
    for (let i = 1; i < keys.length; i++) {
      if (addDays(keys[i - 1], 1) === keys[i]) {
        run++;
        if (run > longest) longest = run;
      } else {
        run = 1;
      }
    }

    // Current streak anchored at refDate (or latest completed day <= refDate)
    let anchor = comps[refDate] ? refDate : (keys[keys.length - 1] <= refDate ? addDays(refDate, -1) : keys[keys.length - 1]);
    let current = 0;
    if (comps[anchor]) {
      let cur = anchor;
      while (cur >= '2027-01-01' && comps[cur]) {
        current++;
        cur = addDays(cur, -1);
      }
    }
    return { current, longest, total: keys.length };
  }

  function monthlyRate(habit, monthIndex) {
    const { daysInMonth, dateKey } = window.Momento.utils;
    const days = daysInMonth(2027, monthIndex);
    let done = 0;
    for (let d = 1; d <= days; d++) {
      if (habit.completions && habit.completions[dateKey(2027, monthIndex, d)]) done++;
    }
    return { done, days, pct: Math.round((done / days) * 100) };
  }

  function weeklyProgress(habit, anchorDate) {
    const weekDates = window.Momento.calendar.getWeekDates(anchorDate, '1');
    let done = 0;
    weekDates.forEach(d => { if (habit.completions && habit.completions[d]) done++; });
    return { done, goal: habit.goalPerWeek || 7, weekDates };
  }

  function overallMonthlyPct(habits, monthIndex) {
    if (!habits || !habits.length) return 0;
    const sum = habits.reduce((acc, h) => acc + monthlyRate(h, monthIndex).pct, 0);
    return Math.round(sum / habits.length);
  }

  function renderHabits(state) {
    const disabledCard = document.getElementById('habitsDisabledCard');
    const workspace = document.getElementById('habitsWorkspace');
    const container = document.getElementById('habitsList');
    if (!container) return;

    if (!state.settings.enableHabits) {
      if (disabledCard) disabledCard.hidden = false;
      if (workspace) workspace.hidden = true;
      return;
    }
    if (disabledCard) disabledCard.hidden = true;
    if (workspace) workspace.hidden = false;

    const { escapeHtml, daysInMonth, dateKey, getTodayIn2027 } = window.Momento.utils;
    const { monthName, t } = window.Momento.i18n;
    const { icon } = window.Momento;
    const refDate = state.selectedDate || getTodayIn2027();
    const activeMonth = state.month;
    const totalDays = daysInMonth(2027, activeMonth);

    const monthLabel = document.getElementById('habitsMonthLabel');
    if (monthLabel) monthLabel.textContent = `${monthName(activeMonth)} 2027`;

    if (!state.habits.length) {
      container.innerHTML = `<div class="empty-state">${icon('habits', 28)}<p>${escapeHtml(t('noHabits'))}</p></div>`;
      return;
    }

    container.innerHTML = state.habits.map(h => {
      const streaks = computeStreaks(h, refDate);
      const mRate = monthlyRate(h, activeMonth);
      const wk = weeklyProgress(h, refDate);
      const dayCells = Array.from({ length: totalDays }, (_, i) => {
        const d = i + 1;
        const key = dateKey(2027, activeMonth, d);
        const checked = Boolean(h.completions && h.completions[key]);
        return `<button type="button" class="habit-day${checked ? ' done' : ''}" data-toggle-habit="${escapeHtml(h.id)}" data-habit-date="${key}" title="${key}" aria-label="${escapeHtml(h.name)} ${key}" aria-pressed="${checked}" style="--habit-color:${escapeHtml(h.color)}">${d}</button>`;
      }).join('');

      return `<article class="habit-card" style="--habit-color:${escapeHtml(h.color)}">` +
        `<div class="habit-head">` +
        `<div class="habit-title"><span class="habit-dot" style="background:${escapeHtml(h.color)}"></span><div><h3>${escapeHtml(h.name)}</h3>${h.description ? `<p>${escapeHtml(h.description)}</p>` : ''}</div></div>` +
        `<div class="row-actions">` +
        `<button type="button" data-edit-habit="${escapeHtml(h.id)}" aria-label="Edit ${escapeHtml(h.name)}">${icon('edit', 15)}</button>` +
        `<button type="button" data-delete-habit="${escapeHtml(h.id)}" aria-label="Delete ${escapeHtml(h.name)}">${icon('trash', 15)}</button>` +
        `</div></div>` +
        `<div class="habit-stats">` +
        `<div><strong>${streaks.current} ${escapeHtml(t('days'))}</strong><small>${escapeHtml(t('currentStreak'))}</small></div>` +
        `<div><strong>${streaks.longest} ${escapeHtml(t('days'))}</strong><small>${escapeHtml(t('longestStreak'))}</small></div>` +
        `<div><strong>${wk.done}/${wk.goal}</strong><small>${escapeHtml(t('thisWeek'))}</small></div>` +
        `<div><strong>${mRate.pct}%</strong><small>${escapeHtml(t('completionRate'))}</small></div>` +
        `</div>` +
        `<div class="habit-progress-bar"><span style="width:${mRate.pct}%;background:${escapeHtml(h.color)}"></span></div>` +
        `<div class="habit-grid">${dayCells}</div>` +
        `</article>`;
    }).join('');
  }

  function openHabitDialog(state, id = '') {
    const h = id ? state.habits.find(item => item.id === id) : null;
    const $ = elId => document.getElementById(elId);
    $('habitId').value = h ? h.id : '';
    $('habitDialogHeading').textContent = h ? 'Edit habit' : window.Momento.i18n.t('addHabit');
    $('habitNameInput').value = h ? h.name : '';
    $('habitDescInput').value = h ? h.description : '';
    $('habitFreqInput').value = h ? h.frequency : 'daily';
    $('habitGoalInput').value = h ? h.goalPerWeek : 7;
    $('habitColorInput').value = h ? h.color : '#557b66';
    $('deleteHabitButton').hidden = !h;
    const dlg = $('habitDialog');
    if (typeof dlg.showModal === 'function') dlg.showModal();
    else dlg.setAttribute('open', '');
    setTimeout(() => $('habitNameInput').focus(), 40);
  }

  function closeHabitDialog() {
    const dlg = document.getElementById('habitDialog');
    if (dlg && typeof dlg.close === 'function' && dlg.open) dlg.close();
    else if (dlg) dlg.removeAttribute('open');
  }

  function saveHabitFromForm(state, onSaved) {
    const $ = elId => document.getElementById(elId);
    const { normaliseHabit, createId } = window.Momento.utils;
    const name = $('habitNameInput').value.trim();
    if (!name) return onSaved(null, 'Please enter a habit name.', true);
    const id = $('habitId').value;
    const existing = id ? state.habits.find(h => h.id === id) : null;
    const habit = normaliseHabit({
      id: id || createId('hab'),
      name,
      description: $('habitDescInput').value,
      frequency: $('habitFreqInput').value,
      goalPerWeek: Number($('habitGoalInput').value) || 7,
      color: $('habitColorInput').value,
      completions: existing ? existing.completions : {},
      createdAt: existing ? existing.createdAt : new Date().toISOString()
    });
    if (id) state.habits = state.habits.map(h => h.id === id ? habit : h);
    else state.habits.push(habit);
    closeHabitDialog();
    onSaved(habit, id ? 'Habit updated' : 'Habit created', false);
  }

  function toggleHabitDay(state, habitId, dateStr) {
    const h = state.habits.find(item => item.id === habitId);
    if (!h) return false;
    h.completions = h.completions || {};
    if (h.completions[dateStr]) delete h.completions[dateStr];
    else h.completions[dateStr] = true;
    return true;
  }

  function deleteHabit(state, id) {
    const h = state.habits.find(item => item.id === id);
    if (!h) return false;
    if (!window.confirm(`Delete habit "${h.name}"?`)) return false;
    state.habits = state.habits.filter(item => item.id !== id);
    closeHabitDialog();
    return true;
  }

  window.Momento = window.Momento || {};
  window.Momento.habits = {
    computeStreaks,
    monthlyRate,
    weeklyProgress,
    overallMonthlyPct,
    renderHabits,
    openHabitDialog,
    closeHabitDialog,
    saveHabitFromForm,
    toggleHabitDay,
    deleteHabit
  };
})();
