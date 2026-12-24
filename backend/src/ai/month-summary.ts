import { todayIn } from '../dates';
import { getEnv } from '../env';
import { assertRecapMonth, monthEntries, saveRecapSummary } from '../journal/recap';
import type { Owner } from '../users/owner';
import { providerConfigs } from './config';
import { toAiFailure } from './failure';
import { SUMMARY_SYSTEM_PROMPT, summaryMessages } from './prompts';
import type { ProviderId } from './provider-id';
import { recordCloudUsage, requireReadyProvider } from './status';
import type { AiErrorCode } from './types';

const MAX_SUMMARY_LENGTH = 2000;

export interface GratitudeConsentRequest {
  provider: ProviderId;
  providerLabel: string;
  gratitudeCount: number;
}

export type SummaryResult =
  | { status: 'ok'; text: string; provider: ProviderId; model: string }
  | { status: 'empty' }
  | ({ status: 'needs_gratitude_consent' } & GratitudeConsentRequest)
  | { status: 'refused'; message: string }
  | { status: 'error'; code: AiErrorCode | 'invalid'; message: string };

export async function summarizeMonth(
  owner: Owner,
  month: string,
  monthTitle: string,
  gratitudeConsentProvider: ProviderId | null = null,
): Promise<SummaryResult> {
  try {
    assertRecapMonth(month, todayIn(owner.timezone));
  } catch (error) {
    return { status: 'error', code: 'invalid', message: (error as Error).message };
  }

  try {
    const written = await monthEntries(owner, month);
    if (written.length === 0) return { status: 'empty' };

    const provider = await requireReadyProvider(owner);
    const gratitudeCount = written.filter((entry) => entry.type === 'gratitude').length;
    const sendsGratitudeToCloud = !provider.isLocal && gratitudeCount > 0;
    if (sendsGratitudeToCloud && gratitudeConsentProvider !== provider.id) {
      return {
        status: 'needs_gratitude_consent',
        provider: provider.id,
        providerLabel: providerConfigs(getEnv())[provider.id].label,
        gratitudeCount,
      };
    }

    const model = await provider.model();
    const reply = await provider.streamChat(
      { system: SUMMARY_SYSTEM_PROMPT, messages: summaryMessages(monthTitle, written) },
      () => {},
    );
    await recordCloudUsage(owner, provider, reply.usage);
    if (reply.refused) {
      return { status: 'refused', message: 'Journey couldn’t write a note for this month.' };
    }

    const text = reply.text.trim().slice(0, MAX_SUMMARY_LENGTH);
    if (!text) {
      return { status: 'error', code: 'failed', message: 'The AI sent back an empty note.' };
    }
    await saveRecapSummary(owner, month, {
      text,
      provider: provider.id,
      model,
      entryCount: written.length,
    });
    return { status: 'ok', text, provider: provider.id, model };
  } catch (error) {
    return { status: 'error', ...toAiFailure(error, 'AI month summary') };
  }
}
