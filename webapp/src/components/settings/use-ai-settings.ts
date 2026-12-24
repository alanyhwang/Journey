import type {
  AiSettingsPatch,
  AiStatus,
  ConnectionCheck,
  ProviderId,
} from '@journey/backend/shared';
import { useOptimistic, useState, useTransition } from 'react';

import {
  giveCloudConsentAction,
  testConnectionAction,
  updateAiSettingsAction,
} from '@/app/actions/ai';

export type ProviderSelection = ProviderId | 'env';

export function useAiSettings(status: AiStatus) {
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [connection, setConnection] = useState<ConnectionCheck | null>(null);
  const savedModel = status.model ?? '';
  const [model, setModel] = useState(savedModel);
  const [enabled, showEnabled] = useOptimistic(status.enabled);
  const [selection, showSelection] = useOptimistic<ProviderSelection | null>(
    status.followingEnv ? 'env' : status.provider,
  );

  const save = (patch: AiSettingsPatch, showAtOnce?: () => void) =>
    startTransition(async () => {
      showAtOnce?.();
      setError(null);
      const result = await updateAiSettingsAction(patch);
      if (!result.ok) setError(result.error);
    });

  return {
    pending,
    error,
    connection,
    enabled,
    selection,
    model,
    modelChanged: model !== savedModel,
    setModel,
    switchHelper: (on: boolean) => save({ enabled: on }, () => showEnabled(on)),
    selectProvider: (selected: ProviderSelection) =>
      save({ provider: selected === 'env' ? null : selected }, () => showSelection(selected)),
    saveModel: () => save({ model: model.trim() || null }),
    saveMonthlyCap: (tokens: number | null) => save({ monthlyTokenCap: tokens }),
    testConnection: (provider: ProviderId) =>
      startTransition(async () => {
        setConnection(null);
        setConnection(await testConnectionAction(provider));
      }),
    giveConsent: (provider: ProviderId) =>
      startTransition(async () => {
        await giveCloudConsentAction(provider);
      }),
  };
}
