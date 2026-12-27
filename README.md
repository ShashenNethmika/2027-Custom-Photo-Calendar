# Momento — 2027 Calendar & Personal Life Planner

Momento is a local-first, bilingual (English & සිංහල), offline-capable 2027 personal calendar, task manager, habit tracker, and design studio built with HTML5, CSS3, and vanilla JavaScript — zero build step and zero external CDN dependencies.

## Live app

https://shashennethmika.github.io/2027-Custom-Photo-Calendar/

## Key features

- **5 Calendar Views:** Day, Week (with side-by-side overlapping event layout), Month, Full Year (12 mini-months with exact-date selection), and searchable Agenda view.
- **Advanced Events:** Start/end date (multi-day), timed & all-day events, 12 built-in categories + custom category CRUD, custom colours, location, safe URLs, completion checkboxes, drag-and-drop rescheduling (desktop) & dialog date editing (touch), duplication, delete confirmation, and undo delete.
- **Recurring Events:** Daily, weekly, monthly (month-end clamped), and yearly patterns with custom interval, end date, and occurrence count limit — bounded to 2027 with deduplication.
- **Reminders & Notifications:** In-app reminders popover, missed/upcoming detection, duplicate suppression, and opt-in browser `Notification` API (triggers while Momento is open).
- **Personal Task Manager:** Low/Medium/High/Urgent priorities, due dates linked to 2027 calendar dates, categories, completion toggles, filters, and sorting.
- **Optional Habit Tracker:** Toggleable module with daily check-ins, weekly goals, monthly completion rate, current streak, longest streak, and completion grid.
- **Statistics Dashboard:** Live calculations (total/upcoming events, completed/pending tasks, monthly distribution chart, events by category chart, upcoming deadlines, active month summary).
- **Design Studio:** Cover title/subtitle, local cover photo upload (magic-byte validated & optimised to IndexedDB), fit (`cover`/`contain`), zoom, X/Y positioning, reset, 7 templates, Light/Warm/Dark themes, curated palettes, custom accent & weekend tint, typography options (with Sinhala font stacks), font size, compact density, week start, and marker visibility toggles.
- **Bilingual (English & සිංහල):** Complete UI dictionary and locale-aware date formatting without altering user-entered event text.
- **Verified Sri Lankan 2027 Holidays:** External JSON dataset (`data/sri-lanka-holidays-2027.json`) based on **Gazette Extraordinary No. 2493/05 (issued 16 June 2026)** — 12 Full Moon Poya days and 13 Public Holidays, with the 3 lunar-sighting Islamic holidays clearly flagged as provisional.
- **Zero-Dependency Offline Export & Print Studio:** Pure HTML5 Canvas 2D renderer producing crisp PNG/JPEG (1×, 2×, 3×) for Month, Year, Week, Day, and Agenda views with cover photo, themes, and Sinhala text — works 100% offline. Print/PDF studio supports A4/A3 Portrait/Landscape and Month, Full Year, or selected month range.
- **Data Safety & Backups:** IndexedDB v2 primary storage + minimal localStorage prefs, debounced auto-save, save indicator, automatic local recovery snapshots (up to 5), JSON backup export/restore v3, import validation & preview (Merge vs Replace with duplicate detection), and full migration support for Momento v2 and legacy `custom-photo-calendar` v1 files.
- **Installable PWA:** Web App Manifest, crisp SVG + PNG icons (192×192, 512×512), Service Worker (`sw.js`) with network-first HTML navigation, stale-while-revalidate static caching, cache cleanup, and user-facing update prompt.

## Install Momento

- **Desktop (Chrome / Edge):** Click **Install Momento** in the sidebar or the install icon in the address bar.
- **Android (Chrome):** Tap the browser menu (`⋮`) → **Install app** / **Add to Home screen**, or tap **Install Momento** in the sidebar.
- **iPhone / iPad (Safari):** Tap **Share** → **Add to Home Screen**.

## Run locally

Because Service Workers require HTTP(S) or `localhost`:

```bash
python -m http.server 8000
```

Then open `http://localhost:8000`.

## Run automated tests

```bash
node tests/calendar.test.js
node tests/events.test.js
node tests/storage.test.js
node tests/backup.test.js
node tests/export.test.js
```

## Browser notification & cloud sync limitations

- **Notifications:** Browser notifications fire while Momento is open in a tab or installed window. Reliable scheduled notifications when the app is completely closed require a backend Web Push server (not bundled in this static GitHub Pages app).
- **Cloud Sync:** Momento is intentionally local-first with no fake login or simulated sync. See [docs/ARCHITECTURE.md](./docs/ARCHITECTURE.md) for the backend architecture needed if you add optional multi-device sync later.

## Documentation

- [docs/FEATURES.md](./docs/FEATURES.md)
- [docs/ARCHITECTURE.md](./docs/ARCHITECTURE.md)
- [docs/TESTING.md](./docs/TESTING.md)

## License

MIT. See [LICENSE](./LICENSE).
