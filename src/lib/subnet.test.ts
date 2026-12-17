import { describe, expect, it } from 'vitest';
import {
  broadcastOf, describeCidr, formatIpv4, maskOf, networkOf, parseCidr, parseIpv4, rangeOf, smallestPrefixFor, usableHosts,
} from './subnet';

const ip = (text: string) => parseIpv4(text)!;

describe('Subnet arithmetic', () => {
  it('reads and writes addresses, all 32 bits of them', () => {
    expect(formatIpv4(ip('192.168.1.200'))).toBe('192.168.1.200');
    expect(formatIpv4(ip('255.255.255.255'))).toBe('255.255.255.255');
    expect(parseIpv4('256.0.0.1')).toBeNull();
    expect(parseIpv4('1.2.3')).toBeNull();
    expect(parseIpv4('01.2.3.4')).toBeNull();
  });

  it('turns prefixes into masks', () => {
    expect(formatIpv4(maskOf(0))).toBe('0.0.0.0');
    expect(formatIpv4(maskOf(8))).toBe('255.0.0.0');
    expect(formatIpv4(maskOf(26))).toBe('255.255.255.192');
    expect(formatIpv4(maskOf(32))).toBe('255.255.255.255');
  });

  it('finds the network and broadcast addresses', () => {
    expect(formatIpv4(networkOf(ip('172.16.45.77'), 27))).toBe('172.16.45.64');
    expect(formatIpv4(broadcastOf(ip('172.16.45.77'), 27))).toBe('172.16.45.95');
    expect(formatIpv4(networkOf(ip('10.9.200.3'), 18))).toBe('10.9.192.0');
    expect(formatIpv4(broadcastOf(ip('10.9.200.3'), 18))).toBe('10.9.255.255');
    expect(formatIpv4(broadcastOf(ip('200.1.2.3'), 1))).toBe('255.255.255.255');
  });

  it('counts the addresses devices can have, with the special cases of /31 and /32', () => {
    expect(usableHosts(24)).toBe(254);
    expect(usableHosts(26)).toBe(62);
    expect(usableHosts(30)).toBe(2);
    expect(usableHosts(31)).toBe(2);
    expect(usableHosts(32)).toBe(1);
  });

  it('picks the smallest subnet with room', () => {
    expect(smallestPrefixFor(62)).toBe(26);
    expect(smallestPrefixFor(63)).toBe(25);
    expect(smallestPrefixFor(2)).toBe(30);
  });

  it('reads prefixes, dotted masks and bare addresses, and nothing else', () => {
    expect(parseCidr('10.0.4.77/26')).toEqual({ ip: ip('10.0.4.77'), prefix: 26 });
    expect(parseCidr('192.168.1.9 255.255.255.0')).toEqual({ ip: ip('192.168.1.9'), prefix: 24 });
    expect(parseCidr('8.8.8.8')).toEqual({ ip: ip('8.8.8.8'), prefix: 32 });
    expect(parseCidr('10.0.0.0/33')).toBeNull();
    expect(parseCidr('10.0.0.0 255.0.255.0')).toBeNull();
    expect(parseCidr('hello')).toBeNull();
  });

  it('knows the special ranges', () => {
    expect(rangeOf(ip('172.31.255.1'))).toContain('private');
    expect(rangeOf(ip('172.32.0.1'))).toBeNull();
    expect(rangeOf(ip('100.100.0.1'))).toContain('NAT');
    expect(rangeOf(ip('1.1.1.1'))).toBeNull();
  });

  it('prints what ipcalc prints', () => {
    const rows = Object.fromEntries(describeCidr({ ip: ip('10.0.4.77'), prefix: 26 }));
    expect(rows).toMatchObject({
      Netmask: '255.255.255.192 = /26',
      Wildcard: '0.0.0.63',
      Network: '10.0.4.64/26',
      Broadcast: '10.0.4.127',
      Hosts: '10.0.4.65 to 10.0.4.126',
      Count: '62 usable of 64',
      Range: 'private (RFC 1918)',
    });
    expect(Object.fromEntries(describeCidr({ ip: ip('10.0.0.0'), prefix: 31 }))).not.toHaveProperty('Broadcast');
  });
});
