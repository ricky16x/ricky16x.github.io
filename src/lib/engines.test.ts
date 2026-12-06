import { describe, expect, it } from 'vitest';
import {
  computeDeferraPlan,
  executeVerdisCommand,
  formatInrFromPaise,
  hashKeyToShard,
  matchLimitOrder,
  utf8ByteLength,
} from './engines';
import { parseHashRoute } from './browser';

describe('TICKR matching engine', () => {
  it('sweeps multiple ask levels without crossing the book', () => {
    const bids = [{ priceCents: 18420, qty: 15 }];
    const asks = [
      { priceCents: 18450, qty: 10 },
      { priceCents: 18480, qty: 10 },
      { priceCents: 18500, qty: 10 },
      { priceCents: 18520, qty: 10 },
      { priceCents: 18550, qty: 10 },
    ];

    const res = matchLimitOrder(bids, asks, 'BUY', 18490, 25);
    expect(res.filledQty).toBe(20);
    expect(res.restingQty).toBe(5);
    expect(res.bids[0]).toEqual({ priceCents: 18490, qty: 5 });
    expect(res.asks[0]).toEqual({ priceCents: 18500, qty: 10 });
    expect(res.bids[0].priceCents).toBeLessThan(res.asks[0].priceCents);
    expect(res.asks.length).toBe(3);
  });
});

describe('Deferra integer-paise ledger', () => {
  it('guarantees zero drift via installment array sum & handles rounding/negatives', () => {
    const plan = computeDeferraPlan(5000, 3, 740);
    expect(plan.approved).toBe(true);
    expect(plan.amountPaise).toBe(500000);
    expect(plan.schedulePaise).toEqual([166666, 166666, 166668]);
    expect(plan.schedulePaise.reduce((a, b) => a + b, 0)).toBe(500000);
    expect(formatInrFromPaise(plan.baseEmiPaise)).toBe('₹1,666.66');
    expect(formatInrFromPaise(plan.finalEmiPaise)).toBe('₹1,666.68');

    // Rounds before approval check
    expect(computeDeferraPlan(999.6, 3, 740).approved).toBe(true);

    // Negative formatting
    expect(formatInrFromPaise(-150)).toBe('-₹1.50');
    expect(formatInrFromPaise(-5)).toBe('-₹0.05');
  });
});

describe('Verdis-Go RESP engine', () => {
  it('uses FNV-1a over UTF-8 matching Verdis-Go shards', () => {
    expect(hashKeyToShard('user:1')).toBe(11);
    expect(hashKeyToShard('visits')).toBe(13);
    expect(hashKeyToShard('merchant:101')).toBe(7);
  });

  it('does not leak Object.prototype keys', () => {
    const store = new Map<string, string>();
    expect(executeVerdisCommand(store, 'GET toString').wireOut).toBe('$-1\\r\\n (nil)');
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

describe('Hash route parser', () => {
  it('handles case-insensitive routes, query strings on overview, and 404s', () => {
    expect(parseHashRoute('')).toEqual({ page: 'overview' });
    expect(parseHashRoute('#/?utm=x')).toEqual({ page: 'overview' });
    expect(parseHashRoute('#/Projects')).toEqual({ page: 'projects', category: undefined });
    expect(parseHashRoute('#/projects/TICKR')).toEqual({
      page: 'projects',
      projectId: 'tickr',
      category: undefined,
    });
    expect(parseHashRoute('#/projects/unknown').page).toBe('not-found');
  });
});
