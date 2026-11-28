import {mobile as vfMobile} from '../../../design-system/utils/input.js';
import {dates} from '../../../design-system/utils/dates.js';
import {vfRuntime} from '../../../platform/browser/runtime.js';
import {vfValidLocation} from '../../delivery/location.js';
import {VF_OCCASIONS, vfAccountUpdate, vfReminderNext} from '../account-data.js';

export const ACCOUNT_EDITOR_ERROR_TARGETS = {
  location: 'vf-address-map',
  line: 'vf-address-line',
  phone: 'vf-address-phone',
  name: 'vf-reminder-name'
};

export function createAccountEditorActions({
  phone,
  lang,
  form,
  mapFailed,
  profile,
  profileChanges,
  editor,
  defaultName,
  defaultAddressLabel,
  translate,
  update,
  setLang,
  focus
}) {
  const commit = change => {
    const data = vfAccountUpdate(phone, change, lang);
    if (!data) {
      update({saveError: editor.saveError, notice: ''});
      return false;
    }
    update({
      account: data,
      form: null,
      profile: null,
      profileChanges: {},
      errors: {},
      notice: editor.saved,
      saveError: ''
    });
    return data;
  };
  const openAddress = address =>
    update({
      errors: {},
      locateFailed: false,
      saveError: '',
      form: {
        kind: 'address',
        id: address && address.id,
        label: address ? translate(address.label) : '',
        line: address ? translate(address.line) : '',
        recipient: address ? translate(address.recipient) : profile.name || defaultName,
        phone: address ? address.phone : '',
        zone: address ? address.zone : 'central',
        location: address && vfValidLocation(address.location) ? address.location : null
      }
    });
  const openReminder = r =>
    update({
      errors: {},
      saveError: '',
      form: {
        kind: 'reminder',
        id: null,
        name: '',
        occ: 'birthday',
        cal: lang === 'fa' ? 'j' : 'g',
        m: 1,
        d: 1,
        before: 3,
        channel: 'sms',
        on: true,
        ...r,
        ...(r
          ? {
              name: translate(r.name)
            }
          : {})
      }
    });
  const removeAddress = id => {
    commit(current => {
      let addresses = current.addresses.filter(item => item.id !== id);
      if (current.addresses.find(item => item.id === id)?.isDefault && addresses.length)
        addresses = addresses.map((item, index) => ({...item, isDefault: index === 0}));
      return {...current, addresses};
    });
    focus('vf-add-address');
  };
  const setLocation = location => {
    update(prev =>
      prev.form
        ? {
            form: {...prev.form, location},
            errors: {...prev.errors, location: undefined},
            locateFailed: false
          }
        : null
    );
  };
  const setField = key => value =>
    update(prev =>
      prev.form
        ? {
            form: {...prev.form, [key]: value},
            errors: {...prev.errors, [key]: undefined}
          }
        : null
    );
  const saveForm = () => {
    const problems = {};
    if (form.kind === 'address') {
      if (!mapFailed && !vfValidLocation(form.location)) problems.location = editor.pinError;
      if (form.line.trim().length < 6) problems.line = editor.addressError;
      if (!vfMobile(form.phone)) problems.phone = editor.phoneError;
    } else {
      if (!form.name.trim()) problems.name = editor.required;
      if (!(
        form.m >= 1 &&
        form.m <= 12 &&
        form.d >= 1 &&
        form.d <= dates.daysInMonth(form.cal, form.cal === 'j' ? 1403 : 2024, form.m)
      ))
        problems.name = editor.required;
    }
    const fields = Object.keys(problems);
    if (fields.length) {
      update({errors: problems});
      focus(fields.length > 1 ? 'vf-editor-errors' : ACCOUNT_EDITOR_ERROR_TARGETS[fields[0]]);
      return;
    }
    const row = {
      ...form,
      id: form.id || form.kind + '-' + Date.now()
    };
    delete row.kind;
    if (form.kind === 'address') {
      if (!row.location) delete row.location;

      row.label = row.label.trim() || defaultAddressLabel;
      commit(current => {
        const updated = {
          ...row,
          isDefault: form.id
            ? !!current.addresses.find(a => a.id === form.id)?.isDefault
            : !current.addresses.length
        };
        return {
          ...current,
          addresses: form.id
            ? current.addresses.map(a => (a.id === form.id ? updated : a))
            : [...current.addresses, updated]
        };
      });
    } else {
      if (!form.id)
        vfRuntime.track.event('reminder_created', {
          occasion: form.occ,
          calendar: form.cal,
          days_before: form.before,
          channel: form.channel
        });
      commit(current => ({
        ...current,
        reminders: form.id
          ? current.reminders.map(r => (r.id === form.id ? row : r))
          : [...current.reminders, row]
      }));
    }
  };
  const setProfileField = key => value =>
    update(prev => ({
      profile: {...(prev.profile || profile), [key]: value},
      profileChanges: {...prev.profileChanges, [key]: value},
      errors: {}
    }));
  const saveProfile = () => {
    if (profile.email && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(profile.email.trim())) {
      update({
        errors: {
          email: editor.emailError
        }
      });
      focus('vf-pemail');
      return;
    }
    const saved = commit(current => ({
      ...current,
      profile: {...current.profile, ...profileChanges}
    }));
    if (saved) setLang?.(saved.profile.locale);
  };

  return {
    openAddress,
    removeAddress,
    makeDefaultAddress: id =>
      commit(current => ({
        ...current,
        addresses: current.addresses.map(address => ({...address, isDefault: address.id === id}))
      })),
    openReminder,
    toggleReminder: (id, on) =>
      commit(current => ({
        ...current,
        reminders: current.reminders.map(reminder =>
          reminder.id === id ? {...reminder, on} : reminder
        )
      })),
    removeReminder: id => {
      commit(current => ({
        ...current,
        reminders: current.reminders.filter(reminder => reminder.id !== id)
      }));
      focus('vf-add-reminder');
    },
    setProfileField,
    saveProfile,
    setField,
    setLocation,
    saveForm,
    closeForm: () => update({form: null, saveError: '', errors: {}}),
    setDate: value => update(prev => (prev.form ? {form: {...prev.form, ...value}} : null)),
    setBefore: value => update(prev => (prev.form ? {form: {...prev.form, before: +value}} : null)),
    setOccasion: value => {
      const o = VF_OCCASIONS.find(o => o.id === value);
      let date = o.fixed || {};
      if (o.hijri) {
        const n = vfReminderNext({
            occ: o.id
          }),
          p = dates.parts(form.cal, n.date);
        date = {
          cal: form.cal,
          m: p[1],
          d: p[2]
        };
      }
      update(prev => (prev.form ? {form: {...prev.form, occ: o.id, ...date}} : null));
    }
  };
}
