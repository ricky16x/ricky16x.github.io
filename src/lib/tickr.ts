// TICKR's matching engine, recovery and market simulator, ported from Go:
// matching-engine/internal/{orderbook,matching,recovery} and market-engine/internal/sim.
// Prices are integer paise. Left out of the port: modifying an order, and orders that expire.

export type Side = 'BUY' | 'SELL';
export type OrderType = 'MARKET' | 'LIMIT' | 'STOP_MARKET';

export interface Order {
  id: string;
  owner: string;
  side: Side;
  type: OrderType;
  price: number;
  stop: number;
  /** Highest price a market buy may pay. */
  maxPrice: number;
  qty: number;
  filled: number;
  notional: number;
  seq: number;
}

export interface Level {
  price: number;
  qty: number;
}

export interface Engine {
  seq: number;
  matchSeq: number;
  lastPrice: number;
  /** Best price first. Orders at one price stay in the order they arrived. */
  bids: Order[];
  asks: Order[];
  synBids: Level[];
  synAsks: Level[];
  stops: Order[];
}

export type Command =
  | ({ type: 'SUBMIT' } & Pick<Order, 'id' | 'owner' | 'side' | 'qty'> & { orderType: OrderType; price?: number; stop?: number; maxPrice?: number })
  | { type: 'CANCEL'; id: string }
  | { type: 'PRICE_TICK'; price: number }
  | { type: 'SYNTHETIC_BOOK'; bids: Level[]; asks: Level[] };

export interface Trade {
  seq: number;
  price: number;
  qty: number;
  /** null is the synthetic market maker. */
  buyer: string | null;
  seller: string | null;
  buyOrder: string | null;
  sellOrder: string | null;
}

export type OrderStatus = 'OPEN' | 'PARTIALLY_FILLED' | 'FILLED' | 'CANCELLED' | 'REJECTED';

export interface OrderUpdate {
  order: Order;
  status: OrderStatus;
  reason?: string;
}

export interface Result {
  /** 0 for a price tick that changed no order. */
  seq: number;
  trades: Trade[];
  updates: OrderUpdate[];
  /** Stop orders that this command set off. */
  triggered: string[];
}

export const newEngine = (): Engine => ({ seq: 0, matchSeq: 0, lastPrice: 0, bids: [], asks: [], synBids: [], synAsks: [], stops: [] });

export const remaining = (o: Order) => o.qty - o.filled;
export const averagePrice = (o: Order) => (o.filled > 0 ? Math.floor(o.notional / o.filled) : 0);

