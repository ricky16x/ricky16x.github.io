import React, { useEffect, useState } from 'react';
import { ArrowRight, RotateCcw, Send } from 'lucide-react';
import {
  computeDeferraPlan,
  executeVerdisCommand,
  formatInrFromPaise,
  hashKeyToShard,
  matchLimitOrder,
  MatchResult,
  OrderLevel,
} from '../lib/engines';
import { encryptAesGcmFrame, sha256Hex } from '../lib/browser';

const Frame: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <div className="surface-card overflow-hidden rounded-3xl border-2">
    <div aria-hidden="true" className="h-2 bg-line" />
    <div className="p-4 sm:p-6">{children}</div>
  </div>
);

const Label: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <p className="text-sm font-bold text-secondary">{children}</p>
);

const price = (cents: number) => (cents / 100).toFixed(2);

/* ---------------------------------------------------------------- TICKR */

const START_BIDS: OrderLevel[] = [
  { priceCents: 18420, qty: 15 },
  { priceCents: 18400, qty: 30 },
  { priceCents: 18370, qty: 22 },
];
const START_ASKS: OrderLevel[] = [
  { priceCents: 18450, qty: 12 },
  { priceCents: 18480, qty: 25 },
  { priceCents: 18510, qty: 40 },
];

const BookSide: React.FC<{ title: string; levels: OrderLevel[]; max: number; tone: 'green' | 'red' }> = ({
  title,
  levels,
  max,
  tone,
}) => (
  <div className={`line-${tone} min-w-0`}>
    <p className="mb-2 font-bold accent-text">{title}</p>
    <ul className="max-h-52 space-y-1.5 overflow-y-auto">
      {levels.length === 0 && <li className="py-2 text-sm text-secondary">Empty</li>}
      {levels.map((l) => (
        <li key={l.priceCents} className="animate-line-in relative flex justify-between overflow-hidden rounded-lg bg-elevated px-3 py-1.5 font-mono text-sm">
          <span
            aria-hidden="true"
            className="absolute inset-y-0 left-0 bg-line opacity-25 transition-[width] duration-500"
            style={{ width: `${(l.qty / max) * 100}%` }}
          />
          <span className="relative font-semibold">{price(l.priceCents)}</span>
          <span className="relative">{l.qty}</span>
        </li>
      ))}
    </ul>
  </div>
);

export const TickrPlayground: React.FC = () => {
  const [book, setBook] = useState({ bids: START_BIDS, asks: START_ASKS });
  const [side, setSide] = useState<'BUY' | 'SELL'>('BUY');
  const [priceStr, setPriceStr] = useState('184.80');
  const [qtyStr, setQtyStr] = useState('20');
  const [seq, setSeq] = useState(0);
  const [last, setLast] = useState<{ side: string; limit: number; result: MatchResult } | null>(null);

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const cents = Math.max(100, Math.min(1_000_000, Math.round((Number(priceStr) || 184.5) * 100)));
    const qty = Math.max(1, Math.min(100, Math.round(Number(qtyStr) || 1)));
    setPriceStr(price(cents));
    setQtyStr(String(qty));
    const result = matchLimitOrder(book.bids, book.asks, side, cents, qty);
    setBook({ bids: result.bids, asks: result.asks });
    setLast({ side, limit: cents, result });
    setSeq((s) => s + 1);
  };

  const max = Math.max(...[...book.bids, ...book.asks].map((l) => l.qty), 1);

  return (
    <Frame>
      <form onSubmit={submit} className="flex flex-wrap items-end gap-3">
        <div className="flex rounded-xl bg-elevated p-1" role="group" aria-label="Order side">
          {(['BUY', 'SELL'] as const).map((s) => (
            <button
              key={s}
              type="button"
              aria-pressed={side === s}
              onClick={() => setSide(s)}
              className={`line-${s === 'BUY' ? 'green' : 'red'} rounded-lg px-5 py-2 font-bold transition-colors ${
                side === s ? 'accent-bg' : 'text-secondary hover:text-primary'
              }`}
            >
              {s === 'BUY' ? 'Buy' : 'Sell'}
            </button>
          ))}
        </div>
        <label className="w-28 text-sm font-bold">
          Price
          <input type="number" min={1} max={10000} step={0.1} value={priceStr} onChange={(e) => setPriceStr(e.target.value)} className="field mt-1" />
        </label>
        <label className="w-24 text-sm font-bold">
          Quantity
          <input type="number" min={1} max={100} value={qtyStr} onChange={(e) => setQtyStr(e.target.value)} className="field mt-1" />
        </label>
        <button type="submit" className="btn btn-primary">
          Place order <ArrowRight className="arrow h-4 w-4" />
        </button>
        <button
          type="button"
          onClick={() => {
            setBook({ bids: START_BIDS, asks: START_ASKS });
            setLast(null);
            setSeq(0);
          }}
          aria-label="Reset the order book"
          title="Reset the order book"
          className="btn px-3!"
        >
          <RotateCcw className="h-4 w-4" />
        </button>
      </form>

      <div className="mt-6 grid gap-6 lg:grid-cols-[3fr_2fr]">
        <div className="grid grid-cols-2 gap-3 sm:gap-5">
          <BookSide title="Buyers" levels={book.bids} max={max} tone="green" />
          <BookSide title="Sellers" levels={book.asks} max={max} tone="red" />
        </div>
        <div aria-live="polite" className="rounded-2xl accent-bg-soft p-4">
          {last ? (
            <div key={seq} className="animate-line-in">
              <p className="text-lg font-extrabold">
                {last.result.filledQty > 0
                  ? `Filled ${last.result.filledQty} at ${price(last.result.avgExecPriceCents)} average`
                  : 'No match yet'}
              </p>
              <ul className="mt-2 space-y-1 font-mono text-sm">
                {last.result.fills.map((f) => (
                  <li key={f.priceCents}>
                    {f.qty} × {price(f.priceCents)}
                  </li>
                ))}
              </ul>
              {last.result.restingQty > 0 && (
                <p className="mt-2">
                  {last.result.restingQty} waiting in the book at {price(last.limit)}.
                </p>
              )}
              <p className="mt-3 text-sm text-secondary">
                Command #{seq}, sent to Kafka topic {last.result.filledQty > 0 ? 'tickr.orders.matched' : 'tickr.book.resting'} in the real system.
              </p>
            </div>
          ) : (
            <p>
              A buy at <strong>184.80</strong> for 20 sweeps two price levels: 12 at 184.50, then 8 at 184.80.
            </p>
          )}
        </div>
      </div>
    </Frame>
  );
};

