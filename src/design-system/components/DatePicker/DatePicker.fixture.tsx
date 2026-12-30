import React from 'react';
import {DatePicker, type YearlyDate} from './DatePicker.tsx';
import type {Calendar} from '../../utils/dates.js';
import {VendraProvider} from '../VendraProvider/VendraProvider.jsx';

export function Fixture({lang}: {lang: string}) {
  const [day, setDay] = React.useState('2026-10-08');
  const [calendar, setCalendar] = React.useState<Calendar>();
  const [singleCalendar, setSingleCalendar] = React.useState(false);
  const [recurring, setRecurring] = React.useState<YearlyDate>({cal: 'g', m: 1, d: 31});
  const ref = React.useRef<HTMLFieldSetElement>(null);
  return (
    <div>
      <DatePicker
        id="when"
        ref={ref}
        lang={lang}
        label="Delivery"
        value={day}
        onChange={value => {
          if (typeof value === 'string') setDay(value);
        }}
        calendar={calendar}
        onCalendarChange={setCalendar}
        calendars={singleCalendar ? ['g'] : undefined}
        minDate="2026-10-05"
        years={2}
        className="tw:gap-4"
        style={{maxWidth: 480}}
      />
      <button type="button" onClick={() => setDay('2026-10-12')}>
        Update date
      </button>
      <button type="button" onClick={() => setDay('2027-12-31')}>
        Last allowed date
      </button>
      <button
        type="button"
        onClick={() => {
          setCalendar('g');
          setSingleCalendar(true);
        }}
      >
        Use Gregorian only
      </button>
      <button
        type="button"
        onClick={() => {
          ref.current?.querySelector<HTMLElement>('[role="spinbutton"]')?.focus();
        }}
      >
        Focus date
      </button>
      <output data-test="date">{day}</output>
      <VendraProvider density="tv">
        <div data-density="tv">
          <DatePicker
            id="recurring"
            lang={lang}
            label="Reminder"
            yearly
            value={recurring}
            onChange={value => {
              if (typeof value !== 'string') setRecurring(value);
            }}
            labels={{
              calendar: 'Recurring calendar',
              month: 'Recurring month',
              day: 'Recurring day'
            }}
            error="Choose the recurring day"
            aria-describedby="outside-date"
          />
          <span id="outside-date">Annual reminder</span>
        </div>
      </VendraProvider>
      <output data-test="recurring">{JSON.stringify(recurring)}</output>
    </div>
  );
}
