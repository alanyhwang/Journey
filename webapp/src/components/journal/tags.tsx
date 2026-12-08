'use client';

import Link from 'next/link';
import { useId, useState, type KeyboardEvent } from 'react';

import { CloseIcon } from '@/components/ui/icons';

/**
 * Tags (plan §3.10): chips on entries that open a search for the tag, and a chip input for
 * the entry forms. `#hashtags` typed in the text become tags too (on the server).
 */

const MAX_TAGS = 12;

/** Same rule as the server: lowercase, no #, letters/digits/_/- only, up to 30. */
export function normaliseTag(raw: string): string | null {
  const name = raw.trim().replace(/^#+/, '').toLowerCase();
  return name && name.length <= 30 && /^[\p{L}\p{N}_-]+$/u.test(name) ? name : null;
}

export function TagChips({ tags, className = '' }: { tags: string[]; className?: string }) {
  if (tags.length === 0) return null;
  return (
    <ul aria-label="Tags" className={`flex flex-wrap gap-1 ${className}`}>
      {tags.map((tag) => (
        <li key={tag}>
          <Link
            href={`/search?tag=${encodeURIComponent(tag)}`}
            data-sound="tick"
            title={`Find everything tagged #${tag}`}
            className="block bg-[#e6f0dc] px-1.5 py-0.5 font-display text-xs font-bold text-[#3e6b33] hover:bg-[#d4e8c3]"
          >
            #{tag}
          </Link>
        </li>
      ))}
    </ul>
  );
}

/** Chips with an input: Enter, comma or space adds a tag; Backspace on empty removes one. */
export function TagInput({
  name = 'tags',
  defaultValue = [],
}: {
  name?: string;
  defaultValue?: string[];
}) {
  const [tags, setTags] = useState(defaultValue);
  const [draft, setDraft] = useState('');
  const id = useId();

  const add = (raw: string) => {
    const tag = normaliseTag(raw);
    if (tag && !tags.includes(tag) && tags.length < MAX_TAGS) setTags([...tags, tag]);
    setDraft('');
  };

  const onKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter' || e.key === ',' || e.key === ' ') {
      if (draft.trim()) {
        e.preventDefault();
        add(draft);
      } else if (e.key === 'Enter') {
        e.preventDefault(); // don't submit the form from an empty tag box
      }
    } else if (e.key === 'Backspace' && !draft && tags.length > 0) {
      setTags(tags.slice(0, -1));
    }
  };

  return (
    <div className="flex flex-col gap-1">
      <label htmlFor={id} className="text-xs font-bold tracking-[0.12em] text-ink-soft uppercase">
        Tags <span className="font-normal normal-case">(or type #tag in your entry)</span>
      </label>
      <div className="px-field flex flex-wrap items-center gap-1 px-2 py-1">
        {tags.map((tag) => (
          <span
            key={tag}
            className="flex items-center gap-1 bg-[#e6f0dc] py-0.5 pr-0.5 pl-1.5 font-display text-xs font-bold text-[#3e6b33]"
          >
            #{tag}
            <button
              type="button"
              data-sound="tick"
              aria-label={`Remove tag ${tag}`}
              onClick={() => setTags(tags.filter((t) => t !== tag))}
              className="cursor-pointer p-0.5 hover:bg-[#c9e0b5]"
            >
              <CloseIcon scale={1} />
            </button>
            <input type="hidden" name={name} value={tag} />
          </span>
        ))}
        <input
          id={id}
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={onKeyDown}
          onBlur={() => draft.trim() && add(draft)}
          placeholder={tags.length === 0 ? 'family, walks…' : ''}
          maxLength={31}
          className="min-w-24 flex-1 bg-transparent py-0.5 font-hand text-xl outline-none placeholder:text-ink-soft/60"
        />
      </div>
    </div>
  );
}
