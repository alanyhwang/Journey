'use client';

import Link from 'next/link';
import { useId, type KeyboardEvent } from 'react';

import { CloseIcon } from '@/components/ui/icons';
import { EYEBROW } from '@/components/ui/text-styles';

import { useTagInput } from './use-tag-input';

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

export function TagInput({
  name = 'tags',
  defaultValue = [],
}: {
  name?: string;
  defaultValue?: string[];
}) {
  const { tags, draft, setDraft, addDraft, removeTag, removeLastTag } = useTagInput(defaultValue);
  const id = useId();

  const onKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    const hasDraft = draft.trim() !== '';
    const separates = e.key === 'Enter' || e.key === ',' || e.key === ' ';
    if (separates && hasDraft) {
      e.preventDefault();
      addDraft();
    } else if (e.key === 'Enter') {
      e.preventDefault();
    } else if (e.key === 'Backspace' && !draft) {
      removeLastTag();
    }
  };

  return (
    <div className="flex flex-col gap-1">
      <label htmlFor={id} className={EYEBROW}>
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
              onClick={() => removeTag(tag)}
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
          onBlur={addDraft}
          placeholder={tags.length === 0 ? 'family, walks…' : ''}
          maxLength={31}
          className="min-w-24 flex-1 bg-transparent py-0.5 font-hand text-xl outline-none placeholder:text-ink-soft/60"
        />
      </div>
    </div>
  );
}
