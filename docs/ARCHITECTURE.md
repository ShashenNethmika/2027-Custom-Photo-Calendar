# Momento Architecture

## Overview

Momento is a zero-build, static, client-side web application compatible with GitHub Pages and offline Progressive Web App installation. All modules live under `assets/js/` and attach cleanly to `window.Momento` using deferred scripts in deterministic dependency order.

## Directory Structure

```text
2027-Custom-Photo-Calendar-main/
├── index.html
├── manifest.webmanifest
├── sw.js
├── data/
│   └── sri-lanka-holidays-2027.json
├── assets/
│   ├── css/
│   │   ├── app.css          # Design tokens, shell, themes, templates, calendar views, responsive
│   │   ├── components.css   # Events, tasks, habits, stats, studio, dialogs, search, reminders
│   │   └── print.css        # A4/A3 print pagination rules
│   ├── icons/
│   │   ├── calendar.svg
│   │   ├── icon-192.png
│   │   └── icon-512.png
│   └── js/
│       ├── icons.js         # Unified inline SVG icon system
│       ├── translations.js  # English & Sinhala dictionary + locale formatting
│       ├── storage.js       # IndexedDB v2 store, snapshots, migrations, sanitisation
│       ├── calendar.js      # Holiday loader, recurrence engine, date index, 5 view renderers
│       ├── events.js        # Event CRUD, validation, categories, drag/drop rescheduling
│       ├── tasks.js         # Task CRUD, priority sorting, calendar linking
│       ├── habits.js        # Habit CRUD, streaks, weekly/monthly rates
│       ├── reminders.js     # Reminder scheduling, Notification API, dedupe
│       ├── settings.js      # 7 templates, palettes, cover framing, live preview
│       ├── statistics.js    # Real-data analytics & bar charts
│       ├── backup.js        # JSON export/import, legacy v1 migration, preview dialog
│       ├── export.js        # Zero-dependency Canvas 2D PNG/JPEG + Print studio
│       └── app.js           # Boot, routing, delegation, global search, PWA lifecycle
├── tests/
│   ├── calendar.test.js
│   ├── events.test.js
│   ├── storage.test.js
│   ├── backup.test.js
│   └── export.test.js
└── docs/
    ├── FEATURES.md
    ├── ARCHITECTURE.md
    └── TESTING.md
```

## Storage & Data Safety

- **Primary store:** IndexedDB database `momento-calendar` (version 2)
  - `data` store: single versioned state record (`schemaVersion: 3`) holding `categories`, `events`, `tasks`, `habits`, `settings`, `remindersLog`, `recentSearches`, and `meta`.
  - `media` store: optimised cover photo data URL (`cover` key — preserves compatibility with earlier v2 `media` store).
  - `snapshots` store: up to 5 automatic local recovery snapshots (`keyPath: 'id'`).
- **Secondary prefs:** `localStorage` key `momento.prefs.v3` keeps tiny quick-read preferences (`theme`, `language`, `lastSavedAt`).
- **Legacy migration:** Reads prior `momento.calendar.2027.v2`, `customPhotoCalendar2027.notes.v1`, `customPhotoCalendar2027.settings.v1`, and `customPhotoCalendar2027.cover.v1` non-destructively when upgrading.
- **Image optimisation:** Validates MIME type + binary magic bytes (`JPEG`, `PNG`, `GIF`, `WebP`), resizes up to `2000px` max side, compresses to JPEG `0.85` (or `0.72` if >3.5 MB).

## Performance Design

- **Date-indexed lookups:** `calendar.buildIndex()` expands recurrences and multi-day spans once per state mutation into `Map<dateKey, EventOccurrence[]>` and `Map<dateKey, Task[]>`.
- **Debounced writes:** Text inputs and sliders debounce IndexedDB writes (`220ms`) and flush cleanly on `beforeunload`.
- **Event delegation:** Dynamic calendar cells, lists, and search results bind a single listener per container.
- **Zero CDN overhead:** No third-party font CDNs, icon CDNs, or `html2canvas` bundles.

## Security Model

- All user-generated text is HTML-escaped via `utils.escapeHtml()` prior to rendering.
- Event URLs are validated with `new URL()` allowing only `http:` and `https:`.
- Imported JSON files validate file size (≤25 MB), root shape, year (`2027`), date validity, and image data URI format (rejecting `svg+xml` data URIs in cover photos).
- No secrets, API keys, or fake authentication exist in the frontend.

## Offline & PWA Lifecycle (`sw.js`)

- Pre-caches all 23 app-shell assets (including `data/sri-lanka-holidays-2027.json`).
- **Navigation requests:** Network-first with fallback to cached `./index.html`.
- **Static assets:** Stale-while-revalidate so cached assets load instantly offline while refreshing in the background.
- **Updates:** New Service Workers wait until activated or confirmed via the **Update now** banner (`SKIP_WAITING`), and old cache versions are deleted on `activate`.

## Future Optional Cloud Sync Architecture

If multi-device sync is added in the future without breaking local-first usability, the recommended architecture is:

1. **Auth provider:** OAuth 2.0 / OIDC (e.g. Google Sign-In via Supabase Auth, Firebase Auth, or a custom FastAPI/Node backend with HttpOnly sessions).
2. **Database:** Per-user encrypted document/table rows keyed by `(user_id, entity_type, entity_id)` with `updated_at` timestamps and soft-delete tombstones (`deleted_at`).
3. **Media storage:** Private object storage bucket (e.g. S3 / R2 / Supabase Storage) using signed URLs for cover photos.
4. **Sync protocol:** Incremental pull/push delta sync with Last-Write-Wins (or per-field merge) conflict resolution, queued offline in IndexedDB.
5. **Web Push (optional):** Server-side VAPID keys + cron scheduler dispatching push payloads to registered browser `PushSubscription` endpoints for true closed-app reminders.