/* ------------------------------------------------------------ Verdis-Go */

const SAMPLES = ['GET user:1', 'INCR visits', 'SET session:9 ok EX 15', 'DEL user:1', 'KEYS *'];

export const VerdisPlayground: React.FC = () => {
  const [store, setStore] = useState(
    () => new Map([['user:1', 'rounak'], ['visits', '42'], ['mode', '16-way']])
  );
  const [expiry, setExpiry] = useState<Record<string, number>>({});
  const [now, setNow] = useState(() => Date.now());
  const [input, setInput] = useState('SET merchant:101 active');
  const [last, setLast] = useState<{ wireIn: string; wireOut: string; shard: number | null; key?: string; n: number } | null>(null);

  const hasExpiry = Object.keys(expiry).length > 0;

  // Keys set with EX really do expire
  useEffect(() => {
    if (!hasExpiry) return;
    const id = window.setInterval(() => {
      const t = Date.now();
      setNow(t);
      const dead = Object.keys(expiry).filter((k) => expiry[k] <= t);
      if (dead.length === 0) return;
      setExpiry((prev) => Object.fromEntries(Object.entries(prev).filter(([k]) => !dead.includes(k))));
      setStore((prev) => new Map([...prev].filter(([k]) => !dead.includes(k))));
    }, 250);
    return () => window.clearInterval(id);
  }, [expiry, hasExpiry]);

  const run = (raw: string) => {
    const res = executeVerdisCommand(store, raw);
    const isSet = /^\s*set\s/i.test(raw);
    const t = Date.now();
    setNow(t);
    setExpiry((prev) => {
      // Deleting a key, or setting it again without EX, clears its timer
      const next = Object.fromEntries(
        Object.entries(prev).filter(([k]) => res.nextStore.has(k) && !(isSet && k === res.key))
      );
      if (res.key && res.ttlSeconds) next[res.key] = t + res.ttlSeconds * 1000;
      return next;
    });
    setStore(res.nextStore);
    setLast((prev) => ({ wireIn: res.wireIn, wireOut: res.wireOut, shard: res.shard, key: res.key, n: (prev?.n ?? 0) + 1 }));
  };

  const byShard = Array.from({ length: 16 }, (_, i) => [...store.keys()].filter((k) => hashKeyToShard(k) === i));

  return (
    <Frame>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          run(input);
        }}
        className="flex gap-2"
      >
        <label htmlFor="verdis-cmd-input" className="sr-only">Command</label>
        <input id="verdis-cmd-input" value={input} onChange={(e) => setInput(e.target.value)} placeholder="SET key value EX 30" spellCheck={false} autoComplete="off" className="field" />
        <button type="submit" className="btn btn-primary shrink-0">
          <Send className="h-4 w-4" /> Send
        </button>
      </form>
      <div className="mt-3 flex flex-wrap gap-2">
        {SAMPLES.map((sample) => (
          <button
            key={sample}
            type="button"
            onClick={() => {
              setInput(sample);
              run(sample);
            }}
            className="chip font-mono text-[0.8rem]!"
          >
            {sample}
          </button>
        ))}
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-[3fr_2fr]">
        <div>
          <Label>16 shards, each with its own lock</Label>
          <div className="mt-2 grid grid-cols-4 gap-2 sm:grid-cols-8 lg:grid-cols-4 xl:grid-cols-8">
            {byShard.map((keys, i) => {
              const hit = last?.shard === i;
              return (
                <div
                  key={hit ? `${i}-${last.n}` : i}
                  className={`flex aspect-square flex-col items-center justify-center rounded-xl border-2 text-center ${
                    hit ? 'accent-border animate-cell-flash' : 'border-transparent'
                  } ${keys.length ? 'accent-bg-soft' : 'bg-elevated'}`}
                  title={keys.join(', ') || 'No keys'}
                >
                  <span className="text-xs text-secondary">{i}</span>
                  <span className="text-lg font-extrabold">{keys.length}</span>
                </div>
              );
            })}
          </div>
          <ul className="mt-4 flex flex-wrap gap-2 font-mono text-sm" aria-label="Stored keys">
            {[...store].map(([k, v]) => (
              <li key={k} className="animate-line-in rounded-lg bg-elevated px-2.5 py-1 break-all">
                {k} = {v}
                {expiry[k] && <span className="ml-2 font-semibold text-warn">{Math.max(0, Math.ceil((expiry[k] - now) / 1000))}s left</span>}
              </li>
            ))}
          </ul>
        </div>
        <div aria-live="polite" className="rounded-2xl accent-bg-soft p-4">
          {last ? (
            <div key={last.n} className="animate-line-in">
              <Label>Bytes sent</Label>
              <p className="mt-1 font-mono text-sm break-all">{last.wireIn || '(nothing)'}</p>
              <div className="mt-4"><Label>Bytes received</Label></div>
              <p className="mt-1 font-mono text-sm font-semibold break-all accent-text">{last.wireOut}</p>
              {last.wireOut.startsWith('$-1') && <p className="mt-1 text-sm">That means the key doesn’t exist.</p>}
              {last.shard !== null && (
                <p className="mt-4 break-words">
                  <strong>{last.key}</strong> hashes to shard <strong>{last.shard}</strong>.
                </p>
              )}
            </div>
          ) : (
            <p>Press Send, or pick an example. You’ll see the raw RESP bytes and the shard that lights up.</p>
          )}
        </div>
      </div>
    </Frame>
  );
};

