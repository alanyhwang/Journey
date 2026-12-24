import { getEnv } from '../env';
import type { Owner } from '../users/owner';
import { providerConfigs, type ProviderConfig } from './config';
import { createProvider } from './provider';
import { PROVIDER_IDS, type ProviderId } from './provider-id';
import { getAiSettings, type AiSettings } from './settings';
import {
  AiError,
  type AiErrorCode,
  type ConnectionCheck,
  type LLMProvider,
  type Usage,
} from './types';
import { getMonthUsage, recordUsage, type MonthUsage } from './usage';

export interface AiProviderOption {
  id: ProviderId;
  label: string;
  configured: boolean;
  missing: string | null;
  isLocal: boolean;
  defaultModel: string | null;
}

export interface AiStatus {
  ready: boolean;
  reason: string | null;
  reasonCode: AiErrorCode | null;
  enabled: boolean;
  provider: ProviderId | null;
  providerLabel: string | null;
  followingEnv: boolean;
  envProvider: ProviderId | 'off';
  model: string | null;
  isLocal: boolean;
  needsConsent: boolean;
  usage: MonthUsage;
  monthlyTokenCap: number | null;
  providers: AiProviderOption[];
}

interface AiSelection {
  config: ProviderConfig | null;
  model: string | null;
  status: AiStatus;
}

interface Obstacle {
  code: AiErrorCode;
  reason: string;
}

function needsCloudConsent(settings: AiSettings, config: ProviderConfig | null): boolean {
  return config !== null && !config.isLocal && settings.consentProvider !== config.id;
}

function isCloudCapReached(
  settings: AiSettings,
  config: ProviderConfig | null,
  usage: MonthUsage,
): boolean {
  if (config?.isLocal || settings.monthlyTokenCap === null) return false;
  return usage.inputTokens + usage.outputTokens >= settings.monthlyTokenCap;
}

function findObstacle(
  settings: AiSettings,
  config: ProviderConfig | null,
  usage: MonthUsage,
): Obstacle | null {
  if (!settings.enabled) return { code: 'off', reason: 'AI is switched off in settings.' };
  if (!config) {
    return { code: 'off', reason: 'No AI provider is set up (LLM_PROVIDER in .env is “off”).' };
  }
  if (!config.configured) {
    return {
      code: 'not_configured',
      reason: `${config.label} isn’t set up yet: ${config.missing}.`,
    };
  }
  if (needsCloudConsent(settings, config)) {
    return {
      code: 'needs_consent',
      reason: `Your consent is needed before entries are sent to ${config.label}.`,
    };
  }
  if (isCloudCapReached(settings, config, usage)) {
    return {
      code: 'cap_reached',
      reason: 'This month’s AI token cap is reached. You can raise it in settings.',
    };
  }
  return null;
}

function toProviderOption(config: ProviderConfig): AiProviderOption {
  return {
    id: config.id,
    label: config.label,
    configured: config.configured,
    missing: config.missing,
    isLocal: config.isLocal,
    defaultModel: config.model,
  };
}

async function resolveSelection(owner: Owner): Promise<AiSelection> {
  const env = getEnv();
  const configs = providerConfigs(env);
  const [settings, usage] = await Promise.all([getAiSettings(owner), getMonthUsage(owner)]);

  const envProvider = env.LLM_PROVIDER;
  const providerId = settings.provider ?? (envProvider === 'off' ? null : envProvider);
  const config = providerId ? configs[providerId] : null;
  const model = settings.model ?? config?.model ?? null;
  const obstacle = findObstacle(settings, config, usage);

  return {
    config,
    model,
    status: {
      ready: obstacle === null,
      reason: obstacle?.reason ?? null,
      reasonCode: obstacle?.code ?? null,
      enabled: settings.enabled,
      provider: config?.id ?? null,
      providerLabel: config?.label ?? null,
      followingEnv: settings.provider === null,
      envProvider,
      model,
      isLocal: config?.isLocal ?? false,
      needsConsent: needsCloudConsent(settings, config),
      usage,
      monthlyTokenCap: settings.monthlyTokenCap,
      providers: PROVIDER_IDS.map((id) => toProviderOption(configs[id])),
    },
  };
}

export async function getAiStatus(owner: Owner): Promise<AiStatus> {
  return (await resolveSelection(owner)).status;
}

export async function requireReadyProvider(owner: Owner): Promise<LLMProvider> {
  const { config, model, status } = await resolveSelection(owner);
  if (!status.ready || !config) {
    throw new AiError(status.reasonCode ?? 'off', status.reason ?? 'AI is off.');
  }
  return createProvider(config, model);
}

export async function recordCloudUsage(
  owner: Owner,
  provider: LLMProvider,
  usage: Usage | null,
): Promise<void> {
  if (!provider.isLocal && usage) await recordUsage(owner, provider.id, usage);
}

export async function testAiConnection(
  owner: Owner,
  providerId?: ProviderId,
): Promise<ConnectionCheck> {
  const selected = await resolveSelection(owner);
  const config = providerId ? providerConfigs(getEnv())[providerId] : selected.config;
  if (!config) return { ok: false, message: 'No AI provider is selected.', models: [] };
  if (!config.configured) {
    return { ok: false, message: config.missing ?? 'Not set up.', models: [] };
  }
  const model = config.id === selected.config?.id ? selected.model : config.model;
  return createProvider(config, model).testConnection();
}
