(() => {
  'use strict';

  const THEMES = {
    light: { bg: '#f6f5f2', surface: '#ffffff', soft: '#f3f1ed', border: '#e6e3dd', text: '#222831', muted: '#6b7280', wkndBg: '#fcfaf7', heroBase: '#283445', heroGrad: '#586764' },
    cream: { bg: '#f3ebde', surface: '#fffbf4', soft: '#f6ede0', border: '#e5d9c6', text: '#2b241d', muted: '#75685b', wkndBg: '#faf2e5', heroBase: '#3c3128', heroGrad: '#765e4c' },
    dark: { bg: '#141b26', surface: '#1e2838', soft: '#263244', border: '#334154', text: '#eef2f6', muted: '#9aa5b5', wkndBg: '#1a2331', heroBase: '#1b2434', heroGrad: '#2e3e52' }
  };

  function getExportFontStack(fontFamily) {
    const si = '"Noto Sans Sinhala", "Nirmala UI", "Iskoola Pota", "Sinhala Sangam MN"';
    if (fontFamily === 'serif') return `Georgia, "Times New Roman", ${si}, serif`;
    if (fontFamily === 'rounded') return `"Segoe UI", "Trebuchet MS", ${si}, sans-serif`;
    if (fontFamily === 'humanist') return `"Segoe UI", "Calibri", ${si}, sans-serif`;
    return `system-ui, -apple-system, "Segoe UI", Roboto, ${si}, sans-serif`;
  }

  function roundRect(ctx, x, y, w, h, r) {
    const radius = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + radius, y);
    ctx.arcTo(x + w, y, x + w, y + h, radius);
    ctx.arcTo(x + w, y + h, x, y + h, radius);
    ctx.arcTo(x, y + h, x, y, radius);
    ctx.arcTo(x, y, x + w, y, radius);
    ctx.closePath();
  }

  function truncateText(ctx, text, maxWidth) {
    const str = String(text || '');
    if (ctx.measureText(str).width <= maxWidth) return str;
    let out = str;
    while (out.length > 0 && ctx.measureText(out + '…').width > maxWidth) {
      out = out.slice(0, -1);
    }
    return out + '…';
  }

  function wrapText(ctx, text, maxWidth, maxLines = 2) {
    const words = String(text || '').split(/\s+/).filter(Boolean);
    const lines = [];
    let current = '';
    for (const w of words) {
      const test = current ? `${current} ${w}` : w;
      if (ctx.measureText(test).width <= maxWidth) {
        current = test;
      } else {
        if (current) lines.push(current);
        current = w;
        if (lines.length === maxLines - 1) break;
      }
    }
    if (current && lines.length < maxLines) lines.push(truncateText(ctx, current, maxWidth));
    return lines;
  }

  function loadImage(dataUrl) {
    return new Promise((resolve, reject) => {
      if (!dataUrl) return resolve(null);
      const img = new Image();
      img.onload = () => resolve(img);
      img.onerror = () => reject(new Error('Could not decode cover image for export'));
      img.src = dataUrl;
    });
  }

  function drawCoverBanner(ctx, x, y, w, h, state, coverImg, pal, font) {
    const s = state.settings;
    ctx.save();
    roundRect(ctx, x, y, w, h, 20);
    ctx.clip();

    // Base gradient
    const bgGrad = ctx.createLinearGradient(x, y, x + w, y + h);
    bgGrad.addColorStop(0, pal.heroBase);
    bgGrad.addColorStop(0.62, pal.heroGrad);
    bgGrad.addColorStop(1, s.accent);
    ctx.fillStyle = bgGrad;
    ctx.fillRect(x, y, w, h);

    // Draw cover photo matching live preview fit/zoom/posX/posY
    if (coverImg && coverImg.naturalWidth > 0 && coverImg.naturalHeight > 0) {
      const zoom = Math.max(0.6, Math.min(2.2, (Number(s.photoZoom) || 100) / 100));
      const posX = Math.max(0, Math.min(1, (Number(s.photoPosX) || 50) / 100));
      const posY = Math.max(0, Math.min(1, (Number(s.photoPosY) || 50) / 100));
      const imgRatio = coverImg.naturalWidth / coverImg.naturalHeight;
      const boxRatio = w / h;
      let drawW, drawH;
      if (s.photoFit === 'contain') {
        if (imgRatio > boxRatio) { drawW = w; drawH = w / imgRatio; }
        else { drawH = h; drawW = h * imgRatio; }
      } else {
        if (imgRatio > boxRatio) { drawH = h; drawW = h * imgRatio; }
        else { drawW = w; drawH = w / imgRatio; }
      }
      drawW *= zoom;
      drawH *= zoom;
      const dx = x + (w - drawW) * posX;
      const dy = y + (h - drawH) * posY;
      ctx.drawImage(coverImg, dx, dy, drawW, drawH);
    }

    // Legibility shade
    const shade = ctx.createLinearGradient(x, y, x + w, y);
    shade.addColorStop(0, 'rgba(18,24,34,0.88)');
    shade.addColorStop(0.55, 'rgba(24,32,44,0.52)');
    shade.addColorStop(1, 'rgba(20,26,36,0.14)');
    ctx.fillStyle = shade;
    ctx.fillRect(x, y, w, h);

    // Watermark 2027
    ctx.fillStyle = 'rgba(255,255,255,0.14)';
    ctx.font = `800 ${Math.round(h * 0.66)}px ${font}`;
    ctx.textAlign = 'right';
    ctx.textBaseline = 'middle';
    ctx.fillText('2027', x + w - 42, y + h * 0.54);

    // Kicker + Title + Subtitle
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.fillStyle = '#f3c1a4';
    ctx.font = `700 12px ${font}`;
    ctx.fillText(window.Momento.i18n.t('yearAhead'), x + 42, y + 36);

    ctx.fillStyle = '#ffffff';
    ctx.font = `700 34px ${font}`;
    const titleLines = wrapText(ctx, s.title || 'Momento 2027', w * 0.6, 2);
    titleLines.forEach((line, idx) => {
      ctx.fillText(line, x + 42, y + 62 + idx * 40);
    });

    ctx.fillStyle = 'rgba(240,242,245,0.9)';
    ctx.font = `400 15px ${font}`;
    ctx.fillText(truncateText(ctx, s.subtitle || '', w * 0.62), x + 42, y + 68 + titleLines.length * 40);

    ctx.restore();
  }

  function drawFooter(ctx, W, H, pal, font) {
    ctx.fillStyle = pal.muted;
    ctx.font = `500 12px ${font}`;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText('Momento — 2027 Calendar', 40, H - 24);
    ctx.textAlign = 'right';
    ctx.fillText(`Exported ${new Date().toLocaleDateString()}`, W - 40, H - 24);
  }

  function drawMonthCanvas(ctx, W, H, state, index, coverImg, pal, font) {
    const { monthName, weekdayName, t } = window.Momento.i18n;
    const { daysInMonth, dateKey, getRealTodayKey } = window.Momento.utils;
    const { getPoya, getHoliday, getHolidayLabel, getEventColor } = window.Momento.calendar;
    const s = state.settings;
    const month = state.month;
    const startDow = Number(s.weekStart) || 0;
    const firstDow = new Date(2027, month, 1, 12).getDay();
    const totalDays = daysInMonth(2027, month);
    const offset = (firstDow - startDow + 7) % 7;
    const rows = Math.ceil((offset + totalDays) / 7);
    const realToday = getRealTodayKey();

    ctx.fillStyle = pal.bg;
    ctx.fillRect(0, 0, W, H);

    drawCoverBanner(ctx, 40, 34, W - 80, 178, state, coverImg, pal, font);

    // Calendar card
    const cx = 40, cy = 234, cw = W - 80, ch = H - 282;
    roundRect(ctx, cx, cy, cw, ch, 18);
    ctx.fillStyle = pal.surface;
    ctx.fill();
    ctx.strokeStyle = pal.border;
    ctx.lineWidth = 1;
    ctx.stroke();

    // Header
    ctx.fillStyle = pal.text;
    ctx.font = `700 26px ${font}`;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(`${monthName(month)} 2027`, cx + 28, cy + 38);

    // Legend
    const legItems = [
      { color: s.accent, label: t('legendEvent') },
      { color: '#d49b3d', label: t('legendPoya') },
      { color: '#c95c54', label: t('legendHoliday') }
    ];
    let lx = cx + cw - 28;
    ctx.font = `500 12px ${font}`;
    ctx.textAlign = 'right';
    for (let i = legItems.length - 1; i >= 0; i--) {
      const it = legItems[i];
      ctx.fillStyle = pal.muted;
      ctx.fillText(it.label, lx, cy + 38);
      const tw = ctx.measureText(it.label).width;
      ctx.beginPath();
      ctx.arc(lx - tw - 10, cy + 38, 4.5, 0, Math.PI * 2);
      ctx.fillStyle = it.color;
      ctx.fill();
      lx -= tw + 30;
    }

    // Grid
    const gx = cx + 24, gy = cy + 72, gw = cw - 48, headerH = 34;
    const cellW = gw / 7;
    const cellH = (ch - 96 - headerH) / rows;

    // Weekday headers
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    for (let col = 0; col < 7; col++) {
      const wd = (col + startDow) % 7;
      const isWknd = wd === 0 || wd === 6;
      ctx.fillStyle = pal.soft;
      ctx.fillRect(gx + col * cellW, gy, cellW, headerH);
      ctx.strokeStyle = pal.border;
      ctx.strokeRect(gx + col * cellW, gy, cellW, headerH);
      ctx.fillStyle = isWknd ? s.weekendColor : pal.muted;
      ctx.font = `700 12px ${font}`;
      ctx.fillText(weekdayName(wd, 'short').toUpperCase(), gx + col * cellW + cellW / 2, gy + headerH / 2);
    }

    // Day cells
    for (let r = 0; r < rows; r++) {
      for (let col = 0; col < 7; col++) {
        const idx = r * 7 + col;
        const day = idx - offset + 1;
        const x = gx + col * cellW;
        const y = gy + headerH + r * cellH;
        const inMonth = day >= 1 && day <= totalDays;
        const wd = (col + startDow) % 7;
        const isWknd = wd === 0 || wd === 6;

        ctx.fillStyle = !inMonth ? pal.soft : (isWknd ? pal.wkndBg : pal.surface);
        ctx.fillRect(x, y, cellW, cellH);
        ctx.strokeStyle = pal.border;
        ctx.lineWidth = 1;
        ctx.strokeRect(x, y, cellW, cellH);

        if (!inMonth) continue;
        const key = dateKey(2027, month, day);
        const isToday = key === realToday;
        const poya = s.showPoya ? getPoya(key) : null;
        const hol = s.showHolidays ? getHoliday(key) : null;
        const occs = index.eventMap.get(key) || [];

        // Day number
        if (isToday) {
          ctx.beginPath();
          ctx.arc(x + 20, y + 18, 12, 0, Math.PI * 2);
          ctx.fillStyle = s.accent;
          ctx.fill();
          ctx.fillStyle = '#ffffff';
        } else {
          ctx.fillStyle = isWknd ? s.weekendColor : pal.text;
        }
        ctx.font = `700 13px ${font}`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(String(day), x + 20, y + 18);

        // Marker dots
        let dotX = x + cellW - 12;
        if (hol) {
          ctx.beginPath(); ctx.arc(dotX, y + 16, 4, 0, Math.PI * 2); ctx.fillStyle = '#c95c54'; ctx.fill();
          dotX -= 11;
        }
        if (poya) {
          ctx.beginPath(); ctx.arc(dotX, y + 16, 4, 0, Math.PI * 2); ctx.fillStyle = '#d49b3d'; ctx.fill();
        }

        // Labels & Events
        let curY = y + 36;
        ctx.textAlign = 'left';
        ctx.textBaseline = 'top';
        if (poya) {
          ctx.fillStyle = '#b47b1e';
          ctx.font = `600 10px ${font}`;
          ctx.fillText(truncateText(ctx, getHolidayLabel(poya, true), cellW - 14), x + 7, curY);
          curY += 14;
        }
        if (hol) {
          ctx.fillStyle = '#b84b44';
          ctx.font = `600 10px ${font}`;
          const lbl = getHolidayLabel(hol, true) + (hol.provisional && s.showProvisionalBadge ? '*' : '');
          ctx.fillText(truncateText(ctx, lbl, cellW - 14), x + 7, curY);
          curY += 14;
        }

        const maxLines = Math.max(1, Math.floor((y + cellH - curY - 8) / 21));
        const shown = occs.slice(0, maxLines);
        shown.forEach(occ => {
          const evCol = getEventColor(occ.event, state.categories);
          roundRect(ctx, x + 6, curY, cellW - 12, 18, 4);
          ctx.fillStyle = evCol + '22';
          ctx.fill();
          ctx.fillStyle = evCol;
          ctx.fillRect(x + 6, curY, 3, 18);
          ctx.fillStyle = pal.text;
          ctx.font = `600 10px ${font}`;
          const txt = (!occ.event.allDay && occ.event.startTime ? `${occ.event.startTime} ` : '') + occ.event.title;
          ctx.fillText(truncateText(ctx, txt, cellW - 22), x + 13, curY + 4);
          curY += 21;
        });

        if (occs.length > shown.length) {
          ctx.fillStyle = pal.muted;
          ctx.font = `600 10px ${font}`;
          ctx.fillText(`+${occs.length - shown.length} more`, x + 7, Math.min(curY, y + cellH - 14));
        }
      }
    }
    drawFooter(ctx, W, H, pal, font);
  }

  function drawYearCanvas(ctx, W, H, state, index, coverImg, pal, font) {
    const { monthName, weekdayName, t } = window.Momento.i18n;
    const { daysInMonth, dateKey, getRealTodayKey } = window.Momento.utils;
    const { getPoya, getHoliday } = window.Momento.calendar;
    const s = state.settings;
    const startDow = Number(s.weekStart) || 0;
    const realToday = getRealTodayKey();

    ctx.fillStyle = pal.bg;
    ctx.fillRect(0, 0, W, H);
    drawCoverBanner(ctx, 40, 34, W - 80, 178, state, coverImg, pal, font);

    const gridX = 40, gridY = 236, gap = 18;
    const cols = 4, rows = 3;
    const cardW = (W - 80 - gap * (cols - 1)) / cols;
    const cardH = (H - 310 - gap * (rows - 1)) / rows;

    for (let m = 0; m < 12; m++) {
      const col = m % cols;
      const row = Math.floor(m / cols);
      const x = gridX + col * (cardW + gap);
      const y = gridY + row * (cardH + gap);

      roundRect(ctx, x, y, cardW, cardH, 14);
      ctx.fillStyle = pal.surface;
      ctx.fill();
      ctx.strokeStyle = pal.border;
      ctx.lineWidth = 1;
      ctx.stroke();

      ctx.fillStyle = pal.text;
      ctx.font = `700 15px ${font}`;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'top';
      ctx.fillText(monthName(m), x + 16, y + 14);

      const innerX = x + 12, innerY = y + 40, cellW = (cardW - 24) / 7, cellH = (cardH - 54) / 7;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.font = `700 10px ${font}`;
      for (let wdCol = 0; wdCol < 7; wdCol++) {
        const wd = (wdCol + startDow) % 7;
        ctx.fillStyle = (wd === 0 || wd === 6) ? s.weekendColor : pal.muted;
        ctx.fillText(weekdayName(wd, 'letter'), innerX + wdCol * cellW + cellW / 2, innerY + cellH / 2);
      }

      const firstDow = new Date(2027, m, 1, 12).getDay();
      const totalDays = daysInMonth(2027, m);
      const offset = (firstDow - startDow + 7) % 7;
      for (let d = 1; d <= totalDays; d++) {
        const idx = offset + d - 1;
        const dc = idx % 7;
        const dr = Math.floor(idx / 7) + 1;
        const dx = innerX + dc * cellW + cellW / 2;
        const dy = innerY + dr * cellH + cellH / 2;
        const key = dateKey(2027, m, d);
        const occs = index.eventMap.get(key) || [];
        const poya = s.showPoya ? getPoya(key) : null;
        const hol = s.showHolidays ? getHoliday(key) : null;
        const wd = (dc + startDow) % 7;

        if (key === realToday) {
          ctx.beginPath(); ctx.arc(dx, dy, 11, 0, Math.PI * 2); ctx.fillStyle = s.accent; ctx.fill();
          ctx.fillStyle = '#fff';
        } else if (occs.length) {
          roundRect(ctx, dx - 12, dy - 10, 24, 20, 5);
          ctx.fillStyle = s.accent + '2b';
          ctx.fill();
          ctx.fillStyle = s.accent;
        } else {
          ctx.fillStyle = hol ? '#c95c54' : poya ? '#b47b1e' : (wd === 0 || wd === 6 ? s.weekendColor : pal.text);
        }
        ctx.font = (occs.length || hol || poya || key === realToday) ? `700 11px ${font}` : `500 11px ${font}`;
        ctx.fillText(String(d), dx, dy);
        if ((hol || poya) && key !== realToday) {
          ctx.beginPath(); ctx.arc(dx, dy + 8, 2.2, 0, Math.PI * 2);
          ctx.fillStyle = hol ? '#c95c54' : '#d49b3d';
          ctx.fill();
        }
      }
    }

    // Legend strip
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.font = `600 12px ${font}`;
    let lx = 48;
    [
      [s.accent, t('legendEvent')],
      ['#d49b3d', t('legendPoya')],
      ['#c95c54', t('legendHoliday')]
    ].forEach(([col, lbl]) => {
      ctx.beginPath(); ctx.arc(lx, H - 52, 5, 0, Math.PI * 2); ctx.fillStyle = col; ctx.fill();
      ctx.fillStyle = pal.muted;
      ctx.fillText(lbl, lx + 12, H - 52);
      lx += ctx.measureText(lbl).width + 44;
    });
    drawFooter(ctx, W, H, pal, font);
  }

  function drawWeekCanvas(ctx, W, H, state, index, coverImg, pal, font) {
    const { weekdayName, formatDateLocalized } = window.Momento.i18n;
    const { getWeekDates, getPoya, getHoliday, getHolidayLabel, getEventColor } = window.Momento.calendar;
    const s = state.settings;
    const weekDates = getWeekDates(state.selectedDate || '2027-01-01', s.weekStart);

    ctx.fillStyle = pal.bg;
    ctx.fillRect(0, 0, W, H);
    drawCoverBanner(ctx, 40, 34, W - 80, 150, state, coverImg, pal, font);

    const cx = 40, cy = 204, cw = W - 80, ch = H - 254;
    roundRect(ctx, cx, cy, cw, ch, 16);
    ctx.fillStyle = pal.surface;
    ctx.fill();
    ctx.strokeStyle = pal.border;
    ctx.stroke();

    const colW = (cw - 32) / 7;
    weekDates.forEach((key, i) => {
      const x = cx + 16 + i * colW;
      const y = cy + 16;
      const colH = ch - 32;
      ctx.fillStyle = pal.soft;
      ctx.fillRect(x + 2, y, colW - 4, 54);
      ctx.strokeStyle = pal.border;
      ctx.strokeRect(x + 2, y, colW - 4, colH);

      if (!key || key < '2027-01-01' || key > '2027-12-31') return;
      const p = window.Momento.utils.parseDate(key, true);
      const wd = new Date(p[0], p[1] - 1, p[2], 12).getDay();
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = (wd === 0 || wd === 6) ? s.weekendColor : pal.muted;
      ctx.font = `700 12px ${font}`;
      ctx.fillText(weekdayName(wd, 'short').toUpperCase(), x + colW / 2, y + 18);
      ctx.fillStyle = pal.text;
      ctx.font = `700 20px ${font}`;
      ctx.fillText(String(p[2]), x + colW / 2, y + 38);

      let curY = y + 66;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'top';
      const poya = s.showPoya ? getPoya(key) : null;
      const hol = s.showHolidays ? getHoliday(key) : null;
      if (poya) {
        ctx.fillStyle = '#b47b1e'; ctx.font = `600 10px ${font}`;
        ctx.fillText(truncateText(ctx, getHolidayLabel(poya, true), colW - 18), x + 9, curY);
        curY += 16;
      }
      if (hol) {
        ctx.fillStyle = '#b84b44'; ctx.font = `600 10px ${font}`;
        ctx.fillText(truncateText(ctx, getHolidayLabel(hol, true), colW - 18), x + 9, curY);
        curY += 16;
      }

      const occs = index.eventMap.get(key) || [];
      occs.forEach(occ => {
        if (curY > y + colH - 46) return;
        const ev = occ.event;
        const evCol = getEventColor(ev, state.categories);
        roundRect(ctx, x + 7, curY, colW - 14, 42, 6);
        ctx.fillStyle = pal.surface === '#1e2838' ? evCol + '38' : evCol + '20';
        ctx.fill();
        ctx.fillStyle = evCol;
        ctx.fillRect(x + 7, curY, 3.5, 42);
        ctx.fillStyle = pal.text;
        ctx.font = `700 11px ${font}`;
        ctx.fillText(truncateText(ctx, ev.title, colW - 26), x + 15, curY + 8);
        ctx.fillStyle = pal.muted;
        ctx.font = `500 10px ${font}`;
        ctx.fillText(ev.allDay ? 'All day' : (ev.startTime || ''), x + 15, curY + 24);
        curY += 49;
      });
    });

    ctx.fillStyle = pal.muted;
    ctx.font = `600 12px ${font}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const rangeTxt = `${formatDateLocalized(weekDates[0], { short: true })} – ${formatDateLocalized(weekDates[6], { short: true })} · 2027`;
    ctx.fillText(rangeTxt, W / 2, H - 24);
    drawFooter(ctx, W, H, pal, font);
  }

  function drawDayOrAgendaCanvas(ctx, W, H, state, index, coverImg, pal, font, mode) {
    const { formatDateLocalized, t } = window.Momento.i18n;
    const { getPoya, getHoliday, getHolidayLabel, getEventColor } = window.Momento.calendar;
    const s = state.settings;

    ctx.fillStyle = pal.bg;
    ctx.fillRect(0, 0, W, H);
    drawCoverBanner(ctx, 40, 34, W - 80, 160, state, coverImg, pal, font);

    const cx = 40, cy = 216, cw = W - 80, ch = H - 266;
    roundRect(ctx, cx, cy, cw, ch, 16);
    ctx.fillStyle = pal.surface;
    ctx.fill();
    ctx.strokeStyle = pal.border;
    ctx.stroke();

    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.fillStyle = pal.text;
    ctx.font = `700 24px ${font}`;
    const heading = mode === 'day'
      ? formatDateLocalized(state.selectedDate || '2027-01-01')
      : 'Upcoming Agenda — 2027';
    ctx.fillText(heading, cx + 32, cy + 28);

    let items = [];
    if (mode === 'day') {
      const key = state.selectedDate || '2027-01-01';
      const poya = s.showPoya ? getPoya(key) : null;
      const hol = s.showHolidays ? getHoliday(key) : null;
      if (poya) items.push({ date: key, title: getHolidayLabel(poya, false), meta: 'Poya day', color: '#d49b3d' });
      if (hol) items.push({ date: key, title: getHolidayLabel(hol, false), meta: hol.provisional ? 'Public holiday (provisional)' : 'Public holiday', color: '#c95c54' });
      (index.eventMap.get(key) || []).forEach(occ => {
        const ev = occ.event;
        items.push({
          date: key,
          title: ev.title,
          meta: `${ev.allDay ? t('allDayLabel') : ev.startTime}${ev.location ? ' · ' + ev.location : ''}${ev.details ? ' — ' + ev.details : ''}`,
          color: getEventColor(ev, state.categories)
        });
      });
    } else {
      index.allOccurrences.slice(0, 14).forEach(occ => {
        const ev = occ.event;
        items.push({
          date: occ.date,
          title: ev.title,
          meta: `${formatDateLocalized(occ.date, { short: true })} · ${ev.allDay ? t('allDayLabel') : ev.startTime}${ev.location ? ' · ' + ev.location : ''}`,
          color: getEventColor(ev, state.categories)
        });
      });
    }

    let y = cy + 78;
    if (!items.length) {
      ctx.fillStyle = pal.muted;
      ctx.font = `500 15px ${font}`;
      ctx.fillText(t('emptyDay'), cx + 32, y + 16);
    } else {
      items.slice(0, 11).forEach(it => {
        roundRect(ctx, cx + 28, y, cw - 56, 52, 10);
        ctx.fillStyle = pal.soft;
        ctx.fill();
        ctx.fillStyle = it.color;
        ctx.fillRect(cx + 28, y, 5, 52);
        ctx.fillStyle = pal.text;
        ctx.font = `700 15px ${font}`;
        ctx.fillText(truncateText(ctx, it.title, cw - 110), cx + 46, y + 10);
        ctx.fillStyle = pal.muted;
        ctx.font = `500 12px ${font}`;
        ctx.fillText(truncateText(ctx, it.meta, cw - 110), cx + 46, y + 30);
        y += 62;
      });
    }
    drawFooter(ctx, W, H, pal, font);
  }

  async function renderToBlob(state, index, options = {}) {
    const view = options.view || state.view || 'month';
    const format = options.format === 'jpeg' ? 'jpeg' : 'png';
    const requestedScale = Math.max(1, Math.min(3, Number(options.scale) || 2));
    const quality = Math.max(0.5, Math.min(1, Number(options.quality) || 0.92));

    const W = 1280;
    const H = view === 'year' ? 980 : view === 'week' ? 860 : 940;

    // Safe canvas memory capping
    const maxDim = 16384;
    const safeScale = Math.min(requestedScale, Math.floor(maxDim / Math.max(W, H)));
    const canvas = document.createElement('canvas');
    canvas.width = Math.round(W * safeScale);
    canvas.height = Math.round(H * safeScale);
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Canvas 2D rendering is not supported in this browser.');
    ctx.scale(safeScale, safeScale);

    const pal = THEMES[state.settings.theme] || THEMES.light;
    const font = getExportFontStack(state.settings.fontFamily);
    let coverImg = null;
    if (state.coverPhoto) {
      try { coverImg = await loadImage(state.coverPhoto); }
      catch (err) { console.warn('Cover image skipped during export:', err); }
    }

    if (view === 'year') drawYearCanvas(ctx, W, H, state, index, coverImg, pal, font);
    else if (view === 'week') drawWeekCanvas(ctx, W, H, state, index, coverImg, pal, font);
    else if (view === 'day' || view === 'agenda') drawDayOrAgendaCanvas(ctx, W, H, state, index, coverImg, pal, font, view);
    else drawMonthCanvas(ctx, W, H, state, index, coverImg, pal, font);

    const mime = format === 'jpeg' ? 'image/jpeg' : 'image/png';
    const blob = await new Promise((resolve, reject) => {
      if (canvas.toBlob) {
        canvas.toBlob(b => b ? resolve(b) : reject(new Error('Could not encode exported image.')), mime, quality);
      } else {
        try {
          const dataUrl = canvas.toDataURL(mime, quality);
          const bin = atob(dataUrl.split(',')[1]);
          const arr = new Uint8Array(bin.length);
          for (let i = 0; i < bin.length; i++) arr[i] = bin.charCodeAt(i);
          resolve(new Blob([arr], { type: mime }));
        } catch (e) { reject(e); }
      }
    });

    const ext = format === 'jpeg' ? 'jpg' : 'png';
    const slug = view === 'month' ? window.Momento.i18n.MONTHS_EN[state.month].toLowerCase() : view;
    const filename = `momento-2027-${slug}-${safeScale}x.${ext}`;
    return { blob, filename, width: canvas.width, height: canvas.height, scale: safeScale };
  }

  async function exportImage(state, index, options = {}) {
    const res = await renderToBlob(state, index, options);
    window.Momento.backup.downloadBlob(res.blob, res.filename);
    return res;
  }

  function printCalendar(state, index, opts = {}) {
    const paper = opts.paper || 'A4 landscape';
    const scope = opts.scope || 'month';
    const fromMonth = Math.max(0, Math.min(11, Number(opts.fromMonth ?? state.month)));
    const toMonth = Math.max(fromMonth, Math.min(11, Number(opts.toMonth ?? fromMonth)));

    let pageStyle = document.getElementById('momentoPrintPageStyle');
    if (!pageStyle) {
      pageStyle = document.createElement('style');
      pageStyle.id = 'momentoPrintPageStyle';
      document.head.appendChild(pageStyle);
    }
    pageStyle.textContent = `@page { size: ${paper}; margin: 9mm; }`;

    let printRoot = document.getElementById('momentoPrintRoot');
    if (printRoot) printRoot.remove();
    printRoot = document.createElement('div');
    printRoot.id = 'momentoPrintRoot';

    const { monthName } = window.Momento.i18n;
    const { escapeHtml } = window.Momento.utils;
    const cal = window.Momento.calendar;

    if (scope === 'year') {
      printRoot.innerHTML =
        `<div class="print-sheet print-year-sheet">` +
        `<header class="print-header"><div><h1>${escapeHtml(state.settings.title)}</h1><p>${escapeHtml(state.settings.subtitle)}</p></div><strong>2027</strong></header>` +
        cal.renderYearView({ state, index }) +
        `<footer class="print-footer"><span>Momento Calendar · 2027</span><span>Full Year</span></footer>` +
        `</div>`;
    } else {
      const startM = scope === 'range' ? fromMonth : state.month;
      const endM = scope === 'range' ? toMonth : state.month;
      const sheets = [];
      for (let m = startM; m <= endM; m++) {
        sheets.push(
          `<div class="print-sheet">` +
          `<header class="print-header"><div><h1>${escapeHtml(monthName(m))} 2027</h1><p>${escapeHtml(state.settings.title)}</p></div><strong>Page ${m - startM + 1} / ${endM - startM + 1}</strong></header>` +
          cal.renderMonthView({ state, index, month: m }) +
          `<footer class="print-footer"><span>Momento Calendar · 2027</span><span>${escapeHtml(monthName(m))} 2027</span></footer>` +
          `</div>`
        );
      }
      printRoot.innerHTML = sheets.join('');
    }

    document.body.appendChild(printRoot);
    document.body.classList.add('printing-momento');

    const cleanup = () => {
      document.body.classList.remove('printing-momento');
      const r = document.getElementById('momentoPrintRoot');
      if (r) r.remove();
      window.removeEventListener('afterprint', cleanup);
    };
    window.addEventListener('afterprint', cleanup);
    window.print();
    setTimeout(cleanup, 1500);
  }

  window.Momento = window.Momento || {};
  window.Momento.exporter = {
    renderToBlob,
    exportImage,
    printCalendar
  };
})();
