import { useSyncExternalStore } from "react";

const subscribe = () => () => {};

/**
 * False during server rendering and hydration, true once the component runs
 * in the browser. React re-renders with `true` right after hydration, the
 * same moment a mount effect would have run, without a state update inside
 * an effect.
 */
export function useHydrated(): boolean {
  return useSyncExternalStore(
    subscribe,
    () => true,
    () => false,
  );
}
