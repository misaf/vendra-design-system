'use client';

import React from 'react';
import {
  Button,
  Calendar,
  CalendarCell,
  CalendarGrid,
  DateInput,
  DatePicker as AriaDatePicker,
  DateSegment,
  Dialog,
  Group,
  Heading,
  I18nProvider,
  Popover,
  ToggleButton,
  ToggleButtonGroup,
  useLocale
} from 'react-aria-components';
import {GregorianCalendar, PersianCalendar, parseDate, toCalendar} from '@internationalized/date';
import {Icon} from '../Icon/Icon.jsx';
import {dates, type Calendar as CalendarKind} from '../../utils/dates.js';
import type {RootAttributes} from '../../utils/root-attributes.js';
import {Select} from '../Select/Select.tsx';
import {FieldMessage} from '../Field/Field.tsx';
import {fieldLabel, inputShell, textControl} from '../Field/field-styles.ts';
import {useMessages} from '../../utils/messages.js';
import {useLocaleConfig} from '../../utils/locale.js';
import {useDensity} from '../../utils/density.js';
import {messages} from './messages.js';

export interface YearlyDate {
  cal: CalendarKind;
  m: number;
  d: number;
}
export interface DatePickerLabels {
  /** Names the calendar switch. Default "Calendar" · «تقویم» */
  calendar?: string;
  jalali?: string;
  gregorian?: string;
  year?: string;
  month?: string;
  day?: string;
  /** The calendar button. Default "Choose a date" · «انتخاب از تقویم» */
  open?: string;
  /** Month grid arrows. Default "Previous month"/"Next month" · «ماه قبل»/«ماه بعد» */
  previous?: string;
  next?: string;
  /** "That’s {date}" · fa «برابر با {date}» */ equivalent?: string;
}
export interface DatePickerProps extends Omit<
  RootAttributes<HTMLFieldSetElement>,
  'onChange' | 'children'
> {
  /** The fieldset. */
  ref?: React.Ref<HTMLFieldSetElement>;
  label?: string;
  /** ISO 'YYYY-MM-DD', or {cal, m, d} when yearly */
  value?: string | YearlyDate | null;
  onChange?: (value: string | YearlyDate) => void;
  /** Controlled calendar. Default 'j' for fa, 'g' for en */
  calendar?: CalendarKind;
  onCalendarChange?: (cal: CalendarKind) => void;
  /** Default ['j','g']; one entry hides the toggle and the equivalent line */
  calendars?: CalendarKind[];
  /** Yearly date (birthdays, reminders): hides the year select, value is {cal, m, d}. Switching calendar converts the day. */
  yearly?: boolean;
  /** Number of years offered, starting from the current (or minDate's) year; later days are off. Default 3 */
  years?: number;
  /** ISO; earlier months/days are disabled */
  minDate?: string;
  hint?: string;
  /** Rendered in #{id}-hint; the date segments (or, yearly, the day Select) are marked invalid */
  error?: string;
  /** Labels, digits and the preferred calendar (its `locales` entry's calendar). A language VendraProvider offers; defaults to VendraProvider's language (else en). */
  lang?: string;
  labels?: DatePickerLabels;
  /** "That’s {fullDate in the other calendar}", aria-live="polite". Default true */
  showEquivalent?: boolean;
  disabled?: boolean;
  id?: string;
  className?: string;
  style?: React.CSSProperties;
}

interface DateDraft {
  year?: number;
  month?: number;
  day?: number;
}

const GREGORIAN = new GregorianCalendar();
const PERSIAN = new PersianCalendar();
// ISO ↔ React Aria's CalendarDate (a value in any calendar comes back as an ISO Gregorian date).
const toDateValue = (iso: string | null) => {
  try {
    return iso ? parseDate(iso) : null;
  } catch {
    return null;
  }
};
// React Aria lines the month grid up with minValue/maxValue, so they must be in the shown calendar.
const toBound = (iso: string, cal: CalendarKind) => {
  const dateValue = toDateValue(iso);
  return dateValue ? toCalendar(dateValue, cal === 'j' ? PERSIAN : GREGORIAN) : undefined;
};
// Longest Gregorian months, for a yearly date that has no year to check against.
const GREGORIAN_MAX_DAYS = [31, 29, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];

