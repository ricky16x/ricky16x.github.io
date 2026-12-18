import React, { useEffect, useReducer, useRef, useState } from 'react';
import { ArrowRight, Pause, Play, Power, RotateCcw, X } from 'lucide-react';
import {
  available,
  averagePrice,
  Command,
  Draft,
  Engine,
  LogEntry,
  newSim,
  openOrders,
  Order,
  OrderType,
  reduce,
  remaining,
  Scenario,
  SCENARIOS,
  Side,
  Sim,
  SNAPSHOT_EVERY,
  STOCK,
  YOU,
} from '../lib/tickr';
import { formatInr } from '../lib/deferra';
import { useOnScreen, useReducedMotion } from '../lib/hooks';
import { Frame, Label } from './PlaygroundFrame';

const TICK_MS = 1200;
const ROWS = 5;

const price = (paise: number) => (paise / 100).toFixed(2);
const toTick = (paise: number) => Math.round(paise / STOCK.tick) * STOCK.tick;

const TYPES: { id: OrderType; name: string }[] = [
  { id: 'MARKET', name: 'Market' },
  { id: 'LIMIT', name: 'Limit' },
  { id: 'STOP_MARKET', name: 'Stop' },
];

interface Row {
  price: number;
  maker: number;
  queue: Order[];
}

/** Prices on one side of the book, best first, with the people waiting at each. */
function depth(engine: Engine, side: Side): Row[] {
  const rows = new Map<number, Row>();
  const at = (p: number) => rows.get(p) ?? rows.set(p, { price: p, maker: 0, queue: [] }).get(p)!;
  for (const o of side === 'BUY' ? engine.bids : engine.asks) at(o.price).queue.push(o);
  for (const l of side === 'BUY' ? engine.synBids : engine.synAsks) at(l.price).maker += l.qty;
  return [...rows.values()].sort((a, b) => (side === 'BUY' ? b.price - a.price : a.price - b.price)).slice(0, ROWS);
}

const Ladder: React.FC<{ rows: Row[]; side: Side }> = ({ rows, side }) => (
  <ul className={`line-${side === 'BUY' ? 'green' : 'red'} space-y-1`} aria-label={side === 'BUY' ? 'Buyers' : 'Sellers'}>
    {(side === 'BUY' ? rows : [...rows].reverse()).map((r, i) => (
      <li key={i} className="relative flex h-8 items-center gap-2 overflow-hidden rounded-lg bg-elevated px-3 font-mono text-sm">
        <span
          aria-hidden="true"
          className="absolute inset-y-0 left-0 bg-line opacity-20 transition-[width] duration-300"
          style={{ width: `${Math.min(100, r.maker / 5)}%` }}
        />
        <span className="relative font-semibold accent-text">{price(r.price)}</span>
        <span className="relative ml-auto flex items-center gap-1 overflow-hidden">
          {r.queue.map((o) => (
            <span
              key={o.id}
              className={`shrink-0 rounded px-1.5 text-xs leading-5 font-semibold ${
                o.owner === YOU ? 'line-home accent-bg' : 'border border-strong text-secondary'
              }`}
            >
              {o.owner === YOU && 'You '}
              {remaining(o)}
            </span>
          ))}
        </span>
        <span className="relative w-9 shrink-0 text-right">{r.maker || '–'}</span>
      </li>
    ))}
  </ul>
);

