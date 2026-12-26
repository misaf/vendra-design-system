import React from 'react';

export function StorefrontHomeLayout({
  top,
  featured,
  occasions,
  arrivals,
  weddings,
  journal,
  newsletter,
  showFeatured,
  showWeddings,
  showJournal,
  showNewsletter,
  order,
  screenHeading
}) {
  const slots = {
    categories: (
      <section className="vf-home-top tw:mx-auto tw:flex tw:flex-col tw:gap-6 tw:max-w-page tw:pt-7 tw:px-gutter tw:pb-0">
        {top}
      </section>
    ),
    featured: showFeatured ? (
      <section className="vf-home-featured tw:mx-auto tw:max-w-page tw:pt-8 tw:px-4 tw:md:px-gutter tw:pb-0">
        <div className="vf-home-featured-band tw:bg-accent-soft tw:rounded-md tw:p-4 tw:md:p-5 tw:min-[1024px]:p-7 tw:flex tw:flex-col tw:gap-5 tw:md:gap-6">
          {featured}
        </div>
      </section>
    ) : null,
    occasions: occasions && (
      <section
        aria-labelledby="vf-home-occasions-title"
        className="vf-home-categories tw:mx-auto tw:flex tw:flex-col tw:gap-6 tw:max-w-page tw:pt-9 tw:px-gutter tw:pb-0"
      >
        {occasions}
      </section>
    ),
    studio: (
      <section
        aria-labelledby="vf-home-studio-title"
        className="vf-home-arrivals tw:mx-auto tw:flex tw:flex-col tw:gap-6 tw:max-w-page tw:pt-8 tw:px-gutter tw:pb-0"
      >
        {arrivals}
      </section>
    ),
    weddings: showWeddings ? (
      <section
        aria-labelledby="vf-home-weddings-title"
        className="vf-home-weddings tw:mx-auto tw:max-w-page tw:pt-9 tw:px-gutter tw:pb-0"
      >
        <div className="vf-home-weddings-band tw:bg-inverse tw:text-on-inverse ag-on-inverse tw:rounded-md tw:p-6 tw:md:p-8 tw:flex tw:flex-wrap tw:items-end tw:justify-between tw:gap-x-8 tw:gap-y-5">
          {weddings}
        </div>
      </section>
    ) : null,
    journal: showJournal ? (
      <section
        aria-labelledby="vf-home-journal-title"
        className="vf-home-journal tw:mx-auto tw:flex tw:flex-col tw:gap-6 tw:max-w-page tw:pt-9 tw:px-gutter tw:pb-0"
      >
        {journal}
      </section>
    ) : null,
    newsletter: showNewsletter ? (
      <section
        aria-labelledby="vf-news-title"
        className="vf-home-newsletter tw:mx-auto tw:max-w-page tw:pt-9 tw:px-gutter tw:pb-0"
      >
        <div className="vf-home-newsletter-band tw:bg-sunken tw:rounded-md tw:p-6 tw:flex tw:flex-wrap tw:items-end tw:justify-between tw:gap-x-8 tw:gap-y-5">
          {newsletter}
        </div>
      </section>
    ) : null
  };
  const ordered = order ?? Object.keys(slots);
  return (
    <main id="main" tabIndex={-1} className="vf-shopping vf-shopping--home">
      {screenHeading && ordered[0] !== 'categories' && (
        <h1 className="tw:sr-only">{screenHeading}</h1>
      )}
      {ordered.map(id => (
        <React.Fragment key={id}>{slots[id]}</React.Fragment>
      ))}
    </main>
  );
}
