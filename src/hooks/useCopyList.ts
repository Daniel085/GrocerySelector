import { useCallback, useState } from 'react';
import type { GroceryItem } from '../types';
import { exportGroceryListAsText } from '../utils/mealParser';

export type CopyState = 'idle' | 'copied' | 'failed';

/** Copies the list as plain lines. If the clipboard is blocked, the checklist shows the text to copy by hand. */
export function useCopyList(items: GroceryItem[]) {
  const [state, setState] = useState<CopyState>('idle');
  const text = exportGroceryListAsText(items);
  const copy = useCallback(async () => {
    try {
      await navigator.clipboard.writeText(text);
      setState('copied');
    } catch {
      setState('failed');
    }
  }, [text]);
  return { state, text, copy };
}
