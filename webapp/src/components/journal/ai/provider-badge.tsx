import type { ProviderId } from '@journey/backend/shared';

import { CloudIcon, HomeIcon } from '@/components/ui/icons';

const NAMES: Record<ProviderId, string> = {
  local: 'Local',
  anthropic: 'Anthropic',
  openai: 'OpenAI',
};

/**
 * Where entry text goes (plan §5.4 "Visibility"), always shown in the reframe panel:
 * 🏠 Local (model) — stays on this machine — or ☁️ Sending to Anthropic / OpenAI.
 */
export function ProviderBadge({
  provider,
  model,
  isLocal,
}: {
  provider: ProviderId;
  model: string | null;
  isLocal: boolean;
}) {
  const label = isLocal
    ? `Local${model ? ` (${model})` : ''} · stays on this machine`
    : `Sending to ${NAMES[provider]}${model ? ` (${model})` : ''}`;
  return (
    <span
      data-testid="ai-provider-badge"
      title={
        isLocal
          ? 'Your writing goes to the AI server on your own machine or network.'
          : `What you write in this reframe is sent to ${NAMES[provider]} to get its help.`
      }
      className={`inline-flex max-w-full items-center gap-1.5 px-2 py-0.5 text-xs font-bold ${
        isLocal ? 'bg-leaf-shadow text-[#2e5e2a]' : 'bg-[#dbe8f4] text-[#2f4a66]'
      }`}
    >
      {isLocal ? <HomeIcon scale={1} /> : <CloudIcon scale={1} />}
      <span className="truncate">{label}</span>
    </span>
  );
}
