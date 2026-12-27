(() => {
  'use strict';

  const FALLBACK_HOLIDAYS = {
    year: 2027,
    source: 'Gazette Extraordinary No. 2493/05 (16 June 2026)',
    poya: [
      { date: '2027-01-22', name: 'Duruthu Full Moon Poya Day', shortName: 'Duruthu Poya', nameSi: 'දුරුතු පුර පසළොස්වක පෝය', shortNameSi: 'දුරුතු පෝය', provisional: false },
      { date: '2027-02-20', name: 'Navam Full Moon Poya Day', shortName: 'Navam Poya', nameSi: 'නවම් පුර පසළොස්වක පෝය', shortNameSi: 'නවම් පෝය', provisional: false },
      { date: '2027-03-22', name: 'Madin Full Moon Poya Day', shortName: 'Madin Poya', nameSi: 'මැදින් පුර පසළොස්වක පෝය', shortNameSi: 'මැදින් පෝය', provisional: false },
      { date: '2027-04-20', name: 'Bak Full Moon Poya Day', shortName: 'Bak Poya', nameSi: 'බක් පුර පසළොස්වක පෝය', shortNameSi: 'බක් පෝය', provisional: false },
      { date: '2027-05-19', name: 'Vesak Full Moon Poya Day', shortName: 'Vesak Poya', nameSi: 'වෙසක් පුර පසළොස්වක පෝය', shortNameSi: 'වෙසක් පෝය', provisional: false },
      { date: '2027-06-18', name: 'Poson Full Moon Poya Day', shortName: 'Poson Poya', nameSi: 'පොසොන් පුර පසළොස්වක පෝය', shortNameSi: 'පොසොන් පෝය', provisional: false },
      { date: '2027-07-18', name: 'Esala Full Moon Poya Day', shortName: 'Esala Poya', nameSi: 'ඇසළ පුර පසළොස්වක පෝය', shortNameSi: 'ඇසළ පෝය', provisional: false },
      { date: '2027-08-16', name: 'Nikini Full Moon Poya Day', shortName: 'Nikini Poya', nameSi: 'නිකිණි පුර පසළොස්වක පෝය', shortNameSi: 'නිකිණි පෝය', provisional: false },
      { date: '2027-09-15', name: 'Binara Full Moon Poya Day', shortName: 'Binara Poya', nameSi: 'බිනර පුර පසළොස්වක පෝය', shortNameSi: 'බිනර පෝය', provisional: false },
      { date: '2027-10-15', name: 'Vap Full Moon Poya Day', shortName: 'Vap Poya', nameSi: 'වප් පුර පසළොස්වක පෝය', shortNameSi: 'වප් පෝය', provisional: false },
      { date: '2027-11-13', name: 'Il Full Moon Poya Day', shortName: 'Il Poya', nameSi: 'ඉල් පුර පසළොස්වක පෝය', shortNameSi: 'ඉල් පෝය', provisional: false },
      { date: '2027-12-13', name: 'Unduvap Full Moon Poya Day', shortName: 'Unduvap Poya', nameSi: 'උඳුවප් පුර පසළොස්වක පෝය', shortNameSi: 'උඳුවප් පෝය', provisional: false }
    ],
    holidays: [
      { date: '2027-01-15', name: 'Tamil Thai Pongal Day', shortName: 'Thai Pongal', nameSi: 'දෙමළ තෛපොංගල් දිනය', shortNameSi: 'තෛපොංගල්', provisional: false, mercantile: true },
      { date: '2027-02-04', name: 'Independence Day', shortName: 'Independence Day', nameSi: 'ජාතික නිදහස් දිනය', shortNameSi: 'නිදහස් දිනය', provisional: false, mercantile: true },
      { date: '2027-03-06', name: 'Mahasivarathri Day', shortName: 'Mahasivarathri', nameSi: 'මහශිවරාත්‍රී දිනය', shortNameSi: 'මහශිවරාත්‍රී', provisional: false, mercantile: false },
      { date: '2027-03-10', name: 'Id-Ul-Fitr (Ramazan Festival Day)', shortName: 'Id-Ul-Fitr', nameSi: 'ඊදුල් ෆිතර් (රාමසාන් උත්සවය)', shortNameSi: 'රාමසාන්', provisional: true, mercantile: false },
      { date: '2027-03-26', name: 'Good Friday', shortName: 'Good Friday', nameSi: 'මහ සිකුරාදා දිනය', shortNameSi: 'මහ සිකුරාදා', provisional: false, mercantile: false },
      { date: '2027-04-13', name: 'Day prior to Sinhala & Tamil New Year Day', shortName: 'Avurudu Eve', nameSi: 'සිංහල හා දෙමළ අලුත් අවුරුදු පෙර දිනය', shortNameSi: 'අවුරුදු පෙර දිනය', provisional: false, mercantile: true },
      { date: '2027-04-14', name: 'Sinhala & Tamil New Year Day', shortName: 'New Year Day', nameSi: 'සිංහල හා දෙමළ අලුත් අවුරුදු දිනය', shortNameSi: 'අලුත් අවුරුද්ද', provisional: false, mercantile: true },
      { date: '2027-05-01', name: 'May Day (Labour Day)', shortName: 'May Day', nameSi: 'ලෝක කම්කරු දිනය (මැයි දිනය)', shortNameSi: 'මැයි දිනය', provisional: false, mercantile: true },
      { date: '2027-05-17', name: 'Id-Ul-Adha (Hadji Festival Day)', shortName: 'Id-Ul-Adha', nameSi: 'ඊදුල් අල්හා (හජ්ජි උත්සවය)', shortNameSi: 'හජ්ජි උත්සවය', provisional: true, mercantile: false },
      { date: '2027-05-20', name: 'Day following Vesak Full Moon Poya Day', shortName: 'Day after Vesak', nameSi: 'වෙසක් පුර පසළොස්වක පෝයට පසු දිනය', shortNameSi: 'වෙසක් පසු දිනය', provisional: false, mercantile: true },
      { date: '2027-08-15', name: "Milad-Un-Nabi (Prophet's Birthday)", shortName: 'Milad-Un-Nabi', nameSi: 'නබි නායකතුමාගේ උපන් දිනය', shortNameSi: 'නබි නායක දිනය', provisional: true, mercantile: false },
      { date: '2027-10-28', name: 'Deepavali Festival Day', shortName: 'Deepavali', nameSi: 'දීපාවලී උත්සව දිනය', shortNameSi: 'දීපාවලී', provisional: false, mercantile: true },
      { date: '2027-12-25', name: 'Christmas Day', shortName: 'Christmas', nameSi: 'නත්තල් උත්සව දිනය', shortNameSi: 'නත්තල් දිනය', provisional: false, mercantile: true }
    ]
  };

  let holidayMeta = { source: FALLBACK_HOLIDAYS.source, revisionNote: '' };
  let poyaMap = new Map();
  let holidayMap = new Map();

  function buildHolidayMaps(data) {
    poyaMap = new Map();
    holidayMap = new Map();
    if (!data) return;
    holidayMeta = { source: data.source || FALLBACK_HOLIDAYS.source, revisionNote: data.revisionNote || '' };
    (data.poya || []).forEach(item => { if (item && item.date) poyaMap.set(item.date, item); });
    (data.holidays || []).forEach(item => { if (item && item.date) holidayMap.set(item.date, item); });
  }

  buildHolidayMaps(FALLBACK_HOLIDAYS);

  async function loadHolidays() {
    try {
      const res = await fetch('./data/sri-lanka-holidays-2027.json', { cache: 'no-cache' });
      if (!res.ok) throw new Error('HTTP ' + res.status);
      const data = await res.json();
      if (data && Array.isArray(data.poya) && Array.isArray(data.holidays)) {
        buildHolidayMaps(data);
      }
    } catch {
      // Keep verified inline fallback
    }
    return holidayMeta;
  }

  function getHolidayLabel(item, short = true) {
    if (!item) return '';
    const lang = window.Momento.i18n.getLang();
    if (lang === 'si') return short ? (item.shortNameSi || item.nameSi || item.shortName) : (item.nameSi || item.name);
    return short ? (item.shortName || item.name) : item.name;
  }

  function getPoya(key) { return poyaMap.get(key) || null; }
  function getHoliday(key) { return holidayMap.get(key) || null; }
  function getHolidayMeta() { return holidayMeta; }

  // Recurrence expansion strictly bounded to 2027 with deduplication
  function expandEventOccurrences(event) {
    const { parseDate, addDays, dateKey, daysInMonth, diffDays } = window.Momento.utils;
    const startParts = parseDate(event.date, true);
    if (!startParts) return [];
    const endDate = event.endDate && event.endDate >= event.date ? event.endDate : event.date;
    const durationDays = Math.min(365, Math.max(0, diffDays(event.date, endDate)));
    const rec = event.recurrence;
    const starts = [];
    const seenStarts = new Set();

    const pushStart = ds => {
      if (!ds || ds < '2027-01-01' || ds > '2027-12-31' || seenStarts.has(ds)) return false;
      seenStarts.add(ds);
      starts.push(ds);
      return true;
    };

    if (!rec || !rec.freq || rec.freq === 'none') {
      pushStart(event.date);
    } else {
      const interval = Math.max(1, Math.min(30, Number(rec.interval) || 1));
      const until = rec.until && rec.until <= '2027-12-31' ? rec.until : '2027-12-31';
      const maxCount = rec.count && Number(rec.count) > 0 ? Math.min(366, Number(rec.count)) : 366;
      let count = 0;

      if (rec.freq === 'daily') {
        let cur = event.date;
        while (cur && cur <= until && cur <= '2027-12-31' && count < maxCount) {
          if (pushStart(cur)) count++;
          cur = addDays(cur, interval);
        }
      } else if (rec.freq === 'weekly') {
        let cur = event.date;
        while (cur && cur <= until && cur <= '2027-12-31' && count < maxCount) {
          if (pushStart(cur)) count++;
          cur = addDays(cur, interval * 7);
        }
      } else if (rec.freq === 'monthly') {
        let monthIndex = startParts[1] - 1;
        const anchorDay = startParts[2];
        while (monthIndex < 12 && count < maxCount) {
          const day = Math.min(anchorDay, daysInMonth(2027, monthIndex));
          const cur = dateKey(2027, monthIndex, day);
          if (cur > until || cur > '2027-12-31') break;
          if (pushStart(cur)) count++;
          monthIndex += interval;
        }
      } else if (rec.freq === 'yearly') {
        // Within 2027 only the anchor occurrence falls in 2027
        if (event.date <= until) pushStart(event.date);
      }
    }

    const occurrences = [];
    const seenOcc = new Set();
    for (const occStart of starts) {
      for (let d = 0; d <= durationDays; d++) {
        const occDate = d === 0 ? occStart : addDays(occStart, d);
        if (!occDate || occDate > '2027-12-31') break;
        const dedupeKey = `${event.id}|${occDate}`;
        if (seenOcc.has(dedupeKey)) continue;
        seenOcc.add(dedupeKey);
        occurrences.push({
          event,
          date: occDate,
          instanceStart: occStart,
          isRecurring: Boolean(rec && rec.freq && rec.freq !== 'none'),
          isMultiDay: durationDays > 0,
          dayOffset: d,
          totalDays: durationDays + 1
        });
      }
    }
    return occurrences;
  }

  function sortOccurrences(list) {
    return list.slice().sort((a, b) => {
      if (a.date !== b.date) return a.date.localeCompare(b.date);
      if (a.event.allDay !== b.event.allDay) return a.event.allDay ? -1 : 1;
      const ta = a.event.startTime || '00:00';
      const tb = b.event.startTime || '00:00';
      if (ta !== tb) return ta.localeCompare(tb);
      return a.event.title.localeCompare(b.event.title);
    });
  }

  function buildIndex(events, tasks) {
    const eventMap = new Map();
    const taskMap = new Map();
    const allOccurrences = [];
    (events || []).forEach(ev => {
      const occs = expandEventOccurrences(ev);
      occs.forEach(occ => {
        allOccurrences.push(occ);
        if (!eventMap.has(occ.date)) eventMap.set(occ.date, []);
        eventMap.get(occ.date).push(occ);
      });
    });
    eventMap.forEach((list, k) => eventMap.set(k, sortOccurrences(list)));
    (tasks || []).forEach(task => {
      if (task.dueDate) {
        if (!taskMap.has(task.dueDate)) taskMap.set(task.dueDate, []);
        taskMap.get(task.dueDate).push(task);
      }
    });
    return {
      eventMap,
      taskMap,
      allOccurrences: sortOccurrences(allOccurrences)
    };
  }

  function getCategoryColor(catId, categories) {
    const found = (categories || []).find(c => c.id === catId);
    return found ? found.color : '#c87554';
  }

  function getEventColor(ev, categories) {
    return ev.color || getCategoryColor(ev.category, categories);
  }

  function timeToMinutes(t) {
    const m = /^(\d{2}):(\d{2})$/.exec(String(t || ''));
    return m ? Number(m[1]) * 60 + Number(m[2]) : null;
  }

  function layoutOverlappingEvents(timedOccs) {
    const items = timedOccs.map(occ => {
      const startMin = timeToMinutes(occ.event.startTime) ?? 540;
      let endMin = timeToMinutes(occ.event.endTime);
      if (endMin == null || endMin <= startMin) endMin = Math.min(1440, startMin + 60);
      return { occ, startMin, endMin, col: 0, totalCols: 1 };
    }).sort((a, b) => a.startMin - b.startMin || b.endMin - a.endMin);

    let cluster = [];
    let clusterEnd = -1;
    const flushCluster = () => {
      if (!cluster.length) return;
      const colEnds = [];
      cluster.forEach(item => {
        let placed = -1;
        for (let i = 0; i < colEnds.length; i++) {
          if (colEnds[i] <= item.startMin) { placed = i; break; }
        }
        if (placed === -1) {
          placed = colEnds.length;
          colEnds.push(item.endMin);
        } else {
          colEnds[placed] = item.endMin;
        }
        item.col = placed;
      });
      const total = colEnds.length;
      cluster.forEach(item => { item.totalCols = total; });
      cluster = [];
      clusterEnd = -1;
    };

    items.forEach(item => {
      if (cluster.length && item.startMin >= clusterEnd) flushCluster();
      cluster.push(item);
      if (item.endMin > clusterEnd) clusterEnd = item.endMin;
    });
    flushCluster();
    return items;
  }

  function getWeekDates(anchorDate, weekStart) {
    const { parseDate, addDays } = window.Momento.utils;
    const p = parseDate(anchorDate, true) || [2027, 1, 1];
    const d = new Date(p[0], p[1] - 1, p[2], 12);
    const startDow = Number(weekStart) || 0;
    const diff = (d.getDay() - startDow + 7) % 7;
    const first = addDays(anchorDate, -diff);
    return Array.from({ length: 7 }, (_, i) => addDays(first, i));
  }

  function isWeekendDate(dateStr) {
    const p = window.Momento.utils.parseDate(dateStr, false);
    if (!p) return false;
    const dow = new Date(p[0], p[1] - 1, p[2], 12).getDay();
    return dow === 0 || dow === 6;
  }

  function renderHolidayBadges(key, settings, compact = false) {
    const { escapeHtml } = window.Momento.utils;
    const { t } = window.Momento.i18n;
    const poya = settings.showPoya ? getPoya(key) : null;
    const holiday = settings.showHolidays ? getHoliday(key) : null;
    const parts = [];
    if (poya) {
      const label = getHolidayLabel(poya, compact);
      parts.push(`<span class="cal-marker poya-label" title="${escapeHtml(getHolidayLabel(poya, false))}">${escapeHtml(label)}</span>`);
    }
    if (holiday) {
      const label = getHolidayLabel(holiday, compact);
      const prov = holiday.provisional && settings.showProvisionalBadge ? '*' : '';
      const tip = getHolidayLabel(holiday, false) + (holiday.provisional ? ` (${t('provisionalBadge')})` : '');
      parts.push(`<span class="cal-marker holiday-label${holiday.provisional ? ' is-provisional' : ''}" title="${escapeHtml(tip)}">${escapeHtml(label)}${prov}</span>`);
    }
    return parts.join('');
  }

  function renderMonthView(ctx) {
    const { state, index, month } = ctx;
    const { escapeHtml, dateKey, daysInMonth, getRealTodayKey } = window.Momento.utils;
    const { weekdayName, formatDateLocalized } = window.Momento.i18n;
    const start = Number(state.settings.weekStart) || 0;
    const firstDow = new Date(2027, month, 1, 12).getDay();
    const totalDays = daysInMonth(2027, month);
    const offset = (firstDow - start + 7) % 7;
    const realToday = getRealTodayKey();
    const maxItems = state.settings.compactCells ? 4 : 3;

    const headers = Array.from({ length: 7 }, (_, i) => {
      const wd = (i + start) % 7;
      const isWknd = wd === 0 || wd === 6;
      return `<div class="weekday${isWknd ? ' is-weekend' : ''}" role="columnheader">${escapeHtml(weekdayName(wd, 'short'))}</div>`;
    }).join('');

    const leading = Array.from({ length: offset }, () => '<div class="day-cell other-empty" aria-hidden="true"></div>').join('');
    const cells = [];

    for (let day = 1; day <= totalDays; day++) {
      const key = dateKey(2027, month, day);
      const dow = new Date(2027, month, day, 12).getDay();
      const isWknd = dow === 0 || dow === 6;
      const isToday = key === realToday;
      const isSelected = key === state.selectedDate;
      const occs = index.eventMap.get(key) || [];
      const tasksDue = (index.taskMap.get(key) || []).filter(tk => !tk.completed);
      const poya = state.settings.showPoya ? getPoya(key) : null;
      const holiday = state.settings.showHolidays ? getHoliday(key) : null;

      const dots = (poya ? '<i class="dot-poya" title="Poya"></i>' : '') +
        (holiday ? `<i class="dot-holiday${holiday.provisional ? ' dot-prov' : ''}" title="${escapeHtml(getHolidayLabel(holiday, false))}"></i>` : '') +
        (tasksDue.length ? `<i class="dot-task" title="${tasksDue.length} task(s)"></i>` : '');

      const labels = renderHolidayBadges(key, state.settings, true);
      const visible = occs.slice(0, maxItems);
      const eventBtns = visible.map(occ => {
        const ev = occ.event;
        const col = getEventColor(ev, state.categories);
        const timeTxt = !ev.allDay && ev.startTime && occ.dayOffset === 0 ? `<span class="ev-t">${escapeHtml(ev.startTime)}</span> ` : '';
        const recMark = occ.isRecurring ? ' ↻' : '';
        return `<button type="button" class="day-event${ev.completed ? ' is-done' : ''}" draggable="true" data-event-id="${escapeHtml(ev.id)}" data-event-date="${key}" style="--event-color:${col}" title="${escapeHtml(ev.title)}${ev.location ? ' — ' + escapeHtml(ev.location) : ''}">${timeTxt}${escapeHtml(ev.title)}${recMark}</button>`;
      }).join('');

      const remaining = occs.length - visible.length;
      const moreHtml = remaining > 0
        ? `<button type="button" class="day-more" data-open-day="${key}">+${remaining} more</button>`
        : '';

      const ariaDesc = `${formatDateLocalized(key)}${poya ? ', ' + getHolidayLabel(poya, false) : ''}${holiday ? ', ' + getHolidayLabel(holiday, false) : ''}${occs.length ? ', ' + occs.length + ' event(s)' : ''}`;

      cells.push(
        `<div class="day-cell${isWknd ? ' is-weekend' : ''}${isToday ? ' today' : ''}${isSelected ? ' is-selected' : ''}${state.settings.compactCells ? ' compact' : ''}" data-date="${key}" tabindex="0" role="gridcell" aria-label="${escapeHtml(ariaDesc)}">` +
        `<div class="day-head"><span class="day-number">${day}</span><span class="day-markers">${dots}</span></div>` +
        labels + eventBtns + moreHtml +
        `<button class="day-add" type="button" data-add-date="${key}" aria-label="Add event on ${escapeHtml(formatDateLocalized(key))}">+</button>` +
        `</div>`
      );
    }

    const trailingCount = (7 - ((offset + totalDays) % 7)) % 7;
    const trailing = Array.from({ length: trailingCount }, () => '<div class="day-cell other-empty" aria-hidden="true"></div>').join('');

    return `<div class="month-grid" role="grid" aria-label="${escapeHtml(window.Momento.i18n.monthName(month))} 2027">${headers}${leading}${cells.join('')}${trailing}</div>`;
  }

  function renderYearView(ctx) {
    const { state, index } = ctx;
    const { escapeHtml, dateKey, daysInMonth, getRealTodayKey } = window.Momento.utils;
    const { monthName, weekdayName, formatDateLocalized } = window.Momento.i18n;
    const start = Number(state.settings.weekStart) || 0;
    const realToday = getRealTodayKey();

    return `<div class="year-grid">${Array.from({ length: 12 }, (_, month) => {
      const firstDow = new Date(2027, month, 1, 12).getDay();
      const totalDays = daysInMonth(2027, month);
      const offset = (firstDow - start + 7) % 7;
      const headers = Array.from({ length: 7 }, (_, i) => {
        const wd = (i + start) % 7;
        return `<span class="mini-wd${wd === 0 || wd === 6 ? ' wknd' : ''}">${escapeHtml(weekdayName(wd, 'letter'))}</span>`;
      }).join('');
      const blanks = '<span class="mini-blank"></span>'.repeat(offset);
      const daysHtml = [];
      for (let day = 1; day <= totalDays; day++) {
        const key = dateKey(2027, month, day);
        const dow = new Date(2027, month, day, 12).getDay();
        const occs = index.eventMap.get(key) || [];
        const poya = state.settings.showPoya ? getPoya(key) : null;
        const holiday = state.settings.showHolidays ? getHoliday(key) : null;
        const tasksDue = (index.taskMap.get(key) || []).filter(tk => !tk.completed);
        const classes = ['mini-day'];
        if (dow === 0 || dow === 6) classes.push('wknd');
        if (key === realToday) classes.push('today');
        if (key === state.selectedDate) classes.push('selected');
        if (occs.length) classes.push('has-event');
        if (poya) classes.push('is-poya');
        if (holiday) classes.push('is-holiday');
        if (tasksDue.length) classes.push('has-task');

        const tipParts = [formatDateLocalized(key)];
        if (poya) tipParts.push(getHolidayLabel(poya, false));
        if (holiday) tipParts.push(getHolidayLabel(holiday, false));
        if (occs.length) tipParts.push(`${occs.length} event(s)`);
        if (tasksDue.length) tipParts.push(`${tasksDue.length} task(s)`);

        // Each date is its own button with data-date so clicking opens that EXACT date!
        daysHtml.push(
          `<button type="button" class="${classes.join(' ')}" data-date="${key}" data-year-day="${key}" title="${escapeHtml(tipParts.join(' · '))}" aria-label="${escapeHtml(tipParts.join(', '))}">${day}</button>`
        );
      }
      const trailingCount = (7 - ((offset + totalDays) % 7)) % 7;
      const trailing = '<span class="mini-blank"></span>'.repeat(trailingCount);
      const monthEventCount = Array.from({ length: totalDays }, (_, i) => (index.eventMap.get(dateKey(2027, month, i + 1)) || []).length).reduce((a, b) => a + b, 0);

      return `<article class="mini-month" data-mini-month="${month}">` +
        `<button type="button" class="mini-month-header" data-open-month="${month}">` +
        `<h3>${escapeHtml(monthName(month))}</h3>` +
        (monthEventCount ? `<span class="mini-count">${monthEventCount}</span>` : '') +
        `</button>` +
        `<div class="mini-grid">${headers}${blanks}${daysHtml.join('')}${trailing}</div>` +
        `</article>`;
    }).join('')}</div>`;
  }

  function renderWeekView(ctx) {
    const { state, index } = ctx;
    const { escapeHtml, getRealTodayKey } = window.Momento.utils;
    const { weekdayName, t } = window.Momento.i18n;
    const weekDates = getWeekDates(state.selectedDate, state.settings.weekStart);
    const realToday = getRealTodayKey();
    const HOUR_HEIGHT = 44;
    const START_HOUR = 6;
    const END_HOUR = 22;
    const hours = Array.from({ length: END_HOUR - START_HOUR + 1 }, (_, i) => START_HOUR + i);

    const headerCells = weekDates.map(key => {
      if (!key || key < '2027-01-01' || key > '2027-12-31') {
        return '<div class="week-head-cell out-of-year"><span>—</span></div>';
      }
      const p = window.Momento.utils.parseDate(key, true);
      const dow = new Date(p[0], p[1] - 1, p[2], 12).getDay();
      const isToday = key === realToday;
      const isSelected = key === state.selectedDate;
      return `<button type="button" class="week-head-cell${isToday ? ' today' : ''}${isSelected ? ' is-selected' : ''}${dow === 0 || dow === 6 ? ' wknd' : ''}" data-open-day="${key}">` +
        `<span class="wh-wd">${escapeHtml(weekdayName(dow, 'short'))}</span>` +
        `<strong class="wh-num">${p[2]}</strong>` +
        `</button>`;
    }).join('');

    const allDayCells = weekDates.map(key => {
      if (!key || key < '2027-01-01' || key > '2027-12-31') return '<div class="week-allday-cell"></div>';
      const occs = (index.eventMap.get(key) || []).filter(o => o.event.allDay || !o.event.startTime);
      const badges = renderHolidayBadges(key, state.settings, true);
      const evHtml = occs.map(occ => {
        const col = getEventColor(occ.event, state.categories);
        return `<button type="button" class="day-event" data-event-id="${escapeHtml(occ.event.id)}" style="--event-color:${col}">${escapeHtml(occ.event.title)}</button>`;
      }).join('');
      return `<div class="week-allday-cell" data-date="${key}">${badges}${evHtml}</div>`;
    }).join('');

    const timeAxis = hours.map(h => `<div class="week-hour-label" style="height:${HOUR_HEIGHT}px">${String(h).padStart(2, '0')}:00</div>`).join('');

    const dayColumns = weekDates.map(key => {
      if (!key || key < '2027-01-01' || key > '2027-12-31') {
        return `<div class="week-day-col out-of-year" style="height:${hours.length * HOUR_HEIGHT}px"></div>`;
      }
      const timed = (index.eventMap.get(key) || []).filter(o => !o.event.allDay && o.event.startTime);
      const placed = layoutOverlappingEvents(timed);
      const slotLines = hours.map(() => `<div class="week-slot-line" style="height:${HOUR_HEIGHT}px"></div>`).join('');
      const evBlocks = placed.map(item => {
        const ev = item.occ.event;
        const col = getEventColor(ev, state.categories);
        const topMin = Math.max(START_HOUR * 60, item.startMin);
        const botMin = Math.min((END_HOUR + 1) * 60, Math.max(topMin + 30, item.endMin));
        const top = ((topMin - START_HOUR * 60) / 60) * HOUR_HEIGHT;
        const height = Math.max(24, ((botMin - topMin) / 60) * HOUR_HEIGHT - 2);
        const widthPct = 100 / item.totalCols;
        const leftPct = item.col * widthPct;
        return `<button type="button" class="week-timed-ev${ev.completed ? ' is-done' : ''}" data-event-id="${escapeHtml(ev.id)}" style="top:${top}px;height:${height}px;left:calc(${leftPct}% + 2px);width:calc(${widthPct}% - 4px);--event-color:${col}">` +
          `<strong>${escapeHtml(ev.title)}</strong>` +
          `<span>${escapeHtml(ev.startTime)}${ev.endTime ? '–' + escapeHtml(ev.endTime) : ''}</span>` +
          `</button>`;
      }).join('');
      const isWknd = isWeekendDate(key);
      return `<div class="week-day-col${isWknd ? ' wknd' : ''}" data-date="${key}" style="height:${hours.length * HOUR_HEIGHT}px">${slotLines}${evBlocks}</div>`;
    }).join('');

    return `<div class="week-view-wrap">` +
      `<div class="week-grid-head"><div class="week-gutter">${escapeHtml(t('allDayLabel'))}</div>${headerCells}</div>` +
      `<div class="week-allday-row"><div class="week-gutter-sm"></div>${allDayCells}</div>` +
      `<div class="week-grid-body"><div class="week-time-axis">${timeAxis}</div>${dayColumns}</div>` +
      `</div>`;
  }

  function renderDayView(ctx) {
    const { state, index } = ctx;
    const { escapeHtml } = window.Momento.utils;
    const { formatDateLocalized, t } = window.Momento.i18n;
    const { icon } = window.Momento;
    const key = state.selectedDate || '2027-01-01';
    const occs = index.eventMap.get(key) || [];
    const tasksDue = index.taskMap.get(key) || [];
    const poya = state.settings.showPoya ? getPoya(key) : null;
    const holiday = state.settings.showHolidays ? getHoliday(key) : null;

    const markers = [];
    if (poya) {
      markers.push(`<div class="day-banner poya">${icon('star', 16)}<strong>${escapeHtml(getHolidayLabel(poya, false))}</strong><span>Poya</span></div>`);
    }
    if (holiday) {
      markers.push(`<div class="day-banner holiday">${icon('calendar', 16)}<strong>${escapeHtml(getHolidayLabel(holiday, false))}</strong>${holiday.provisional ? `<span class="prov-pill">${escapeHtml(t('provisionalBadge'))}</span>` : '<span>Public holiday</span>'}</div>`);
    }

    const eventCards = occs.length ? occs.map(occ => {
      const ev = occ.event;
      const col = getEventColor(ev, state.categories);
      const timeStr = ev.allDay ? t('allDayLabel') : `${ev.startTime || ''}${ev.endTime ? ' – ' + ev.endTime : ''}`;
      const cat = state.categories.find(c => c.id === ev.category);
      const safeLink = ev.url ? `<a class="meta-link" href="${escapeHtml(ev.url)}" target="_blank" rel="noopener noreferrer">${icon('link', 13)} Open link</a>` : '';
      return `<article class="day-detail-card${ev.completed ? ' is-done' : ''}" style="--event-color:${col}">` +
        `<div class="day-detail-time">${escapeHtml(timeStr)}</div>` +
        `<div class="day-detail-body">` +
        `<div class="day-detail-top"><h4>${escapeHtml(ev.title)}</h4><span class="cat-pill" style="--pill-color:${col}">${escapeHtml(cat ? cat.name : ev.category)}</span></div>` +
        (ev.details ? `<p class="day-detail-desc">${escapeHtml(ev.details)}</p>` : '') +
        `<div class="day-detail-meta">` +
        (ev.location ? `<span>${icon('mapPin', 13)} ${escapeHtml(ev.location)}</span>` : '') +
        (occ.isRecurring ? `<span>${icon('repeat', 13)} ${escapeHtml(ev.recurrence.freq)}</span>` : '') +
        (ev.reminder && ev.reminder !== 'none' ? `<span>${icon('bell', 13)} ${ev.reminder === '0' ? t('remAt') : ev.reminder + 'm before'}</span>` : '') +
        safeLink +
        `</div>` +
        `</div>` +
        `<div class="day-detail-actions">` +
        `<button type="button" class="icon-button small" data-edit-event="${escapeHtml(ev.id)}" title="Edit" aria-label="Edit ${escapeHtml(ev.title)}">${icon('edit', 15)}</button>` +
        `<button type="button" class="icon-button small" data-duplicate-event="${escapeHtml(ev.id)}" title="${escapeHtml(t('duplicate'))}" aria-label="Duplicate">${icon('copy', 15)}</button>` +
        `</div>` +
        `</article>`;
    }).join('') : `<div class="empty-state">${icon('calendar', 28)}<p>${escapeHtml(t('emptyDay'))}</p><button type="button" class="button button-dark" data-add-date="${key}">${icon('plus', 15)} ${escapeHtml(t('addEvent'))}</button></div>`;

    const tasksHtml = tasksDue.length ? `<div class="day-tasks-box"><h4>${icon('tasks', 15)} Tasks due (${tasksDue.length})</h4>` +
      tasksDue.map(tk => `<label class="day-task-item${tk.completed ? ' done' : ''}"><input type="checkbox" data-toggle-task="${escapeHtml(tk.id)}" ${tk.completed ? 'checked' : ''}><span>${escapeHtml(tk.title)}</span><em class="prio-badge prio-${tk.priority}">${escapeHtml(t('priority' + tk.priority.charAt(0).toUpperCase() + tk.priority.slice(1)))}</em></label>`).join('') +
      `</div>` : '';

    return `<div class="day-view-wrap">` +
      `<div class="day-view-head"><div><h3>${escapeHtml(formatDateLocalized(key))}</h3><small>${occs.length} event(s)${tasksDue.length ? ' · ' + tasksDue.length + ' task(s)' : ''}</small></div>` +
      `<button type="button" class="button button-dark" data-add-date="${key}">${icon('plus', 15)} ${escapeHtml(t('addEvent'))}</button></div>` +
      markers.join('') +
      `<div class="day-detail-list">${eventCards}</div>` +
      tasksHtml +
      `</div>`;
  }

  function renderAgendaView(ctx) {
    const { state, index, agendaQuery = '', agendaCategory = 'all' } = ctx;
    const { escapeHtml } = window.Momento.utils;
    const { formatDateLocalized, t } = window.Momento.i18n;
    const { icon } = window.Momento;
    const q = agendaQuery.trim().toLowerCase();

    const groups = new Map();
    const pushToGroup = (date, type, payload) => {
      if (!groups.has(date)) groups.set(date, []);
      groups.get(date).push({ type, payload });
    };

    index.allOccurrences.forEach(occ => {
      const ev = occ.event;
      if (agendaCategory !== 'all' && ev.category !== agendaCategory) return;
      if (q) {
        const hay = `${ev.title} ${ev.details} ${ev.location} ${ev.category} ${occ.date}`.toLowerCase();
        if (!hay.includes(q)) return;
      }
      pushToGroup(occ.date, 'event', occ);
    });

    // Include Poya and Holidays in agenda when no restrictive filter hides them
    if (agendaCategory === 'all') {
      if (state.settings.showPoya) {
        poyaMap.forEach((poya, date) => {
          const name = getHolidayLabel(poya, false);
          if (!q || `${name} poya ${date}`.toLowerCase().includes(q)) pushToGroup(date, 'poya', poya);
        });
      }
      if (state.settings.showHolidays) {
        holidayMap.forEach((hol, date) => {
          const name = getHolidayLabel(hol, false);
          if (!q || `${name} holiday ${date}`.toLowerCase().includes(q)) pushToGroup(date, 'holiday', hol);
        });
      }
    }

    const sortedDates = Array.from(groups.keys()).sort();
    const catOpts = `<option value="all">${escapeHtml(t('allCategories'))}</option>` +
      state.categories.map(c => `<option value="${escapeHtml(c.id)}"${agendaCategory === c.id ? ' selected' : ''}>${escapeHtml(c.name)}</option>`).join('');

    const toolbar = `<div class="agenda-toolbar">` +
      `<label class="search-box">${icon('search', 16)}<input type="search" id="agendaSearchInput" value="${escapeHtml(agendaQuery)}" placeholder="${escapeHtml(t('searchPlaceholder'))}"></label>` +
      `<select id="agendaCategoryFilter" class="text-input" aria-label="Filter category">${catOpts}</select>` +
      `</div>`;

    if (!sortedDates.length) {
      return toolbar + `<div class="empty-state">${icon('calendar', 28)}<p>${escapeHtml(t('noMatchingEvents'))}</p></div>`;
    }

    const body = sortedDates.slice(0, 120).map(date => {
      const items = groups.get(date);
      const rows = items.map(entry => {
        if (entry.type === 'poya') {
          return `<div class="agenda-item agenda-poya"><span class="agenda-dot" style="background:#d49b3d"></span><strong>${escapeHtml(getHolidayLabel(entry.payload, false))}</strong><span class="agenda-tag">Poya</span></div>`;
        }
        if (entry.type === 'holiday') {
          const prov = entry.payload.provisional ? ` <em class="prov-pill">${escapeHtml(t('provisionalBadge'))}</em>` : '';
          return `<div class="agenda-item agenda-holiday"><span class="agenda-dot" style="background:#c95c54"></span><strong>${escapeHtml(getHolidayLabel(entry.payload, false))}${prov}</strong><span class="agenda-tag">Holiday</span></div>`;
        }
        const occ = entry.payload;
        const ev = occ.event;
        const col = getEventColor(ev, state.categories);
        const cat = state.categories.find(c => c.id === ev.category);
        const timeStr = ev.allDay ? t('allDayLabel') : (ev.startTime || '');
        return `<button type="button" class="agenda-item agenda-event${ev.completed ? ' is-done' : ''}" data-edit-event="${escapeHtml(ev.id)}">` +
          `<span class="agenda-dot" style="background:${col}"></span>` +
          `<span class="agenda-time">${escapeHtml(timeStr)}</span>` +
          `<span class="agenda-main"><strong>${escapeHtml(ev.title)}${occ.isRecurring ? ' ↻' : ''}</strong>${ev.location ? `<small>${escapeHtml(ev.location)}</small>` : ''}</span>` +
          `<span class="cat-pill" style="--pill-color:${col}">${escapeHtml(cat ? cat.name : ev.category)}</span>` +
          `</button>`;
      }).join('');
      return `<section class="agenda-group"><header><button type="button" data-open-day="${date}">${escapeHtml(formatDateLocalized(date))}</button></header>${rows}</section>`;
    }).join('');

    return toolbar + `<div class="agenda-list">${body}</div>`;
  }

  window.Momento = window.Momento || {};
  window.Momento.calendar = {
    loadHolidays,
    getPoya,
    getHoliday,
    getHolidayLabel,
    getHolidayMeta,
    expandEventOccurrences,
    sortOccurrences,
    buildIndex,
    getCategoryColor,
    getEventColor,
    getWeekDates,
    isWeekendDate,
    layoutOverlappingEvents,
    renderMonthView,
    renderYearView,
    renderWeekView,
    renderDayView,
    renderAgendaView,
    FALLBACK_HOLIDAYS
  };
})();
