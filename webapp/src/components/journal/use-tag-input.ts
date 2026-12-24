import { useState } from 'react';

import { MAX_TAGS, normaliseTag } from '@/lib/tags';

export function useTagInput(defaultTags: string[]) {
  const [tags, setTags] = useState(defaultTags);
  const [draft, setDraft] = useState('');

  const addDraft = () => {
    if (!draft.trim()) return;
    const tag = normaliseTag(draft);
    if (tag && !tags.includes(tag) && tags.length < MAX_TAGS) setTags([...tags, tag]);
    setDraft('');
  };

  return {
    tags,
    draft,
    setDraft,
    addDraft,
    removeTag: (tag: string) => setTags(tags.filter((t) => t !== tag)),
    removeLastTag: () => setTags(tags.slice(0, -1)),
  };
}