/** Applies one command and returns a new engine. The same commands always give the same engine. */
export function applyCommand(prev: Engine, cmd: Command): { engine: Engine; result: Result } {
  const copy = (orders: Order[]) => orders.map((o) => ({ ...o }));
  const levels = (ls: Level[]) => ls.map((l) => ({ ...l }));
  const e: Engine = {
    ...prev,
    bids: copy(prev.bids),
    asks: copy(prev.asks),
    stops: copy(prev.stops),
    synBids: levels(prev.synBids),
    synAsks: levels(prev.synAsks),
  };
  const result: Result = { seq: 0, trades: [], updates: [], triggered: [] };
  const report = (order: Order, status: OrderStatus, reason?: string) => result.updates.push({ order: { ...order }, status, reason });
  const book = (side: Side) => (side === 'BUY' ? e.bids : e.asks);
  const synthetic = (side: Side) => (side === 'BUY' ? e.synBids : e.synAsks);
  const better = (side: Side, a: number, b: number) => (side === 'BUY' ? a > b : a < b);

  const fill = (order: Order, qty: number, price: number) => {
    order.filled += qty;
    order.notional += qty * price;
  };
  const trade = (taker: Order, maker: Order | null, price: number, qty: number) => {
    const [buy, sell] = taker.side === 'BUY' ? [taker, maker] : [maker, taker];
    result.trades.push({
      seq: ++e.matchSeq,
      price,
      qty,
      buyer: buy?.owner ?? null,
      seller: sell?.owner ?? null,
      buyOrder: buy?.id ?? null,
      sellOrder: sell?.id ?? null,
    });
  };
  const take = (side: Side, qty: number) => {
    const syn = synthetic(side);
    syn[0].qty -= qty;
    if (syn[0].qty <= 0) syn.shift();
  };

  const execute = (order: Order) => {
    const opposite: Side = order.side === 'BUY' ? 'SELL' : 'BUY';
    const limit = order.type === 'LIMIT' ? order.price : order.side === 'BUY' ? order.maxPrice : 0;
    while (remaining(order) > 0) {
      // Best price first, then people before the market maker, then whoever came first
      const maker = book(opposite).find((o) => o.owner !== order.owner);
      const syn = synthetic(opposite)[0];
      const person = maker && (!syn || !better(opposite, syn.price, maker.price)) ? maker : null;
      const price = person?.price ?? syn?.price;
      if (price === undefined || (limit > 0 && better(order.side, price, limit))) break;

      const qty = Math.min(remaining(order), person ? remaining(person) : syn.qty);
      fill(order, qty, price);
      if (person) {
        fill(person, qty, person.price);
        if (remaining(person) === 0) book(opposite).splice(book(opposite).indexOf(person), 1);
        report(person, remaining(person) === 0 ? 'FILLED' : 'PARTIALLY_FILLED');
      } else {
        take(opposite, qty);
      }
      trade(order, person, price, qty);
    }

    if (remaining(order) === 0) return report(order, 'FILLED');
    if (order.type === 'MARKET') return report(order, 'CANCELLED', 'insufficient liquidity');
    if (book(opposite).some((o) => o.owner === order.owner && !better(order.side, o.price, order.price))) {
      return report(order, 'CANCELLED', 'self-trade prevention: would cross own resting order');
    }
    const queue = book(order.side);
    const behind = queue.findIndex((o) => better(order.side, order.price, o.price));
    queue.splice(behind === -1 ? queue.length : behind, 0, order);
    report(order, order.filled > 0 ? 'PARTIALLY_FILLED' : 'OPEN');
  };

  const isTriggered = (o: Order) => e.lastPrice > 0 && (o.side === 'BUY' ? e.lastPrice >= o.stop : e.lastPrice <= o.stop);
  const trigger = (o: Order) => {
    result.triggered.push(o.id);
    execute({ ...o, type: 'MARKET' });
  };

  /** Resting orders that the new synthetic book has crossed fill at its better price. */
  const matchResting = (side: Side) => {
    const opposite: Side = side === 'BUY' ? 'SELL' : 'BUY';
    for (;;) {
      const order = book(side)[0];
      const syn = synthetic(opposite)[0];
      if (!order || !syn || better(side, syn.price, order.price)) return;
      const qty = Math.min(remaining(order), syn.qty);
      fill(order, qty, syn.price);
      trade(order, null, syn.price, qty);
      take(opposite, qty);
      if (remaining(order) === 0) book(side).shift();
      report(order, remaining(order) === 0 ? 'FILLED' : 'PARTIALLY_FILLED');
    }
  };

  switch (cmd.type) {
    case 'SUBMIT': {
      result.seq = ++e.seq;
      const { id, owner, side, qty, orderType, price = 0, stop = 0, maxPrice = 0 } = cmd;
      const order: Order = { id, owner, side, qty, type: orderType, price, stop, maxPrice, filled: 0, notional: 0, seq: e.seq };
      if (orderType === 'STOP_MARKET') {
        if (isTriggered(order)) {
          trigger(order);
        } else {
          e.stops.push(order);
          report(order, 'OPEN', 'awaiting stop trigger price');
        }
      } else {
        execute(order);
      }
      break;
    }
    case 'CANCEL': {
      result.seq = ++e.seq;
      const list = [e.bids, e.asks, e.stops].find((l) => l.some((o) => o.id === cmd.id));
      if (list) report(list.splice(list.findIndex((o) => o.id === cmd.id), 1)[0], 'CANCELLED', 'cancelled by user');
      break;
    }
    case 'PRICE_TICK': {
      e.lastPrice = cmd.price;
      const due = e.stops.filter(isTriggered);
      if (due.length === 0) break;
      // Idle ticks take no sequence number
      result.seq = ++e.seq;
      e.stops = e.stops.filter((o) => !due.includes(o));
      due.forEach(trigger);
      break;
    }
    case 'SYNTHETIC_BOOK':
      result.seq = ++e.seq;
      e.synBids = levels(cmd.bids);
      e.synAsks = levels(cmd.asks);
      matchResting('BUY');
      matchResting('SELL');
      break;
  }
  return { engine: e, result };
}

/** The Kafka topics that a result's events are sent to, through the outbox. */
export function topicsFor(result: Result): string[] {
  const topics = new Set<string>();
  if (result.trades.length > 0) topics.add('trading.trades.executed');
  for (const u of result.updates) topics.add(u.status === 'CANCELLED' ? 'trading.orders.cancelled' : 'trading.orders.updated');
  return [...topics];
}

/* --------------------------------------------------------------- Market */

