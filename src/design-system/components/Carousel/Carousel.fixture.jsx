import React from 'react';
import {Carousel} from './Carousel.tsx';

export function Fixture() {
  const scroller = React.useRef(null);
  const [state, setState] = React.useState(null);
  return (
    <div style={{maxWidth: 480}}>
      <Carousel
        ref={scroller}
        onScrollStateChange={setState}
        label="New arrivals"
        arrows
        itemMin="180px"
        perView={2}
        bleed={false}
      >
        {['One', 'Two', 'Three', 'Four', 'Five', 'Six'].map(name => (
          <div key={name} style={{height: 60, background: 'var(--surface-muted)'}}>
            {name}
          </div>
        ))}
      </Carousel>
      <button onClick={() => scroller.current.scrollNext()}>Scroll with ref</button>
      <span data-test="scroll-state">{state ? `${state.canPrev}/${state.canNext}` : ''}</span>
      <Carousel
        label="Grouped items"
        items={[{id: 'a', title: 'Data'}]}
        renderItem={item => item.title}
      >
        <>
          <span>Fragment</span>
          <div data-snap-group>
            <span>Group one</span>
            <span>Group two</span>
          </div>
        </>
      </Carousel>
      <Carousel
        label="Unwrapped items"
        itemAs="contents"
        items={[1, 2]}
        renderItem={item => <span>{item}</span>}
      />
    </div>
  );
}
