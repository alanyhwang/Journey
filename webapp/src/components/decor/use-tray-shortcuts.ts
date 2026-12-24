import { useEffect } from 'react';

import { useDecor } from './decor-provider';

export function useTrayShortcuts(): void {
  const { setDecorating, undo, redo, tool } = useDecor();
  const canUseHistory = tool === 'pencil' || tool === 'eraser';

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !e.defaultPrevented) setDecorating(false);
      if (!canUseHistory || !(e.ctrlKey || e.metaKey)) return;
      const key = e.key.toLowerCase();
      if (key === 'z' && !e.shiftKey) undo();
      else if (key === 'y' || key === 'z') redo();
      else return;
      e.preventDefault();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [setDecorating, undo, redo, canUseHistory]);
}
