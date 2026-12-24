import type { AiProviderOption, AiStatus } from '@journey/backend/shared';

import { EYEBROW } from '@/components/ui/text-styles';

import { ProviderChoice } from './provider-choice';
import type { ProviderSelection } from './use-ai-settings';

function envProviderLabel({ envProvider, providers }: AiStatus): string {
  if (envProvider === 'off') return 'off';
  return providers.find((p) => p.id === envProvider)?.label ?? envProvider;
}

function noteFor(provider: AiProviderOption): string | null {
  if (!provider.configured) return provider.missing;
  const place = provider.isLocal ? 'On your device or private network' : 'Sent over the internet';
  return provider.defaultModel ? `${place} · default model ${provider.defaultModel}` : place;
}

export function ProviderPicker({
  status,
  selection,
  disabled,
  onSelect,
}: {
  status: AiStatus;
  selection: ProviderSelection | null;
  disabled: boolean;
  onSelect: (selection: ProviderSelection) => void;
}) {
  return (
    <fieldset disabled={disabled} className="flex flex-col gap-2 disabled:opacity-60">
      <legend className={`${EYEBROW} mb-1`}>Where your reframes are sent</legend>
      <ProviderChoice
        id="env"
        checked={selection === 'env'}
        title={`As set in .env (${envProviderLabel(status)})`}
        note="Follows LLM_PROVIDER in your .env file."
        onSelect={() => onSelect('env')}
      />
      {status.providers.map((p) => (
        <ProviderChoice
          key={p.id}
          id={p.id}
          checked={selection === p.id}
          title={p.label}
          local={p.isLocal}
          disabled={!p.configured}
          note={noteFor(p)}
          onSelect={() => onSelect(p.id)}
        />
      ))}
    </fieldset>
  );
}
