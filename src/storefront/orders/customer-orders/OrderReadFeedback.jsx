import React from 'react';
import {Alert} from '../../../design-system/components/Alert/Alert.jsx';
import {Button} from '../../../design-system/components/Button/Button.tsx';

export function OrderReadFeedback({kind, text, retry, signIn}) {
  if (kind === 'loading') return <p role="status">{text.loading}</p>;
  if (kind === 'guest')
    return (
      <>
        <p>{text.guest}</p>
        <Button href={signIn}>{text.signIn}</Button>
      </>
    );
  if (kind === 'missing') return <Alert tone="neutral" title={text.missing} />;
  return (
    <Alert
      tone="danger"
      title={text.unavailable}
      action={
        retry && (
          <Button variant="secondary" onClick={retry}>
            {text.retry}
          </Button>
        )
      }
    />
  );
}
