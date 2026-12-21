type CountResponse = {count: number; expiresAt: string};

export function createLiveBagCount(read: (signal: AbortSignal) => Promise<CountResponse | null>) {
  let count = 0;
  let request: AbortController | undefined;
  let expiry: ReturnType<typeof setTimeout> | undefined;
  const listeners = new Set<() => void>();

  function publish(value: number) {
    if (value === count) return;
    count = value;
    listeners.forEach(listener => listener());
  }

  function clear() {
    request?.abort();
    request = undefined;
    clearTimeout(expiry);
    publish(0);
  }

  async function refresh() {
    clear();
    const controller = new AbortController();
    request = controller;
    const summary = await read(controller.signal).catch(() => null);
    if (controller.signal.aborted || !summary) return;
    const remaining = Date.parse(summary.expiresAt) - Date.now();
    if (!Number.isSafeInteger(summary.count) || summary.count <= 0 || !(remaining > 0)) return;
    expiry = setTimeout(clear, remaining);
    publish(summary.count);
  }

  return {
    getSnapshot: () => count,
    subscribe(listener: () => void) {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
    clear,
    refresh
  };
}
