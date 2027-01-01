import React from 'react';
import {Alert} from '../../../../../design-system/components/Alert/Alert.tsx';
import {Button} from '../../../../../design-system/components/Button/Button.tsx';
import {Dialog} from '../../../../../design-system/components/Dialog/Dialog.tsx';
import {Radio} from '../../../../../design-system/components/Radio/Radio.tsx';
import {RadioGroup} from '../../../../../design-system/components/RadioGroup/RadioGroup.tsx';

export function StorefrontTrackReorderDialog({
  open,
  onClose,
  title,
  cancelLabel,
  confirm,
  choice,
  intro,
  changes,
  empty
}) {
  return (
    <Dialog
      open={open}
      onClose={onClose}
      title={title}
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>
            {cancelLabel}
          </Button>
          <Button disabled={confirm.disabled} onClick={confirm.onClick}>
            {confirm.label}
          </Button>
        </>
      }
    >
      {choice.visible ? (
        <RadioGroup legend={choice.legend} value={choice.value} onChange={choice.onChange}>
          <Radio value="add" label={choice.add.label} description={choice.add.description} />
          <Radio
            value="replace"
            label={choice.replace.label}
            description={choice.replace.description}
          />
        </RadioGroup>
      ) : (
        <p>{intro}</p>
      )}
      {changes.length > 0 && (
        <Alert tone="warning">
          <ul>
            {changes.map((message, index) => (
              <li key={index}>{message}</li>
            ))}
          </ul>
        </Alert>
      )}
      {empty.visible && <p>{empty.message}</p>}
    </Dialog>
  );
}
