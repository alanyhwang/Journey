'use client';

import type { AiStatus } from '@journey/backend/shared';
import { createContext, useContext } from 'react';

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

export function useAiStatus(): AiStatus | null {
  return useContext(AiStatusContext);
}
