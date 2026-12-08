'use client';

import {
  thinkingTrap,
  type CrisisResource,
  type ProviderId,
  type ReflectEvent,
  type ReframeView,
} from '@journey/backend/shared';
import Link from 'next/link';
import { useEffect, useRef, useState, type RefObject } from 'react';

import { giveCloudConsentAction, suggestReframesAction } from '@/app/actions/ai';
import { useAiStatus } from '@/components/providers/ai-status';
import { SparkleIcon } from '@/components/ui/icons';
import { WoodenButton } from '@/components/ui/wooden-button';

import { CrisisCard } from './crisis-card';
import { ProviderBadge } from './provider-badge';

type Phase =
  'idle' | 'reflecting' | 'reflected' | 'suggesting' | 'suggested' | 'fallback' | 'crisis';

type Step = 'reflect' | 'suggest';

/** Steps 1–3 as the writer has them so far, read straight from the form. */
function momentFrom(form: HTMLFormElement | null) {
  const data = form ? new FormData(form) : new FormData();
  const get = (key: string) => {
    const v = data.get(key);
    return typeof v === 'string' ? v : '';
  };
  const mood = get('moodBefore');
  return {
    situation: get('situation'),
    emotions: data.getAll('emotions').filter((v): v is string => typeof v === 'string'),
    automaticThought: get('automaticThought'),
    moodBefore: mood === '' ? null : Number(mood),
  };
}

/** Reads newline-delimited JSON events from the reflection stream. */
async function* readEvents(response: Response): AsyncGenerator<ReflectEvent> {
  const reader = response.body?.getReader();
  if (!reader) return;
  const decoder = new TextDecoder();
  let buffer = '';
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true });
    let newline = buffer.indexOf('\n');
    while (newline !== -1) {
      const line = buffer.slice(0, newline).trim();
      buffer = buffer.slice(newline + 1);
      if (line) yield JSON.parse(line) as ReflectEvent;
      newline = buffer.indexOf('\n');
    }
  }
}

/**
 * Steps 4–5 of reframing with AI (plan §5.2), inside the reframe form:
 *   4. "Reflect with Journey" streams a short reflection (validation, possible thinking
 *      traps, a Socratic question or two); the writer may answer.
 *   5. "Suggest kinder thoughts" offers 2–3 balanced alternatives to use, edit, or ignore.
 * Either step can be skipped; the reframe can always be written by hand. A crisis check
 * runs on the server first. The provider badge shows where the text goes, and cloud
 * providers need consent before anything is sent. What the AI helped with (traps,
 * provider, model, transcript) is saved with the reframe via hidden inputs.
 */
