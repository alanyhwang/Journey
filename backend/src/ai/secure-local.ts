import { X509Certificate } from 'node:crypto';
import { existsSync, readFileSync } from 'node:fs';
import type { IncomingMessage } from 'node:http';
import { request } from 'node:https';
import type { LookupFunction } from 'node:net';
import { homedir } from 'node:os';
import { join } from 'node:path';
import { Readable } from 'node:stream';
import { checkServerIdentity, createSecureContext } from 'node:tls';

const SECURE_HOSTNAME = 'local.llm.home';
const SECURE_PORT = '8444';
const SECURE_ORIGIN = `https://${SECURE_HOSTNAME}:${SECURE_PORT}`;
const GATEWAY_LAN_ADDRESS = '192.168.1.88';
const PINNED_CA_FINGERPRINT =
  'AD:98:C4:47:C3:43:04:50:44:74:EA:D2:4A:11:5E:BD:7F:E0:64:F3:AC:A4:4D:2C:2E:3B:80:8A:F2:B0:3B:42';

export function isSecureLocal(base: string): boolean {
  return base === `${SECURE_ORIGIN}/v1` || base === `${SECURE_ORIGIN}/v1/`;
}

export function isReservedForSecureLocal(base: string): boolean {
  try {
    const url = new URL(base);
    const hostWithoutTrailingDot = url.hostname.replace(/\.$/, '');
    return (
      hostWithoutTrailingDot === SECURE_HOSTNAME ||
      (url.port === SECURE_PORT && hostWithoutTrailingDot === GATEWAY_LAN_ADDRESS)
    );
  } catch {
    return false;
  }
}

const SAFE_PROBLEM_DESCRIPTIONS = new Map([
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

const MAX_CAUSE_DEPTH = 6;

export function connectionProblem(error: unknown): string {
  let current = error;
  for (let depth = 0; depth < MAX_CAUSE_DEPTH && current instanceof Error; depth++) {
    const code = (current as NodeJS.ErrnoException).code;
    const description = code && SAFE_PROBLEM_DESCRIPTIONS.get(code);
    if (description) return `${code} — ${description}`;
    current = current.cause;
  }
  return 'Connection failed.';
}

function failure(code: string) {
  return Object.assign(new Error(SAFE_PROBLEM_DESCRIPTIONS.get(code)), { code });
}

const DEV_CONTAINER_CA_FILE = '/app/.local-ai/ca.crt';

function caFilePath(): string {
  if (process.env.LOCAL_LLM_CA_FILE) return process.env.LOCAL_LLM_CA_FILE;
  const profileCaFile = join(homedir(), '.local-ai', 'ca.crt');
  const isDevContainerWithoutProfile =
    process.env.NODE_ENV === 'development' && !existsSync(profileCaFile);
  return isDevContainerWithoutProfile ? DEV_CONTAINER_CA_FILE : profileCaFile;
}

function loadPinnedCa(): X509Certificate {
  try {
    const certificate = new X509Certificate(readFileSync(caFilePath()));
    if (certificate.ca && certificate.fingerprint256 === PINNED_CA_FINGERPRINT) return certificate;
  } catch {
    throw failure('LOCAL_CA');
  }
  throw failure('LOCAL_CA');
}

function pinnedTlsOptions() {
  const pinnedCa = loadPinnedCa();
  const options = {
    ca: pinnedCa.toString(),
    minVersion: 'TLSv1.3',
    maxVersion: 'TLSv1.3',
    ecdhCurve: 'X25519MLKEM768',
    sigalgs: 'mldsa65',
    rejectUnauthorized: true,
    servername: SECURE_HOSTNAME,
    checkServerIdentity,
  } as const;
  try {
    if (pinnedCa.publicKey.asymmetricKeyType !== 'ml-dsa-65') throw failure('LOCAL_TLS');
    createSecureContext(options);
  } catch {
    throw failure('LOCAL_TLS');
  }
  return options;
}

const FORWARDED_HEADERS = ['authorization', 'content-type', 'accept'];
const BODILESS_STATUSES = new Set([204, 205, 304]);

const resolveToGateway: LookupFunction = (_hostname, _options, done) =>
  done(null, GATEWAY_LAN_ADDRESS, 4);

function assertAllowedTarget(url: URL, method: string): void {
  const listsModels = method === 'GET' && url.pathname === '/v1/models';
  const createsChat = method === 'POST' && url.pathname === '/v1/chat/completions';
  if (url.origin !== SECURE_ORIGIN || url.search || url.hash || !(listsModels || createsChat)) {
    throw failure('LOCAL_TARGET');
  }
}

function forwardedHeaders(incoming: Headers, body: Buffer | undefined): Record<string, string> {
  const headers = new Headers();
  for (const name of FORWARDED_HEADERS) {
    const value = incoming.get(name);
    if (value) headers.set(name, value);
  }
  if (body) headers.set('content-length', String(body.length));
  return Object.fromEntries(headers);
}

function toFetchResponse(message: IncomingMessage): Response {
  const status = message.statusCode ?? 502;
  const headers = {
    'content-type': message.headers['content-type'] || 'application/octet-stream',
  };
  if (BODILESS_STATUSES.has(status)) {
    message.resume();
    return new Response(null, { status, headers });
  }
  return new Response(Readable.toWeb(message) as ReadableStream<Uint8Array>, { status, headers });
}

export const secureLocalFetch: typeof fetch = async (input, init) => {
  const incoming = new Request(input, init);
  const url = new URL(incoming.url);
  assertAllowedTarget(url, incoming.method);
  const tlsOptions = pinnedTlsOptions();
  const body = incoming.method === 'POST' ? Buffer.from(await incoming.arrayBuffer()) : undefined;

  return new Promise<Response>((resolve, reject) => {
    const outgoing = request(
      url,
      {
        ...tlsOptions,
        agent: false,
        method: incoming.method,
        headers: forwardedHeaders(incoming.headers, body),
        signal: incoming.signal,
        family: 4,
        lookup: resolveToGateway,
      },
      (message) => resolve(toFetchResponse(message)),
    );
    outgoing.on('error', reject);
    outgoing.end(body);
  });
};
