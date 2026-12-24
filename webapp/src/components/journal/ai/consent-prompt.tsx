import type { ProviderId } from '@journey/backend/shared';
import Link from 'next/link';
import { useState } from 'react';

import { giveCloudConsentAction } from '@/app/actions/ai';
import { WoodenButton } from '@/components/ui/wooden-button';

export function ConsentPrompt({
  provider,
  providerLabel,
}: {
  provider: ProviderId;
  providerLabel: string | null;
}) {
  const [consenting, setConsenting] = useState(false);

  const allow = async () => {
    setConsenting(true);
    await giveCloudConsentAction(provider);
    setConsenting(false);
  };

  return (
    <div className="flex flex-col gap-2">
      <p className="font-hand text-[22px] leading-[22px]">
        To help, Journey sends what you write in this reframe to {providerLabel}. It’s only sent
        when you ask for help. If you ask for a note about a month, that month’s entries are sent,
        and Journey asks you first if they include gratitude.
      </p>
      <div className="flex flex-wrap items-center gap-2">
        <WoodenButton size="sm" disabled={consenting} onClick={allow}>
          Allow {providerLabel}
        </WoodenButton>
        <Link href="/settings" className="text-sm font-bold text-meadow hover:underline">
          Choose another provider
        </Link>
      </div>
    </div>
  );
}
