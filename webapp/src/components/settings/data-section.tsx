'use client';

import Link from 'next/link';
import { useId, useRef } from 'react';

import { describeImport } from '@/lib/import-summary';

import { useBackupImport } from './use-backup-import';

const BUTTON = 'px-frame px-frame-sm px-btn m-1 inline-block px-3 py-1 text-sm font-bold';

export function DataSection() {
  const { pending, result, importFile } = useBackupImport();
  const fileRef = useRef<HTMLInputElement>(null);
  const inputId = useId();

  const clearChosenFile = () => {
    if (fileRef.current) fileRef.current.value = '';
  };

  return (
    <section aria-labelledby="data-heading" className="flex flex-col gap-3">
      <h2 id="data-heading" className="font-display text-xl font-bold text-meadow">
        Your data
      </h2>

      <div className="flex flex-col gap-1">
        <div className="flex flex-wrap items-center gap-2">
          <a href="/api/export" download data-sound="tick" className={BUTTON}>
            Download a backup (JSON)
          </a>
          <Link href="/print" data-sound="tick" className={BUTTON}>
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
            if (file) importFile(file, clearChosenFile);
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
            {describeImport(result.summary)}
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
