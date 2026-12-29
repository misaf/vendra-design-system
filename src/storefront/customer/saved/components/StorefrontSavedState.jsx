import React from 'react';
import {Alert} from '../../../../design-system/components/Alert/Alert.jsx';
import {Button} from '../../../../design-system/components/Button/Button.tsx';

export function StorefrontSavedState({state, labels, signInHref, retry}) {
  if (state === 'loading') return <p role="status">{labels.loading}</p>;
  if (state === 'guest')
    return (
      <>
        <p>{labels.guest}</p>
        <Button href={signInHref}>{labels.signIn}</Button>
      </>
    );
  if (state === 'failed' || state === 'unsupported')
    return (
      <Alert
        tone="danger"
        title={state === 'failed' ? labels.loadFailed : labels.unavailable}
        action={
          retry ? (
            <Button variant="secondary" onClick={retry}>
              {labels.retry}
            </Button>
          ) : undefined
        }
      />
    );
  return null;
}
