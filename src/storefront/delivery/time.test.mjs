import assert from 'node:assert/strict';
import {test} from 'node:test';
import {VF_LOCALES} from '../store/store-config.js';
import {vfDayMonth, vfDayName} from './time.js';

test('delivery dates use the calendar and digits of the resolved locale tag', t => {
  const date = new Date(2026, 9, 6, 12);
  assert.equal(vfDayMonth(date, 'en'), '6 October');
  assert.equal(vfDayMonth(date, 'fa'), '۱۴ مهر');
  assert.equal(vfDayMonth(date, 'fa-AF'), '۱۴ مهر');

  VF_LOCALES['fa-AF'] = {...VF_LOCALES.fa, tag: 'fa-AF', calendar: 'gregory', digits: 'latn'};
  t.after(() => delete VF_LOCALES['fa-AF']);
  assert.equal(vfDayMonth(date, 'fa-AF'), 'اکتوبر 6');
  assert.equal(vfDayName({date, offset: 2}, 'fa-AF'), 'سه‌شنبه');
  assert.equal(vfDayName({date, offset: 1}, 'fa-AF'), 'فردا');
});
