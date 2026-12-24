import { describe, expect, it } from 'vitest';

import { readJsonLines } from '@/lib/api/json-lines';

async function collect(chunks: Uint8Array[]) {
  const body = new ReadableStream<Uint8Array>({
    start(controller) {
      for (const chunk of chunks) controller.enqueue(chunk);
      controller.close();
    },
  });
  const values: unknown[] = [];
  for await (const value of readJsonLines(body)) values.push(value);
  return values;
}

describe('readJsonLines', () => {
  it('joins lines and characters split across chunks, and skips blank lines', async () => {
    const bytes = new TextEncoder().encode('{"text":"café"}\n\n{"text":"two"}\n');
    const insideTheAccent = bytes.indexOf(0xc3) + 1;
    expect(await collect([bytes.slice(0, insideTheAccent), bytes.slice(insideTheAccent)])).toEqual([
      { text: 'café' },
      { text: 'two' },
    ]);
  });
});
