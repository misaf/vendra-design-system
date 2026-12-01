import React from 'react';
import {Alert} from '../../../../design-system/components/Alert/Alert.jsx';
import {Button} from '../../../../design-system/components/Button/Button.jsx';
import {Dialog} from '../../../../design-system/components/Dialog/Dialog.jsx';
import {vfQrPath} from '../../../shell/ui/qr.js';

function Qr({text, label}) {
  const {path, size} = React.useMemo(() => vfQrPath(text), [text]);
  return (
    <svg
      role="img"
      aria-label={label}
      viewBox={'0 0 ' + size + ' ' + size}
      shapeRendering="crispEdges"
      className="vf-presentation-qr tw:block tw:w-full tw:max-w-media tw:mx-auto tw:rounded-md"
    >
      <path d={path} fill="currentColor" />
    </svg>
  );
}

function CopyLinkButton({copy, labels}) {
  const [copied, setCopied] = React.useState(false);
  const timer = React.useRef(/** @type {ReturnType<typeof setTimeout> | undefined} */ (undefined));
  const generation = React.useRef(0);
  React.useEffect(
    () => () => {
      generation.current += 1;
      clearTimeout(timer.current);
    },
    []
  );

  const copyLink = async () => {
    const currentGeneration = generation.current;
    try {
      await copy();
    } catch {
      return;
    }
    if (generation.current !== currentGeneration) return;
    setCopied(true);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setCopied(false), 2000);
  };

  return (
    <Button variant="secondary" iconStart="copy" onClick={copyLink}>
      <>{copied ? labels.copied : labels.copy}</>
    </Button>
  );
}

export function StorefrontPresentationSend({send, labels, onClose}) {
  return (
    <Dialog open={!!send} onClose={onClose} title={send?.title} maxWidth={420}>
      {send ? (
        <div className="tw:flex tw:flex-col tw:gap-4">
          {send.tooLong ? <Alert tone="warning" title={send.tooLongBody} /> : null}
          <div className="vf-presentation-tag tw:flex tw:flex-col tw:items-center tw:gap-2">
            {send.tooLong ? null : <Qr text={send.url} label={send.qrLabel} />}
            {send.code ? (
              <span className="tw:font-display tw:text-xl tw:tracking-display" dir="ltr">
                <>{send.code}</>
              </span>
            ) : null}
          </div>
          {send.tooLong ? null : (
            <p className="tw:m-0">
              <>{send.body}</>
            </p>
          )}
          <div className="tw:flex tw:gap-3 tw:flex-wrap">
            {send.tooLong ? null : (
              <Button
                variant="secondary"
                iconStart="message-circle"
                href={send.whatsapp}
                target="_blank"
                rel="noopener noreferrer"
              >
                <>{labels.whatsapp}</>
              </Button>
            )}
            {send.canCopy && !send.tooLong ? (
              <CopyLinkButton key={send.url} copy={send.copy} labels={labels} />
            ) : null}
            {send.tag ? (
              <Button variant="secondary" iconStart="tag" onClick={send.print}>
                <>{labels.printTag}</>
              </Button>
            ) : null}
          </div>
        </div>
      ) : null}
    </Dialog>
  );
}