export const SCENARIOS = {
  NORMAL: { name: 'Normal', drift: 0, volatility: 1, spread: 1, liquidity: 1 },
  BULL_MARKET: { name: 'Bull', drift: 1800, volatility: 0.9, spread: 0.85, liquidity: 1.25 },
  BEAR_MARKET: { name: 'Bear', drift: -1800, volatility: 1.25, spread: 1.3, liquidity: 0.8 },
  HIGH_VOLATILITY: { name: 'Volatile', drift: 0, volatility: 2.2, spread: 2, liquidity: 0.55 },
  MARKET_CRASH: { name: 'Crash', drift: -5500, volatility: 3, spread: 3.2, liquidity: 0.3 },
  RECOVERY_RALLY: { name: 'Rally', drift: 3200, volatility: 1.5, spread: 1.2, liquidity: 0.95 },
} as const;
export type Scenario = keyof typeof SCENARIOS;

/** NSE-SIM:ITC, as seeded in TICKR's database. */
export const STOCK = { symbol: 'ITC', exchange: 'NSE-SIM', tick: 5, base: 48_200, volatilityBps: 1600, driftBps: 700 };

/** Simulated seconds that pass with each tick. */
const TICK_SECONDS = 30;
const SECONDS_PER_YEAR = 252 * 6.5 * 3600;
const DEPTH = 5;

export interface Market {
  /** State of the random number generator, so a run can be repeated. */
  rng: number;
  price: number;
  regime: number;
  shockBps: number;
  shockTicks: number;
  scenario: Scenario;
}

function random(m: Market): number {
  m.rng = (m.rng + 0x6d2b79f5) | 0;
  let t = Math.imul(m.rng ^ (m.rng >>> 15), 1 | m.rng);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4_294_967_296;
}

const normal = (m: Market) => Math.sqrt(-2 * Math.log(1 - random(m))) * Math.cos(2 * Math.PI * random(m));

const toTick = (price: number) => Math.max(STOCK.tick, Math.round(price / STOCK.tick) * STOCK.tick);

/** One step of geometric Brownian motion with clustered volatility, then a fresh synthetic book around it. */
export function stepMarket(prev: Market): { market: Market; bids: Level[]; asks: Level[] } {
  const m = { ...prev };
  const s = SCENARIOS[m.scenario];

  m.regime = Math.min(2.8, Math.max(0.6, 0.96 * m.regime + 0.04 + normal(m) * 0.05));
  const mu = (STOCK.driftBps + s.drift) / 10_000;
  const sigma = (STOCK.volatilityBps / 10_000) * s.volatility * m.regime;
  const dt = TICK_SECONDS / SECONDS_PER_YEAR;
  let logReturn = (mu - 0.5 * sigma * sigma) * dt + sigma * Math.sqrt(dt) * normal(m);
  if (m.shockBps !== 0) {
    logReturn += Math.log1p(Math.max(m.shockBps / 10_000, -0.95));
    m.shockBps = 0;
    m.shockTicks = 6;
  }
  m.price = toTick(m.price * Math.exp(logReturn));
  if (m.shockTicks > 0) m.shockTicks--;

  const halfBps = Math.max(2, sigma * 100 * 0.12 * s.spread) * (m.shockTicks > 0 ? 1.8 : 1);
  const half = toTick((m.price * halfBps) / 10_000);
  const step = STOCK.tick * Math.ceil(s.spread);
  const side = (best: number, direction: number) =>
    Array.from({ length: DEPTH }, (_, i) => ({
      price: Math.max(STOCK.tick, best + direction * i * step),
      qty: Math.max(1, Math.round(80 * s.liquidity * (i + 1) * (0.7 + 0.6 * random(m)))),
    }));
  return { market: m, bids: side(toTick(m.price - half), -1), asks: side(toTick(m.price + half), 1) };
}

/* ----------------------------------------------------------------- Demo */

export const YOU = 'you';
/** TICKR saves a snapshot of each book every 50 commands. */
export const SNAPSHOT_EVERY = 50;
const HISTORY = 80;
const SLIPPAGE_BPS = 500;

export interface LogEntry {
  ordinal: number;
  cmd: Command;
  result: Result;
}

export interface Holding {
  cash: number;
  shares: number;
  cost: number;
  realised: number;
}

export interface Sim {
  market: Market;
  /** null while the engine is down. */
  engine: Engine | null;
  /** Every command since the last snapshot, which is all that recovery needs. */
  log: LogEntry[];
  snapshot: { ordinal: number; engine: Engine } | null;
  ordinal: number;
  sinceSnapshot: number;
  holding: Holding;
  prices: { tick: number; price: number }[];
  tick: number;
  nextOrder: number;
  yourTrades: (Trade & { tick: number })[];
  /** Your last order, kept up to date while it waits. */
  last: { n: number; order?: Order; status: OrderStatus; reason?: string; topics: string[] } | null;
  /** The book as it was when the engine crashed. Kept only to check the recovered one against it. */
  lost: Engine | null;
  recovery: { snapshot: number | null; replayed: number; identical: boolean } | null;
}

