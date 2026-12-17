import { describe, expect, it } from 'vitest';
import {
  describePlace, edgeCode, edgeMillis, fibreRoundTripMs, findEdge, greatCircleKm, greatCirclePoints, isIpAddress, median, parseGeoJs, parseIpWho,
} from './network';

describe('IP lookups', () => {
  it('reads a GeoJS reply, numbers given as text included', () => {
    const info = parseGeoJs({
      ip: '203.0.113.9', city: 'Mumbai', region: 'Maharashtra', country: 'India', country_code: 'IN',
      latitude: '19.07', longitude: '72.88', asn: 24560, organization_name: 'Bharti Airtel', timezone: 'Asia/Kolkata',
    });
    expect(info).toMatchObject({ ip: '203.0.113.9', lat: 19.07, lon: 72.88, asn: 24560, org: 'Bharti Airtel', timezone: 'Asia/Kolkata' });
    expect(info?.source.label).toBe('GeoJS');
  });

  it('falls back to GeoJS’s other organisation field, without the AS number in front', () => {
    expect(parseGeoJs({ ip: '1.1.1.1', organization: 'AS13335 Cloudflare, Inc.' })?.org).toBe('Cloudflare, Inc.');
  });

  it('reads an ipwho.is reply, and refuses a failed one', () => {
    const info = parseIpWho({ ip: '1.1.1.1', success: true, city: 'Sydney', connection: { asn: 13335, isp: 'Cloudflare' }, timezone: { id: 'Australia/Sydney' } });
    expect(info).toMatchObject({ asn: 13335, org: 'Cloudflare', timezone: 'Australia/Sydney', city: 'Sydney' });
    expect(parseIpWho({ ip: '10.0.0.1', success: false, message: 'Reserved range' })).toBeNull();
    expect(parseIpWho(null)).toBeNull();
  });

  it('says where an address is without repeating itself', () => {
    expect(describePlace({ city: 'Singapore', region: 'Singapore', country: 'Singapore' })).toBe('Singapore');
    expect(describePlace({ city: 'Pune', country: 'India' })).toBe('Pune, India');
  });

  it('only accepts real IP addresses', () => {
    for (const ok of ['1.1.1.1', '255.255.255.255', '2001:db8::1', '::1', '::', 'fe80::1:2:3:4', '::ffff:192.0.2.1', '2001:0db8:0000:0000:0000:ff00:0042:8329']) {
      expect(isIpAddress(ok), ok).toBe(true);
    }
    for (const bad of ['', '256.1.1.1', '1.1.1', '01.1.1.1', 'example.com', '2001:db8::1::2', '1:2:3:4:5:6:7:8:9', '12345::', '::ffff:999.0.0.1', '../etc', '1.1.1.1/24']) {
      expect(isIpAddress(bad), bad).toBe(false);
    }
  });
});

describe('Edge servers', () => {
  it('finds the edge nearest the visitor in X-Served-By', () => {
    expect(edgeCode('cache-del-vibw2260027-DEL')).toBe('DEL');
    expect(edgeCode('cache-iad-kiad7000045-IAD, cache-bom4734-BOM')).toBe('BOM');
    expect(edgeCode(null)).toBeNull();
    expect(edgeCode('nginx')).toBeNull();
  });

  it('reads how long the edge spent on a reply', () => {
    expect(edgeMillis('S1797527584.545155,VS0,VE253')).toBe(253);
    expect(edgeMillis('S1797527737.769661,VS0,VE1')).toBe(1);
    expect(edgeMillis(null)).toBe(0);
  });

  it('knows where the big edges are', () => {
    expect(findEdge('DEL')).toMatchObject({ name: 'Delhi' });
    expect(findEdge('LHR')?.lat).toBeCloseTo(51.5, 0);
    expect(findEdge('NOPE')).toBeNull();
  });
});

describe('Distances', () => {
  const delhi = { lat: 28.57, lon: 77.1 };
  const london = { lat: 51.47, lon: -0.45 };

  it('measures over the globe', () => {
    expect(greatCircleKm(delhi, london)).toBeGreaterThan(6650);
    expect(greatCircleKm(delhi, london)).toBeLessThan(6800);
    expect(greatCircleKm(delhi, delhi)).toBe(0);
  });

  it('gives light in fibre 200 km a millisecond, each way', () => {
    expect(fibreRoundTripMs(1000)).toBe(10);
  });

  it('draws the shortest path, ends included, bending north between India and Britain', () => {
    const points = greatCirclePoints(delhi, london, 10);
    expect(points).toHaveLength(11);
    expect(points[0][0]).toBeCloseTo(77.1);
    expect(points[10][1]).toBeCloseTo(51.47);
    expect(Math.max(...points.map(([, lat]) => lat))).toBeGreaterThan(51.47);
    expect(greatCirclePoints(delhi, delhi)).toHaveLength(2);
  });

  it('takes the middle value', () => {
    expect(median([9, 1, 5])).toBe(5);
    expect(median([4, 1, 3, 2])).toBe(2.5);
  });
});
