'use client';

import type { AiStatus, CrisisResource } from '@journey/backend/shared';
import Link from 'next/link';

import { ResourceList } from '@/components/ui/resource-list';

import { AiSection } from './ai-section';
import { DataSection } from './data-section';
import { UsageSection } from './usage-section';
import { useAiSettings } from './use-ai-settings';

export function SettingsView({
  status,
  resources,
}: {
  status: AiStatus;
  resources: CrisisResource[];
}) {
  const settings = useAiSettings(status);

  return (
    <section
      aria-label="Settings"
      className="px-frame px-paper m-1 flex h-[min(620px,calc(100dvh-230px))] w-full flex-col"
    >
      <header className="flex items-center justify-between border-b-2 border-dashed border-[#e3d6bc] px-6 pt-4 pb-3">
        <h1 className="font-display text-2xl font-bold">Settings</h1>
        <Link
          href="/"
          data-sound="tick"
          className="px-frame px-frame-sm px-btn m-1 px-3 py-1 text-sm font-bold"
        >
          ← Back to the journal
        </Link>
      </header>

      <div className="wood-scroll flex min-h-0 flex-1 flex-col gap-6 px-6 pt-4 pb-6">
        <AiSection status={status} settings={settings} />

        <UsageSection
          usage={status.usage}
          monthlyTokenCap={status.monthlyTokenCap}
          pending={settings.pending}
          onSaveCap={settings.saveMonthlyCap}
        />

        <DataSection />

        <section aria-labelledby="support-heading" className="flex flex-col gap-2">
          <h2 id="support-heading" className="font-display text-xl font-bold text-meadow">
            If you’re struggling
          </h2>
          <p className="text-sm text-ink-soft">
            Journey is a self-reflection tool, not a substitute for professional help.
          </p>
          <ResourceList resources={resources} className="flex flex-col gap-1" />
        </section>
      </div>
    </section>
  );
}