export interface Draft {
  side: Side;
  orderType: OrderType;
  qty: number;
  /** The limit or stop price. Not used for market orders. */
  price: number;
}

export type Action =
  | { type: 'tick' }
  | { type: 'order'; draft: Draft }
  | { type: 'cancel'; id: string }
  | { type: 'scenario'; scenario: Scenario }
  | { type: 'shock'; bps: number }
  | { type: 'crash' }
  | { type: 'recover' }
  | { type: 'reset'; seed: number };

export const openOrders = (e: Engine, owner: string) => [...e.bids, ...e.asks, ...e.stops].filter((o) => o.owner === owner);

/** Cash set aside for a buy: market and stop orders keep 5% spare in case the price moves. */
const buyCost = (type: OrderType, price: number, qty: number) =>
  (type === 'LIMIT' ? price : Math.floor((price * (10_000 + SLIPPAGE_BPS)) / 10_000)) * qty;

/** What is left to spend or sell after the orders you already have open. */
export function available(sim: Sim): { cash: number; shares: number } {
  let { cash, shares } = sim.holding;
  for (const o of sim.engine ? openOrders(sim.engine, YOU) : []) {
    if (o.side === 'SELL') shares -= remaining(o);
    else cash -= buyCost(o.type, o.type === 'LIMIT' ? o.price : o.stop, remaining(o));
  }
  return { cash, shares };
}

function settle(h: Holding, trade: Trade): Holding {
  const value = trade.price * trade.qty;
  if (trade.buyer === YOU) return { ...h, cash: h.cash - value, shares: h.shares + trade.qty, cost: h.cost + value };
  const removed = trade.qty === h.shares ? h.cost : Math.floor((h.cost * trade.qty) / h.shares);
  return { cash: h.cash + value, shares: h.shares - trade.qty, cost: h.cost - removed, realised: h.realised + value - removed };
}

function dispatch(sim: Sim, cmd: Command): { sim: Sim; result: Result } {
  const { engine, result } = applyCommand(sim.engine!, cmd);
  const ordinal = sim.ordinal + 1;
  const next: Sim = { ...sim, engine, ordinal, sinceSnapshot: sim.sinceSnapshot + 1, log: [...sim.log, { ordinal, cmd, result }] };
  for (const t of result.trades) {
    if (t.buyer !== YOU && t.seller !== YOU) continue;
    next.holding = settle(next.holding, t);
    next.yourTrades = [{ ...t, tick: sim.tick }, ...next.yourTrades].slice(0, 40);
  }
  const update = result.updates.filter((u) => u.order.id === sim.last?.order?.id).at(-1);
  if (sim.last && update) next.last = { ...sim.last, ...update, topics: [...new Set([...sim.last.topics, ...topicsFor(result)])] };
  if ((result.seq > 0 && result.seq % SNAPSHOT_EVERY === 0) || (cmd.type === 'PRICE_TICK' && next.sinceSnapshot >= SNAPSHOT_EVERY)) {
    next.snapshot = { ordinal, engine };
    next.log = [];
    next.sinceSnapshot = 0;
  }
  return { sim: next, result };
}

/** Loads the snapshot, then runs every later command again. */
export function recover(snapshot: Sim['snapshot'], log: LogEntry[]): Engine {
  return log.reduce((engine, entry) => applyCommand(engine, entry.cmd).engine, snapshot?.engine ?? newEngine());
}

/** Other traders place and cancel small limit orders, so there is a queue to join. */
function otherTraders(sim: Sim): Sim {
  const market = { ...sim.market };
  let next: Sim = { ...sim, market };
  const e = next.engine!;
  const theirs = [...e.bids, ...e.asks].filter((o) => o.owner !== YOU);
  const far = theirs.find((o) => Math.abs(o.price - market.price) > 12 * STOCK.tick);
  if (far) next = dispatch(next, { type: 'CANCEL', id: far.id }).sim;
  if (theirs.length < 8 && random(market) < 0.6) {
    const side: Side = random(market) < 0.5 ? 'BUY' : 'SELL';
    // A large order can take every quote until the next tick
    const best = (side === 'BUY' ? e.synBids : e.synAsks)[0]?.price ?? toTick(market.price);
    const away = Math.floor(random(market) * 3) * STOCK.tick;
    const n = next.nextOrder;
    next = dispatch(
      { ...next, nextOrder: n + 1 },
      {
        type: 'SUBMIT',
        id: `ord-${n}`,
        owner: `trader-${n}`,
        side,
        orderType: 'LIMIT',
        qty: 10 * (1 + Math.floor(random(market) * 5)),
        price: side === 'BUY' ? best - away : best + away,
      }
    ).sim;
  }
  return next;
}

