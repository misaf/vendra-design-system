import React from 'react';
import {Input} from './Input.tsx';

export function Fixture() {
  const [note, setNote] = React.useState('');
  const ref = React.useRef<HTMLInputElement>(null);
  const textarea = React.useRef<HTMLTextAreaElement>(null);
  return (
    <div>
      <Input ref={ref} id="note" label="Note" hint="Optional" value={note} onChange={setNote} />
      <Input id="email" label="Email" error="Enter an email address" defaultValue="shirin@" />
      <Input
        ref={textarea}
        id="message"
        label="Message"
        multiline
        rows={3}
        aria-describedby="extra"
        hint="Optional"
      />
      <span id="extra">Additional details</span>
      <Input id="disabled" label="Disabled" disabled defaultValue="Locked" className="tw:gap-4" />
      <button onClick={() => ref.current?.focus()}>Focus note</button>
      <button onClick={() => textarea.current?.focus()}>Focus message</button>
      <Input id="find" label="Find" iconStart="search" />
      <output data-test="note">{note}</output>
    </div>
  );
}
