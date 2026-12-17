// IPv4 subnet arithmetic for the terminal's ipcalc. Addresses are plain numbers,
// 0 to 2³² − 1, and >>> 0 keeps them unsigned after bitwise operations.

const OCTET = /^(25[0-5]|2[0-4]\d|1\d\d|[1-9]?\d)$/;

export function parseIpv4(text: string): number | null {
  const parts = text.trim().split('.');
  if (parts.length !== 4 || !parts.every((p) => OCTET.test(p))) return null;
  return parts.reduce((n, p) => n * 256 + Number(p), 0);
}

export const formatIpv4 = (n: number) => [24, 16, 8, 0].map((shift) => (n >>> shift) & 255).join('.');

/** The mask for a prefix length, as a number: /26 is 255.255.255.192. */
export const maskOf = (prefix: number) => (prefix === 0 ? 0 : (0xffffffff << (32 - prefix)) >>> 0);

export const networkOf = (ip: number, prefix: number) => (ip & maskOf(prefix)) >>> 0;
export const broadcastOf = (ip: number, prefix: number) => (networkOf(ip, prefix) | ~maskOf(prefix)) >>> 0;
export const blockSize = (prefix: number) => 2 ** (32 - prefix);

/** Addresses a device can have. The first is the network's own and the last is broadcast, except on a /31 link (RFC 3021) and a single /32. */
export const usableHosts = (prefix: number) => (prefix >= 31 ? 2 ** (32 - prefix) : blockSize(prefix) - 2);

/** The longest prefix, so the smallest subnet, with room for this many devices. */
export function smallestPrefixFor(devices: number): number {
  for (let prefix = 30; prefix >= 1; prefix--) if (usableHosts(prefix) >= devices) return prefix;
  return 0;
}

export interface Cidr {
  ip: number;
  prefix: number;
}

/** "192.168.1.10/24", or an address and a dotted mask: "192.168.1.10 255.255.255.0". A bare address is a /32. */
export function parseCidr(text: string): Cidr | null {
  const [address, rest, extra] = text.trim().split(/\s*\/\s*|\s+/);
  if (extra !== undefined) return null;
  const ip = parseIpv4(address ?? '');
  if (ip === null) return null;
  if (rest === undefined) return { ip, prefix: 32 };
  if (/^\d{1,2}$/.test(rest) && Number(rest) <= 32) return { ip, prefix: Number(rest) };
  const mask = parseIpv4(rest);
  if (mask === null) return null;
  const prefix = 32 - Math.log2(((~mask) >>> 0) + 1);
  return Number.isInteger(prefix) ? { ip, prefix } : null;
}

/** Which special range an address is in, if any. */
export function rangeOf(ip: number): string | null {
  const inside = (base: string, prefix: number) => networkOf(ip, prefix) === parseIpv4(base);
  if (inside('10.0.0.0', 8) || inside('172.16.0.0', 12) || inside('192.168.0.0', 16)) return 'private (RFC 1918)';
  if (inside('100.64.0.0', 10)) return 'carrier-grade NAT (RFC 6598)';
  if (inside('127.0.0.0', 8)) return 'loopback';
  if (inside('169.254.0.0', 16)) return 'link-local';
  if (inside('224.0.0.0', 4)) return 'multicast';
  if (inside('192.0.2.0', 24) || inside('198.51.100.0', 24) || inside('203.0.113.0', 24)) return 'documentation (RFC 5737)';
  return null;
}

/** Everything ipcalc prints, label first. */
export function describeCidr({ ip, prefix }: Cidr): [label: string, value: string][] {
  const network = networkOf(ip, prefix);
  const broadcast = broadcastOf(ip, prefix);
  const [first, last] = prefix >= 31 ? [network, broadcast] : [network + 1, broadcast - 1];
  const range = rangeOf(ip);
  return [
    ['Address', formatIpv4(ip)],
    ['Netmask', `${formatIpv4(maskOf(prefix))} = /${prefix}`],
    ['Wildcard', formatIpv4(~maskOf(prefix) >>> 0)],
    ['Network', `${formatIpv4(network)}/${prefix}`],
    ...(prefix < 31 ? [['Broadcast', formatIpv4(broadcast)] as [string, string]] : []),
    ['Hosts', prefix === 32 ? formatIpv4(ip) : `${formatIpv4(first)} to ${formatIpv4(last)}`],
    ['Count', `${usableHosts(prefix).toLocaleString('en')} usable of ${blockSize(prefix).toLocaleString('en')}`],
    ...(range ? [['Range', range] as [string, string]] : []),
  ];
}
