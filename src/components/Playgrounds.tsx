import React, { useState } from 'react';
import { Play, RotateCcw, Lock, Database, Layers, Activity } from 'lucide-react';

interface OrderLevel {
  priceCents: number;
  qty: number;
}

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
  const [priceCents, setPriceCents] = useState(18450);
  const [qty, setQty] = useState(8);
  const [seq, setSeq] = useState(1042);
  const [lastMatch, setLastMatch] = useState<{
    filled: number;
    execPrice: number;
    topic: string;
    hash: string;
  }>({
    filled: 10,
    execPrice: 18440,
    topic: 'tickr.orders.matched [p3/15]',
    hash: '9f86d081884c7d65',
  });

  const submitOrder = () => {
    const nextSeq = seq + 1;
    setSeq(nextSeq);
    const pseudoSha = ((nextSeq * 2654435761) >>> 0).toString(16).padStart(8, '0') + 'a4c1e90b';

    if (side === 'BUY') {
      const bestAsk = asks[0];
      if (bestAsk && priceCents >= bestAsk.priceCents) {
        const filled = Math.min(qty, bestAsk.qty);
        const remAsk = bestAsk.qty - filled;
        const remQty = qty - filled;
        setAsks((prev) =>
          remAsk > 0 ? [{ ...bestAsk, qty: remAsk }, ...prev.slice(1)] : prev.slice(1)
        );
        if (remQty > 0) {
          setBids((prev) =>
            [{ priceCents, qty: remQty }, ...prev].sort((a, b) => b.priceCents - a.priceCents).slice(0, 4)
          );
        }
        setLastMatch({
          filled,
          execPrice: bestAsk.priceCents,
          topic: `tickr.orders.matched [p${nextSeq % 15}/15]`,
          hash: pseudoSha,
        });
      } else {
        setBids((prev) =>
          [{ priceCents, qty }, ...prev].sort((a, b) => b.priceCents - a.priceCents).slice(0, 4)
        );
        setLastMatch({
          filled: 0,
          execPrice: priceCents,
          topic: `tickr.book.resting [p${nextSeq % 15}/15]`,
          hash: pseudoSha,
        });
      }
    } else {
      const bestBid = bids[0];
      if (bestBid && priceCents <= bestBid.priceCents) {
        const filled = Math.min(qty, bestBid.qty);
        const remBid = bestBid.qty - filled;
        const remQty = qty - filled;
        setBids((prev) =>
          remBid > 0 ? [{ ...bestBid, qty: remBid }, ...prev.slice(1)] : prev.slice(1)
        );
        if (remQty > 0) {
          setAsks((prev) =>
            [{ priceCents, qty: remQty }, ...prev].sort((a, b) => a.priceCents - b.priceCents).slice(0, 4)
          );
        }
        setLastMatch({
          filled,
          execPrice: bestBid.priceCents,
          topic: `tickr.orders.matched [p${nextSeq % 15}/15]`,
          hash: pseudoSha,
        });
      } else {
        setAsks((prev) =>
          [{ priceCents, qty }, ...prev].sort((a, b) => a.priceCents - b.priceCents).slice(0, 4)
        );
        setLastMatch({
          filled: 0,
          execPrice: priceCents,
          topic: `tickr.book.resting [p${nextSeq % 15}/15]`,
          hash: pseudoSha,
        });
      }
    }
  };

  return (
    <div className="rounded-xl border border-zinc-800 bg-zinc-950/90 p-4">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-zinc-800 pb-3">
        <div className="flex items-center gap-2 font-mono text-xs font-semibold accent-text">
          <Activity className="h-3.5 w-3.5" />
          <span>Interactive Single-Writer Actor Matching Engine (int64 Cents)</span>
        </div>
        <span className="font-mono text-[11px] text-zinc-400">
          cmd_log seq #{seq}
        </span>
      </div>

      <div className="mt-3 flex flex-wrap items-end gap-2">
        <div className="flex rounded-lg border border-zinc-800 bg-zinc-900 p-0.5 font-mono text-xs">
          <button
            type="button"
            onClick={() => setSide('BUY')}
            className={`rounded-md px-3 py-1 transition ${
              side === 'BUY' ? 'bg-emerald-500/20 text-emerald-300' : 'text-zinc-400'
            }`}
          >
            BUY
          </button>
          <button
            type="button"
            onClick={() => setSide('SELL')}
            className={`rounded-md px-3 py-1 transition ${
              side === 'SELL' ? 'bg-rose-500/20 text-rose-300' : 'text-zinc-400'
            }`}
          >
            SELL
          </button>
        </div>

        <label className="font-mono text-[11px] text-zinc-400">
          Price (int64 cents)
          <input
            type="number"
            step={10}
            value={priceCents}
            onChange={(e) => setPriceCents(Number(e.target.value))}
            className="mt-1 block w-28 rounded-lg border border-zinc-800 bg-zinc-900 px-2.5 py-1 text-xs text-white outline-none focus:border-zinc-600"
          />
        </label>

        <label className="font-mono text-[11px] text-zinc-400">
          Qty
          <input
            type="number"
            min={1}
            max={100}
            value={qty}
            onChange={(e) => setQty(Math.max(1, Number(e.target.value)))}
            className="mt-1 block w-20 rounded-lg border border-zinc-800 bg-zinc-900 px-2.5 py-1 text-xs text-white outline-none focus:border-zinc-600"
          />
        </label>

        <button
          type="button"
          onClick={submitOrder}
          className="inline-flex items-center gap-1.5 rounded-lg px-3.5 py-1.5 font-mono text-xs font-semibold text-zinc-950 transition hover:brightness-110"
          style={{ backgroundColor: 'var(--accent)' }}
        >
          <Play className="h-3 w-3" />
          <span>Match Order</span>
        </button>
      </div>

      <div className="mt-3 grid gap-3 md:grid-cols-2">
        <div className="rounded-lg border border-zinc-800/80 bg-zinc-900/50 p-3 font-mono text-[11px]">
          <div className="mb-1.5 text-zinc-500">ORDER BOOK (FIXED-POINT INT64)</div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <div className="text-[10px] text-emerald-400">BIDS</div>
              {bids.map((b, i) => (
                <div key={i} className="flex justify-between text-zinc-300">
                  <span>{b.priceCents}¢</span>
                  <span>×{b.qty}</span>
                </div>
              ))}
            </div>
            <div>
              <div className="text-[10px] text-rose-400">ASKS</div>
              {asks.map((a, i) => (
                <div key={i} className="flex justify-between text-zinc-300">
                  <span>{a.priceCents}¢</span>
                  <span>×{a.qty}</span>
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className="rounded-lg border border-zinc-800/80 bg-zinc-900/50 p-3 font-mono text-[11px] text-zinc-300">
          <div className="text-zinc-500">OUTBOX &amp; LEDGER EVENT</div>
          <div className="mt-1">
            Status:{' '}
            <span className={lastMatch.filled > 0 ? 'text-emerald-400' : 'accent-text'}>
              {lastMatch.filled > 0
                ? `FILLED ${lastMatch.filled} @ ${lastMatch.execPrice}¢`
                : `RESTING @ ${lastMatch.execPrice}¢`}
            </span>
          </div>
          <div className="mt-0.5 text-zinc-400">Kafka: {lastMatch.topic}</div>
          <div className="mt-0.5 text-zinc-400">SHA-256: {lastMatch.hash}</div>
        </div>
      </div>
    </div>
  );
};

function hashKeyToShard(key: string): number {
  let h = 0;
  for (let i = 0; i < key.length; i++) {
    h = (h * 31 + key.charCodeAt(i)) >>> 0;
  }
  return h % 16;
}

function encodeRespCommand(parts: string[]): string {
  const lines = [`*${parts.length}`];
  for (const p of parts) {
    lines.push(`$${p.length}`, p);
  }
  return lines.join('\\r\\n') + '\\r\\n';
}

export const VerdisPlayground: React.FC = () => {
  const [store, setStore] = useState<Record<string, string>>({
    'user:1': 'rounak',
    'visits': '42',
    'shard:mode': '16-way',
  });
  const [cmdInput, setCmdInput] = useState('SET merchant:101 active');
  const [lastWire, setLastWire] = useState<{
    wireIn: string;
    wireOut: string;
    shard: number | null;
    key?: string;
  }>({
    wireIn: '*3\\r\\n$3\\r\\nSET\\r\\n$6\\r\\nuser:1\\r\\n$6\\r\\nrounak\\r\\n',
    wireOut: '+OK\\r\\n',
    shard: hashKeyToShard('user:1'),
    key: 'user:1',
  });

  const runResp = (raw: string) => {
    const parts = raw.trim().split(/\s+/);
    if (!parts[0]) return;
    const op = parts[0].toUpperCase();
    const key = parts[1];
    const wireIn = encodeRespCommand(parts);

    if (op === 'SET' && key && parts.length >= 3) {
      const val = parts.slice(2).join(' ');
      setStore((prev) => ({ ...prev, [key]: val }));
      setLastWire({ wireIn, wireOut: '+OK\\r\\n', shard: hashKeyToShard(key), key });
    } else if (op === 'GET' && key) {
      const val = store[key];
      const wireOut = val !== undefined ? `$${val.length}\\r\\n${val}\\r\\n` : '$-1\\r\\n (nil)';
      setLastWire({ wireIn, wireOut, shard: hashKeyToShard(key), key });
    } else if (op === 'INCR' && key) {
      const cur = Number(store[key] ?? '0');
      if (Number.isNaN(cur)) {
        setLastWire({
          wireIn,
          wireOut: '-ERR value is not an integer\\r\\n',
          shard: hashKeyToShard(key),
          key,
        });
      } else {
        const next = String(cur + 1);
        setStore((prev) => ({ ...prev, [key]: next }));
        setLastWire({ wireIn, wireOut: `:${next}\\r\\n`, shard: hashKeyToShard(key), key });
      }
    } else if (op === 'DEL' && key) {
      const existed = key in store;
      setStore((prev) => {
        const copy = { ...prev };
        delete copy[key];
        return copy;
      });
      setLastWire({ wireIn, wireOut: `:${existed ? 1 : 0}\\r\\n`, shard: hashKeyToShard(key), key });
    } else if (op === 'KEYS') {
      const keys = Object.keys(store);
      const out = [`*${keys.length}`, ...keys.flatMap((k) => [`$${k.length}`, k])].join('\\r\\n');
      setLastWire({ wireIn, wireOut: `${out}\\r\\n`, shard: null });
    } else {
      setLastWire({
        wireIn,
        wireOut: `-ERR try SET <k> <v>, GET <k>, INCR <k>, DEL <k>, or KEYS *\\r\\n`,
        shard: null,
      });
    }
  };

  const shardCounts = Array.from({ length: 16 }, (_, idx) => {
    return Object.keys(store).filter((k) => hashKeyToShard(k) === idx).length;
  });

  return (
    <div className="rounded-xl border border-zinc-800 bg-zinc-950/90 p-4">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-zinc-800 pb-3">
        <div className="flex items-center gap-2 font-mono text-xs font-semibold accent-text">
          <Database className="h-3.5 w-3.5" />
          <span>Interactive RESP &amp; 16-Shard Simulator</span>
        </div>
        <div className="flex flex-wrap gap-1.5">
          {['GET user:1', 'INCR visits', 'SET cache:ok true', 'KEYS *'].map((sample) => (
            <button
              key={sample}
              type="button"
              onClick={() => {
                setCmdInput(sample);
                runResp(sample);
              }}
              className="rounded border border-zinc-800 bg-zinc-900 px-2 py-0.5 font-mono text-[11px] text-zinc-300 hover:border-zinc-600 hover:text-white"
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
        <input
          type="text"
          value={cmdInput}
          onChange={(e) => setCmdInput(e.target.value)}
          className="w-full rounded-lg border border-zinc-800 bg-zinc-900 px-3 py-1.5 font-mono text-xs text-white outline-none focus:border-zinc-600"
          placeholder="SET key value"
        />
        <button
          type="submit"
          className="inline-flex shrink-0 items-center gap-1.5 rounded-lg px-3 py-1.5 font-mono text-xs font-semibold text-zinc-950"
          style={{ backgroundColor: 'var(--accent)' }}
        >
          <Play className="h-3 w-3" />
          <span>Send RESP</span>
        </button>
      </form>

      <div className="mt-3 grid gap-3 md:grid-cols-2">
        <div className="rounded-lg border border-zinc-800/80 bg-zinc-900/50 p-3 font-mono text-[11px]">
          <div className="text-zinc-500">WIRE REQUEST (RESP)</div>
          <div className="mt-1 break-all text-zinc-200">{lastWire.wireIn}</div>
          <div className="mt-2.5 text-zinc-500">SERVER RESPONSE</div>
          <div className="mt-1 break-all text-emerald-400">{lastWire.wireOut}</div>
        </div>

        <div className="rounded-lg border border-zinc-800/80 bg-zinc-900/50 p-3">
          <div className="mb-2 flex items-center justify-between font-mono text-[11px] text-zinc-400">
            <span>16-WAY SHARD LOCK MAP</span>
            {lastWire.shard !== null && (
              <span className="accent-text">
                {lastWire.key} → shard[{lastWire.shard}]
              </span>
            )}
          </div>
          <div className="grid grid-cols-8 gap-1.5">
            {shardCounts.map((count, idx) => {
              const active = lastWire.shard === idx;
              return (
                <div
                  key={idx}
                  className={`rounded border px-1.5 py-1 text-center font-mono text-[10px] transition ${
                    active
                      ? 'accent-border accent-bg-soft text-white'
                      : 'border-zinc-800 bg-zinc-950 text-zinc-500'
                  }`}
                >
                  <div>S{idx}</div>
                  <div className="text-[9px] text-zinc-400">{count}k</div>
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
  const [amount, setAmount] = useState(12000);
  const [tenure, setTenure] = useState<3 | 6 | 12>(6);
  const [creditScore, setCreditScore] = useState(740);
  const [txCount, setTxCount] = useState(1);

  const approved = creditScore >= 650 && amount <= 50000;
  const emi = Math.round(amount / tenure);
  const idempotencyKey = `idem_merch101_${amount}_${tenure}_${txCount}`;

  return (
    <div className="rounded-xl border border-zinc-800 bg-zinc-950/90 p-4">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-zinc-800 pb-3">
        <div className="flex items-center gap-2 font-mono text-xs font-semibold accent-text">
          <Layers className="h-3.5 w-3.5" />
          <span>Interactive BNPL &amp; Double-Entry Ledger Simulator</span>
        </div>
        <button
          type="button"
          onClick={() => setTxCount((c) => c + 1)}
          className="inline-flex items-center gap-1 rounded border border-zinc-800 bg-zinc-900 px-2 py-0.5 font-mono text-[11px] text-zinc-300 hover:border-zinc-600 hover:text-white"
        >
          <RotateCcw className="h-3 w-3" />
          <span>New Idempotency Key</span>
        </button>
      </div>

      <div className="mt-3 grid gap-3 sm:grid-cols-3">
        <label className="block font-mono text-[11px] text-zinc-400">
          Order Amount: <span className="text-white">₹{amount.toLocaleString()}</span>
          <input
            type="range"
            min={2000}
            max={60000}
            step={1000}
            value={amount}
            onChange={(e) => setAmount(Number(e.target.value))}
            className="mt-1.5 w-full accent-cyan-400"
          />
        </label>

        <label className="block font-mono text-[11px] text-zinc-400">
          Credit Score (15-Rule): <span className="text-white">{creditScore}</span>
          <input
            type="range"
            min={550}
            max={850}
            step={10}
            value={creditScore}
            onChange={(e) => setCreditScore(Number(e.target.value))}
            className="mt-1.5 w-full accent-cyan-400"
          />
        </label>

        <div className="font-mono text-[11px] text-zinc-400">
          <div>EMI Tenure</div>
          <div className="mt-1.5 flex gap-1.5">
            {([3, 6, 12] as const).map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => setTenure(t)}
                className={`flex-1 rounded border py-1 text-xs ${
                  tenure === t
                    ? 'accent-border accent-bg-soft text-white'
                    : 'border-zinc-800 bg-zinc-900 text-zinc-400'
                }`}
              >
                {t}m
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="mt-3 grid gap-3 md:grid-cols-2">
        <div className="rounded-lg border border-zinc-800/80 bg-zinc-900/50 p-3 font-mono text-[11px]">
          <div className="flex items-center justify-between">
            <span className="text-zinc-500">15-RULE CREDIT &amp; LEDGER</span>
            <span className={approved ? 'text-emerald-400' : 'text-rose-400'}>
              {approved ? 'APPROVED' : 'DECLINED'}
            </span>
          </div>
          {approved ? (
            <div className="mt-2 space-y-1 text-zinc-300">
              <div>DR User_BNPL_Receivable &nbsp; ₹{amount.toLocaleString()}</div>
              <div>CR Merchant_Escrow_Pay &nbsp; ₹{amount.toLocaleString()}</div>
              <div className="pt-1 text-zinc-400">
                EMI: ₹{emi.toLocaleString()}/mo × {tenure} (balanced = 0 drift)
              </div>
            </div>
          ) : (
            <div className="mt-2 text-rose-300">
              Rejected by scoring rule: score &lt; 650 or amount &gt; ₹50,000 limit.
            </div>
          )}
        </div>

        <div className="rounded-lg border border-zinc-800/80 bg-zinc-900/50 p-3 font-mono text-[11px]">
          <div className="text-zinc-500">OUTBOX + SKIP LOCKED WORKER</div>
          <pre className="mt-1.5 overflow-x-auto text-zinc-300">
            {JSON.stringify(
              {
                idempotency_key: idempotencyKey,
                event: approved ? 'bnpl.order.settled' : 'bnpl.order.rejected',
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

  const pseudoHex = Array.from(plaintext + room)
    .map((ch, idx) => ((ch.charCodeAt(0) * 17 + idx * 31) % 256).toString(16).padStart(2, '0'))
    .slice(0, 16)
    .join(' ');

  return (
    <div className="rounded-xl border border-zinc-800 bg-zinc-950/90 p-4">
      <div className="flex items-center gap-2 border-b border-zinc-800 pb-2.5 font-mono text-xs font-semibold accent-text">
        <Lock className="h-3.5 w-3.5" />
        <span>Interactive X25519 + AES-256-GCM Frame Inspector</span>
      </div>

      <div className="mt-3 grid gap-2 sm:grid-cols-3">
        <input
          type="text"
          value={room}
          onChange={(e) => setRoom(e.target.value)}
          placeholder="Room ID (AAD)"
          className="rounded-lg border border-zinc-800 bg-zinc-900 px-3 py-1.5 font-mono text-xs text-white outline-none focus:border-zinc-600"
        />
        <input
          type="text"
          value={plaintext}
          onChange={(e) => setPlaintext(e.target.value)}
          placeholder="Message payload..."
          className="rounded-lg border border-zinc-800 bg-zinc-900 px-3 py-1.5 font-mono text-xs text-white outline-none focus:border-zinc-600 sm:col-span-2"
        />
      </div>

      <div className="mt-3 rounded-lg border border-zinc-800/80 bg-zinc-900/50 p-3 font-mono text-[11px] text-zinc-300">
        <div>
          <span className="text-zinc-500">AAD:</span> room={room || 'default'} •{' '}
          <span className="text-zinc-500">KDF:</span> HKDF-SHA256(X25519_shared)
        </div>
        <div className="mt-1.5 break-all">
          <span className="text-zinc-500">BINARY FRAME:</span>{' '}
          <span className="accent-text">[0x01 | len={plaintext.length} | iv=12B]</span>{' '}
          <span className="text-emerald-400">{pseudoHex || '00'}</span>{' '}
          <span className="text-zinc-400">[tag=16B]</span>
        </div>
      </div>
    </div>
  );
};
