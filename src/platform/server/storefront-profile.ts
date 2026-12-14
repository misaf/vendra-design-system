import 'server-only';

function record(value: unknown): Record<string, unknown> {
  return value && typeof value === 'object' && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : {};
}

function text(value: unknown): string {
  return typeof value === 'string' ? value.trim() : '';
}

export function storefrontProfile() {
  const raw = process.env.VF_STOREFRONT_PROFILE;
  if (!raw) return undefined;

  let profile: Record<string, unknown>;
  try {
    profile = record(JSON.parse(raw));
  } catch {
    // Keep the catalog available if an operator supplies invalid JSON.
    profile = {};
  }

  const address = record(profile.address);
  const contact = record(profile.contact);
  const social = record(profile.social);
  const name = Object.fromEntries(
    Object.entries(record(profile.name))
      .filter(([locale, name]) => /^[a-z]{2,3}(?:-[a-z0-9]{2,8})*$/i.test(locale) && text(name))
      .map(([locale, name]) => [locale, text(name)])
  );

  return {
    name,
    locality: text(address.locality),
    country: text(address.country),
    mobilePhone: text(contact.mobilePhone),
    officePhone: text(contact.officePhone),
    email: text(contact.email),
    hoursOpen: text(contact.hoursOpen),
    hoursClose: text(contact.hoursClose),
    mapQuery: text(contact.mapQuery),
    whatsappPhone: text(social.whatsappPhone),
    telegramUsername: text(social.telegramUsername),
    instagramUsername: text(social.instagramUsername)
  };
}

export type StorefrontProfile = NonNullable<ReturnType<typeof storefrontProfile>>;
