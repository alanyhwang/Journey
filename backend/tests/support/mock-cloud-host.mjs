import dns from 'node:dns';

export const MOCK_CLOUD_HOST = 'mock-cloud.test';
const LOOPBACK = '127.0.0.1';

const lookup = dns.lookup;
dns.lookup = (hostname, ...rest) =>
  lookup(hostname === MOCK_CLOUD_HOST ? LOOPBACK : hostname, ...rest);
