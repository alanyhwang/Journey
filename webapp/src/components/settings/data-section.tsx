'use client';

import type { ImportSummary } from '@journey/backend/shared';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useId, useRef, useState, useTransition } from 'react';

/**
 * Your data (plan §3.13): download the whole journal as JSON (a backup you can import again
 * here or on another machine), import one, or open the printable journal to save as a PDF.
 */
export function DataSection() {
  const router = useRouter();
  const fileRef = useRef<HTMLInputElement>(null);
  const [pending, startTransition] = useTransition();
  const [result, setResult] = useState<
    { ok: true; summary: ImportSummary } | { ok: false; error: string } | null
  >(null);
  const inputId = useId();

  const importFile = (file: File) => {
    setResult(null);
    startTransition(async () => {
      try {
        const response = await fetch('/api/import', {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: await file.text(),
        });
        const data = (await response.json()) as
          { ok: true; summary: ImportSummary } | { ok: false; error: string };
        setResult(data);
        if (data.ok) router.refresh();
      } catch {
        setResult({ ok: false, error: 'Couldn’t read or send that file.' });
      } finally {
        if (fileRef.current) fileRef.current.value = '';
      }
    });
  };

  const btn = 'px-frame px-frame-sm px-btn m-1 inline-block px-3 py-1 text-sm font-bold';

  return (
    <section aria-labelledby="data-heading" className="flex flex-col gap-3">
      <h2 id="data-heading" className="font-display text-xl font-bold text-meadow">
        Your data
      </h2>

      <div className="flex flex-col gap-1">
        <div className="flex flex-wrap items-center gap-2">
          <a href="/api/export" download data-sound="tick" className={btn}>
            Download a backup (JSON)
          </a>
          <Link href="/print" data-sound="tick" className={btn}>
            Printable journal (PDF)
          </Link>
        </div>
        <p className="text-sm text-ink-soft">
          The backup holds every entry, tag, reframe, decoration and sticker. API keys are never in
          it. The printable journal opens a page you can print or save as a PDF.
        </p>
      </div>

      <div className="flex flex-col gap-1">
        <label htmlFor={inputId} className="text-sm font-bold">
          Import a backup
        </label>
        <input
          ref={fileRef}
          id={inputId}
          type="file"
          accept="application/json,.json"
          disabled={pending}
          onChange={(e) => {
            const file = e.target.files?.[0];
            if (file) importFile(file);
          }}
          className="text-sm file:mr-3 file:cursor-pointer file:border-0 file:bg-[#f3e6cf] file:px-3 file:py-1 file:font-bold"
        />
        <p className="text-sm text-ink-soft">
          It’s added to your journal: entries you already have are kept as they are, so importing
          the same file twice is harmless. Settings aren’t changed.
        </p>
        {pending ? <p className="text-sm font-bold">Importing…</p> : null}
        {result?.ok ? (
          <p role="status" className="text-sm font-bold text-meadow">
            Imported {result.summary.entriesAdded}{' '}
            {result.summary.entriesAdded === 1 ? 'entry' : 'entries'} on {result.summary.days}{' '}
            {result.summary.days === 1 ? 'day' : 'days'}
            {result.summary.decorations > 0 ? ` and ${result.summary.decorations} decorations` : ''}
            .
            {result.summary.entriesSkipped > 0
              ? ` ${result.summary.entriesSkipped} you already had were left as they are.`
              : ''}
            {result.summary.futureSkipped > 0
              ? ` ${result.summary.futureSkipped} dated after today were skipped.`
              : ''}
          </p>
        ) : result ? (
          <p role="alert" className="text-sm font-bold text-[#a3402c]">
            {result.error}
          </p>
        ) : null}
      </div>
    </section>
  );
}