const Chart: React.FC<{ sim: Sim }> = ({ sim }) => {
  const { prices } = sim;
  const now = prices[prices.length - 1].price;
  const orders = (sim.engine ? openOrders(sim.engine, YOU) : [])
    .map((o) => ({ ...o, at: o.type === 'LIMIT' ? o.price : o.stop }))
    // One far away would flatten the line
    .filter((o) => Math.abs(o.at - now) < now * 0.02);
  const all = [...prices.map((p) => p.price), ...orders.map((o) => o.at)];
  const low = Math.min(...all) - 10;
  const high = Math.max(...all) + 10;
  const first = prices[0].tick;
  const x = (tick: number) => ((tick - first) / (prices.length - 1)) * 100;
  const y = (p: number) => ((high - p) / (high - low)) * 100;
  const fills = sim.yourTrades.filter((t) => t.tick >= first);

  return (
    <div className="relative h-36 rounded-xl bg-elevated sm:h-40" role="img" aria-label={`Price chart. The last price is ${price(now)} rupees.`}>
      <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="absolute inset-0 h-full w-full overflow-hidden rounded-xl">
        {orders.map((o) => (
          <path
            key={o.id}
            d={`M0 ${y(o.at)}H100`}
            className={o.side === 'BUY' ? 'line-green' : 'line-red'}
            stroke="var(--line)"
            strokeWidth="2"
            strokeDasharray="6 5"
            vectorEffect="non-scaling-stroke"
          />
        ))}
        <path
          d={`M${prices.map((p) => `${x(p.tick)} ${y(p.price)}`).join('L')}`}
          fill="none"
          stroke="var(--text-primary)"
          strokeWidth="2.5"
          strokeLinejoin="round"
          vectorEffect="non-scaling-stroke"
        />
      </svg>
      {fills.map((t) => (
        <span
          key={t.seq}
          className={`absolute h-3 w-3 -translate-1/2 rounded-full border-2 border-[var(--bg-surface)] bg-line ${t.buyer === YOU ? 'line-green' : 'line-red'}`}
          style={{ left: `${x(t.tick)}%`, top: `${Math.min(97, Math.max(3, y(t.price)))}%` }}
        />
      ))}
    </div>
  );
};

const describeCommand = (cmd: Command): string => {
  switch (cmd.type) {
    case 'PRICE_TICK':
      return `price ${price(cmd.price)}`;
    case 'SYNTHETIC_BOOK':
      return 'market maker’s new quotes';
    case 'CANCEL':
      return `cancel ${cmd.id}`;
    case 'SUBMIT': {
      const at = cmd.orderType === 'MARKET' ? 'at market' : `${cmd.orderType === 'LIMIT' ? 'at' : 'stop'} ${price(cmd.price || cmd.stop || 0)}`;
      return `${cmd.side.toLowerCase()} ${cmd.qty} ${at}`;
    }
  }
};

const Log: React.FC<{ log: LogEntry[]; snapshot: number | null }> = ({ log, snapshot }) => (
  <ol className="mt-2 h-32 overflow-hidden font-mono text-xs leading-6">
    {[...log]
      .reverse()
      .slice(0, 5)
      .map(({ ordinal, cmd, result }) => (
        <li key={ordinal} className="flex gap-3 whitespace-nowrap">
          <span className="w-9 shrink-0 text-right text-secondary">{ordinal}</span>
          <span className={`truncate ${cmd.type === 'SUBMIT' && cmd.owner === YOU ? 'font-bold accent-text' : ''}`}>
            {describeCommand(cmd)}
            {result.trades.length > 0 && ` → ${result.trades.length} trade${result.trades.length === 1 ? '' : 's'}`}
          </span>
        </li>
      ))}
    {snapshot !== null && log.length < 5 && (
      <li className="flex gap-3 font-bold">
        <span className="w-9 shrink-0 text-right">{snapshot}</span>snapshot saved
      </li>
    )}
  </ol>
);

const HEADLINES = { OPEN: 'Waiting', PARTIALLY_FILLED: 'Partly filled', FILLED: 'Filled', CANCELLED: 'Cancelled', REJECTED: 'Not sent' };

