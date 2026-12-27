'use strict';
const assert = require('assert');
const fs = require('fs');
const path = require('path');
const vm = require('vm');

function loadMomentoContext() {
  const root = path.join(__dirname, '..');
  const ctx = {
    window: { Momento: {} },
    document: { documentElement: { lang: 'en' }, body: { classList: { toggle() {}, add() {}, remove() {} } } },
    localStorage: { getItem: () => null, setItem() {}, removeItem() {} },
    console,
    Date,
    Math,
    Intl,
    URL,
    Set,
    Map,
    Number,
    String,
    Array,
    Object,
    Boolean,
    RegExp,
    JSON,
    fetch: () => Promise.reject(new Error('offline'))
  };
  ctx.window.document = ctx.document;
  ctx.globalThis = ctx;
  const load = rel => vm.runInNewContext(fs.readFileSync(path.join(root, rel), 'utf8'), ctx, { filename: rel });
  load('assets/js/translations.js');
  load('assets/js/storage.js');
  load('assets/js/calendar.js');
  return ctx.window.Momento;
}

const M = loadMomentoContext();
const { isLeapYear, daysInMonth, parseDate, dateKey, addDays } = M.utils;
const { expandEventOccurrences, buildIndex, getWeekDates, layoutOverlappingEvents, FALLBACK_HOLIDAYS } = M.calendar;

// 1. Leap year logic
assert.strictEqual(isLeapYear(2027), false, '2027 is not a leap year');
assert.strictEqual(isLeapYear(2028), true, '2028 is a leap year');
assert.strictEqual(isLeapYear(2000), true, '2000 is a leap year');
assert.strictEqual(isLeapYear(1900), false, '1900 is not a leap year');

// 2. Month end dates & start weekdays for 2027
const expectedDays = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
let totalDays = 0;
expectedDays.forEach((d, m) => {
  assert.strictEqual(daysInMonth(2027, m), d, `Month ${m + 1} length`);
  totalDays += d;
});
assert.strictEqual(totalDays, 365, '2027 has 365 days');
assert.strictEqual(new Date(2027, 0, 1, 12).getDay(), 5, 'Jan 1 2027 is Friday');
assert.strictEqual(new Date(2027, 11, 31, 12).getDay(), 5, 'Dec 31 2027 is Friday');

// 3. Date validation rejects invalid dates and non-2027 dates
assert.ok(parseDate('2027-02-28'));
assert.strictEqual(parseDate('2027-02-29'), null, '2027 has no Feb 29');
assert.strictEqual(parseDate('2027-04-31'), null, 'April has 30 days');
assert.strictEqual(parseDate('2026-12-31'), null, 'Year 2026 rejected');
assert.strictEqual(addDays('2027-01-31', 1), '2027-02-01', 'Month boundary rollover');
assert.strictEqual(dateKey(2027, 0, 5), '2027-01-05');

// 4. Week start Sunday vs Monday
const sunWeek = getWeekDates('2027-01-06', '0'); // Wednesday
assert.strictEqual(sunWeek[0], '2027-01-03', 'Sunday week starts Jan 3');
assert.strictEqual(sunWeek[6], '2027-01-09');
const monWeek = getWeekDates('2027-01-06', '1');
assert.strictEqual(monWeek[0], '2027-01-04', 'Monday week starts Jan 4');
assert.strictEqual(monWeek[6], '2027-01-10');

// 5. Verified holiday count matches Gazette No. 2493/05 (12 Poya + 13 Public = 25)
assert.strictEqual(FALLBACK_HOLIDAYS.poya.length, 12);
assert.strictEqual(FALLBACK_HOLIDAYS.holidays.length, 13);
assert.strictEqual(FALLBACK_HOLIDAYS.holidays.filter(h => h.provisional).length, 3);

// 6. Recurrence expansion & deduplication
const daily = expandEventOccurrences({ id: 'd1', date: '2027-01-01', endDate: '2027-01-01', title: 'Study', allDay: true, recurrence: { freq: 'daily', interval: 1, until: '2027-01-05', count: null } });
assert.strictEqual(daily.length, 5);
const weekly = expandEventOccurrences({ id: 'w1', date: '2027-01-04', endDate: '2027-01-04', title: 'Lecture', allDay: false, startTime: '09:00', recurrence: { freq: 'weekly', interval: 1, until: '', count: 4 } });
assert.strictEqual(JSON.stringify(weekly.map(o => o.date)), JSON.stringify(['2027-01-04', '2027-01-11', '2027-01-18', '2027-01-25']));
const monthly = expandEventOccurrences({ id: 'm1', date: '2027-01-31', endDate: '2027-01-31', title: 'Review', allDay: true, recurrence: { freq: 'monthly', interval: 1, until: '2027-04-30', count: null } });
assert.strictEqual(JSON.stringify(monthly.map(o => o.date)), JSON.stringify(['2027-01-31', '2027-02-28', '2027-03-31', '2027-04-30']), 'Clamps to month end');
const yearly = expandEventOccurrences({ id: 'y1', date: '2027-06-15', endDate: '2027-06-15', title: 'Birthday', allDay: true, recurrence: { freq: 'yearly', interval: 1, until: '', count: null } });
assert.strictEqual(yearly.length, 1);

// 7. Overlapping week layout assigns separate columns
const placed = layoutOverlappingEvents([
  { event: { id: 'a', startTime: '09:00', endTime: '11:00' } },
  { event: { id: 'b', startTime: '09:30', endTime: '10:30' } },
  { event: { id: 'c', startTime: '12:00', endTime: '13:00' } }
]);
const mapPlaced = Object.fromEntries(placed.map(p => [p.occ.event.id, p]));
assert.strictEqual(mapPlaced.a.totalCols, 2);
assert.strictEqual(mapPlaced.b.totalCols, 2);
assert.notStrictEqual(mapPlaced.a.col, mapPlaced.b.col);
assert.strictEqual(mapPlaced.c.totalCols, 1);

// 8. Index builds cleanly with multi-day spanning across month boundary
const idx = buildIndex([{ id: 'md1', date: '2027-01-30', endDate: '2027-02-02', title: 'Trip', allDay: true }], []);
assert.strictEqual(idx.eventMap.get('2027-01-31').length, 1);
assert.strictEqual(idx.eventMap.get('2027-02-01').length, 1);
assert.strictEqual(idx.eventMap.get('2027-02-02').length, 1);

console.log('PASS: calendar.test.js (all 8 assertion groups passed)');