export function ReframeAssistant({
  formRef,
  saved,
  onUseReframe,
  onTraps,
}: {
  formRef: RefObject<HTMLFormElement | null>;
  /** The saved reframe, when reopening one (keeps its AI help). */
  saved?: ReframeView | null;
  onUseReframe: (text: string) => void;
  /** Traps Journey spotted; the panel keeps the list (it can be edited by hand). */
  onTraps: (traps: string[]) => void;
}) {
  const status = useAiStatus();
  const savedReflection = saved?.aiTranscript?.find((t) => t.role === 'assistant')?.content ?? '';
  const savedAnswer = saved?.aiTranscript?.find((t) => t.role === 'user')?.content ?? '';

  const [phase, setPhase] = useState<Phase>(savedReflection ? 'reflected' : 'idle');
  const [reflection, setReflection] = useState(savedReflection);
  const [answer, setAnswer] = useState(savedAnswer);
  const [suggestions, setSuggestions] = useState<string[]>([]);
  const [fallback, setFallback] = useState('');
  const [traps, setTraps] = useState<string[]>(saved?.thinkingTraps ?? []);
  const [used, setUsed] = useState<{ provider: ProviderId; model: string | null } | null>(
    saved?.aiProvider ? { provider: saved.aiProvider, model: saved.aiModel } : null,
  );
  const [crisis, setCrisis] = useState<{ resources: CrisisResource[]; retry: Step } | null>(null);
  const [safe, setSafe] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [consenting, setConsenting] = useState(false);
  const abort = useRef<AbortController | null>(null);

  useEffect(() => () => abort.current?.abort(), []);

  if (!status || (status.reasonCode === 'off' && !used)) return null; // AI off: hidden (plan §5.4)

  const busy = phase === 'reflecting' || phase === 'suggesting';

  /** The moment, or null (with a nudge) when "what happened" is still empty. */
  const moment = () => {
    const m = momentFrom(formRef.current);
    if (!m.situation.trim()) {
      setNotice('Write what happened first (step 1), then Journey can help.');
      return null;
    }
    setNotice(null);
    return m;
  };

  const reflect = async (acknowledgedSafety = safe) => {
    const m = moment();
    if (!m) return;
    abort.current?.abort();
    const controller = new AbortController();
    abort.current = controller;
    setPhase('reflecting');
    setReflection('');
    try {
      const response = await fetch('/api/ai/reflect', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ ...m, acknowledgedSafety }),
        signal: controller.signal,
      });
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      for await (const event of readEvents(response)) {
        if (event.type === 'start') setUsed({ provider: event.provider, model: event.model });
        else if (event.type === 'text') setReflection((r) => r + event.text);
        else if (event.type === 'crisis') {
          setCrisis({ resources: event.resources, retry: 'reflect' });
          setPhase('crisis');
        } else if (event.type === 'error') {
          setNotice(event.message);
          setPhase('idle');
        } else if (event.type === 'done') {
          if (event.refused) {
            setReflection('');
            setNotice(event.message);
            setPhase('idle');
          } else setPhase('reflected');
        }
      }
    } catch {
      if (controller.signal.aborted) return;
      setNotice('Couldn’t reach Journey’s helper just now. You can keep writing by hand.');
      setPhase('idle');
    }
  };

  const suggest = async (acknowledgedSafety = safe) => {
    const m = moment();
    if (!m) return;
    const before = phase === 'reflected' ? 'reflected' : 'idle';
    setPhase('suggesting');
    const result = await suggestReframesAction({
      ...m,
      reflection: phase === 'reflected' ? reflection : '',
      answer: phase === 'reflected' ? answer : '',
      acknowledgedSafety,
    }).catch(() => null);
    if (!result) {
      setNotice('Couldn’t reach Journey’s helper just now. You can keep writing by hand.');
      setPhase(before);
      return;
    }
    switch (result.status) {
      case 'ok':
        setSuggestions(result.reframes);
        setTraps(result.traps);
        onTraps(result.traps);
        setUsed({ provider: result.provider, model: result.model });
        setPhase('suggested');
        break;
      case 'fallback':
        setFallback(result.text);
        setUsed({ provider: result.provider, model: result.model });
        setPhase('fallback');
        break;
      case 'crisis':
        setCrisis({ resources: result.resources, retry: 'suggest' });
        setPhase('crisis');
        break;
      case 'refused':
      case 'error':
        setNotice(result.message);
        setPhase(before);
        break;
    }
  };

  const transcript = [
    ...(reflection ? [{ role: 'assistant', content: reflection }] : []),
    ...(reflection && answer.trim() ? [{ role: 'user', content: answer.trim() }] : []),
    ...(suggestions.length > 0
      ? [{ role: 'assistant', content: suggestions.map((s) => `• ${s}`).join('\n') }]
      : []),
  ];

  const badge = status.provider ? (
    <ProviderBadge
      provider={used?.provider ?? status.provider}
      model={used?.model ?? status.model}
      isLocal={
        used && used.provider !== status.provider ? used.provider === 'local' : status.isLocal
      }
    />
  ) : null;

  let body: React.ReactNode;
  if (!status.ready && status.reasonCode === 'needs_consent' && status.provider) {
    body = (
      <div className="flex flex-col gap-2">
        <p className="font-hand text-[22px] leading-[22px]">
          To help, Journey sends what you write in this reframe to {status.providerLabel}. It’s only
          sent when you ask for help, and never for gratitude entries.
        </p>
        <div className="flex flex-wrap items-center gap-2">
          <WoodenButton
            size="sm"
            disabled={consenting}
            onClick={async () => {
              setConsenting(true);
              await giveCloudConsentAction(status.provider!);
              setConsenting(false);
            }}
          >
            Allow {status.providerLabel}
          </WoodenButton>
          <Link href="/settings" className="text-sm font-bold text-meadow hover:underline">
            Choose another provider
          </Link>
        </div>
      </div>
    );
  } else if (!status.ready) {
    body = (
      <p className="text-sm text-ink-soft">
        {status.reason}{' '}
        <Link href="/settings" className="font-bold text-meadow hover:underline">
          AI settings
        </Link>
      </p>
    );
  } else if (phase === 'crisis' && crisis) {
    body = (
      <CrisisCard
        resources={crisis.resources}
        onContinue={() => {
          setSafe(true);
          setCrisis(null);
          if (crisis.retry === 'reflect') void reflect(true);
          else void suggest(true);
        }}
      />
    );
  } else {
    body = (
      <div className="flex flex-col gap-3">
        {phase === 'idle' ? (
          <p className="font-hand text-[22px] leading-[22px] text-ink-soft">
            Stuck on step 4? Journey can reflect with you, or suggest a few kinder thoughts.
          </p>
        ) : null}

        {reflection || phase === 'reflecting' ? (
          <div
            aria-live="polite"
            aria-busy={phase === 'reflecting'}
            data-testid="ai-reflection"
            className="bg-paper px-4 py-2 font-hand text-[22px] leading-[24px] whitespace-pre-wrap"
          >
            {reflection || 'Journey is thinking…'}
          </div>
        ) : null}

        {(phase === 'reflected' || (reflection && phase !== 'reflecting')) && (
          <label className="flex flex-col gap-1">
            <span className="text-xs font-bold tracking-[0.12em] text-ink-soft uppercase">
              Your thoughts on Journey’s questions (optional)
            </span>
            <textarea
              value={answer}
              onChange={(e) => setAnswer(e.target.value)}
              maxLength={2000}
              placeholder="Whatever comes to mind…"
              className="px-field [field-sizing:content] min-h-[52px] w-full resize-none px-3 py-1.5 font-hand text-2xl leading-[24px] placeholder:text-ink-soft/70"
            />
          </label>
        )}

        {phase === 'suggested' ? (
          <div className="flex flex-col gap-2">
            {traps.length > 0 ? (
              <p className="flex flex-wrap items-center gap-1.5 text-xs font-bold text-ink-soft">
                Possible thinking traps:
                {traps.map((id) => (
                  <span
                    key={id}
                    title={thinkingTrap(id)?.hint}
                    className="bg-[#efe3c8] px-2 py-0.5 text-ink"
                  >
                    {thinkingTrap(id)?.name ?? id}
                  </span>
                ))}
              </p>
            ) : null}
            <ul aria-label="Suggested reframes" className="flex flex-col gap-2">
              {suggestions.map((s) => (
                <li key={s} className="flex items-start justify-between gap-3 bg-paper px-3 py-2">
                  <span className="font-hand text-[22px] leading-[22px]">{s}</span>
                  <button
                    type="button"
                    data-sound="pop"
                    onClick={() => onUseReframe(s)}
                    aria-label={`Use this reframe: ${s}`}
                    className="px-frame px-frame-sm px-flat px-leaf m-1 shrink-0 cursor-pointer px-2 py-0.5 text-xs font-bold"
                  >
                    Use this
                  </button>
                </li>
              ))}
            </ul>
          </div>
        ) : null}

        {phase === 'fallback' ? (
          <div className="flex flex-col gap-1">
            <p className="text-xs text-ink-soft">
              Journey’s reply didn’t come back as separate suggestions, so here it is as written.
              Pick what helps and put it in your own words below.
            </p>
            <div
              data-testid="ai-fallback"
              className="bg-paper px-4 py-2 font-hand text-[22px] leading-[24px] whitespace-pre-wrap"
            >
              {fallback}
            </div>
          </div>
        ) : null}

        <div className="flex flex-wrap items-center gap-2">
          {phase === 'idle' || phase === 'reflecting' ? (
            <WoodenButton size="sm" disabled={busy} onClick={() => void reflect()}>
              {phase === 'reflecting' ? 'Reflecting…' : 'Reflect with Journey'}
            </WoodenButton>
          ) : null}
          <button
            type="button"
            data-sound="tick"
            disabled={busy}
            onClick={() => void suggest()}
            className={
              phase === 'reflected'
                ? 'px-frame px-wood m-1 h-9 px-3 font-display text-base font-bold'
                : 'px-frame px-frame-sm px-btn m-1 px-3 py-1 text-sm font-bold'
            }
          >
            {phase === 'suggesting'
              ? 'Finding kinder thoughts…'
              : phase === 'suggested' || phase === 'fallback'
                ? 'Suggest again'
                : phase === 'reflected'
                  ? 'Suggest kinder thoughts'
                  : 'Just suggest kinder thoughts'}
          </button>
        </div>
      </div>
    );
  }

  return (
    <section
      aria-label="Ask Journey"
      className="px-frame px-frame-sm px-flat m-1 flex flex-col gap-3 bg-[#eef6e8] p-4 [--ink:#3f7d3a]"
    >
      <header className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="flex items-center gap-2 font-display text-base font-bold text-meadow">
          <SparkleIcon />
          Ask Journey <span className="font-normal text-ink-soft">(optional)</span>
        </h3>
        {badge}
      </header>
      {notice ? (
        <p role="status" className="text-sm font-bold text-[#a3402c]">
          {notice}
        </p>
      ) : null}
      {body}

      {/* Saved with the reframe (plan §7.1): which AI and the conversation (traps: the panel). */}
      <input type="hidden" name="aiProvider" value={used?.provider ?? ''} />
      <input type="hidden" name="aiModel" value={used?.model ?? ''} />
      <input
        type="hidden"
        name="aiTranscript"
        value={transcript.length > 0 ? JSON.stringify(transcript) : ''}
      />
    </section>
  );
}
