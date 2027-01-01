'use client';

import React from 'react';
import {Alert} from '../Alert/Alert.tsx';
import {Button} from '../Button/Button.tsx';
import {usePageLocale} from '../../utils/locale.js';
import {useMessages} from '../../utils/messages.js';
import {messages} from './messages.js';
export interface ErrorBoundaryProps {
  children?: React.ReactNode;
  /** Report the failure (the app's error log). Default: console.error */
  onError?: (error: unknown, info: React.ErrorInfo) => void;
  /** When this changes after a failure, the part renders again (a new product, route or filter) */
  resetKey?: unknown;
  /** Instead of the built-in note: an element, or a function given the error and `retry` */
  fallback?: React.ReactNode | ((props: {error: unknown; retry: () => void}) => React.ReactNode);
  /** The note's title. Default: built-in "This part of the page didn’t load." in the page's language */
  title?: string;
  /** Default: built-in "Try again" */
  retryLabel?: string;
  /** On the built-in note's wrapper */
  className?: string;
}

// The default stand-in: a quiet note (role="status", not an alarm: the rest of the page works) with
// Try again, in the page's language.
function Fallback({
  title,
  retryLabel,
  retry,
  className
}: Pick<ErrorBoundaryProps, 'title' | 'retryLabel' | 'className'> & {retry: () => void}) {
  const {locale, ref} = usePageLocale();
  const text = useMessages('ErrorBoundary', messages, {title, retry: retryLabel}, locale);
  return (
    <div ref={ref as React.RefObject<HTMLDivElement | null>} className={className}>
      <Alert
        tone="neutral"
        icon="circle-alert"
        title={text.title}
        action={
          <Button size="sm" variant="secondary" iconStart="rotate-ccw" onClick={retry}>
            {text.retry}
          </Button>
        }
      />
    </div>
  );
}

class Boundary extends React.Component<ErrorBoundaryProps, {error: unknown}> {
  state: {error: unknown} = {error: null};
  static getDerivedStateFromError(error: unknown) {
    return {error};
  }
  componentDidCatch(error: unknown, info: React.ErrorInfo) {
    if (this.props.onError) this.props.onError(error, info);
    else console.error(error);
  }
  componentDidUpdate(previous: ErrorBoundaryProps) {
    if (this.state.error && previous.resetKey !== this.props.resetKey) this.setState({error: null});
  }
  retry = () => this.setState({error: null});
  render() {
    const {error} = this.state;
    if (!error) return this.props.children;
    const {fallback, title, retryLabel, className} = this.props;
    if (typeof fallback === 'function') return fallback({error, retry: this.retry});
    if (fallback !== undefined) return fallback;
    return (
      <Fallback title={title} retryLabel={retryLabel} retry={this.retry} className={className} />
    );
  }
}

// Keeps one part of a page from blanking the whole page: when something inside fails while
// rendering, that part becomes a short note with Try again (which renders it afresh), and the rest of
// the page carries on. `onError` reports the failure (to the app's error log); `resetKey` clears it
// when it changes (a new product, a new route). Errors in event handlers and effects' async work
// aren't caught: handle those where they happen.
export function ErrorBoundary(props: ErrorBoundaryProps) {
  return <Boundary {...props} />;
}
