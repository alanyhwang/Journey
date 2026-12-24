import { WoodenButton } from '@/components/ui/wooden-button';

export function CloudConsent({
  providerLabel,
  pending,
  onAgree,
}: {
  providerLabel: string | null;
  pending: boolean;
  onAgree: () => void;
}) {
  return (
    <div className="px-frame px-frame-sm px-flat m-1 flex flex-col gap-2 bg-[#eef3fa] p-4 [--ink:#3d6e9e]">
      <p className="font-display font-bold">Send reframes to {providerLabel}?</p>
      <p className="font-hand text-[22px] leading-[22px]">
        When you ask Journey for help, the text of that reframe (what happened, how you felt, your
        thought) is sent to {providerLabel} to get a reply. When you ask for a note about a month,
        that month’s entries are sent, and Journey asks you first if they include gratitude. Nothing
        is sent otherwise.
      </p>
      <div>
        <WoodenButton size="sm" disabled={pending} onClick={onAgree}>
          I agree, use {providerLabel}
        </WoodenButton>
      </div>
    </div>
  );
}
