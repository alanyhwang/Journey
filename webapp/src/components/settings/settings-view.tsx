'use client';

import type {
  AiStatus,
  ConnectionCheck,
  CrisisResource,
  ProviderId,
} from '@journey/backend/shared';
import Link from 'next/link';
import { useId, useOptimistic, useState, useTransition } from 'react';

import {
  giveCloudConsentAction,
  testConnectionAction,
  updateAiSettingsAction,
} from '@/app/actions/ai';
import { CloudIcon, HomeIcon } from '@/components/ui/icons';
import { WoodenButton } from '@/components/ui/wooden-button';

import { DataSection } from './data-section';

const LABEL = 'text-xs font-bold tracking-[0.12em] text-ink-soft uppercase';
const numberFormat = new Intl.NumberFormat('en-US');

/**
 * The settings page (plan §3.13, §5.4): the AI helper — on/off, provider and model (from
 * what .env has configured; keys never leave .env), "Test connection", cloud consent, and
 * this month's cloud token use with an optional soft cap.
 */
export function SettingsView({
  status,
  resources,
}: {
  status: AiStatus;
  resources: CrisisResource[];
}) {
  const [pending, start] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [check, setCheck] = useState<ConnectionCheck | null>(null);
  const [model, setModel] = useState(status.model ?? '');
  const [cap, setCap] = useState(status.monthlyTokenCap?.toString() ?? '');
  const modelsId = useId();

  // The switch and provider show the new choice at once, while the save + refresh runs.
  const [enabled, setEnabled] = useOptimistic(status.enabled);
  const [chosen, setChosen] = useOptimistic<string | null>(
    status.followingEnv ? 'env' : status.provider,
  );

  const save = (patch: Parameters<typeof updateAiSettingsAction>[0], optimistic?: () => void) =>
    start(async () => {
      optimistic?.();
      setError(null);
      const result = await updateAiSettingsAction(patch);
      if (!result.ok) setError(result.error);
    });

  const envLabel =
    status.envProvider === 'off'
      ? 'off'
      : (status.providers.find((p) => p.id === status.envProvider)?.label ?? status.envProvider);
  const used = status.usage.inputTokens + status.usage.outputTokens;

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
        <section aria-labelledby="ai-heading" className="flex flex-col gap-4">
          <div>
            <h2 id="ai-heading" className="font-display text-xl font-bold text-meadow">
              AI helper for reframes
            </h2>
            <p className="font-hand text-[22px] leading-[22px] text-ink-soft">
              Journey can reflect with you and suggest kinder thoughts while you reframe. It never
              reads gratitude entries, and only sends a reframe when you ask for help.
            </p>
          </div>

          <label className="flex cursor-pointer items-center gap-3 font-hand text-2xl">
            <input
              type="checkbox"
              role="switch"
              checked={enabled}
              onChange={(e) => {
                const on = e.target.checked;
                save({ enabled: on }, () => setEnabled(on));
              }}
              className="size-5 accent-meadow"
            />
            Use the AI helper
          </label>

          <fieldset
            disabled={!enabled || pending}
            className="flex flex-col gap-2 disabled:opacity-60"
          >
            <legend className={`${LABEL} mb-1`}>Where your reframes are sent</legend>
            <ProviderChoice
              id="env"
              checked={chosen === 'env'}
              title={`As set in .env (${envLabel})`}
              note="Follows LLM_PROVIDER in your .env file."
              onSelect={() => save({ provider: null }, () => setChosen('env'))}
            />
            {status.providers.map((p) => (
              <ProviderChoice
                key={p.id}
                id={p.id}
                checked={chosen === p.id}
                title={p.label}
                local={p.isLocal}
                disabled={!p.configured}
                note={
                  p.configured
                    ? `${p.isLocal ? 'On your device or private network' : 'Sent over the internet'}${
                        p.defaultModel ? ` · default model ${p.defaultModel}` : ''
                      }`
                    : p.missing
                }
                onSelect={() => save({ provider: p.id }, () => setChosen(p.id))}
              />
            ))}
          </fieldset>

          {status.provider ? (
            <div className="flex flex-col gap-2">
              <label htmlFor="ai-model" className={LABEL}>
                Model
              </label>
              <div className="flex flex-wrap items-center gap-2">
                <input
                  id="ai-model"
                  value={model}
                  onChange={(e) => setModel(e.target.value)}
                  list={modelsId}
                  placeholder={status.isLocal ? 'Blank = the server’s first model' : 'Model name'}
                  className="px-field min-w-[280px] px-3 py-1.5 font-display text-base"
                />
                <datalist id={modelsId}>
                  {check?.models.map((m) => (
                    <option key={m} value={m} />
                  ))}
                </datalist>
                <button
                  type="button"
                  data-sound="tick"
                  disabled={pending || model === (status.model ?? '')}
                  onClick={() => save({ model: model.trim() || null })}
                  className="px-frame px-frame-sm px-btn m-1 px-3 py-1 text-sm font-bold"
                >
                  Save model
                </button>
                <WoodenButton
                  size="sm"
                  disabled={pending}
                  onClick={() =>
                    start(async () => {
                      setCheck(null);
                      setCheck(await testConnectionAction(status.provider as ProviderId));
                    })
                  }
                >
                  Test connection
                </WoodenButton>
              </div>
              {check ? (
                <p
                  role="status"
                  className={`text-sm font-bold ${check.ok ? 'text-meadow' : 'text-[#a3402c]'}`}
                >
                  {check.ok ? '✓ ' : '✗ '}
                  {check.message}
                </p>
              ) : null}
            </div>
          ) : null}

          {status.needsConsent && status.provider ? (
            <div className="px-frame px-frame-sm px-flat m-1 flex flex-col gap-2 bg-[#eef3fa] p-4 [--ink:#3d6e9e]">
              <p className="font-display font-bold">Send reframes to {status.providerLabel}?</p>
              <p className="font-hand text-[22px] leading-[22px]">
                When you ask Journey for help, the text of that reframe (what happened, how you
                felt, your thought) is sent to {status.providerLabel} to get a reply. Nothing is
                sent otherwise, and never your gratitude entries.
              </p>
              <div>
                <WoodenButton
                  size="sm"
                  disabled={pending}
                  onClick={() =>
                    start(async () => {
                      await giveCloudConsentAction(status.provider as ProviderId);
                    })
                  }
                >
                  I agree, use {status.providerLabel}
                </WoodenButton>
              </div>
            </div>
          ) : null}

          {status.reason && !status.needsConsent ? (
            <p className="text-sm font-bold text-[#a3402c]">{status.reason}</p>
          ) : null}
          {status.ready ? (
            <p className="text-sm font-bold text-meadow">
              ✓ Ready. Open a reframe and look for “Ask Journey”.
            </p>
          ) : null}
          {error ? (
            <p role="alert" className="text-sm font-bold text-[#a3402c]">
              {error}
            </p>
          ) : null}
        </section>

        <section aria-labelledby="usage-heading" className="flex flex-col gap-2">
          <h2 id="usage-heading" className="font-display text-xl font-bold text-meadow">
            Cloud usage this month
          </h2>
          <p className="font-display text-base leading-snug">
            {numberFormat.format(used)} tokens · {status.usage.requests}{' '}
            {status.usage.requests === 1 ? 'request' : 'requests'}
            <span className="text-ink-soft">
              {' '}
              ({numberFormat.format(status.usage.inputTokens)} in,{' '}
              {numberFormat.format(status.usage.outputTokens)} out). Local models aren’t counted.
            </span>
          </p>
          <div className="flex flex-wrap items-center gap-2">
            <label htmlFor="token-cap" className={LABEL}>
              Monthly cap (tokens)
            </label>
            <input
              id="token-cap"
              inputMode="numeric"
              value={cap}
              onChange={(e) => setCap(e.target.value.replace(/[^0-9]/g, ''))}
              placeholder="No cap"
              className="px-field w-[160px] px-3 py-1 font-display text-base"
            />
            <button
              type="button"
              data-sound="tick"
              disabled={pending || cap === (status.monthlyTokenCap?.toString() ?? '')}
              onClick={() => save({ monthlyTokenCap: cap ? Number(cap) : null })}
              className="px-frame px-frame-sm px-btn m-1 px-3 py-1 text-sm font-bold"
            >
              Save cap
            </button>
          </div>
        </section>

        <DataSection />

        <section aria-labelledby="support-heading" className="flex flex-col gap-2">
          <h2 id="support-heading" className="font-display text-xl font-bold text-meadow">
            If you’re struggling
          </h2>
          <p className="text-sm text-ink-soft">
            Journey is a self-reflection tool, not a substitute for professional help.
          </p>
          <ul className="flex flex-col gap-1">
            {resources.map((r) => (
              <li key={r.name} className="text-sm">
                <span className="font-bold">{r.name}</span> ·{' '}
                {r.url ? (
                  <a
                    href={r.url}
                    target="_blank"
                    rel="noreferrer"
                    className="text-meadow underline"
                  >
                    {r.contact}
                  </a>
                ) : (
                  r.contact
                )}
              </li>
            ))}
          </ul>
        </section>
      </div>
    </section>
  );
}

function ProviderChoice({
  id,
  checked,
  title,
  note,
  local,
  disabled,
  onSelect,
}: {
  id: string;
  checked: boolean;
  title: string;
  note: string | null;
  local?: boolean;
  disabled?: boolean;
  onSelect: () => void;
}) {
  return (
    <label
      className={`flex items-start gap-3 px-3 py-2 ${checked ? 'bg-[#fff1c4]' : ''} ${
        disabled ? 'cursor-not-allowed opacity-60' : 'cursor-pointer hover:bg-[#f3e6cf]'
      }`}
    >
      <input
        type="radio"
        name="ai-provider"
        value={id}
        checked={checked}
        disabled={disabled}
        onChange={onSelect}
        className="mt-1.5 accent-meadow"
      />
      <span className="flex flex-col">
        <span className="flex items-center gap-2 font-display font-bold">
          {local === undefined ? null : local ? <HomeIcon scale={1} /> : <CloudIcon scale={1} />}
          {title}
        </span>
        {note ? <span className="text-xs text-ink-soft">{note}</span> : null}
      </span>
    </label>
  );
}
