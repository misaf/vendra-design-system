import React from 'react';
import {CategoryCard} from '../../../../../design-system/components/CategoryCard/CategoryCard.jsx';
import {SectionHeader} from '../../../../../design-system/components/SectionHeader/SectionHeader.jsx';
import {CollectionCarousel} from '../../../../shell/ui/collection-carousel.jsx';

export function StorefrontHomeCategories({
  categories,
  labels,
  headingLevel = /** @type {'h1' | 'h2' | 'h3'} */ ('h1')
}) {
  return (
    <>
      <SectionHeader level={headingLevel} title={labels.title} accent={labels.titleAccent} />
      <CollectionCarousel
        total={categories.length}
        countLabel={labels.count}
        className="vf-home-category-circles vf-home-carousel"
        label={labels.region}
        perView={9}
        perViewMobile={3.15}
        itemMin="140px"
        gap="20px"
        arrows={true}
        prevLabel={labels.previous}
        nextLabel={labels.next}
      >
        {categories.map((c, $index) => (
          <React.Fragment key={$index}>
            <CategoryCard
              frame="circle"
              label={c?.label}
              href={c?.href}
              image={c?.image}
              sizes="(max-width: 767px) 45vw, 140px"
            />
          </React.Fragment>
        ))}
      </CollectionCarousel>
    </>
  );
}
