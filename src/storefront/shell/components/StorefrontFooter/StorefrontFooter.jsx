import {StorefrontLink} from '../../ui/StorefrontLink';
import React from 'react';
import {BrandLogo} from '../BrandLogo/BrandLogo.jsx';
import {IconButton} from '../../../../design-system/components/IconButton/IconButton.jsx';
import {TrustSeal} from '../../../../design-system/components/TrustSeal/TrustSeal.jsx';
import {FooterLinks} from './FooterLinks.jsx';

export function StorefrontFooter({
  homeHref,
  brand,
  brandAssets,
  lang,
  tagline,
  socialLabel,
  socialLinks,
  visitLabel,
  address,
  findUs,
  directionsLinks,
  directionsLabel,
  hours,
  phoneHref,
  phoneLabel,
  secondaryPhone = null,
  emailHref,
  email,
  seals,
  copyright,
  credit,
  groups,
  consentSettingsLabel,
  onOpenConsent
}) {
  return (
    <footer className="vf-shell-footer ag-on-inverse tw:bg-inverse tw:text-on-inverse tw:mt-9">
      <div className="vf-shell-footer-content tw:mx-auto tw:max-w-page tw:pt-8 tw:px-gutter tw:pb-6 tw:flex tw:flex-col tw:gap-7">
        <div className="vf-shell-footer-top tw:flex tw:flex-wrap tw:justify-between tw:gap-x-9 tw:gap-y-7">
          <div className="vf-shell-footer-brand-block tw:[flex:1_1_260px] tw:max-w-form tw:flex tw:flex-col tw:gap-4">
            <StorefrontLink
              href={homeHref}
              className="vf-shell-footer-brand tw:self-start tw:text-on-inverse! tw:no-underline! tw:font-display tw:font-medium tw:text-3xl tw:tracking-display tw:[text-transform:var(--display-case)]"
            >
              <BrandLogo
                image={brandAssets?.logoOnDark || brandAssets?.logo}
                name={
                  (brandAssets?.logoOnDark || brandAssets?.logo)?.alt?.[lang] ||
                  brandAssets?.logo?.alt?.[lang] ||
                  brand
                }
              />
            </StorefrontLink>
            <p className="tw:m-0 tw:text-sm tw:leading-body tw:text-inverse-quiet">
              <>{tagline}</>
            </p>
            <ul
              aria-label={socialLabel}
              className="vf-shell-footer-social tw:flex tw:gap-2 tw:list-none tw:m-0 tw:p-0"
            >
              {socialLinks.map((s, $index) => (
                <React.Fragment key={$index}>
                  <li>
                    <IconButton
                      icon={s?.icon}
                      label={s?.label}
                      href={s?.href}
                      target={s?.target}
                      variant="secondary"
                      inverse={true}
                    />
                  </li>
                </React.Fragment>
              ))}
            </ul>
          </div>
        </div>
        <div className="vf-shell-footer-columns tw:grid tw:[grid-template-columns:repeat(auto-fit,minmax(140px,1fr))] tw:gap-x-5 tw:gap-y-7 tw:pt-7 tw:[border-top:1px_solid_var(--border-inverse)]">
          <FooterLinks
            groups={groups}
            consentSettingsLabel={consentSettingsLabel}
            onOpenConsent={onOpenConsent}
          />
          <div className="vf-shell-footer-details tw:flex tw:flex-col tw:gap-3 tw:items-start tw:text-sm">
            {(address ||
              findUs ||
              directionsLinks?.length ||
              hours ||
              phoneHref ||
              secondaryPhone ||
              email) && (
              <div className="vf-shell-footer-label tw:text-xs tw:tracking-eyebrow tw:uppercase tw:text-inverse-quiet tw:mb-1">
                {visitLabel}
              </div>
            )}
            {address ? (
              <address className="tw:not-italic tw:leading-body">{address}</address>
            ) : null}
            {findUs ? (
              <p className="vf-shell-footer-find-us tw:m-0 tw:leading-body tw:text-inverse-quiet">
                <>{findUs}</>
              </p>
            ) : null}
            {directionsLinks?.length ? (
              <div className="vf-shell-footer-directions tw:flex tw:flex-wrap tw:items-baseline tw:gap-x-3 tw:gap-y-1">
                <span id="vf-footer-directions" className="tw:text-inverse-quiet">
                  <>{directionsLabel}</>
                </span>
                {/* Neshan, Balad and Google Maps, in the order the page's language prefers. */}
                <ul
                  aria-labelledby="vf-footer-directions"
                  className="tw:flex tw:flex-wrap tw:gap-x-3 tw:gap-y-1 tw:m-0 tw:p-0 tw:list-none"
                >
                  {directionsLinks.map(link => (
                    <li key={link.app}>
                      <StorefrontLink
                        href={link.href}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="vf-shell-footer-link tw:text-on-inverse! tw:[text-underline-offset:4px]"
                      >
                        <>{link.label}</>
                      </StorefrontLink>
                    </li>
                  ))}
                </ul>
              </div>
            ) : null}
            {hours ? <div className="tw:text-inverse-quiet">{hours}</div> : null}
            {[phoneHref && {href: phoneHref, label: phoneLabel}, secondaryPhone]
              .filter(Boolean)
              .map(phone => (
                <StorefrontLink
                  key={phone.href}
                  href={phone.href}
                  dir="ltr"
                  className="vf-shell-footer-contact-link vf-shell-footer-link tw:text-on-inverse! tw:no-underline! tw:hover:underline! tw:[text-underline-offset:4px]"
                >
                  {phone.label}
                </StorefrontLink>
              ))}
            {email ? (
              <>
                <StorefrontLink
                  href={emailHref}
                  dir="ltr"
                  className="vf-shell-footer-link tw:text-on-inverse! tw:no-underline! tw:hover:underline! tw:[text-underline-offset:4px]"
                >
                  <>{email}</>
                </StorefrontLink>
              </>
            ) : null}
            {seals.length ? (
              <div className="vf-shell-footer-seals tw:flex tw:flex-wrap tw:gap-3 tw:mt-2">
                {seals.map((seal, $index) => (
                  <React.Fragment key={$index}>
                    <TrustSeal kind={seal?.kind} href={seal?.href} image={seal?.image} />
                  </React.Fragment>
                ))}
              </div>
            ) : null}
          </div>
        </div>
        <div className="vf-shell-footer-bottom tw:flex tw:flex-wrap tw:justify-between tw:items-center tw:gap-x-6 tw:gap-y-2 tw:pt-5 tw:[border-top:1px_solid_var(--border-inverse)] tw:text-xs tw:text-inverse-quiet">
          <p className="tw:m-0">
            <>{copyright}</>
          </p>
          {credit ? (
            <>
              <p className="vf-shell-footer-credit tw:m-0">
                <>{credit?.before} </>
                <StorefrontLink
                  href={credit?.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="tw:text-on-inverse! tw:[text-underline-offset:4px]"
                >
                  <>{credit?.name}</>
                </StorefrontLink>
              </p>
            </>
          ) : null}
        </div>
      </div>
    </footer>
  );
}
