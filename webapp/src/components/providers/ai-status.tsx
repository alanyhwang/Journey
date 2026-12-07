'use client';

import type { AiStatus } from '@journey/backend/shared';
import { createContext, useContext } from 'react';

/**
 * What the reframe panel needs to know about AI (plan §5.4): provider, local vs cloud,
 * consent, and whether it can be used right now. Loaded by the desk layout, so it
 * refreshes whenever settings change. No secrets in here.
 */
const AiStatusContext = createContext<AiStatus | null>(null);

export function AiStatusProvider({
  status,
  children,
}: {
  status: AiStatus | null;
  children: React.ReactNode;
}) {
  return <AiStatusContext.Provider value={status}>{children}</AiStatusContext.Provider>;
}

/** null when the status couldn't be loaded (AI simply isn't offered then). */
export function useAiStatus(): AiStatus | null {
  return useContext(AiStatusContext);
}