const OrderResult: React.FC<{ sim: Sim }> = ({ sim }) => {
  const { last } = sim;
  if (!last) {
    return (
      <p className="leading-relaxed">
        Each row is a price. The bar and last number are the market maker’s shares, and the small boxes are people, first come first
        served. At the same price, people trade before the market maker.
      </p>
    );
  }
  const { order, status, reason, topics } = last;
  const fills = sim.yourTrades.filter((t) => order && [t.buyOrder, t.sellOrder].includes(order.id)).reverse();
  return (
    <div key={last.n} className="animate-line-in">
      <p className="text-lg font-extrabold">
        {HEADLINES[status]}
        {order && order.filled > 0 && `: ${order.side === 'BUY' ? 'bought' : 'sold'} ${order.filled} at ${price(averagePrice(order))} average`}
      </p>
      {status === 'REJECTED' && <p className="mt-1">{reason}</p>}
      {status === 'CANCELLED' && reason && <p className="mt-1 first-letter:uppercase">{reason}.</p>}
      {order && (status === 'OPEN' || status === 'PARTIALLY_FILLED') && (
        <p className="mt-1">
          {order.type === 'STOP_MARKET'
            ? `It ${order.side === 'BUY' ? 'buys' : 'sells'} at market once the price reaches ${price(order.stop)}.`
            : `${remaining(order)} in the book at ${price(order.price)}, behind anyone already there.`}
        </p>
      )}
      {fills.length > 0 && (
        <ul className="mt-2 space-y-0.5 font-mono text-sm">
          {fills.slice(0, 5).map((t) => {
            const other = t.buyer === YOU ? t.seller : t.buyer;
            return (
              <li key={t.seq}>
                {t.qty} × {price(t.price)} <span className="text-secondary">{other ?? 'market maker'}</span>
              </li>
            );
          })}
          {fills.length > 5 && <li className="text-secondary">and {fills.length - 5} more</li>}
        </ul>
      )}
      {topics.length > 0 && (
        <p className="mt-3 text-sm text-secondary">
          In the real system this goes to Kafka as <span className="font-mono break-words">{topics.join(', ')}</span>.
        </p>
      )}
    </div>
  );
};

