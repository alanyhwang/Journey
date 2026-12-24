import type { AiStatus } from '@journey/backend/shared';

import { CloudConsent } from './cloud-consent';
import { ModelPicker } from './model-picker';
import { ProviderPicker } from './provider-picker';
import type { useAiSettings } from './use-ai-settings';

export function AiSection({
  status,
  settings,
}: {
  status: AiStatus;
  settings: ReturnType<typeof useAiSettings>;
}) {
  const { provider } = status;

  return (
    <section aria-labelledby="ai-heading" className="flex flex-col gap-4">
      <div>
        <h2 id="ai-heading" className="font-display text-xl font-bold text-meadow">
          AI helper for reframes
        </h2>
        <p className="font-hand text-[22px] leading-[22px] text-ink-soft">
          Journey can reflect with you and suggest kinder thoughts while you reframe, and write a
          note about your month. It only reads your writing when you ask. A month note reads that
          month’s entries, including gratitude, and asks you before sending gratitude to a cloud
          provider.
        </p>
      </div>

      <label className="flex cursor-pointer items-center gap-3 font-hand text-2xl">
        <input
          type="checkbox"
          role="switch"
          checked={settings.enabled}
          onChange={(e) => settings.switchHelper(e.target.checked)}
          className="size-5 accent-meadow"
        />
        Use the AI helper
      </label>

      <ProviderPicker
        status={status}
        selection={settings.selection}
        disabled={!settings.enabled || settings.pending}
        onSelect={settings.selectProvider}
      />

      {provider ? (
        <ModelPicker
          model={settings.model}
          modelChanged={settings.modelChanged}
          isLocal={status.isLocal}
          connection={settings.connection}
          pending={settings.pending}
          onModelChange={settings.setModel}
          onSave={settings.saveModel}
          onTestConnection={() => settings.testConnection(provider)}
        />
      ) : null}

      {status.needsConsent && provider ? (
        <CloudConsent
          providerLabel={status.providerLabel}
          pending={settings.pending}
          onAgree={() => settings.giveConsent(provider)}
        />
      ) : null}

      {status.reason && !status.needsConsent ? (
        <p className="text-sm font-bold text-[#a3402c]">{status.reason}</p>
      ) : null}
      {status.ready ? (
        <p className="text-sm font-bold text-meadow">
          ✓ Ready. Open a reframe and look for “Ask Journey”.
        </p>
      ) : null}
      {settings.error ? (
        <p role="alert" className="text-sm font-bold text-[#a3402c]">
          {settings.error}
        </p>
      ) : null}
    </section>
  );
}
