import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  firstAllowed,
  fitTime,
  formatTime,
  isTimeAllowed,
  makeAllowed,
  nextEnabled,
  parseTime,
  parseValue,
  snapTime,
  stepList,
  timeGrid,
  toSeconds,
  toValue,
} from '@klaveriuzent/essential-ui-core/TimePicker/time.js';

const t = (h, m = 0, s = 0) => toSeconds(h, m, s);

describe('parseValue / toValue', () => {
  it('reads HH:mm and HH:mm:ss strictly', () => {
    assert.equal(parseValue('08:30'), t(8, 30));
    assert.equal(parseValue('23:59:59'), t(23, 59, 59));
    assert.equal(parseValue('24:00'), null);
    assert.equal(parseValue('08:60'), null);
    assert.equal(parseValue('8.30'), null);
    assert.equal(parseValue(null), null);
  });
  it('writes 24-hour strings', () => {
    assert.equal(toValue(t(8, 5)), '08:05');
    assert.equal(toValue(t(8, 5, 9), true), '08:05:09');
    assert.equal(toValue(null), null);
  });
});

describe('parseTime (typed text)', () => {
  it('accepts colon, dot and compact forms', () => {
    assert.equal(parseTime('8:30'), t(8, 30));
    assert.equal(parseTime('08.30'), t(8, 30));
    assert.equal(parseTime('0830'), t(8, 30));
    assert.equal(parseTime('830'), t(8, 30));
    assert.equal(parseTime('14:05:30'), t(14, 5, 30));
    assert.equal(parseTime('140530'), t(14, 5, 30));
  });
  it('reads AM / PM and locale words', () => {
    assert.equal(parseTime('8:30 pm'), t(20, 30));
    assert.equal(parseTime('12:00 AM'), t(0, 0));
    assert.equal(parseTime('12 pm'), t(12, 0));
    assert.equal(parseTime('7 p.m.'), t(19, 0));
    assert.equal(parseTime('9:15 sore', { am: 'pagi', pm: 'sore' }), t(21, 15));
  });
  it('rejects what is not a time', () => {
    for (const bad of ['', 'abc', '8', '25:00', '10:75', '13:00 pm', '0:30 am', '12:3', '8:30:61']) assert.equal(parseTime(bad), null, bad);
  });
});

describe('formatTime', () => {
  it('24-hour and 12-hour text', () => {
    assert.equal(formatTime(t(8, 5)), '08:05');
    assert.equal(formatTime(t(8, 5, 7), { showSeconds: true }), '08:05:07');
    assert.equal(formatTime(t(0, 15), { use12Hours: true }), '12:15 AM');
    assert.equal(formatTime(t(13, 0), { use12Hours: true, pm: 'PM' }), '01:00 PM');
    assert.equal(formatTime(null), '');
  });
});

describe('snapTime', () => {
  it('rounds to the nearest step and carries into the hour', () => {
    assert.equal(snapTime(t(8, 7), { minuteStep: 15 }), t(8, 0));
    assert.equal(snapTime(t(8, 8), { minuteStep: 15 }), t(8, 15));
    assert.equal(snapTime(t(8, 53), { minuteStep: 15 }), t(9, 0));
    assert.equal(snapTime(t(10, 44), { minuteStep: 30 }), t(10, 30));
  });
  it('never goes past the last step of the day', () => {
    assert.equal(snapTime(t(23, 58), { minuteStep: 15 }), t(23, 45));
    assert.equal(snapTime(t(23, 59, 50), { showSeconds: true, secondStep: 30, minuteStep: 1 }), t(23, 59, 30));
  });
  it('drops seconds unless shown, keeps them on step otherwise', () => {
    assert.equal(snapTime(t(8, 30, 40)), t(8, 30));
    assert.equal(snapTime(t(8, 30, 40), { showSeconds: true, secondStep: 15 }), t(8, 30, 45));
  });
  it('steps that do not divide 60 stay on the last step', () => {
    assert.deepEqual(stepList(7), [0, 7, 14, 21, 28, 35, 42, 49, 56]);
    assert.equal(snapTime(t(8, 59), { minuteStep: 7 }), t(8, 56));
  });
});

describe('allowed times', () => {
  it('min / max are inclusive', () => {
    const ok = makeAllowed({ min: '08:00', max: '17:00' });
    assert.equal(ok(7, 59), false);
    assert.equal(ok(8, 0), true);
    assert.equal(ok(17, 0), true);
    assert.equal(ok(17, 1), false);
  });
  it('disabledTime hours / minutes / seconds and an extra filter', () => {
    const ok = makeAllowed({
      disabledTime: () => ({ disabledHours: () => [12], disabledMinutes: (h) => (h === 9 ? [0, 15] : []), disabledSeconds: () => [30] }),
      filter: (sec) => sec !== t(10, 0),
    });
    assert.equal(ok(12, 30), false);
    assert.equal(ok(9, 0), false);
    assert.equal(ok(9, 30), true);
    assert.equal(ok(11, 0, 30), false);
    assert.equal(ok(10, 0), false);
  });
  it('column checks, first allowed and fitting a column change', () => {
    const grid = timeGrid({ minuteStep: 15, allowed: makeAllowed({ min: '09:30', max: '11:00' }) });
    assert.equal(grid.hourOff(8), true);
    assert.equal(grid.hourOff(9), false);
    assert.equal(grid.minuteOff(9, 15), true);
    assert.equal(grid.minuteOff(11, 15), true);
    assert.equal(firstAllowed(grid), t(9, 30));
    assert.equal(fitTime(9, 0, 0, grid), t(9, 30)); // hour 09 picked while minute was 00
    assert.equal(fitTime(11, 45, 0, grid), t(11, 0));
    assert.equal(fitTime(12, 0, 0, grid), null);
  });
  it('isTimeAllowed checks the value, the steps and the rules', () => {
    assert.equal(isTimeAllowed('08:15', { minuteStep: 15 }), true);
    assert.equal(isTimeAllowed('08:10', { minuteStep: 15 }), false);
    assert.equal(isTimeAllowed('18:00', { max: '17:00' }), false);
    assert.equal(isTimeAllowed('nope'), false);
  });
});

describe('nextEnabled', () => {
  it('skips disabled items and wraps', () => {
    const off = (i) => i === 1 || i === 2;
    assert.equal(nextEnabled(4, 0, 1, off), 3);
    assert.equal(nextEnabled(4, 3, 1, off), 0);
    assert.equal(nextEnabled(4, 0, -1, off), 3);
    assert.equal(nextEnabled(2, 0, 1, () => true), 0);
  });
});
