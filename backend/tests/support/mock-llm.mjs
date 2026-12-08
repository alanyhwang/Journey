/* global process, console */
/**
 * A tiny mock of an OpenAI-compatible LLM server (what Ollama / LM Studio expose), for
 * tests: GET /v1/models and POST /v1/chat/completions, streaming (SSE) or not.
 *
 * Canned replies:
 *   - a request asking for JSON gets suggestions (wrapped in chatter + a code fence, like a
 *     small local model would — the app must still find the JSON);
 *   - "BADJSON" anywhere in the conversation → never valid JSON (tests the fallback);
 *   - anything else gets a short reflection.
 *
 * Used by backend integration tests (import { startMockLlm }) and as the e2e web server:
 *   node backend/tests/support/mock-llm.mjs 3199
 */
import http from 'node:http';
import { fileURLToPath } from 'node:url';

export const MOCK_MODEL = 'mock-journey';

export const MOCK_REFLECTION =
  'That sounds really hard, and it makes sense you felt anxious. It might be mind reading: assuming you know what they thought. What would you tell a friend who felt this way?';

export const MOCK_REFRAMES = [
  'I can’t know what they were thinking; they may simply have been busy.',
  'One awkward moment doesn’t undo the care I put into my work.',
  'I felt anxious, and that’s okay. It doesn’t make the worst story true.',
];

export const MOCK_SUMMARY =
  'You spent this month noticing small, warm things: cocoa, good books and quiet mornings. When a hard moment came, you met it with patience.';

function replyFor(body) {
  const all = (body.messages ?? []).map((m) => m.content).join('\n');
  if (all.includes('Please write my note for the month')) return MOCK_SUMMARY;
  const wantsJson = /Reply with only a JSON object/.test(all) || body.response_format;
  if (!wantsJson) return MOCK_REFLECTION;
  if (all.includes('BADJSON'))
    return 'Here are some ideas: be kind to yourself, and take a breath.';
  const json = JSON.stringify({ traps: ['mind-reading', 'not-a-trap'], reframes: MOCK_REFRAMES });
  return `Sure! Here you go:\n\`\`\`json\n${json}\n\`\`\``;
}

function send(res, status, payload) {
  res.writeHead(status, { 'content-type': 'application/json' });
  res.end(JSON.stringify(payload));
}

/** Starts the mock on `port` (0 = any free port). Resolves with its base URL. */
export function startMockLlm(port = 0) {
  const requests = [];
  const server = http.createServer((req, res) => {
    let raw = '';
    req.on('data', (chunk) => (raw += chunk));
    req.on('end', () => {
      if (req.method === 'GET' && req.url === '/v1/models') {
        return send(res, 200, {
          object: 'list',
          data: [{ id: MOCK_MODEL, object: 'model', created: 0, owned_by: 'tests' }],
        });
      }
      if (req.method === 'POST' && req.url === '/v1/chat/completions') {
        const body = JSON.parse(raw || '{}');
        requests.push(body);
        const text = replyFor(body);
        if (body.stream) {
          res.writeHead(200, { 'content-type': 'text/event-stream', 'cache-control': 'no-cache' });
          const chunk = (delta, finish = null) =>
            `data: ${JSON.stringify({
              id: 'mock',
              object: 'chat.completion.chunk',
              created: 0,
              model: body.model,
              choices: [{ index: 0, delta, finish_reason: finish }],
            })}\n\n`;
          for (const word of text.match(/\S+\s*/g) ?? []) res.write(chunk({ content: word }));
          res.write(chunk({}, 'stop'));
          res.end('data: [DONE]\n\n');
          return;
        }
        return send(res, 200, {
          id: 'mock',
          object: 'chat.completion',
          created: 0,
          model: body.model,
          choices: [
            { index: 0, message: { role: 'assistant', content: text }, finish_reason: 'stop' },
          ],
          usage: { prompt_tokens: 12, completion_tokens: 34, total_tokens: 46 },
        });
      }
      send(res, 404, { error: { message: 'not found' } });
    });
  });
  return new Promise((resolve) => {
    server.listen(port, '127.0.0.1', () => {
      const { port: actual } = server.address();
      resolve({
        url: `http://127.0.0.1:${actual}/v1`,
        requests,
        close: () => new Promise((done) => server.close(() => done())),
      });
    });
  });
}

// CLI: `node mock-llm.mjs <port>` keeps a mock running (Playwright's web server).
if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  const port = Number(process.argv[2] ?? 3199);
  const mock = await startMockLlm(port);
  console.log(`mock LLM listening at ${mock.url}`);
}
