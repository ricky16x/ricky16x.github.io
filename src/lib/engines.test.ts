import { describe, expect, it } from 'vitest';
import {
  computeDeferraPlan,
  executeVerdisCommand,
  formatInrFromPaise,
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

    // BUY 25 @ 18490 should sweep 18450 (10) + 18480 (10) and rest 5 @ 18490
    const res = matchLimitOrder(bids, asks, 'BUY', 18490, 25);
    expect(res.filledQty).toBe(20);
    expect(res.restingQty).toBe(5);
    expect(res.bids[0]).toEqual({ priceCents: 18490, qty: 5 });
    expect(res.asks[0]).toEqual({ priceCents: 18500, qty: 10 });
    // Invariant: bestBid < bestAsk (never crossed)
    expect(res.bids[0].priceCents).toBeLessThan(res.asks[0].priceCents);
    // Does not drop levels beyond 4
    expect(res.asks.length).toBe(3);
  });
});

describe('Deferra integer-paise ledger', () => {
  it('guarantees zero drift for indivisible amounts like 5000 / 3', () => {
    const plan = computeDeferraPlan(5000, 3, 740);
    expect(plan.approved).toBe(true);
    expect(plan.amountPaise).toBe(500000);
    expect(plan.driftPaise).toBe(0);
    expect(plan.totalScheduledPaise).toBe(500000);
    expect(formatInrFromPaise(plan.baseEmiPaise)).toBe('₹1,666.66');
    expect(formatInrFromPaise(plan.finalEmiPaise)).toBe('₹1,666.68');
  });
});

describe('Verdis-Go RESP engine', () => {
  it('does not leak Object.prototype keys', () => {
    const store = new Map<string, string>();
    const getRes = executeVerdisCommand(store, 'GET toString');
    expect(getRes.wireOut).toBe('$-1\\r\\n (nil)');

    const delRes = executeVerdisCommand(store, 'DEL constructor');
    expect(delRes.wireOut).toBe(':0\\r\\n');
  });

  it('rejects wrong arity SET a b c and counts UTF-8 bytes', () => {
    const store = new Map<string, string>();
    const badSet = executeVerdisCommand(store, 'SET a b c');
    expect(badSet.wireOut).toContain('-ERR wrong number of arguments');

    expect(utf8ByteLength('🔥')).toBe(4);
    const setEmoji = executeVerdisCommand(store, 'SET mood 🔥');
    expect(setEmoji.wireOut).toBe('+OK\\r\\n');
    const getEmoji = executeVerdisCommand(setEmoji.nextStore, 'GET mood');
    expect(getEmoji.wireOut).toBe('$4\\r\\n🔥\\r\\n');
  });
});

describe('Hash route parser', () => {
  it('returns not-found for unknown hashes and parses project deep links', () => {
    expect(parseHashRoute('')).toEqual({ page: 'overview' });
    expect(parseHashRoute('#/projects/tickr')).toEqual({
      page: 'projects',
      projectId: 'tickr',
      category: undefined,
    });
    expect(parseHashRoute('#/projects/unknown').page).toBe('not-found');
    expect(parseHashRoute('#/nope').page).toBe('not-found');
  });
});
