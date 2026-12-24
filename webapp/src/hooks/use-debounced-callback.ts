import { useCallback, useEffect, useRef } from 'react';

type Timer = ReturnType<typeof setTimeout>;

export function useDebouncedCallback(): (callback: () => void, delayMs: number) => void {
  const timer = useRef<Timer | undefined>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);
  return useCallback((callback, delayMs) => {
    clearTimeout(timer.current);
    timer.current = setTimeout(callback, delayMs);
  }, []);
}
