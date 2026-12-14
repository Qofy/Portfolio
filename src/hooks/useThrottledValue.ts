import { useEffect, useRef, useState } from 'react';

/**
 * Lets `value` through at most once every `interval` ms.
 * The first change applies immediately; later changes inside the window
 * are held and applied at the end of it (trailing update), so the final
 * value is never lost.
 */
export function useThrottledValue<T>(value: T, interval: number): T {
  const [throttledValue, setThrottledValue] = useState(value);
  const lastUpdate = useRef(0);

  useEffect(() => {
    const elapsed = Date.now() - lastUpdate.current;

    if (elapsed >= interval) {
      lastUpdate.current = Date.now();
      setThrottledValue(value);
      return;
    }

    const timeoutId = window.setTimeout(() => {
      lastUpdate.current = Date.now();
      setThrottledValue(value);
    }, interval - elapsed);

    return () => window.clearTimeout(timeoutId);
  }, [value, interval]);

  return throttledValue;
}
