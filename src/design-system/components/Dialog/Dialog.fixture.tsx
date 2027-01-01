import React from 'react';
import {Button} from '../Button/Button.tsx';
import {Input} from '../Input/Input.tsx';
import {Dialog} from './Dialog.tsx';

export function Fixture() {
  const [open, setOpen] = React.useState(false);
  const [sheet, setSheet] = React.useState(false);
  return (
    <div>
      <Button variant="secondary" onClick={() => setOpen(true)}>
        Delivery details
      </Button>
      <Dialog
        open={open}
        onClose={() => setOpen(false)}
        title="Delivery details"
        footer={<Button onClick={() => setOpen(false)}>Save</Button>}
      >
        <Input id="recipient" label="Recipient" />
      </Dialog>
      <Button onClick={() => setSheet(true)}>Open drawer</Button>
      <Dialog
        open={sheet}
        onClose={() => setSheet(false)}
        title="Drawer"
        placement="start"
        maxWidth="280px"
      >
        Drawer content
      </Dialog>
    </div>
  );
}