function tick(sim: Sim): Sim {
  const { market, bids, asks } = stepMarket(sim.market);
  const n = sim.tick + 1;
  let next: Sim = { ...sim, market, tick: n, prices: [...sim.prices, { tick: n, price: market.price }].slice(-HISTORY) };
  // Quotes first, so a stop that this price sets off trades against them and not the old ones
  next = dispatch(next, { type: 'SYNTHETIC_BOOK', bids, asks }).sim;
  next = dispatch(next, { type: 'PRICE_TICK', price: market.price }).sim;
  return otherTraders(next);
}

function placeOrder(sim: Sim, { side, orderType, qty, price }: Draft): Sim {
  const n = (sim.last?.n ?? 0) + 1;
  const reject = (reason: string): Sim => ({ ...sim, last: { n, status: 'REJECTED', reason, topics: [] } });
  if (!Number.isInteger(qty) || qty < 1) return reject('The quantity must be a whole number of shares.');
  if (orderType !== 'MARKET' && (!Number.isInteger(price) || price <= 0 || price % STOCK.tick !== 0)) {
    return reject('The price must be a multiple of ₹0.05.');
  }
  const ask = sim.engine!.synAsks[0]?.price ?? 0;
  const reference = orderType === 'MARKET' ? Math.max(sim.market.price, ask) : price;
  const free = available(sim);
  if (side === 'BUY' && buyCost(orderType, reference, qty) > free.cash) return reject('Not enough cash for that order.');
  if (side === 'SELL' && qty > free.shares) return reject(`You have ${free.shares} shares free to sell.`);

  const id = `ord-${sim.nextOrder}`;
  const { sim: next, result } = dispatch(
    { ...sim, nextOrder: sim.nextOrder + 1 },
    {
      type: 'SUBMIT',
      id,
      owner: YOU,
      side,
      orderType,
      qty,
      price: orderType === 'LIMIT' ? price : 0,
      stop: orderType === 'STOP_MARKET' ? price : 0,
      maxPrice: side === 'BUY' && orderType !== 'LIMIT' ? buyCost(orderType, reference, 1) : 0,
    }
  );
  const { order, status, reason } = result.updates.filter((u) => u.order.id === id).at(-1)!;
  return { ...next, last: { n, order, status, reason, topics: topicsFor(result) } };
}

export function newSim(seed: number): Sim {
  const sim: Sim = {
    market: { rng: seed | 0, price: STOCK.base, regime: 1, shockBps: 0, shockTicks: 0, scenario: 'NORMAL' },
    engine: newEngine(),
    log: [],
    snapshot: null,
    ordinal: 0,
    sinceSnapshot: 0,
    // ₹1,00,000 is what a new TICKR account gets. The shares are there so that you can sell first.
    holding: { cash: 10_000_000, shares: 200, cost: 200 * STOCK.base, realised: 0 },
    prices: [],
    tick: 0,
    nextOrder: 1,
    yourTrades: [],
    last: null,
    lost: null,
    recovery: null,
  };
  // Start with some history, so the chart and the queue aren't empty
  return Array.from({ length: 40 }).reduce<Sim>((s) => tick(s), sim);
}

export function reduce(sim: Sim, action: Action): Sim {
  if (action.type === 'reset') return newSim(action.seed);
  if (action.type === 'recover') {
    if (sim.engine) return sim;
    const engine = recover(sim.snapshot, sim.log);
    return {
      ...sim,
      engine,
      lost: null,
      recovery: {
        snapshot: sim.snapshot?.ordinal ?? null,
        replayed: sim.log.length,
        identical: JSON.stringify(engine) === JSON.stringify(sim.lost),
      },
    };
  }
  if (!sim.engine) return sim;
  switch (action.type) {
    case 'tick':
      return tick(sim);
    case 'order':
      return placeOrder({ ...sim, recovery: null }, action.draft);
    case 'cancel':
      return dispatch(sim, { type: 'CANCEL', id: action.id }).sim;
    case 'scenario':
      return { ...sim, market: { ...sim.market, scenario: action.scenario } };
    case 'shock':
      return { ...sim, market: { ...sim.market, shockBps: sim.market.shockBps + action.bps } };
    case 'crash':
      return { ...sim, engine: null, lost: sim.engine, recovery: null };
  }
}
