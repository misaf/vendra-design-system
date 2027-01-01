import React from 'react';
import {Button} from '../Button/Button.tsx';
import {ToastQueue, ToastRegion} from './ToastRegion.tsx';

const queue = new ToastQueue();

export function Fixture() {
  const [label, setLabel] = React.useState('Notifications');
  return (
    <div>
      <Button
        onClick={() =>
          queue.add({tone: 'success', title: 'Added to your bag', message: 'Wild Meadow'})
        }
      >
        Add
      </Button>
      <Button
        onClick={() =>
          queue.add(
            {title: 'Removed from your bag', action: {label: 'Undo', onClick: () => {}}},
            {timeout: 50}
          )
        }
      >
        Remove
      </Button>
      <Button onClick={() => queue.add({title: 'Code copied'}, {timeout: 50})}>Copy</Button>
      <Button onClick={() => setLabel(undefined)}>Use default label</Button>
      <ToastRegion queue={queue} label={label} />
    </div>
  );
}
