(() => {
  'use strict';

  function renderStatistics(state, index) {
    const { escapeHtml, getTodayIn2027 } = window.Momento.utils;
    const { monthName, formatDateLocalized, t } = window.Momento.i18n;
    const { icon, calendar, habits } = window.Momento;
    const today = getTodayIn2027();

    const totalEvents = state.events.length;
    const upcomingEvents = state.events.filter(e => !e.completed && (e.endDate || e.date) >= today).length;
    const completedTasks = state.tasks.filter(tk => tk.completed).length;
    const pendingTasks = state.tasks.filter(tk => !tk.completed).length;
    const habitPct = state.habits.length ? habits.overallMonthlyPct(state.habits, state.month) : 0;

    const kpiWrap = document.getElementById('statsKpiGrid');
    if (kpiWrap) {
      kpiWrap.innerHTML = [
        { label: t('totalEvents'), value: totalEvents, ico: 'calendar', tone: 'accent' },
        { label: t('upcomingEvents'), value: upcomingEvents, ico: 'clock', tone: 'info' },
        { label: t('completedTasks'), value: completedTasks, ico: 'check', tone: 'success' },
        { label: t('pendingTasks'), value: pendingTasks, ico: 'tasks', tone: 'warn' },
        { label: t('habitRate'), value: state.habits.length ? `${habitPct}%` : '—', ico: 'habits', tone: 'plum' }
      ].map(k => `<article class="kpi-card tone-${k.tone}"><span class="kpi-ico">${icon(k.ico, 18)}</span><div><strong>${escapeHtml(String(k.value))}</strong><small>${escapeHtml(k.label)}</small></div></article>`).join('');
    }

    // Monthly Distribution SVG Chart (uses actual expanded occurrences per month)
    const monthlyCounts = Array(12).fill(0);
    index.allOccurrences.forEach(occ => {
      const m = Number(occ.date.slice(5, 7)) - 1;
      if (m >= 0 && m < 12) monthlyCounts[m]++;
    });
    const maxMonth = Math.max(1, ...monthlyCounts);
    const monthlyChart = document.getElementById('statsMonthlyChart');
    if (monthlyChart) {
      const bars = monthlyCounts.map((count, i) => {
        const pct = Math.round((count / maxMonth) * 100);
        const label = monthName(i, true);
        const isCurrent = i === state.month;
        return `<div class="bar-col${isCurrent ? ' is-current' : ''}" title="${escapeHtml(monthName(i))}: ${count} event(s)">` +
          `<span class="bar-val">${count || ''}</span>` +
          `<div class="bar-track"><div class="bar-fill" style="height:${Math.max(count ? 4 : 0, pct)}%"></div></div>` +
          `<span class="bar-lbl">${escapeHtml(label)}</span>` +
          `</div>`;
      }).join('');
      monthlyChart.innerHTML = `<div class="bar-chart">${bars}</div>`;
    }

    // Events by Category horizontal chart
    const catCounts = new Map();
    state.events.forEach(ev => {
      catCounts.set(ev.category, (catCounts.get(ev.category) || 0) + 1);
    });
    const sortedCats = Array.from(catCounts.entries()).sort((a, b) => b[1] - a[1]);
    const catChart = document.getElementById('statsCategoryChart');
    if (catChart) {
      if (!sortedCats.length) {
        catChart.innerHTML = `<div class="empty-state compact">${escapeHtml(t('noDataYet'))}</div>`;
      } else {
        const maxCat = Math.max(1, sortedCats[0][1]);
        catChart.innerHTML = `<div class="h-bar-list">${sortedCats.map(([catId, count]) => {
          const cat = state.categories.find(c => c.id === catId);
          const col = calendar.getCategoryColor(catId, state.categories);
          const pct = Math.round((count / maxCat) * 100);
          return `<div class="h-bar-row">` +
            `<span class="h-bar-label"><i style="background:${col}"></i>${escapeHtml(cat ? cat.name : catId)}</span>` +
            `<div class="h-bar-track"><div class="h-bar-fill" style="width:${pct}%;background:${col}"></div></div>` +
            `<strong>${count}</strong>` +
            `</div>`;
        }).join('')}</div>`;
      }
    }

    // Upcoming deadlines & tasks
    const deadlineList = document.getElementById('statsDeadlines');
    if (deadlineList) {
      const dueTasks = state.tasks.filter(tk => !tk.completed && tk.dueDate).map(tk => ({
        kind: 'task', id: tk.id, date: tk.dueDate, title: tk.title, badge: tk.priority, color: '#b55450'
      }));
      const dueExams = state.events.filter(ev => !ev.completed && ['Examination', 'Assignment'].includes(ev.category) && ev.date >= today).map(ev => ({
        kind: 'event', id: ev.id, date: ev.date, title: ev.title, badge: ev.category, color: calendar.getEventColor(ev, state.categories)
      }));
      const combined = [...dueTasks, ...dueExams].sort((a, b) => a.date.localeCompare(b.date)).slice(0, 8);
      if (!combined.length) {
        deadlineList.innerHTML = `<div class="empty-state compact">${escapeHtml(t('noDataYet'))}</div>`;
      } else {
        deadlineList.innerHTML = combined.map(item =>
          `<button type="button" class="deadline-row" data-${item.kind === 'task' ? 'edit-task' : 'edit-event'}="${escapeHtml(item.id)}">` +
          `<span class="deadline-date">${escapeHtml(formatDateLocalized(item.date, { short: true }))}</span>` +
          `<strong>${escapeHtml(item.title)}</strong>` +
          `<span class="cat-pill" style="--pill-color:${item.color}">${escapeHtml(item.badge)}</span>` +
          `</button>`
        ).join('');
      }
    }

    // Monthly activity summary table
    const summaryEl = document.getElementById('statsMonthlySummary');
    if (summaryEl) {
      const activeMonths = monthlyCounts
        .map((c, i) => ({ month: i, events: c, tasks: state.tasks.filter(tk => tk.dueDate && tk.dueDate.startsWith(`2027-${String(i + 1).padStart(2, '0')}`)).length }))
        .filter(row => row.events > 0 || row.tasks > 0);
      if (!activeMonths.length) {
        summaryEl.innerHTML = `<div class="empty-state compact">${escapeHtml(t('noDataYet'))}</div>`;
      } else {
        summaryEl.innerHTML = `<div class="summary-grid">${activeMonths.map(r =>
          `<button type="button" class="summary-chip" data-open-month="${r.month}"><strong>${escapeHtml(monthName(r.month, true))}</strong><span>${r.events} ev · ${r.tasks} task</span></button>`
        ).join('')}</div>`;
      }
    }
  }

  window.Momento = window.Momento || {};
  window.Momento.statistics = { renderStatistics };
})();