export const TickrPlayground: React.FC = () => {
  const [sim, dispatch] = useReducer(reduce, 7, newSim);
  const reduced = useReducedMotion();
  const [choice, setChoice] = useState<boolean | null>(null);
  const [side, setSide] = useState<Side>('BUY');
  const [orderType, setOrderType] = useState<OrderType>('LIMIT');
  const [qty, setQty] = useState('50');
  const [limit, setLimit] = useState('');
  const frame = useRef<HTMLDivElement>(null);
  const onScreen = useOnScreen(frame);

  const { engine } = sim;
  const running = choice ?? !reduced;
  const ticking = running && onScreen && engine !== null;
  useEffect(() => {
    if (!ticking) return;
    const id = window.setInterval(() => dispatch({ type: 'tick' }), TICK_MS);
    return () => window.clearInterval(id);
  }, [ticking]);

  const bids = engine ? depth(engine, 'BUY') : [];
  const asks = engine ? depth(engine, 'SELL') : [];
  const last = sim.market.price;
  const change = ((last - STOCK.base) / STOCK.base) * 100;
  const free = available(sim);
  const { holding } = sim;
  const yours = engine ? openOrders(engine, YOU) : [];
  const profit = holding.realised + holding.shares * last - holding.cost;

  // A price that makes sense for the order, until you type your own
  const suggested = (s: Side, t: OrderType) =>
    t === 'STOP_MARKET' ? toTick(last * (s === 'BUY' ? 1.01 : 0.99)) : ((s === 'BUY' ? bids : asks)[0]?.price ?? last);

  const send = (draft: Draft) => dispatch({ type: 'order', draft });
  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    send({ side, orderType, qty: Number(qty), price: limit ? Math.round(Number(limit) * 100) : suggested(side, orderType) });
  };

  const recipes: { name: string; detail: string; run: () => void }[] = [
    { name: 'Sweep the book', detail: 'Buy 150 at market', run: () => send({ side: 'BUY', orderType: 'MARKET', qty: 150, price: 0 }) },
    { name: 'Join a queue', detail: 'Buy 40 at the best bid', run: () => send({ side: 'BUY', orderType: 'LIMIT', qty: 40, price: suggested('BUY', 'LIMIT') }) },
    {
      name: 'Set off a stop',
      detail: 'Protect 50, then drop 5%',
      run: () => {
        send({ side: 'SELL', orderType: 'STOP_MARKET', qty: 50, price: suggested('SELL', 'STOP_MARKET') });
        dispatch({ type: 'shock', bps: -500 });
        dispatch({ type: 'tick' });
      },
    },
    { name: 'Crash the engine', detail: 'Then bring it back', run: () => dispatch({ type: 'crash' }) },
  ];

  return (
    <Frame>
      <div ref={frame}>
        <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-3">
          <div>
            <p className="text-sm font-bold text-secondary">
              {STOCK.symbol} on {STOCK.exchange}, a simulated stock
            </p>
            <p className="flex items-baseline gap-3">
              <span className="text-4xl font-black tracking-tight tabular-nums">₹{price(last)}</span>
              <span className={`font-bold tabular-nums ${change < 0 ? 'text-danger' : 'text-good'}`}>
                {change < 0 ? '−' : '+'}
                {Math.abs(change).toFixed(2)}%
              </span>
            </p>
          </div>
          <div className="flex gap-2">
            <button type="button" onClick={() => setChoice(!running)} disabled={!engine} className="btn">
              {running ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />} {running ? 'Pause' : 'Run'}
            </button>
            <button
              type="button"
              onClick={() => dispatch({ type: 'reset', seed: Date.now() })}
              aria-label="Start again"
              title="Start again"
              className="btn px-3!"
            >
              <RotateCcw className="h-4 w-4" />
            </button>
          </div>
        </div>

        <div className="mt-5 grid grid-cols-2 gap-2 lg:grid-cols-4">
          {recipes.map((r) => (
            <button key={r.name} type="button" disabled={!engine} onClick={r.run} className="btn flex-col! items-start! gap-0! text-left">
              <span>{r.name}</span>
              <span className="text-xs font-medium text-secondary">{r.detail}</span>
            </button>
          ))}
        </div>

        <div className="mt-6 grid gap-6 lg:grid-cols-[5fr_7fr]">
          <div>
            <div className="mb-2 flex justify-between gap-2">
              <Label>Order book</Label>
              <p className="text-sm text-secondary">people, then market maker</p>
            </div>
            {engine ? (
              <>
                <Ladder rows={asks} side="SELL" />
                <p className="py-1.5 text-center text-sm text-secondary tabular-nums">
                  {asks[0] && bids[0] ? `Spread ₹${price(asks[0].price - bids[0].price)}` : 'One side is empty'}
                </p>
                <Ladder rows={bids} side="BUY" />
                <p aria-live="polite" className="mt-3 min-h-10 text-sm">
                  {sim.recovery && (
                    <>
                      <strong>{sim.recovery.identical ? 'Recovered, with every order in its old place.' : 'The recovered book is different.'}</strong>{' '}
                      {sim.recovery.snapshot === null ? 'No snapshot yet' : `Loaded snapshot ${sim.recovery.snapshot}`}, then replayed{' '}
                      {sim.recovery.replayed} command{sim.recovery.replayed === 1 ? '' : 's'}.
                    </>
                  )}
                </p>
              </>
            ) : (
              <div className="flex h-[25.6rem] flex-col justify-center rounded-2xl border-2 border-dashed border-strong p-6 sm:h-[24.4rem]">
                <p className="text-xl font-extrabold">The engine is down</p>
                <p className="mt-2 leading-relaxed">
                  The book lived in memory, so it’s gone. The database still has{' '}
                  {sim.snapshot ? `a snapshot from command ${sim.snapshot.ordinal}` : 'no snapshot'} and the {sim.log.length} command
                  {sim.log.length === 1 ? '' : 's'} since.
                </p>
                <button type="button" autoFocus onClick={() => dispatch({ type: 'recover' })} className="btn btn-primary mt-5 self-start">
                  <Power className="h-4 w-4" /> Recover it
                </button>
              </div>
            )}
          </div>

          <div className="min-w-0">
            <Chart sim={sim} />
            <div className="mt-3 flex flex-wrap gap-2" role="group" aria-label="Market scenario">
              {(Object.keys(SCENARIOS) as Scenario[]).map((s) => (
                <button key={s} type="button" aria-pressed={sim.market.scenario === s} disabled={!engine} onClick={() => dispatch({ type: 'scenario', scenario: s })} className="chip">
                  {SCENARIOS[s].name}
                </button>
              ))}
            </div>

            <form onSubmit={submit} noValidate className="mt-5 flex flex-wrap items-end gap-3">
              <div className="flex rounded-xl bg-elevated p-1" role="group" aria-label="Buy or sell">
                {(['BUY', 'SELL'] as const).map((s) => (
                  <button
                    key={s}
                    type="button"
                    aria-pressed={side === s}
                    onClick={() => {
                      setSide(s);
                      setLimit('');
                    }}
                    className={`line-${s === 'BUY' ? 'green' : 'red'} min-h-9 rounded-lg px-4 font-bold transition-colors ${
                      side === s ? 'accent-bg' : 'text-secondary hover:text-primary'
                    }`}
                  >
                    {s === 'BUY' ? 'Buy' : 'Sell'}
                  </button>
                ))}
              </div>
              <label className="text-sm font-bold">
                Type
                <select
                  value={orderType}
                  onChange={(e) => {
                    setOrderType(e.target.value as OrderType);
                    setLimit('');
                  }}
                  className="field mt-1 min-h-11!"
                >
                  {TYPES.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.name}
                    </option>
                  ))}
                </select>
              </label>
              <label className="w-20 text-sm font-bold">
                Shares
                <input inputMode="numeric" value={qty} onChange={(e) => setQty(e.target.value)} className="field mt-1 min-h-11!" />
              </label>
              {orderType !== 'MARKET' && (
                <label className="w-28 text-sm font-bold">
                  {orderType === 'LIMIT' ? 'Price' : 'Stop price'}
                  <input
                    inputMode="decimal"
                    value={limit}
                    placeholder={price(suggested(side, orderType))}
                    onChange={(e) => setLimit(e.target.value)}
                    className="field mt-1 min-h-11!"
                  />
                </label>
              )}
              <button type="submit" disabled={!engine} className="btn btn-primary">
                Send <ArrowRight className="arrow h-4 w-4" />
              </button>
            </form>

            <div aria-live="polite" className="mt-5 min-h-40 rounded-2xl accent-bg-soft p-4">
              <OrderResult sim={sim} />
            </div>
          </div>
        </div>

        <div className="mt-6 grid gap-6 border-t border-subtle pt-5 lg:grid-cols-[5fr_7fr]">
          <div>
            <Label>Command log, on disk before anyone gets an answer</Label>
            <Log log={sim.log} snapshot={sim.snapshot?.ordinal ?? null} />
          </div>
          <div>
            <Label>Your account</Label>
            <dl className="mt-2 flex flex-wrap gap-x-8 gap-y-2 tabular-nums">
              {[
                ['Cash to spend', formatInr(free.cash)],
                ['Shares', String(holding.shares)],
                ['Average cost', holding.shares ? price(Math.floor(holding.cost / holding.shares)) : '–'],
                ['Profit', formatInr(profit)],
              ].map(([k, v]) => (
                <div key={k}>
                  <dt className="text-sm text-secondary">{k}</dt>
                  <dd className="text-lg font-extrabold">{v}</dd>
                </div>
              ))}
            </dl>
            {yours.length > 0 && (
              <ul className="mt-3 flex flex-wrap gap-2" aria-label="Your open orders">
                {yours.map((o) => (
                  <li key={o.id} className="flex items-center gap-1 rounded-lg bg-elevated pl-3 font-mono text-sm">
                    {o.side === 'BUY' ? 'Buy' : 'Sell'} {remaining(o)} {o.type === 'LIMIT' ? `at ${price(o.price)}` : `stop ${price(o.stop)}`}
                    <button
                      type="button"
                      onClick={() => dispatch({ type: 'cancel', id: o.id })}
                      aria-label={`Cancel ${o.side === 'BUY' ? 'buy' : 'sell'} order for ${remaining(o)} shares`}
                      className="p-2.5 hover:text-danger"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>

        <p className="mt-5 text-sm text-secondary">
          This is TICKR’s matching and recovery logic, ported from Go to run in your browser. Like the real engine, it saves a snapshot every{' '}
          {SNAPSHOT_EVERY} commands.
        </p>
      </div>
    </Frame>
  );
};
