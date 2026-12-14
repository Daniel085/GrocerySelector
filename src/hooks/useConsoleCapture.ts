import { useCallback, useEffect, useState } from 'react';

const MAX_LOGS = 50;
const LEVELS = ['log', 'warn', 'error'] as const;

function describe(value: unknown): string {
  if (typeof value !== 'object' || value === null) return String(value);
  try {
    return JSON.stringify(value, null, 2);
  } catch {
    // Circular or exotic objects: list a few keys instead.
    const keys = Object.keys(value);
    return `[Object: ${keys.slice(0, 5).join(', ')}${keys.length > 5 ? '…' : ''}]`;
  }
}

/**
 * Copies console output into state so it can be read on a phone with no dev
 * tools. Only runs when enabled (the app enables it with ?debug in the URL),
 * and restores the console when it stops.
 */
export function useConsoleCapture(enabled: boolean) {
  const [logs, setLogs] = useState<string[]>([]);

  useEffect(() => {
    if (!enabled) return;
    const add = (line: string) =>
      setLogs(prev => [...prev, `[${new Date().toLocaleTimeString()}] ${line}`].slice(-MAX_LOGS));

    const originals = LEVELS.map(level => console[level]);
    LEVELS.forEach((level, i) => {
      console[level] = (...args: unknown[]) => {
        originals[i](...args);
        add(`${level.toUpperCase()}: ${args.map(describe).join(' ')}`);
      };
    });

    add(`User agent: ${navigator.userAgent}`);
    add(`Screen: ${window.screen.width}x${window.screen.height} @${window.devicePixelRatio}x`);
    add(`WebGPU in navigator: ${'gpu' in navigator}`);

    return () => LEVELS.forEach((level, i) => (console[level] = originals[i]));
  }, [enabled]);

  const clear = useCallback(() => setLogs([]), []);
  return { logs, clear };
}
