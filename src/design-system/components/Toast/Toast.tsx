'use client';

import React from 'react';
import {
  Button as AriaButton,
  Text,
  UNSTABLE_Toast as AriaToast,
  UNSTABLE_ToastContent as AriaToastContent,
  type QueuedToast,
  type ToastState,
  UNSTABLE_ToastStateContext as ToastStateContext
} from 'react-aria-components';
import {Icon} from '../Icon/Icon.tsx';
import {Button} from '../Button/Button.tsx';
import {cx} from '../../utils/cx.js';
import {useMessages} from '../../utils/messages.js';
import {messages} from './messages.js';

import type {AriaWidgetAttributes} from '../../utils/root-attributes.js';

/** What a queued toast shows. */
export interface ToastContent {
  tone?: 'neutral' | 'info' | 'success' | 'warning' | 'danger';
  title: React.ReactNode;
  message?: React.ReactNode;
  action?: {label: React.ReactNode; onClick?: (e: React.MouseEvent) => void; href?: string};
}

export interface ToastProps extends AriaWidgetAttributes<HTMLDivElement>, ToastContent {
  ref?: React.Ref<HTMLDivElement>;
  /** The queued toast, when a ToastRegion renders it (internal). */
  toast?: QueuedToast<ToastContent>;
  onClose?: () => void;
  closeLabel?: string;
}

type ToastBodyProps = Omit<ToastProps, 'toast' | 'onClose'> & {
  toast: QueuedToast<ToastContent | null>;
  closeLabel: string;
  closable: boolean;
};

const ICONS = {
  neutral: 'info',
  success: 'circle-check',
  info: 'flower-2',
  warning: 'triangle-alert',
  danger: 'circle-alert'
} satisfies Record<NonNullable<ToastContent['tone']>, string>;

// What a toast shows: tone icon, title, message, the follow-up action and React Aria's close button.
function ToastBody({
  toast,
  tone = 'success',
  title,
  message,
  action,
  closeLabel,
  closable,
  className,
  'aria-labelledby': labelledBy,
  'aria-describedby': describedBy,
  ref,
  ...rest
}: ToastBodyProps) {
  const titleId = React.useId();
  const messageId = React.useId();
  return (
    <AriaToast
      {...rest}
      ref={ref}
      toast={toast}
      className={cx('ag-toast tw:component:flex', className)}
      aria-labelledby={cx(titleId, labelledBy)}
      aria-describedby={cx(!!message && messageId, describedBy) || undefined}
    >
      <Icon name={ICONS[tone]} size={20} className={'ag-toast__icon--' + tone} />
      <AriaToastContent className="ag-toast__body tw:component:flex-1 tw:component:min-w-0">
        <Text id={titleId} slot="title" elementType="div" className="ag-toast__title">
          {title}
        </Text>
        {message && (
          <Text id={messageId} slot="description" elementType="div" className="ag-toast__msg">
            {message}
          </Text>
        )}
        {action && (
          <Button
            variant="ghost"
            size="sm"
            className="ag-toast__action"
            href={action.href}
            onClick={action.onClick}
          >
            {action.label}
          </Button>
        )}
      </AriaToastContent>
      {closable && (
        <AriaButton
          slot="close"
          className="ag-toast__close tw:component:grid tw:component:place-items-center"
          aria-label={closeLabel}
        >
          <Icon name="x" size={16} />
        </AriaButton>
      )}
    </AriaToast>
  );
}

// A toast on React Aria (role="alertdialog", its text in an atomic alert). Inside a ToastRegion it
// shows a queued `toast`; on its own it renders in place (previews, pages that place it themselves)
// and onClose is what its close button does.
export function Toast({
  toast: queued,
  tone,
  title,
  message,
  action,
  onClose,
  closeLabel,
  className,
  ref,
  ...rest
}: ToastProps) {
  const text = useMessages('Toast', messages, {close: closeLabel});
  const key = React.useId();
  const latestClose = React.useRef(onClose);
  React.useLayoutEffect(() => {
    latestClose.current = onClose;
  }, [onClose]);
  // React Aria's Toast reads its queue from context; this one holds just this toast.
  const toast = React.useMemo(() => ({key, content: null}), [key]);
  const state = React.useMemo<ToastState<null>>(
    () => ({
      visibleToasts: [toast],
      add: () => key,
      close: () => latestClose.current?.(),
      pauseAll() {},
      resumeAll() {}
    }),
    [key, toast]
  );
  const body = (
    <ToastBody
      {...rest}
      toast={queued ?? toast}
      tone={tone}
      title={title}
      message={message}
      action={action}
      closeLabel={text.close}
      closable={!!(queued || onClose)}
      className={className}
      ref={ref}
    />
  );
  return queued ? (
    body
  ) : (
    <ToastStateContext.Provider value={state}>{body}</ToastStateContext.Provider>
  );
}
