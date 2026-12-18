import { describe, expect, it } from 'vitest';
import {
  executeVerdisCommand,
  hashKeyToShard,
  utf8ByteLength,
} from './engines';
import { parseRoute } from './browser';

describe('Verdis-Go RESP engine', () => {
  it('uses FNV-1a over UTF-8 matching Verdis-Go shards', () => {
    expect(hashKeyToShard('user:1')).toBe(11);
    expect(hashKeyToShard('visits')).toBe(13);
    expect(hashKeyToShard('merchant:101')).toBe(7);
  });

  it('does not leak Object.prototype keys', () => {
    const store = new Map<string, string>();
    expect(executeVerdisCommand(store, 'GET toString').wireOut).toBe('$-1\\r\\n');
    expect(executeVerdisCommand(store, 'DEL constructor').wireOut).toBe(':0\\r\\n');
  });

  it('enforces strict Redis INCR rules and int64 overflow', () => {
    const store = new Map<string, string>([
      ['hex', '0x10'],
      ['sci', '1e3'],
      ['big', '9007199254740993'],
      ['max', '9223372036854775807'],
    ]);

    expect(executeVerdisCommand(store, 'INCR hex').wireOut).toContain('-ERR value is not an integer');
    expect(executeVerdisCommand(store, 'INCR sci').wireOut).toContain('-ERR value is not an integer');
    expect(executeVerdisCommand(store, 'INCR big').wireOut).toBe(':9007199254740994\\r\\n');
    expect(executeVerdisCommand(store, 'INCR max').wireOut).toContain('-ERR increment or decrement would overflow');
  });

  it('supports SET ... EX, multi-key DEL, and UTF-8 byte lengths', () => {
    const s0 = new Map<string, string>();
    const s1 = executeVerdisCommand(s0, 'SET a b EX 10');
    expect(s1.wireOut).toBe('+OK\\r\\n');
    const s2 = executeVerdisCommand(s1.nextStore, 'SET c d');
    const delRes = executeVerdisCommand(s2.nextStore, 'DEL a c missing');
    expect(delRes.wireOut).toBe(':2\\r\\n');

    expect(utf8ByteLength('🔥')).toBe(4);
    const setEmoji = executeVerdisCommand(s0, 'SET mood 🔥');
    expect(executeVerdisCommand(setEmoji.nextStore, 'GET mood').wireOut).toBe('$4\\r\\n🔥\\r\\n');
  });
});

describe('Route parser', () => {
  it('handles case-insensitive routes, query strings on overview, and 404s', () => {
    expect(parseRoute('')).toEqual({ page: 'overview' });
    expect(parseRoute('#/?utm=x')).toEqual({ page: 'overview' });
    expect(parseRoute('#/Projects')).toEqual({ page: 'projects', category: undefined });
    expect(parseRoute('#/projects/TICKR')).toEqual({
      page: 'projects',
      projectId: 'tickr',
      category: undefined,
    });
    expect(parseRoute('#/projects/unknown').page).toBe('not-found');
  });
});
