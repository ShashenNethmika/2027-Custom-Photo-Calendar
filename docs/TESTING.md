# Momento Testing Report

## 1. Static Checks

Executed via Node.js static validator across the repository:

- **JavaScript syntax:** All 13 modules in `assets/js/` + `sw.js` parsed cleanly (0 errors).
- **JSON validation:** `manifest.webmanifest` and `data/sri-lanka-holidays-2027.json` parsed cleanly (12 Poya days, 13 Public Holidays, 3 flagged provisional).
- **HTML IDs:** 200 unique IDs, **0 duplicates**.
- **Asset references:** 19 HTML references and 23 Service Worker precache entries all verified present on disk.
- **DOM bindings:** 0 missing `getElementById` references across all JS modules.

## 2. Automated Unit Tests

Executed via `node tests/*.test.js`:

- `tests/calendar.test.js`: **PASS** — Leap-year rules (2027 non-leap, 2028 leap, 2000, 1900), all 12 month lengths totaling 365 days, Jan 1 & Dec 31 2027 weekday (Friday), invalid date rejection, month boundary rollover, Sunday/Monday week start, verified Gazette 2493/05 counts, daily/weekly/monthly (clamped)/yearly recurrence expansion & deduplication, overlapping week column placement, multi-day spanning across month boundaries.
- `tests/events.test.js`: **PASS** — HTML escaping, `javascript:` URL stripping, valid `https:` URL preservation, custom categories, invalid date/empty title rejection, Sinhala Unicode preservation, multi-day reschedule duration preservation, task/habit normalisation.
- `tests/storage.test.js`: **PASS** — Legacy `custom-photo-calendar` v1 JSON migration (`notes`, `fit`, `zoom`, `coverPhoto`), duplicate detection on merge, invalid JSON/wrong-year/oversize rejection.
- `tests/backup.test.js`: **PASS** — Security sanitisation (stripping `javascript:` URLs and rejecting `image/svg+xml` cover data URIs).
- `tests/export.test.js`: **PASS** — Verified zero CDN / `html2canvas` dependencies in `export.js` and clean module API.

## 3. Real Headless Google Chrome QA

Executed via Chrome DevTools Protocol against a local HTTP server serving the production files:

- **Seed & Reload Persistence:** 8 events (including Sinhala text, weekly recurrence, overlapping timed events, multi-day trip), 3 tasks, 2 habits, and a canvas-generated cover photo persisted accurately in IndexedDB across a full `ignoreCache: true` reload.
- **Year View Exact-Date Click Fix:** Clicking `2027-04-14` inside Year View opened Day View with heading `14 April 2027` (`ok: true`).
- **Views & Pages Visually Inspected:** Desktop Month, Year, Week, Statistics, Design Studio, Dark Theme + Sinhala UI, and Mobile 390px Calendar screenshots rendered and visually checked.
- **Offline Exports Visually Inspected:**
  - `export-month-light-2x.png` — `2560×1880px`, crisp cover photo, multi-day trip spanning Jan 27–29, recurring CS301 lectures, Poya/Holiday markers, and Sinhala text (`දුරුතු පෝය`).
  - `export-year-warm-2x.png` — `2560×1960px`, Warm/Cream theme, full 12-month grid with distinct event/Poya/holiday highlights.
  - `export-week-dark-2x.jpg` — `2560×1720px`, Dark theme, clean cover photo and week schedule.
  - `print-january-2027.pdf` — Valid 87 KB PDF generated cleanly via Chrome `Page.printToPDF`.
- **PWA Verification:** Service Worker registered & active (`momento-2027-v3.0.0`), manifest name and `standalone` display verified, PNG icons regenerated sharply from SVG (`icon-192.png`: 5.6 KB, `icon-512.png`: 19.8 KB).
- **Load Performance (Localhost):** `domContentLoaded`: ~168 ms, `loadEvent`: ~177 ms, total transfer ~52.5 KB (zero external font/CDN requests).
- **Console Errors / Uncaught Exceptions:** `0` console errors, `0` page exceptions.

## 4. Remaining Untested / Manual Verification Items

- Real mobile hardware testing on **iOS Safari** (Add to Home Screen flow, print/PDF dialog, cover photo picker) and **Android Chrome** (native install prompt & touch scrolling).
- Real **Microsoft Edge** and **Mozilla Firefox** manual cross-browser checks.
- **Google Lighthouse** full audit score run (not installed globally in this environment — localhost load metrics were captured directly from Navigation Timing API).
- True offline cold-launch test after disabling network in DevTools Application panel (SW precache list and `fetch` handler were verified programmatically).
