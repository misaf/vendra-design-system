import React from 'react';
import {Button} from '../../../../design-system/components/Button/Button.tsx';
import {Input} from '../../../../design-system/components/Input/Input.tsx';
import {Alert} from '../../../../design-system/components/Alert/Alert.tsx';

export function StorefrontSigninCredentials({controls}) {
  return (
    <form
      method="post"
      className="tw:flex tw:flex-col tw:gap-4"
      onSubmit={event => {
        event.preventDefault();
        const fields = new FormData(event.currentTarget);
        controls.submit({
          email: String(fields.get('email') ?? ''),
          password: String(fields.get('password') ?? '')
        });
      }}
    >
      <Input
        label={controls.emailLabel}
        type="email"
        name="email"
        autoComplete="username"
        required
        maxLength={255}
        disabled={controls.pending}
      />
      <Input
        label={controls.passwordLabel}
        type="password"
        name="password"
        autoComplete="current-password"
        required
        maxLength={1024}
        disabled={controls.pending}
      />
      {controls.error ? <Alert tone="danger" title={controls.error} /> : null}
      <Button type="submit" variant="primary" size="lg" block={true} disabled={controls.pending}>
        {controls.submitLabel}
      </Button>
    </form>
  );
}
