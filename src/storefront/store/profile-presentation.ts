import {VF_MAPS_APPS} from '../delivery/location-messages.js';
import {vfHoursText} from './store-hours.js';
import type {StorefrontProfile} from './configuration-contract.ts';
import type {StorefrontLocaleSettings} from './locale-settings.js';

export function profileName(
  profile: StorefrontProfile,
  lang: string,
  settings: StorefrontLocaleSettings
): string {
  const name = (locale: string) => {
    const lower = locale.toLowerCase();
    const entries = Object.entries(profile.name);
    return (
      entries.find(([key]) => key.toLowerCase() === lower)?.[1] ??
      entries.find(([key]) => key.toLowerCase() === lower.split('-')[0])?.[1]
    );
  };
  return (
    name(lang) || name(settings.defaultLanguage) || settings.languages.map(name).find(Boolean) || ''
  );
}

function phoneLink(value: string) {
  const number = value.replace(/[().\s-]/g, '');
  return /^\+?\d+$/.test(number) ? {label: value, href: 'tel:' + number} : null;
}

export function profileDetails(profile: StorefrontProfile, lang: string, locale: string) {
  const country = /^[A-Z]{2}$/i.test(profile.country)
    ? new Intl.DisplayNames([locale], {type: 'region'}).of(profile.country.toUpperCase())
    : profile.country;
  const phone = phoneLink(profile.officePhone);
  const mobile = phoneLink(profile.mobilePhone);
  const whatsapp = phoneLink(profile.whatsappPhone)?.href.replace(/^tel:\+?/, '') || '';
  const instagram = profile.instagramUsername.replace(/^@/, '');
  const telegram = profile.telegramUsername.replace(/^@/, '');
  const validTime = (value: string) => /^(?:[01]\d|2[0-3]):[0-5]\d$/.test(value);

  return {
    address: [profile.locality, country].filter(Boolean).join(lang === 'fa' ? '، ' : ', '),
    phone: phone || mobile,
    secondaryPhone: phone && mobile && phone.href !== mobile.href ? mobile : null,
    email: /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(profile.email) ? profile.email : '',
    hours:
      validTime(profile.hoursOpen) && validTime(profile.hoursClose)
        ? vfHoursText(lang, {
            week: [
              {days: [0, 1, 2, 3, 4, 5, 6], opens: profile.hoursOpen, closes: profile.hoursClose}
            ],
            exceptions: []
          })
        : '',
    directions: profile.mapQuery
      ? [
          {
            app: 'google',
            label: (VF_MAPS_APPS[lang as keyof typeof VF_MAPS_APPS] || VF_MAPS_APPS.en).google,
            href:
              'https://www.google.com/maps/search/?api=1&query=' +
              encodeURIComponent(profile.mapQuery)
          }
        ]
      : [],
    whatsapp: whatsapp ? 'https://wa.me/' + whatsapp : '',
    instagram: /^[\w.]+$/.test(instagram)
      ? {label: '@' + instagram, url: 'https://www.instagram.com/' + instagram + '/'}
      : null,
    telegram: /^\w+$/.test(telegram) ? 'https://t.me/' + telegram : ''
  };
}
