import React from 'react';
import {LoadMore} from './LoadMore.tsx';

export function Fixture({lang = 'en'}: {lang?: string}) {
  const [shown, setShown] = React.useState(4);
  const [actionShown, setActionShown] = React.useState(4);
  const [busyPresses, setBusyPresses] = React.useState(0);
  const fa = lang === 'fa';
  const count = (value: number) => value.toLocaleString(fa ? 'fa-IR' : 'en-US');
  return (
    <div style={{display: 'grid', gap: 24, maxWidth: 420}}>
      <LoadMore
        id="paging"
        data-test="paging"
        className="custom-paging"
        style={{marginBlockStart: 12}}
        ref={element => {
          if (element) element.dataset.refTag = element.tagName;
        }}
        shown={shown}
        total={6}
        status={fa ? `نمایش ${count(shown)} از ${count(6)} طرح` : `Showing ${shown} of 6 designs`}
        label={fa ? 'نمایش بیشتر' : 'Show more'}
        href="?page=2"
        onClick={event => {
          event.preventDefault();
          setShown(6);
        }}
      />
      <LoadMore
        id="action"
        shown={actionShown}
        total={6}
        status={
          fa
            ? `نمایش ${count(actionShown)} از ${count(6)} طرح`
            : `Showing ${actionShown} of 6 designs`
        }
        label={fa ? 'نمایش بیشتر' : 'Show more'}
        onClick={() => setActionShown(6)}
      />
      <LoadMore
        id="pending"
        shown={4}
        total={12}
        status={fa ? 'در حال بارگیری' : 'Loading'}
        label={fa ? 'بارگیری بیشتر' : 'Loading more'}
        busy
        onClick={() => setBusyPresses(value => value + 1)}
      />
      <output data-testid="busy-presses">{busyPresses}</output>
      <LoadMore
        id="empty"
        shown={0}
        total={0}
        status={fa ? 'بدون طرح' : 'No designs'}
        label={fa ? 'نمایش بیشتر' : 'Show more'}
      />
    </div>
  );
}
