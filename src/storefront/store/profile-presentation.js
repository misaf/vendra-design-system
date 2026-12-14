import {VF_MAPS_APPS} from '../delivery/location-messages.js';
import {vfHoursText} from './store-hours.js';
import {vfLocalize} from './store-config.js';

/** @typedef {import('../../platform/server/storefront-profile').StorefrontProfile} StorefrontProfile */

/** @param {StorefrontProfile} profile */
export function profileName(profile, lang, settings) {
  return vfLocalize(profile.name, lang, settings) || Object.values(profile.name)[0] || '';
}

/** @param {string} value */
function phoneLink(value) {
  const number = value.replace(/[().\s-]/g, '');
  return /^\+?\d+$/.test(number) ? {label: value, href: 'tel:' + number} : null;
}

/** @param {StorefrontProfile} profile */
export function profileDetails(profile, lang, locale) {
  const country = /^[A-Z]{2}$/i.test(profile.country)
    ? new Intl.DisplayNames([locale], {type: 'region'}).of(profile.country.toUpperCase())
    : profile.country;
  const phone = phoneLink(profile.officePhone);
  const mobile = phoneLink(profile.mobilePhone);
  const whatsapp = phoneLink(profile.whatsappPhone)?.href.replace(/^tel:\+?/, '') || '';
  const instagram = profile.instagramUsername.replace(/^@/, '');
  const telegram = profile.telegramUsername.replace(/^@/, '');
  const validTime = value => /^(?:[01]\d|2[0-3]):[0-5]\d$/.test(value);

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
            label: (VF_MAPS_APPS[lang] || VF_MAPS_APPS.en).google,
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