/* -------------------------------------------------------------- Deferra */

export const DeferraPlayground: React.FC = () => {
  const [amount, setAmount] = useState(5000);
  const [tenure, setTenure] = useState<3 | 6 | 12>(3);
  const [creditScore, setCreditScore] = useState(740);
  const [key, setKey] = useState('');
  const plan = computeDeferraPlan(amount, tenure, creditScore);

  useEffect(() => {
    let cancelled = false;
    sha256Hex(`deferra:m101:${plan.amountPaise}:${tenure}`)
      .then((res) => {
        if (!cancelled) setKey(`${res.isRealSha256 ? 'sha256' : 'fnv1a'}:${res.hex.slice(0, 16)}`);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [plan.amountPaise, tenure]);

  return (
    <Frame>
      <div className="grid gap-6 md:grid-cols-3">
        <label className="block text-sm font-bold">
          Purchase amount
          <span className="block text-2xl font-extrabold">{formatInrFromPaise(plan.amountPaise)}</span>
          <input type="range" min={2000} max={60000} step={500} value={amount} onChange={(e) => setAmount(Number(e.target.value))} className="mt-2 w-full" />
        </label>
        <label className="block text-sm font-bold">
          Credit score
          <span className="block text-2xl font-extrabold">{creditScore}</span>
          <input type="range" min={550} max={850} step={10} value={creditScore} onChange={(e) => setCreditScore(Number(e.target.value))} className="mt-2 w-full" />
        </label>
        <div className="text-sm font-bold">
          Pay over
          <div className="mt-2 flex gap-2" role="group" aria-label="Number of months">
            {([3, 6, 12] as const).map((t) => (
              <button key={t} type="button" aria-pressed={tenure === t} onClick={() => setTenure(t)} className="chip min-h-11! flex-1 justify-center">
                {t} months
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-[3fr_2fr]">
        <div>
          <p aria-live="polite" className={`line-${plan.approved ? 'green' : 'red'} inline-block rounded-full accent-bg px-4 py-1.5 font-bold`}>
            {plan.approved
              ? 'Approved'
              : creditScore < 650
                ? 'Declined: score is below 650'
                : 'Declined: amount is over ₹50,000'}
          </p>
          <div className={`mt-4 transition-opacity duration-300 ${plan.approved ? '' : 'opacity-30'}`}>
            <Label>Instalments</Label>
            <ol className="mt-2 flex h-32 items-end gap-1.5">
              {plan.schedulePaise.map((paise, i) => (
                <li
                  key={i}
                  title={`Month ${i + 1}: ${formatInrFromPaise(paise)}`}
                  className="flex flex-1 items-end justify-center rounded-t-lg bg-line pb-1 text-xs font-bold text-[var(--on-line)] transition-[height] duration-500"
                  style={{ height: `${25 + 75 * Math.min(1, paise / (plan.amountPaise / 3))}%`, transitionDelay: `${i * 25}ms` }}
                >
                  {i + 1}
                </li>
              ))}
            </ol>
            <p className="mt-3">
              {plan.remainderPaise === 0
                ? `${tenure} payments of ${formatInrFromPaise(plan.baseEmiPaise)}.`
                : `${tenure - 1} payments of ${formatInrFromPaise(plan.baseEmiPaise)}, then one of ${formatInrFromPaise(plan.finalEmiPaise)}.`}{' '}
              <span className="text-secondary">
                They add up to {formatInrFromPaise(plan.totalScheduledPaise)}, with no rounding drift.
              </span>
            </p>
          </div>
        </div>
        <div className="rounded-2xl accent-bg-soft p-4">
          <Label>Ledger entries</Label>
          {plan.approved ? (
            <table className="mt-2 w-full text-sm">
              <tbody>
                <tr>
                  <td className="py-1.5">Debit: customer owes</td>
                  <td className="text-right font-mono font-semibold">{formatInrFromPaise(plan.amountPaise)}</td>
                </tr>
                <tr className="border-t-2 border-subtle">
                  <td className="py-1.5">Credit: merchant payout</td>
                  <td className="text-right font-mono font-semibold">{formatInrFromPaise(plan.amountPaise)}</td>
                </tr>
              </tbody>
            </table>
          ) : (
            <p className="mt-2 text-sm">Nothing is written when an application is declined.</p>
          )}
          <div className="mt-5"><Label>Idempotency key</Label></div>
          <p className="mt-1 font-mono text-sm break-all">{key || '…'}</p>
          <p className="mt-2 text-sm text-secondary">
            The same request always produces the same key, so a retry can’t charge anyone twice.
          </p>
        </div>
      </div>
    </Frame>
  );
};

/* ----------------------------------------------------------- CipherChat */

type CipherFrame = Awaited<ReturnType<typeof encryptAesGcmFrame>>;

const FramePart: React.FC<{ tone: string; name: string; value: string }> = ({ tone, name, value }) => (
  <div className={`line-${tone} border-l-[6px] accent-border pl-3`}>
    <p className="text-sm font-bold accent-text">{name}</p>
    <p className="font-mono text-sm leading-relaxed break-all">{value.match(/^[0-9a-f]+$/) ? value.match(/.{1,2}/g)!.join(' ') : value}</p>
  </div>
);

export const CipherChatPlayground: React.FC = () => {
  const [plaintext, setPlaintext] = useState('Meet at Rajiv Chowk at 6');
  const [room, setRoom] = useState('systems-sec');
  const [frame, setFrame] = useState<CipherFrame | null>(null);

  useEffect(() => {
    let cancelled = false;
    encryptAesGcmFrame(plaintext, room)
      .then((res) => {
        if (!cancelled) setFrame(res);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [plaintext, room]);

  return (
    <Frame>
      <div className="grid gap-4 sm:grid-cols-[1fr_2fr]">
        <label className="text-sm font-bold">
          Room
          <input value={room} onChange={(e) => setRoom(e.target.value)} placeholder="Room name" className="field mt-1" />
        </label>
        <label className="text-sm font-bold">
          Message
          <input value={plaintext} maxLength={200} onChange={(e) => setPlaintext(e.target.value)} placeholder="Type something secret" className="field mt-1" />
        </label>
      </div>
      {frame && (
        <div className="mt-6 grid gap-6 lg:grid-cols-[3fr_2fr]">
          <div className="space-y-4">
            <FramePart tone="orange" name="Nonce, random every time" value={frame.ivHex} />
            <FramePart tone="violet" name="Encrypted message" value={frame.ciphertextHex} />
            <FramePart tone="green" name="Authentication tag" value={frame.tagHex} />
          </div>
          <div className="rounded-2xl accent-bg-soft p-4 text-sm leading-relaxed">
            <p>
              Anyone watching the network sees <strong>{frame.cipherPlusTagBytes} bytes</strong> and can’t read any of them. Changing even
              one makes the tag check fail.
            </p>
            <p className="mt-3">
              The label <code className="font-mono font-semibold break-all">{frame.aad}</code> is authenticated too, so a
              message can’t be replayed into another room.
            </p>
            <p className="mt-3 text-secondary">{frame.kdfLabel}</p>
          </div>
        </div>
      )}
    </Frame>
  );
};