// A date in Jalali (Shamsi, 'j') or Gregorian ('g'), with a calendar toggle. `value` is an ISO date
// ("2026-10-08"): React Aria's DatePicker, a typed field (day, month and year segments) with a
// month grid in a pop-up, both in the chosen calendar. With `yearly` it is a recurring {cal, m, d}
// with no year, picked from month and day Selects. Under it, the same date in the other calendar.
export function DatePicker({
  label,
  value,
  onChange,
  calendar,
  onCalendarChange,
  calendars = ['j', 'g'],
  yearly = false,
  years = 3,
  minDate,
  hint,
  error,
  lang: langProp,
  labels,
  showEquivalent = true,
  disabled,
  id,
  className,
  style,
  'aria-describedby': externalDescription,
  ref,
  ...rest
}: DatePickerProps) {
  // Its own language (labels, digits, the preferred calendar), else the app's (VendraProvider).
  const appLocale = useLocale().locale;
  const config = useLocaleConfig(langProp || appLocale);
  const lang = config.code;
  const yearlyValue = yearly && value && typeof value !== 'string' ? value : null;
  const isoValue = typeof value === 'string' ? value : null;
  const text = useMessages('DatePicker', messages, labels, lang);
  const density = useDensity();
  const generatedId = React.useId();
  const fieldId = id || 'dp' + generatedId.replace(/:/g, '');
  const messageId = fieldId + '-hint';
  const labelId = fieldId + '-label';
  const message = error || hint;
  const preferredCalendar = config.calendar === 'persian' ? 'j' : 'g';
  const [uncontrolledCalendar, setUncontrolledCalendar] = React.useState<CalendarKind>(
    () =>
      yearlyValue?.cal || (calendars.includes(preferredCalendar) ? preferredCalendar : calendars[0])
  );
  React.useEffect(() => {
    if (!calendar && yearlyValue?.cal && yearlyValue.cal !== uncontrolledCalendar)
      // oxlint-disable-next-line react/set-state-in-effect -- The controlled yearly value can switch the calendar after mount.
      setUncontrolledCalendar(yearlyValue.cal);
  }, [yearlyValue?.cal]);
  const activeCalendar = calendar || uncontrolledCalendar;
  // oxlint-disable-next-line react/purity -- Calendar bounds and conversion use the current local day on each render.
  const today = new Date();

  // The current value as {year, month, day} in calendar `cal` (no year when yearly).
  const partsFromValue = (cal: CalendarKind): DateDraft | null => {
    if (!value) return null;
    if (yearly) {
      if (!yearlyValue?.m || !yearlyValue.d) return null;
      const valueCalendar = yearlyValue.cal || 'j';
      if (valueCalendar === cal) return {month: yearlyValue.m, day: yearlyValue.d};
      const thisYear = dates.yearOf(valueCalendar, today);
      const lastDay = dates.daysInMonth(valueCalendar, thisYear, yearlyValue.m);
      const date = dates.toDate(
        valueCalendar,
        thisYear,
        yearlyValue.m,
        Math.min(yearlyValue.d, lastDay)
      );
      const [, month, day] = dates.parts(cal, date);
      return {month, day};
    }
    const date = dates.fromIso(isoValue);
    if (!date) return null;
    const [year, month, day] = dates.parts(cal, date);
    return {year, month, day};
  };
  const valueKey = yearly
    ? yearlyValue
      ? (yearlyValue.cal || 'j') + yearlyValue.m + '-' + yearlyValue.d
      : ''
    : isoValue || '';
  const [draft, setDraft] = React.useState<DateDraft>(() => partsFromValue(activeCalendar) || {});
  React.useEffect(() => {
    // oxlint-disable-next-line react/set-state-in-effect -- External date changes replace the editable segmented draft.
    setDraft(partsFromValue(activeCalendar) || {});
  }, [valueKey, activeCalendar]);

  const daysIn = ({year, month}: DateDraft) => {
    if (!month) return 31;
    if (!yearly && year) return dates.daysInMonth(activeCalendar, year, month);
    if (activeCalendar === 'j') return month <= 6 ? 31 : 30;
    return GREGORIAN_MAX_DAYS[month - 1];
  };
  // Changing the month clamps the recurring day rather than rolling into the next month.
  const onPartChange = (part: 'month' | 'day') => (selected: string) => {
    const next = {...draft, [part]: selected ? +selected : undefined};
    if (next.day && next.month) next.day = Math.min(next.day, daysIn(next));
    setDraft(next);
    if (next.month && next.day) onChange?.({cal: activeCalendar, m: next.month, d: next.day});
  };
  const switchCalendar = (cal: CalendarKind) => {
    if (cal === activeCalendar) return;
    if (!calendar) setUncontrolledCalendar(cal);
    onCalendarChange?.(cal);
    if (yearly && draft.month && draft.day && onChange) {
      const thisYear = dates.yearOf(activeCalendar, today);
      const lastDay = dates.daysInMonth(activeCalendar, thisYear, draft.month);
      const date = dates.toDate(
        activeCalendar,
        thisYear,
        draft.month,
        Math.min(draft.day, lastDay)
      );
      const [, month, day] = dates.parts(cal, date);
      onChange({cal, m: month, d: day});
    }
  };

  const earliest = minDate ? dates.fromIso(minDate) : null;
  const firstYear = dates.yearOf(activeCalendar, earliest && earliest > today ? earliest : today);
  let yearOptions = Array.from({length: years}, (_, i) => firstYear + i);
  if (draft.year && !yearOptions.includes(draft.year))
    yearOptions = [...yearOptions, draft.year].sort((a, b) => a - b);
  // The last day offered: the end of the last of `years` years in the active calendar.
  const lastYear = yearOptions[yearOptions.length - 1];
  const lastIso = dates.iso(
    dates.toDate(activeCalendar, lastYear, 12, dates.daysInMonth(activeCalendar, lastYear, 12))
  );
  const monthNames = dates.monthNames(activeCalendar, lang);
  const localDigits = (n: number) => dates.digits(n, lang);
  const monthBeforeMin = (month: number) =>
    !!(
      earliest &&
      draft.year &&
      dates.toDate(
        activeCalendar,
        draft.year,
        month,
        dates.daysInMonth(activeCalendar, draft.year, month)
      ) < earliest
    );
  const dayBeforeMin = (day: number) =>
    !!(
      earliest &&
      draft.year &&
      draft.month &&
      dates.toDate(activeCalendar, draft.year, draft.month, day) < earliest
    );
  const otherCalendar = calendars.find(cal => cal !== activeCalendar);
  let equivalent = '';
  if (showEquivalent && otherCalendar && draft.month && draft.day) {
    const date = yearly
      ? dates.nextYearly({cal: activeCalendar, m: draft.month, d: draft.day}).date
      : draft.year
        ? dates.toDate(activeCalendar, draft.year, draft.month, draft.day)
        : null;
    if (date)
      equivalent = text.equivalent.replace(
        '{date}',
        dates.fullDate(date, dates.locale(lang, otherCalendar), false)
      );
  }
  // DateInput forwards the existing DOM id through Group at runtime.
  const segmentedInput: Pick<React.HTMLAttributes<HTMLDivElement>, 'id'> = {id: fieldId};
  const describedBy =
    [message && messageId, externalDescription].filter(Boolean).join(' ') || undefined;

  return (
    <fieldset
      {...rest}
      id={yearly ? id : undefined}
      aria-describedby={externalDescription}
      ref={ref}
      className={`ag-fieldset ag-date tw:component:flex tw:component:flex-col tw:component:gap-2${className ? ` ${className}` : ''}`}
      style={style}
      disabled={disabled}
    >
      <legend className="ag-date__legend">
        {label && (
          <span id={labelId} className={fieldLabel}>
            {label}
          </span>
        )}
        {calendars.length > 1 && (
          <ToggleButtonGroup
            aria-label={text.calendar}
            selectionMode="single"
            disallowEmptySelection
            selectedKeys={[activeCalendar]}
            onSelectionChange={keys => {
              const [key] = keys;
              if (key === 'j' || key === 'g') switchCalendar(key);
            }}
            className="ag-date__cal"
          >
            {calendars.map(cal => (
              <ToggleButton key={cal} id={cal} className="ag-date__cal-option">
                {cal === 'j' ? text.jalali : text.gregorian}
              </ToggleButton>
            ))}
          </ToggleButtonGroup>
        )}
      </legend>
      {yearly ? (
        <div className="ag-date__grid ag-date__grid--yearly">
          <Select
            id={fieldId + '-m'}
            label={text.month}
            value={draft.month ? String(draft.month) : ''}
            placeholder={draft.month ? undefined : '—'}
            onChange={onPartChange('month')}
            aria-describedby={describedBy}
            options={monthNames.map((name, i) => ({
              value: String(i + 1),
              label: name,
              disabled: monthBeforeMin(i + 1)
            }))}
          />
          <Select
            id={fieldId + '-d'}
            label={text.day}
            value={draft.day ? String(draft.day) : ''}
            placeholder={draft.day ? undefined : '—'}
            onChange={onPartChange('day')}
            aria-describedby={describedBy}
            aria-invalid={error ? true : undefined}
            aria-errormessage={error ? messageId : undefined}
            options={Array.from({length: daysIn(draft)}, (_, i) => ({
              value: String(i + 1),
              label: localDigits(i + 1),
              disabled: dayBeforeMin(i + 1)
            }))}
          />
        </div>
      ) : (
        <I18nProvider locale={dates.locale(lang, activeCalendar)}>
          <AriaDatePicker
            value={toDateValue(isoValue)}
            onChange={dateValue =>
              dateValue && onChange && onChange(toCalendar(dateValue, GREGORIAN).toString())
            }
            minValue={earliest ? toBound(dates.iso(earliest), activeCalendar) : undefined}
            maxValue={toBound(lastIso, activeCalendar)}
            isDisabled={disabled}
            isInvalid={!!error}
            validationBehavior="aria"
            aria-labelledby={label ? labelId : undefined}
            aria-label={label ? undefined : text.open}
            aria-describedby={describedBy}
            className="ag-date__picker"
          >
            <Group className={`${inputShell} ag-date__field${error ? ' ag-input--error' : ''}`}>
              <DateInput
                {...segmentedInput}
                className={`${textControl} ag-date__input tw:component:flex tw:component:items-center tw:component:tabular-nums tw:component:whitespace-nowrap tw:component:overflow-hidden`}
              >
                {segment => (
                  <DateSegment
                    segment={segment}
                    className={`ag-date__segment${segment.isEditable && segment.text.length < 2 ? ' ag-date__segment--narrow' : ''}`}
                  />
                )}
              </DateInput>
              <Button className="ag-date__open" aria-label={text.open}>
                <Icon name="calendar" size={18} />
              </Button>
            </Group>
            <Popover
              className="ag-date__popover tw:component:p-3 tw:component:bg-card tw:component:border-hair tw:component:border-solid tw:component:border-input tw:component:rounded-sm tw:component:font-body"
              placement="bottom end"
              offset={4}
              data-density={density}
            >
              <Dialog className="ag-date__dialog" aria-label={label || text.open}>
                <Calendar className="ag-cal">
                  <header className="ag-cal__head">
                    <Button slot="previous" className="ag-cal__nav" aria-label={text.previous}>
                      <Icon name="chevron-left" size={18} />
                    </Button>
                    <Heading className="ag-cal__title" />
                    <Button slot="next" className="ag-cal__nav" aria-label={text.next}>
                      <Icon name="chevron-right" size={18} />
                    </Button>
                  </header>
                  <CalendarGrid className="ag-cal__grid">
                    {date => <CalendarCell date={date} className="ag-cal__cell" />}
                  </CalendarGrid>
                </Calendar>
              </Dialog>
            </Popover>
          </AriaDatePicker>
        </I18nProvider>
      )}
      <FieldMessage id={messageId} error={!!error}>
        {message}
      </FieldMessage>
      {showEquivalent && otherCalendar && (
        <p className="ag-date__eq" aria-live="polite">
          {equivalent}
        </p>
      )}
    </fieldset>
  );
}
