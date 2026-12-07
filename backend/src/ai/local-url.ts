/**
 * Does this base URL point at the user's own machine or private network (plan §5.4)?
 * Local = localhost, host.docker.internal, loopback, private-network or Tailscale addresses; any
 * other URL counts as cloud: it shows the ☁️ badge and needs consent.
 */
export function isLocalUrl(raw: string): boolean {
  let host: string;
  try {
    host = new URL(raw).hostname.toLowerCase();
  } catch {
    return false;
  }
  host = host.replace(/^\[|\]$/g, ''); // IPv6 brackets

  if (host === 'localhost' || host.endsWith('.localhost')) return true;
  if (host === 'host.docker.internal' || host === 'gateway.docker.internal') return true;
  if (host.endsWith('.local')) return true; // mDNS on the LAN
  if (host.endsWith('.ts.net')) return true; // Tailscale MagicDNS: your own devices
  if (host === '::1' || host === '0.0.0.0') return true;
  if (/^f[cd][0-9a-f]{2}:/.test(host) || host.startsWith('fe80:')) return true; // IPv6 ULA / link-local

  const v4 = /^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/.exec(host);
  if (!v4) return false;
  const [a, b] = [Number(v4[1]), Number(v4[2])];
  return (
    a === 127 ||
    a === 10 ||
    (a === 192 && b === 168) ||
    (a === 172 && b >= 16 && b <= 31) ||
    (a === 169 && b === 254) ||
    (a === 100 && b >= 64 && b <= 127) // CGNAT, e.g. Tailscale
  );
}
