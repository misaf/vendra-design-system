import React from 'react';
import {Accordion} from './Accordion.tsx';

export function Fixture() {
  const [openPanels, setOpenPanels] = React.useState(['care']);
  return (
    <div>
      <Accordion
        value={openPanels}
        onChange={setOpenPanels}
        items={[
          {id: 'care', title: 'Flower care', content: 'Trim the stems.'},
          {id: 'returns', title: 'Returns', content: 'Within a day.'}
        ]}
      />
      <Accordion
        allowMultiple
        headingLevel={4}
        items={[
          {id: 'water', title: 'Water', content: 'Change it daily.'},
          {id: 'light', title: 'Light', content: 'Out of direct sun.'}
        ]}
      />
      <Accordion
        defaultValue={['first', 'second']}
        allowMultiple
        items={[
          {id: 'first', title: 'First', content: 'Line one\nLine two'},
          {id: 'second', title: 'Second', content: 'Second panel'}
        ]}
      />
      <Accordion
        defaultValue="third"
        items={[{id: 'third', title: 'Third', content: 'Third panel'}]}
      />
      <Accordion value={null} items={[{id: 'closed', title: 'Closed', content: 'Closed panel'}]} />
      <output data-test="panels">{openPanels.join(',')}</output>
    </div>
  );
}
