const LOCAL_HOSTNAMES = new Set([
  'localhost',
  'host.docker.internal',
  'gateway.docker.internal',
  '::1',
  '0.0.0.0',
]);

const LOOPBACK_SUFFIX = '.localhost';
const MDNS_SUFFIX = '.local';
const TAILSCALE_SUFFIX = '.ts.net';

const IPV4 = /^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/;
const IPV6_UNIQUE_LOCAL = /^f[cd][0-9a-f]{2}:/;
const IPV6_LINK_LOCAL_PREFIX = 'fe80:';

function hostnameOf(url: string): string | null {
  try {
    const hostname = new URL(url).hostname.toLowerCase();
    const withoutIpv6Brackets = hostname.replace(/^\[|\]$/g, '');
    return withoutIpv6Brackets;
  } catch {
    return null;
  }
}

function isPrivateIpv4(host: string): boolean {
  const octets = IPV4.exec(host);
  if (!octets) return false;
  const [first, second] = [Number(octets[1]), Number(octets[2])];
  const isLoopback = first === 127;
  const isPrivateNetwork =
    first === 10 ||
    (first === 192 && second === 168) ||
    (first === 172 && second >= 16 && second <= 31);
  const isLinkLocal = first === 169 && second === 254;
  const isCarrierGradeNatUsedByTailscale = first === 100 && second >= 64 && second <= 127;
  return isLoopback || isPrivateNetwork || isLinkLocal || isCarrierGradeNatUsedByTailscale;
}

export function isLocalUrl(url: string): boolean {
  const host = hostnameOf(url);
  if (host === null) return false;
  return (
    LOCAL_HOSTNAMES.has(host) ||
    [LOOPBACK_SUFFIX, MDNS_SUFFIX, TAILSCALE_SUFFIX].some((suffix) => host.endsWith(suffix)) ||
    IPV6_UNIQUE_LOCAL.test(host) ||
    host.startsWith(IPV6_LINK_LOCAL_PREFIX) ||
    isPrivateIpv4(host)
  );
}
