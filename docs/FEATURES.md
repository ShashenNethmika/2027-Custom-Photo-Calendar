# Momento Feature Guide

## Calendar Views

- **Day:** Full schedule for the selected 2027 date including Poya/holiday banners, event times, descriptions, locations, links, recurrence/reminder indicators, and tasks due.
- **Week:** Seven-day layout respecting your Sunday or Monday week-start setting, with an all-day row and side-by-side layout for overlapping timed events.
- **Month:** Full 7-column monthly grid with weekend tinting, marker dots and labels, drag-and-drop rescheduling on desktop, keyboard navigation (arrow keys + Enter/Space), and `+N more` links opening Day View.
- **Year:** All 12 mini-months highlighting personal events, Poya days, public holidays, and tasks. Clicking any date opens that exact date in Day View; clicking a month name opens Month View.
- **Agenda:** Chronological view of upcoming 2027 events, Poya days, and public holidays with inline search and category filtering.

## Events & Categories

Create, edit, duplicate, complete, or delete events with start/end dates, all-day toggle, start/end times, custom colours, location, safe `http(s)` links, notes, reminders, and recurrence (`daily`, `weekly`, `monthly`, `yearly`, custom interval, end date, occurrence limit). Manage custom categories (create, rename, recolour, delete) directly from **Events & notes**. Deleting a custom category safely reassigns its items to `Personal`.

## Tasks & Habits

- **Tasks:** Track personal to-dos with `Low`, `Medium`, `High`, or `Urgent` priority, optional 2027 due dates (shown as subtle markers on the calendar), categories, completion toggles, search, filter (`Pending`, `Completed`, `All`), and sort (`Due date`, `Priority`, `Title`).
- **Habits (optional):** Can be turned on or off anytime. Tracks daily completions across each month, weekly goal progress, current streak, longest streak, and monthly completion percentage.

## Design Studio

Customise cover title, subtitle, and cover photo (fit, zoom, horizontal/vertical framing, reset). Switch between 7 templates (**Minimal**, **Elegant**, **Modern**, **Classic**, **Photography**, **Academic Planner**, **Dark Premium**), Light/Warm/Dark themes, curated colour palettes, custom accent and weekend colours, typography, text size, compact density, language (`English` / `සිංහල`), week start, and Sri Lankan holiday marker toggles. All changes update the live preview immediately and carry into exported images.

## Sri Lankan 2027 Holidays

Holiday data lives separately in `data/sri-lanka-holidays-2027.json` (Gazette Extraordinary No. 2493/05, issued 16 June 2026). Poya days and public holidays can be toggled independently. Dates subject to moon sighting (`Id-Ul-Fitr`, `Id-Ul-Adha`, `Milad-Un-Nabi`) are marked as provisional (`*`).

## Export, Print & Backups

- **PNG / JPEG Export:** Pure offline HTML5 Canvas 2D renderer supporting Month, Year, Week, Day, and Agenda views at 1×, 2×, or 3× resolution (JPEG includes adjustable quality 60%–100%).
- **Print / Save PDF:** Choose A4/A3 Portrait or Landscape and print Current Month, Full Year, or a Selected Month Range. Select **Save as PDF** in your browser's print dialog.
- **JSON Backup & Restore:** Exports schema v3 JSON including events, tasks, habits, categories, settings, reminder logs, and cover photo. Importing validates size, JSON structure, year, dates, and image data URLs, previews exact counts and duplicates, and offers **Merge** or **Replace**. Legacy `custom-photo-calendar` v1 backups are fully supported.
- **Recovery Snapshots:** Up to 5 automatic local checkpoints are stored in IndexedDB for quick recovery.

## Global Search & Shortcuts

- `Ctrl/Cmd + K`: Open Global Search across events, tasks, and habits (with category and date-range filters + recent searches).
- `T`: Jump to today (or Jan 1, 2027 when outside 2027).
- `N`: Open the New Event dialog.
- `Arrow keys` inside the calendar grid: Move focus between dates.
- `Escape`: Close open drawers and dialogs.
