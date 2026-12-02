import React from 'react';
import {CodeInput} from '../../../../design-system/components/CodeInput/CodeInput.jsx';
import {Dialog} from '../../../../design-system/components/Dialog/Dialog.jsx';

function PinInput({labels, onUnlock}) {
  const [value, setValue] = React.useState('');
  const [wrongPin, setWrongPin] = React.useState(false);

  return (
    <CodeInput
      id="vf-presentation-unlock"
      label={labels.hint}
      length={4}
      webOtp={false}
      autoFocus={true}
      value={value}
      onChange={code => {
        setValue(code);
        setWrongPin(false);
      }}
      onComplete={code => {
        setWrongPin(!onUnlock(code));
        setValue('');
      }}
      error={wrongPin ? labels.wrongPin : undefined}
    />
  );
}

export function StorefrontPresentationUnlock({open, labels, onUnlock, onClose}) {
  return (
    <Dialog open={open} onClose={onClose} title={labels.title} maxWidth={400}>
      {open && <PinInput labels={labels} onUnlock={onUnlock} />}
    </Dialog>
  );
}
