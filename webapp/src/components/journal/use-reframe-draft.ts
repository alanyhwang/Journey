import type { ReframeView } from '@journey/backend/shared';
import { useRef, useState } from 'react';

import { momentFrom } from '@/lib/reframe-moment';

export function useReframeDraft(saved: ReframeView | null | undefined) {
  const formRef = useRef<HTMLFormElement>(null);
  const finalReframeRef = useRef<HTMLTextAreaElement>(null);
  const [finalReframe, setFinalReframe] = useState(saved?.finalReframe ?? '');
  const [traps, setTraps] = useState<string[]>(saved?.thinkingTraps ?? []);

  return {
    formRef,
    finalReframeRef,
    finalReframe,
    setFinalReframe,
    traps,
    readMoment: () => momentFrom(new FormData(formRef.current ?? undefined)),
    applySuggestion: (text: string) => {
      setFinalReframe(text);
      finalReframeRef.current?.focus();
    },
    addTraps: (found: string[]) => setTraps((current) => [...new Set([...current, ...found])]),
    toggleTrap: (id: string, noticed: boolean) =>
      setTraps((current) => (noticed ? [...current, id] : current.filter((t) => t !== id))),
  };
}
