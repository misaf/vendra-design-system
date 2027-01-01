import React from 'react';
import {CodeInput} from './CodeInput.tsx';

export function Fixture() {
  const [webOtp, setWebOtp] = React.useState(true);
  const [code, setCode] = React.useState('');
  const [completed, setCompleted] = React.useState('');
  return (
    <div>
      <CodeInput
        id="code"
        label="Code"
        webOtp={webOtp}
        value={code}
        onChange={setCode}
        onComplete={setCompleted}
      />
      <button onClick={() => setWebOtp(false)}>Disable SMS autofill</button>
      <output data-test="code">{code}</output>
      <output data-test="completed">{completed}</output>
    </div>
  );
}
