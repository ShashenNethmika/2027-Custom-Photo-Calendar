(() => {
  'use strict';

  const TEMPLATES = [
    { id: 'minimal', name: 'Minimal', theme: 'light', accent: '#c87554', weekendColor: '#b85d4c', fontFamily: 'system' },
    { id: 'elegant', name: 'Elegant', theme: 'cream', accent: '#8b684c', weekendColor: '#a65d4f', fontFamily: 'serif' },
    { id: 'modern', name: 'Modern', theme: 'light', accent: '#2f5d7c', weekendColor: '#c05d54', fontFamily: 'humanist' },
    { id: 'classic', name: 'Classic', theme: 'cream', accent: '#3d5245', weekendColor: '#a84a42', fontFamily: 'serif' },
    { id: 'photography', name: 'Photography', theme: 'light', accent: '#3c4858', weekendColor: '#b85d4c', fontFamily: 'system' },
    { id: 'academic', name: 'Academic Planner', theme: 'light', accent: '#4d6599', weekendColor: '#a65c52', fontFamily: 'rounded' },
    { id: 'dark-premium', name: 'Dark Premium', theme: 'dark', accent: '#d89b72', weekendColor: '#e0897c', fontFamily: 'system' }
  ];

  const PALETTES = [
    { id: 'terracotta', name: 'Terracotta', accent: '#c87554', weekend: '#b85d4c' },
    { id: 'sage', name: 'Sage', accent: '#557b66', weekend: '#a65d52' },
    { id: 'slate', name: 'Slate Navy', accent: '#2f5d7c', weekend: '#b85d4c' },
    { id: 'indigo', name: 'Indigo', accent: '#4d6599', weekend: '#a65460' },
    { id: 'amber', name: 'Amber', accent: '#b87d32', weekend: '#a65548' },
    { id: 'rose', name: 'Dusty Rose', accent: '#a85f78', weekend: '#b55656' },
    { id: 'forest', name: 'Forest', accent: '#3c5e4e', weekend: '#a85648' },
    { id: 'charcoal', name: 'Charcoal', accent: '#3b4252', weekend: '#b85d4c' }
  ];

  function applyDesignSettings(state) {
    const s = state.settings;
    const { hexToRgb, sanitizeImageDataUrl } = window.Momento.utils;
    document.body.classList.remove('theme-light', 'theme-cream', 'theme-dark');
    document.body.classList.add('theme-' + s.theme);

    document.body.classList.remove(
      'tpl-minimal', 'tpl-elegant', 'tpl-modern', 'tpl-classic',
      'tpl-photography', 'tpl-academic', 'tpl-dark-premium'
    );
    document.body.classList.add('tpl-' + s.template);

    document.body.classList.remove('font-system', 'font-serif', 'font-rounded', 'font-humanist');
    document.body.classList.add('font-' + s.fontFamily);

    document.body.classList.remove('fs-sm', 'fs-md', 'fs-lg');
    document.body.classList.add('fs-' + s.fontSize);

    document.documentElement.style.setProperty('--accent', s.accent);
    document.documentElement.style.setProperty('--accent-rgb', hexToRgb(s.accent));
    document.documentElement.style.setProperty('--weekend-color', s.weekendColor);

    // Update theme-color meta tag for PWA chrome
    const metaTheme = document.querySelector('meta[name="theme-color"]');
    if (metaTheme) {
      metaTheme.setAttribute('content', s.theme === 'dark' ? '#141b26' : s.theme === 'cream' ? '#f4ede2' : '#f6f5f2');
    }

    // Apply cover photos safely
    const safeCover = sanitizeImageDataUrl(state.coverPhoto);
    ['heroPhoto', 'previewPhoto'].forEach(id => {
      const el = document.getElementById(id);
      if (!el) return;
      if (safeCover) {
        el.style.display = 'block';
        el.style.backgroundImage = `url("${safeCover}")`;
        el.style.backgroundSize = s.photoFit === 'contain' ? 'contain' : 'cover';
        el.style.backgroundPosition = `${s.photoPosX}% ${s.photoPosY}%`;
        el.style.transform = `scale(${(Number(s.photoZoom) || 100) / 100})`;
      } else {
        el.style.display = 'none';
        el.style.backgroundImage = 'none';
      }
    });

    const setTxt = (id, val) => { const el = document.getElementById(id); if (el) el.textContent = val; };
    setTxt('heroTitle', s.title);
    setTxt('heroSubtitle', s.subtitle);
    setTxt('previewTitle', s.title);
    setTxt('previewSubtitle', s.subtitle);

    // Sync controls if present
    const setVal = (id, val) => { const el = document.getElementById(id); if (el && document.activeElement !== el) el.value = val; };
    const setChk = (id, val) => { const el = document.getElementById(id); if (el) el.checked = Boolean(val); };
    setVal('calendarTitle', s.title);
    setVal('calendarSubtitle', s.subtitle);
    setVal('photoFit', s.photoFit);
    setVal('photoZoom', s.photoZoom);
    setTxt('zoomValue', s.photoZoom + '%');
    setVal('photoPosX', s.photoPosX);
    setTxt('posXValue', s.photoPosX + '%');
    setVal('photoPosY', s.photoPosY);
    setTxt('posYValue', s.photoPosY + '%');
    setVal('customAccent', s.accent);
    setVal('weekendColorInput', s.weekendColor);
    setVal('fontFamilySelect', s.fontFamily);
    setVal('fontSizeSelect', s.fontSize);
    setVal('weekStart', s.weekStart);
    setVal('languageSelect', s.language);
    setChk('showPoya', s.showPoya);
    setChk('showHolidays', s.showHolidays);
    setChk('showProvisionalBadge', s.showProvisionalBadge);
    setChk('enableHabitsToggle', s.enableHabits);
    setChk('compactCellsToggle', s.compactCells);

    document.querySelectorAll('[data-theme-choice]').forEach(btn => btn.classList.toggle('active', btn.dataset.themeChoice === s.theme));
    document.querySelectorAll('[data-accent-swatch]').forEach(btn => btn.classList.toggle('selected', btn.dataset.accentSwatch.toLowerCase() === s.accent.toLowerCase()));
    document.querySelectorAll('[data-template]').forEach(btn => btn.classList.toggle('active', btn.dataset.template === s.template));

    // Toggle sidebar Habits nav item visibility softly
    const habitsNav = document.querySelector('.nav-item[data-page="habits"]');
    if (habitsNav) habitsNav.classList.toggle('is-muted', !s.enableHabits);
  }

  function renderTemplatesAndSwatches() {
    const tplWrap = document.getElementById('templateOptions');
    if (tplWrap) {
      tplWrap.innerHTML = TEMPLATES.map(tpl =>
        `<button type="button" class="template-card" data-template="${tpl.id}">` +
        `<span class="tpl-swatch tpl-sw-${tpl.id}" style="--sw-accent:${tpl.accent}"><i></i><b></b></span>` +
        `<strong>${tpl.name}</strong>` +
        `</button>`
      ).join('');
    }
    const palWrap = document.getElementById('colourOptions');
    if (palWrap) {
      palWrap.innerHTML = PALETTES.map(p =>
        `<button type="button" class="swatch-btn" data-accent-swatch="${p.accent}" data-weekend-swatch="${p.weekend}" style="--swatch:${p.accent}" title="${p.name}" aria-label="${p.name}"></button>`
      ).join('');
    }
  }

  function renderPreview(state, index) {
    const grid = document.getElementById('previewMiniGrid');
    if (!grid) return;
    const { dateKey, daysInMonth, escapeHtml } = window.Momento.utils;
    const { monthName } = window.Momento.i18n;
    const { getPoya, getHoliday } = window.Momento.calendar;
    const start = Number(state.settings.weekStart) || 0;

    grid.innerHTML = Array.from({ length: 12 }, (_, month) => {
      const firstDow = new Date(2027, month, 1, 12).getDay();
      const totalDays = daysInMonth(2027, month);
      const offset = (firstDow - start + 7) % 7;
      const cells = Array(offset).fill('<span></span>');
      for (let d = 1; d <= totalDays; d++) {
        const key = dateKey(2027, month, d);
        const hasEv = (index.eventMap.get(key) || []).length > 0;
        const poya = state.settings.showPoya && getPoya(key);
        const hol = state.settings.showHolidays && getHoliday(key);
        const cls = hasEv ? 'pv-ev' : hol ? 'pv-hol' : poya ? 'pv-poya' : '';
        cells.push(`<span class="${cls}">${d}</span>`);
      }
      return `<div class="preview-mini-month"><strong>${escapeHtml(monthName(month, true))}</strong><div>${cells.join('')}</div></div>`;
    }).join('');
  }

  window.Momento = window.Momento || {};
  window.Momento.settings = {
    TEMPLATES,
    PALETTES,
    applyDesignSettings,
    renderTemplatesAndSwatches,
    renderPreview
  };
})();
