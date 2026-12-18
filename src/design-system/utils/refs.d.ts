/** One callback ref that sets or calls every given ref (skipping null and undefined), with React 19 cleanup. */
export declare function useMergedRef<T>(
  first: React.Ref<T> | undefined,
  second: React.Ref<T> | undefined,
  third?: React.Ref<T>
): React.RefCallback<T>;
