import { describe, expect, it } from 'vitest';
import { applyCommand, available, Command, Engine, newEngine, newSim, openOrders, reduce, Result, Sim, STOCK, topicsFor, YOU } from './tickr';

const run = (commands: Command[], engine = newEngine()) =>
  commands.reduce<{ engine: Engine; results: Result[] }>(
    ({ engine: e, results }, cmd) => {
      const { engine: next, result } = applyCommand(e, cmd);
      return { engine: next, results: [...results, result] };
    },
    { engine, results: [] }
  );

const limit = (id: string, owner: string, side: 'BUY' | 'SELL', qty: number, price: number): Command => ({
  type: 'SUBMIT', id, owner, side, qty, price, orderType: 'LIMIT',
});

describe('TICKR matching engine', () => {
  it('fills the best price first, then whoever came first, then the market maker', () => {
    const { engine, results } = run([
      limit('a', 'ann', 'SELL', 10, 1005),
      limit('b', 'bob', 'SELL', 10, 1000),
      limit('c', 'cat', 'SELL', 10, 1005),
      { type: 'SYNTHETIC_BOOK', bids: [], asks: [{ price: 1005, qty: 50 }] },
      limit('d', 'dev', 'BUY', 35, 1005),
    ]);
    expect(results[4].trades.map((t) => [t.seller, t.qty, t.price])).toEqual([
      ['bob', 10, 1000],
      ['ann', 10, 1005],
      ['cat', 10, 1005],
      [null, 5, 1005],
    ]);
    expect(engine.synAsks).toEqual([{ price: 1005, qty: 45 }]);
  });

  it('rests what is left of a limit order, and cancels what is left of a market order', () => {
    const asks: Command = { type: 'SYNTHETIC_BOOK', bids: [], asks: [{ price: 1000, qty: 10 }] };
    const rested = run([asks, limit('a', 'ann', 'BUY', 15, 1000)]);
    expect(rested.engine.bids).toMatchObject([{ id: 'a', filled: 10, qty: 15 }]);
    const market = run([asks, { type: 'SUBMIT', id: 'a', owner: 'ann', side: 'BUY', qty: 15, orderType: 'MARKET' }]);
    expect(market.results[1].updates).toMatchObject([{ status: 'CANCELLED', reason: 'insufficient liquidity' }]);
    expect(market.engine.bids).toEqual([]);
  });

  it('never trades someone with themselves', () => {
    const { engine, results } = run([limit('a', 'ann', 'SELL', 10, 1000), limit('b', 'ann', 'BUY', 10, 1000)]);
    expect(results[1].trades).toEqual([]);
    expect(results[1].updates[0]).toMatchObject({ status: 'CANCELLED' });
    expect(engine.asks).toHaveLength(1);
  });

  it('holds a stop until the price reaches it, and gives idle ticks no sequence number', () => {
    const { engine, results } = run([
      { type: 'SYNTHETIC_BOOK', bids: [{ price: 940, qty: 100 }], asks: [] },
      { type: 'PRICE_TICK', price: 1000 },
      { type: 'SUBMIT', id: 's', owner: 'ann', side: 'SELL', qty: 20, orderType: 'STOP_MARKET', stop: 950 },
      { type: 'PRICE_TICK', price: 955 },
      { type: 'PRICE_TICK', price: 945 },
    ]);
    expect(results.map((r) => r.seq)).toEqual([1, 0, 2, 0, 3]);
    expect(results[4]).toMatchObject({ triggered: ['s'], trades: [{ price: 940, qty: 20, seller: 'ann' }] });
    expect(engine.stops).toEqual([]);
    expect(topicsFor(results[4])).toEqual(['trading.trades.executed', 'trading.orders.updated']);
  });
});

describe('TICKR demo', () => {
  const times = (sim: Sim, n: number) => Array.from({ length: n }).reduce<Sim>((s) => reduce(s, { type: 'tick' }), sim);

  it('rebuilds the same book after a crash at any point', () => {
    let sim = newSim(3);
    sim = reduce(sim, { type: 'order', draft: { side: 'BUY', orderType: 'LIMIT', qty: 30, price: STOCK.base - 400 } });
    for (let i = 0; i < 60; i++) {
      sim = reduce(sim, { type: 'tick' });
      const back = reduce(reduce(sim, { type: 'crash' }), { type: 'recover' });
      expect(back.recovery).toMatchObject({ identical: true, replayed: sim.log.length });
      expect(back.engine).toEqual(sim.engine);
    }
    expect(sim.snapshot).not.toBeNull();
  });

  it('never loses or makes money or shares', () => {
    let sim = newSim(11);
    const worth = (s: Sim) => s.holding.cash + s.holding.cost - s.holding.realised;
    const before = worth(sim);
    for (let i = 0; i < 80; i++) {
      const side = i % 2 ? 'SELL' : 'BUY';
      sim = reduce(sim, { type: 'order', draft: { side, orderType: i % 3 ? 'MARKET' : 'LIMIT', qty: 5 + (i % 40), price: sim.market.price } });
      sim = times(sim, 1);
      expect(worth(sim)).toBe(before);
      expect(sim.holding.shares).toBeGreaterThanOrEqual(0);
      expect(available(sim).cash).toBeGreaterThanOrEqual(0);
    }
    expect(sim.yourTrades.length).toBeGreaterThan(20);
  });

  it('keeps running when a stop takes every quote', () => {
    for (let seed = 1; seed <= 40; seed++) {
      let sim = reduce(newSim(seed), { type: 'scenario', scenario: 'MARKET_CRASH' });
      sim = { ...sim, holding: { ...sim.holding, shares: 2000, cost: 2000 * STOCK.base } };
      sim = reduce(sim, { type: 'order', draft: { side: 'SELL', orderType: 'STOP_MARKET', qty: 2000, price: STOCK.base - 1500 } });
      sim = times(reduce(sim, { type: 'shock', bps: -500 }), 1);
      expect(sim.last).toMatchObject({ status: 'CANCELLED', reason: 'insufficient liquidity' });
    }
  });

  it('checks an order before sending it', () => {
    const sim = newSim(5);
    const send = (qty: number, price: number, side: 'BUY' | 'SELL' = 'BUY') =>
      reduce(sim, { type: 'order', draft: { side, orderType: 'LIMIT', qty, price } });
    for (const bad of [send(1.5, 48_000), send(NaN, 48_000), send(10, 48_001), send(1000, 48_000), send(201, 48_000, 'SELL')]) {
      expect(bad.last?.status).toBe('REJECTED');
      expect(bad.engine).toBe(sim.engine);
    }
  });

  it('sells into a 5% drop when a stop is hit, and cancels on request', () => {
    let sim = newSim(7);
    sim = reduce(sim, { type: 'order', draft: { side: 'SELL', orderType: 'STOP_MARKET', qty: 50, price: STOCK.base - 1000 } });
    expect(sim.last?.status).toBe('OPEN');
    const cancelled = reduce(sim, { type: 'cancel', id: sim.last!.order!.id });
    expect(openOrders(cancelled.engine!, YOU)).toEqual([]);
    expect(cancelled.last?.status).toBe('CANCELLED');
    sim = times(reduce(sim, { type: 'shock', bps: -500 }), 1);
    expect(sim.last?.status).toBe('FILLED');
    // At the price after the drop, not the one before it
    expect(sim.yourTrades[0].price).toBeLessThan(STOCK.base * 0.97);
    expect(sim.holding.shares).toBe(150);
  });
});
