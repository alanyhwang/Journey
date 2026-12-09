import { X509Certificate } from 'node:crypto';
import { existsSync, readFileSync } from 'node:fs';
import { request } from 'node:https';
import { homedir } from 'node:os';
import { join } from 'node:path';
import { Readable } from 'node:stream';
import { checkServerIdentity, createSecureContext } from 'node:tls';

const origin = 'https://local.llm.home:8444';
const fingerprint =
  'AD:98:C4:47:C3:43:04:50:44:74:EA:D2:4A:11:5E:BD:7F:E0:64:F3:AC:A4:4D:2C:2E:3B:80:8A:F2:B0:3B:42';

export function isSecureLocal(base: string): boolean {
  return base === origin + '/v1' || base === origin + '/v1/';
}

// Do not fall back to the SDK's default transport for a mistyped LAN endpoint.
export function reservedLocalAddress(base: string): boolean {
  try {
    const url = new URL(base);
    const host = url.hostname.replace(/\.$/, '');
    return host === 'local.llm.home' || (url.port === '8444' && host === '192.168.1.88');
  } catch {
    return false;
  }
}

// Only display known codes and fixed descriptions, never raw SDK errors or responses.
const problems = new Map([
  ['LOCAL_CA', 'Check the public ca.crt and its SHA-256 fingerprint.'],
  ['LOCAL_TLS', 'Use a Node runtime with ML-DSA-65 and X25519MLKEM768 support.'],
  ['LOCAL_TARGET', 'Check the HTTPS base URL and API path.'],
  ['ENOTFOUND', 'Hostname lookup failed.'],
  ['EAI_AGAIN', 'Hostname lookup temporarily failed.'],
  ['ECONNREFUSED', 'The TCP connection was refused.'],
  ['EACCES', 'Network access was denied.'],
  ['ETIMEDOUT', 'The connection timed out.'],
  ['ECONNRESET', 'The connection was reset.'],
  ['EHOSTUNREACH', 'The host is unreachable.'],
  ['ENETUNREACH', 'The network is unreachable.'],
  ['ERR_TLS_CERT_ALTNAME_INVALID', 'The certificate does not match the hostname.'],
  ['CERT_HAS_EXPIRED', 'A certificate has expired.'],
  ['UNABLE_TO_VERIFY_LEAF_SIGNATURE', 'The server certificate could not be verified.'],
  ['UNABLE_TO_GET_ISSUER_CERT_LOCALLY', 'The certificate issuer is unavailable.'],
  ['ERR_SSL_SSLV3_ALERT_HANDSHAKE_FAILURE', 'The TLS handshake failed.'],
  ['ERR_SSL_TLSV1_ALERT_PROTOCOL_VERSION', 'TLS 1.3 negotiation failed.'],
  ['ABORT_ERR', 'The request was cancelled.'],
]);

export function connectionProblem(error: unknown): string {
  for (let depth = 0; depth < 6 && error instanceof Error; depth++) {
    const code = (error as NodeJS.ErrnoException).code;
    if (code && problems.has(code)) return code + ' — ' + problems.get(code);
    error = error.cause;
  }
  return 'Connection failed.';
}

function failure(code: string) {
  return Object.assign(new Error(problems.get(code)), { code });
}

function tlsOptions() {
  let ca: X509Certificate;
  try {
    // The dev container bind-mounts the repository at /app, without the host profile.
    const profile = join(homedir(), '.local-ai', 'ca.crt');
    const file =
      process.env.LOCAL_LLM_CA_FILE ||
      (process.env.NODE_ENV === 'development' && !existsSync(profile)
        ? '/app/.local-ai/ca.crt'
        : profile);
    ca = new X509Certificate(readFileSync(file));
    if (!ca.ca || ca.fingerprint256 !== fingerprint) throw failure('LOCAL_CA');
  } catch {
    throw failure('LOCAL_CA');
  }
  const options = {
    ca: ca.toString(), // Only trust the matched certificate, even with a PEM bundle.
    minVersion: 'TLSv1.3',
    maxVersion: 'TLSv1.3',
    ecdhCurve: 'X25519MLKEM768',
    sigalgs: 'mldsa65',
    rejectUnauthorized: true,
    servername: 'local.llm.home',
    checkServerIdentity,
  } as const;
  try {
    if (ca.publicKey.asymmetricKeyType !== 'ml-dsa-65') throw failure('LOCAL_TLS');
    createSecureContext(options);
  } catch {
    throw failure('LOCAL_TLS');
  }
  return options;
}

// OpenAI SDK fetch hook for this server's two JSON/SSE operations only. No redirects.
export const secureLocalFetch: typeof fetch = async (input, init) => {
  const req = new Request(input, init);
  const url = new URL(req.url);
  const models = req.method === 'GET' && url.pathname === '/v1/models';
  const chat = req.method === 'POST' && url.pathname === '/v1/chat/completions';
  if (url.origin !== origin || url.search || url.hash || !(models || chat)) {
    throw failure('LOCAL_TARGET');
  }
  const tls = tlsOptions();
  const body = chat ? Buffer.from(await req.arrayBuffer()) : undefined;
  const headers = new Headers();
  for (const key of ['authorization', 'content-type', 'accept']) {
    const value = req.headers.get(key);
    if (value) headers.set(key, value);
  }
  if (body) headers.set('content-length', String(body.length));
  return new Promise<Response>((resolve, reject) => {
    const outgoing = request(
      url,
      {
        ...tls,
        agent: false,
        method: req.method,
        headers: Object.fromEntries(headers),
        signal: req.signal,
        // A client-only address mapping. Host, SNI and verification retain the DNS name.
        family: 4,
        lookup: (_host, _options, done) => done(null, '192.168.1.88', 4),
      },
      (res) => {
        const status = res.statusCode ?? 502;
        const type = res.headers['content-type'] || 'application/octet-stream';
        const empty = status === 204 || status === 205 || status === 304;
        if (empty) res.resume();
        // IncomingMessage emits bytes. Node and the DOM declare the same Web stream
        // with different BYOB reader overloads when the webapp type-checks this module.
        const responseBody = empty ? null : (Readable.toWeb(res) as ReadableStream<Uint8Array>);
        resolve(
          new Response(responseBody, {
            status,
            headers: { 'content-type': type },
          }),
        );
      },
    );
    outgoing.on('error', reject);
    outgoing.end(body);
  });
};
