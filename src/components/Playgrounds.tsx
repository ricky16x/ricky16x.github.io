import React, { useEffect, useRef, useState } from 'react';
import { Play, RotateCcw, Lock, Database, Layers, Activity } from 'lucide-react';
import {
  computeDeferraPlan,
  executeVerdisCommand,
  formatInrFromPaise,
  hashKeyToShard,
  matchLimitOrder,
  OrderLevel,
} from '../lib/engines';
import { encryptAesGcmFrame, sha256Hex } from '../lib/browser';

export const TickrPlayground: React.FC = () => {
  const [bids, setBids] = useState<OrderLevel[]>([
    { priceCents: 18420, qty: 15 },
    { priceCents: 18400, qty: 30 },
  ]);
  const [asks, setAsks] = useState<OrderLevel[]>([
    { priceCents: 18450, qty: 12 },
    { priceCents: 18480, qty: 25 },
  ]);
  const [side, setSide] = useState<'BUY' | 'SELL'>('BUY');
  const [priceStr, setPriceStr] = useState('18450');
  const [qtyStr, setQtyStr] = useState('8');
  const [seq, setSeq] = useState(1042);
  const [lastMatch, setLastMatch] = useState<{
    filled: number;
    execPrice: number;
    topic: string;
    hash: string;
    hashLabel: string;
  } | null>(null);
  const requestSeqRef = useRef(0);

  const submitOrder = async () => {
    const parsedPrice = Math.max(100, Math.min(1000000, Math.round(Number(priceStr) || 18450)));
    const parsedQty = Math.max(1, Math.min(100, Math.round(Number(qtyStr) || 1)));
    setPriceStr(String(parsedPrice));
    setQtyStr(String(parsedQty));

    const nextSeq = seq + 1;
    const reqId = ++requestSeqRef.current;
    setSeq(nextSeq);

    const res = matchLimitOrder(bids, asks, side, parsedPrice, parsedQty);
    setBids(res.bids);
    setAsks(res.asks);

    try {
      const digest = await sha256Hex(`tickr:${nextSeq}:${side}:${parsedPrice}:${parsedQty}`);
      if (reqId !== requestSeqRef.current) return;
      setLastMatch({
        filled: res.filledQty,
        execPrice: res.avgExecPriceCents,
        topic:
          res.filledQty > 0
            ? `tickr.orders.matched [p${nextSeq % 15}/15]`
            : `tickr.book.resting [p${nextSeq % 15}/15]`,
        hash: digest.hex.slice(0, 24),
        hashLabel: digest.isRealSha256 ? 'SHA-256' : 'FNV-1a (non-HTTPS)',
      });
    } catch {
      // Ignore WebCrypto errors
    }
  };

  return (
    <div className="elevated-box rounded-xl border p-4">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b pb-3" style={{ borderColor: 'var(--border-subtle)' }}>
        <div className="flex items-center gap-2 font-mono text-xs font-semibold accent-text">
          <Activity className="h-3.5 w-3.5" />
          <span>Interactive Simulation — Single-Writer Actor Engine (int64 Cents)</span>
        </div>
        <span className="font-mono text-xs text-secondary">cmd_log seq #{seq}</span>
      </div>

      <div className="mt-3 flex flex-wrap items-end gap-2">
        <div className="surface-card flex rounded-lg border p-0.5 font-mono text-xs">
          <button
            type="button"
            aria-pressed={side === 'BUY'}
            onClick={() => setSide('BUY')}
            className={`btn-press rounded-md px-3 py-1 transition ${
              side === 'BUY' ? 'accent-bg font-semibold' : 'text-secondary hover:text-primary'
            }`}
          >
            BUY
          </button>
          <button
            type="button"
            aria-pressed={side === 'SELL'}
            onClick={() => setSide('SELL')}
            className={`btn-press rounded-md px-3 py-1 transition ${
              side === 'SELL' ? 'accent-bg font-semibold' : 'text-secondary hover:text-primary'
            }`}
          >
            SELL
          </button>
        </div>

        <label className="font-mono text-xs text-secondary">
          Price (cents)
          <input
            type="number"
            min={100}
            max={1000000}
            step={10}
            value={priceStr}
            onChange={(e) => setPriceStr(e.target.value)}
            className="surface-card mt-1 block w-28 rounded-lg border px-2.5 py-1 text-xs text-primary outline-none"
          />
        </label>

        <label className="font-mono text-xs text-secondary">
          Qty (1–100)
          <input
            type="number"
            min={1}
            max={100}
            value={qtyStr}
            onChange={(e) => setQtyStr(e.target.value)}
            className="surface-card mt-1 block w-24 rounded-lg border px-2.5 py-1 text-xs text-primary outline-none"
          />
        </label>

        <button
          type="button"
          onClick={submitOrder}
          className="accent-bg btn-press inline-flex items-center gap-1.5 rounded-lg px-3.5 py-1.5 font-mono text-xs font-semibold transition hover:opacity-90"
        >
          <Play className="h-3 w-3" />
          <span>Match Order</span>
        </button>
      </div>

      <div className="mt-3 grid gap-3 md:grid-cols-2">
        <div className="surface-card rounded-lg border p-3 font-mono text-xs">
          <div className="mb-1.5 text-secondary">ORDER BOOK (MULTI-LEVEL SWEEP)</div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <div className="secondary-accent-text font-semibold">BIDS ({bids.length})</div>
              <div className="mt-1 max-h-24 space-y-0.5 overflow-y-auto">
                {bids.map((b, i) => (
                  <div key={i} className="flex justify-between text-primary">
                    <span>{b.priceCents}¢</span>
                    <span>×{b.qty}</span>
                  </div>
                ))}
              </div>
            </div>
            <div>
              <div className="accent-text font-semibold">ASKS ({asks.length})</div>
              <div className="mt-1 max-h-24 space-y-0.5 overflow-y-auto">
                {asks.map((a, i) => (
                  <div key={i} className="flex justify-between text-primary">
                    <span>{a.priceCents}¢</span>
                    <span>×{a.qty}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>

        <div className="surface-card rounded-lg border p-3 font-mono text-xs text-primary">
          <div className="text-secondary">OUTBOX &amp; LEDGER EVENT</div>
          {lastMatch ? (
            <>
              <div className="mt-1.5">
                Status:{' '}
                <span className={lastMatch.filled > 0 ? 'secondary-accent-text font-semibold' : 'accent-text'}>
                  {lastMatch.filled > 0
                    ? `FILLED ${lastMatch.filled} @ ${lastMatch.execPrice}¢`
                    : `RESTING @ ${lastMatch.execPrice}¢`}
                </span>
              </div>
              <div className="mt-1 text-secondary">Kafka: {lastMatch.topic}</div>
              <div className="mt-1 break-all text-secondary">
                {lastMatch.hashLabel}: {lastMatch.hash}
              </div>
            </>
          ) : (
            <p className="mt-2 text-secondary">
              Submit a BUY or SELL order to run the matching engine.
            </p>
          )}
        </div>
      </div>
    </div>
  );
};

export const VerdisPlayground: React.FC = () => {
  const [store, setStore] = useState<Map<string, string>>(
    () =>
      new Map([
        ['user:1', 'rounak'],
        ['visits', '42'],
        ['shard:mode', '16-way'],
      ])
  );
  const [cmdInput, setCmdInput] = useState('SET merchant:101 active');
  const [lastWire, setLastWire] = useState<{
    wireIn: string;
    wireOut: string;
    shard: number | null;
    key?: string;
  } | null>(null);

  const runResp = (raw: string) => {
    const res = executeVerdisCommand(store, raw);
    setStore(res.nextStore);
    setLastWire({
      wireIn: res.wireIn,
      wireOut: res.wireOut,
      shard: res.shard,
      key: res.key,
    });
  };

  const shardCounts = Array.from({ length: 16 }, (_, idx) =>
    Array.from(store.keys()).filter((k) => hashKeyToShard(k) === idx).length
  );

  return (
    <div className="elevated-box rounded-xl border p-4">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b pb-3" style={{ borderColor: 'var(--border-subtle)' }}>
        <div className="flex items-center gap-2 font-mono text-xs font-semibold accent-text">
          <Database className="h-3.5 w-3.5" />
          <span>Interactive Simulation — RESP &amp; 16-Shard Router (FNV-1a)</span>
        </div>
        <div className="flex flex-wrap gap-1.5">
          {['GET user:1', 'INCR visits', 'SET cache:ok true EX 60', 'KEYS *'].map((sample) => (
            <button
              key={sample}
              type="button"
              onClick={() => {
                setCmdInput(sample);
                runResp(sample);
              }}
              className="surface-card btn-press rounded border px-2 py-0.5 font-mono text-xs text-primary transition hover:border-current"
            >
              {sample}
            </button>
          ))}
        </div>
      </div>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          runResp(cmdInput);
        }}
        className="mt-3 flex gap-2"
      >
        <label htmlFor="verdis-cmd-input" className="sr-only">
          RESP command
        </label>
        <input
          id="verdis-cmd-input"
          type="text"
          value={cmdInput}
          onChange={(e) => setCmdInput(e.target.value)}
          className="surface-card w-full rounded-lg border px-3 py-1.5 font-mono text-xs text-primary outline-none"
          placeholder="SET key value [EX seconds]"
        />
        <button
          type="submit"
          className="accent-bg btn-press inline-flex shrink-0 items-center gap-1.5 rounded-lg px-3 py-1.5 font-mono text-xs font-semibold transition hover:opacity-90"
        >
          <Play className="h-3 w-3" />
          <span>Send RESP</span>
        </button>
      </form>

      <div className="mt-3 grid gap-3 md:grid-cols-2">
        <div className="surface-card rounded-lg border p-3 font-mono text-xs">
          {lastWire ? (
            <>
              <div className="text-secondary">WIRE REQUEST (UTF-8 BYTES)</div>
              <div className="mt-1 break-all text-primary">{lastWire.wireIn}</div>
              <div className="mt-2.5 text-secondary">SERVER RESPONSE</div>
              <div className="secondary-accent-text mt-1 break-all">{lastWire.wireOut}</div>
            </>
          ) : (
            <p className="text-secondary">
              Run a RESP command above or click a sample to inspect wire bytes.
            </p>
          )}
        </div>

        <div className="surface-card rounded-lg border p-3">
          <div className="mb-2 flex items-center justify-between font-mono text-xs text-secondary">
            <span>16-WAY SHARD MAP (FNV-1A)</span>
            {lastWire?.shard !== null && lastWire?.shard !== undefined && (
              <span className="accent-text">
                {lastWire.key} → shard[{lastWire.shard}]
              </span>
            )}
          </div>
          <div className="grid grid-cols-4 gap-1.5 sm:grid-cols-8">
            {shardCounts.map((count, idx) => {
              const active = lastWire?.shard === idx;
              return (
                <div
                  key={idx}
                  className={`rounded border px-1.5 py-1 text-center font-mono text-xs transition ${
                    active ? 'accent-border accent-bg-soft text-primary' : 'elevated-box text-secondary'
                  }`}
                >
                  <div>S{idx}</div>
                  <div>{count} {count === 1 ? 'key' : 'keys'}</div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};

export const DeferraPlayground: React.FC = () => {
  const [amount, setAmount] = useState(5000);
  const [tenure, setTenure] = useState<3 | 6 | 12>(3);
  const [creditScore, setCreditScore] = useState(740);
  const [txCount, setTxCount] = useState(1);
  const [idemInfo, setIdemInfo] = useState<{ hex: string; isRealSha256: boolean }>({
    hex: 'computing...',
    isRealSha256: true,
  });

  const plan = computeDeferraPlan(amount, tenure, creditScore);

  useEffect(() => {
    let cancelled = false;
    sha256Hex(`deferra:m101:${plan.amountPaise}:${tenure}:${txCount}`)
      .then((res) => {
        if (!cancelled) setIdemInfo({ hex: res.hex.slice(0, 16), isRealSha256: res.isRealSha256 });
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [plan.amountPaise, tenure, txCount]);

  return (
    <div className="elevated-box rounded-xl border p-4">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b pb-3" style={{ borderColor: 'var(--border-subtle)' }}>
        <div className="flex items-center gap-2 font-mono text-xs font-semibold accent-text">
          <Layers className="h-3.5 w-3.5" />
          <span>Interactive Simulation — Integer-Paise BNPL &amp; Double-Entry Ledger</span>
        </div>
        <button
          type="button"
          onClick={() => setTxCount((c) => c + 1)}
          className="surface-card btn-press inline-flex items-center gap-1 rounded border px-2 py-0.5 font-mono text-xs text-primary transition hover:border-current"
        >
          <RotateCcw className="h-3 w-3" />
          <span>New Idempotency Key</span>
        </button>
      </div>

      <div className="mt-3 grid gap-3 sm:grid-cols-3">
        <label className="block font-mono text-xs text-secondary">
          Amount: <span className="text-primary">{formatInrFromPaise(plan.amountPaise)}</span>
          <input
            type="range"
            min={2000}
            max={60000}
            step={500}
            value={amount}
            onChange={(e) => setAmount(Number(e.target.value))}
            className="mt-1.5 w-full"
            style={{ accentColor: 'var(--accent)' }}
          />
        </label>

        <label className="block font-mono text-xs text-secondary">
          Credit Score: <span className="text-primary">{creditScore}</span>
          <input
            type="range"
            min={550}
            max={850}
            step={10}
            value={creditScore}
            onChange={(e) => setCreditScore(Number(e.target.value))}
            className="mt-1.5 w-full"
            style={{ accentColor: 'var(--accent)' }}
          />
        </label>

        <div className="font-mono text-xs text-secondary">
          <div>EMI Tenure</div>
          <div className="mt-1.5 flex gap-1.5">
            {([3, 6, 12] as const).map((t) => (
              <button
                key={t}
                type="button"
                aria-pressed={tenure === t}
                onClick={() => setTenure(t)}
                className={`btn-press flex-1 rounded border py-1 text-xs transition ${
                  tenure === t
                    ? 'accent-border accent-bg-soft text-primary font-semibold'
                    : 'surface-card text-secondary hover:border-current hover:text-primary'
                }`}
              >
                {t}m
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="mt-3 grid gap-3 md:grid-cols-2">
        <div className="surface-card rounded-lg border p-3 font-mono text-xs">
          <div className="flex items-center justify-between">
            <span className="text-secondary">15-RULE CREDIT &amp; LEDGER</span>
            <span className={plan.approved ? 'secondary-accent-text font-semibold' : 'danger-text font-semibold'}>
              {plan.approved ? 'APPROVED' : 'DECLINED'}
            </span>
          </div>
          {plan.approved ? (
            <div className="mt-2 space-y-1 text-primary">
              <div>DR User_BNPL_Receivable &nbsp; {formatInrFromPaise(plan.amountPaise)}</div>
              <div>CR Merchant_Escrow_Pay &nbsp; {formatInrFromPaise(plan.amountPaise)}</div>
              <div className="pt-1 text-secondary">
                {tenure - 1}× {formatInrFromPaise(plan.baseEmiPaise)} + final{' '}
                {formatInrFromPaise(plan.finalEmiPaise)} (drift = {plan.driftPaise}p)
              </div>
            </div>
          ) : (
            <div className="danger-text mt-2">
              Rejected by scoring rule: score &lt; 650 or amount &gt; ₹50,000 limit.
            </div>
          )}
        </div>

        <div className="surface-card rounded-lg border p-3 font-mono text-xs">
          <div className="text-secondary">OUTBOX + SKIP LOCKED WORKER</div>
          <pre className="mt-1.5 overflow-x-auto text-primary">
            {JSON.stringify(
              {
                idempotency_key: `${idemInfo.isRealSha256 ? 'sha256' : 'fnv1a'}:${idemInfo.hex}`,
                amount_paise: plan.amountPaise,
                event: plan.approved ? 'bnpl.order.settled' : 'bnpl.order.rejected',
                worker: 'FOR UPDATE SKIP LOCKED',
              },
              null,
              2
            )}
          </pre>
        </div>
      </div>
    </div>
  );
};

export const CipherChatPlayground: React.FC = () => {
  const [plaintext, setPlaintext] = useState('hello from tcp room #4');
  const [room, setRoom] = useState('systems-sec');
  const [frame, setFrame] = useState<{
    ivHex: string;
    ciphertextHex: string;
    tagHex: string;
    aad: string;
    cipherPlusTagBytes: number;
    kdfLabel: string;
  }>({
    ivHex: '...',
    ciphertextHex: '...',
    tagHex: '...',
    aad: 'room=systems-sec',
    cipherPlusTagBytes: 38,
    kdfLabel: 'Demo HKDF-SHA256 (public room key) → AES-256-GCM',
  });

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
    <div className="elevated-box rounded-xl border p-4">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b pb-2.5 font-mono text-xs" style={{ borderColor: 'var(--border-subtle)' }}>
        <span className="flex items-center gap-2 font-semibold accent-text">
          <Lock className="h-3.5 w-3.5" />
          <span>Interactive Simulation — WebCrypto AES-256-GCM Frame</span>
        </span>
        <span className="text-secondary">{frame.kdfLabel}</span>
      </div>

      <div className="mt-3 grid gap-2 sm:grid-cols-3">
        <label className="sr-only" htmlFor="cipher-room">
          Room ID
        </label>
        <input
          id="cipher-room"
          type="text"
          value={room}
          onChange={(e) => setRoom(e.target.value)}
          placeholder="Room ID (AAD)"
          className="surface-card rounded-lg border px-3 py-1.5 font-mono text-xs text-primary outline-none"
        />
        <label className="sr-only" htmlFor="cipher-msg">
          Message payload
        </label>
        <input
          id="cipher-msg"
          type="text"
          value={plaintext}
          onChange={(e) => setPlaintext(e.target.value)}
          placeholder="Message payload..."
          className="surface-card rounded-lg border px-3 py-1.5 font-mono text-xs text-primary outline-none sm:col-span-2"
        />
      </div>

      <div className="surface-card mt-3 rounded-lg border p-3 font-mono text-xs text-primary">
        <div className="text-secondary">
          AAD: <span className="text-primary">{frame.aad}</span> • Payload+Tag:{' '}
          <span className="text-primary">{frame.cipherPlusTagBytes} bytes</span>
        </div>
        <div className="mt-1.5 break-all">
          <span className="accent-text">[0x01 | len={frame.cipherPlusTagBytes}B | iv={frame.ivHex}]</span>{' '}
          <span className="secondary-accent-text">{frame.ciphertextHex}</span>{' '}
          <span className="text-secondary">[tag={frame.tagHex}]</span>
        </div>
      </div>
    </div>
  );
};
