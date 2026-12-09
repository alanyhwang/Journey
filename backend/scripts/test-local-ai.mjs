/* global process, console, URL, AbortSignal, AbortController */
// Run from the Journey root on Node 24+ or in the development web container.
import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import OpenAI from 'openai';
import { connectionProblem, isSecureLocal, secureLocalFetch } from '../src/ai/secure-local.ts';

const file = fileURLToPath(new URL('../../.env', import.meta.url));
if (existsSync(file)) process.loadEnvFile(file);
const baseURL = process.env.LOCAL_LLM_BASE_URL ?? '';
const model = 'gemma4:26b-mlx';
const messages = [{ role: 'user', content: 'Say hello.' }];
let stage = 'Check LOCAL_LLM_BASE_URL and LOCAL_LLM_MODEL';
async function run() {
  console.log('Node', process.version, 'OpenSSL', process.versions.openssl);
  if (!isSecureLocal(baseURL) || process.env.LOCAL_LLM_MODEL?.trim() !== model) return false;
  stage = 'Unauthenticated models';
  const probe = await secureLocalFetch(baseURL.replace(/\/$/, '') + '/models', {
    signal: AbortSignal.timeout(12000),
  });
  console.log(stage, 'HTTP', probe.status);
  await probe.body?.cancel();
  if (probe.status !== 401) return false;

  stage = 'Check LOCAL_LLM_API_KEY presence';
  const apiKey = process.env.LOCAL_LLM_API_KEY?.trim();
  if (!apiKey) return false;
  const client = new OpenAI({
    baseURL,
    apiKey,
    fetch: secureLocalFetch,
    logLevel: 'off',
    maxRetries: 0,
    timeout: 180000,
  });
  stage = 'Authenticated models';
  const list = await client.models.list().withResponse();
  const found = list.data.data.some((item) => item.id === model);
  console.log(stage, 'HTTP', list.response.status, 'target listed', found);
  if (list.response.status !== 200 || !found) return false;
  stage = 'Chat';
  const chat = await client.chat.completions
    .create({ model, messages, stream: false })
    .withResponse();
  const text = Boolean(chat.data.choices[0]?.message.content?.trim());
  console.log(stage, 'HTTP', chat.response.status, 'received text', text);
  if (chat.response.status !== 200 || !text) return false;

  for (const cancel of [false, true]) {
    stage = cancel ? 'Cancellation' : 'Streaming';
    const controller = new AbortController();
    const signal = AbortSignal.any([controller.signal, AbortSignal.timeout(180000)]);
    const stream = await client.chat.completions
      .create({ model, messages, stream: true }, { signal })
      .withResponse();
    let chunks = 0;
    let finished = false;
    try {
      for await (const chunk of stream.data) {
        const choice = chunk.choices[0];
        if (choice?.finish_reason) finished = true;
        if (!choice?.delta.content) continue;
        chunks++;
        if (cancel && !finished) {
          controller.abort();
          break;
        }
      }
    } catch (error) {
      if (!controller.signal.aborted) throw error;
    }
    const ok =
      chunks > 0 &&
      (cancel ? controller.signal.aborted && stream.data.controller.signal.aborted : finished);
    console.log(stage, 'HTTP', stream.response.status, 'chunks', chunks, 'client check', ok);
    if (stream.response.status !== 200 || !ok) return false;
  }
  return true;
}

try {
  if (!(await run())) {
    console.error('Stopped at', stage);
    process.exitCode = 1;
  }
} catch (error) {
  const status = error instanceof OpenAI.APIError ? error.status : undefined;
  console.error(stage, Number.isInteger(status) ? 'HTTP ' + status : connectionProblem(error));
  process.exitCode = 1;
}
