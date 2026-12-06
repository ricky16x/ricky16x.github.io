// Pure simulation engines for TICKR, Deferra, and Verdis-Go

export interface OrderLevel {
  priceCents: number;
  qty: number;
}

export interface MatchResult {
  bids: OrderLevel[];
  asks: OrderLevel[];
  filledQty: number;
  fills: { priceCents: number; qty: number }[];
  restingQty: number;
  avgExecPriceCents: number;
}

/**
 * Deterministic single-writer actor matching engine using int64-safe integer cents.
 * Sweeps across multiple opposite-side levels so the book can never cross,
 * and preserves all price levels without truncation.
 */
export function matchLimitOrder(
  bids: OrderLevel[],
  asks: OrderLevel[],
  side: 'BUY' | 'SELL',
  priceCents: number,
  qty: number
): MatchResult {
  const nextBids = bids.map((b) => ({ ...b })).sort((a, b) => b.priceCents - a.priceCents);
  const nextAsks = asks.map((a) => ({ ...a })).sort((a, b) => a.priceCents - b.priceCents);

  let rem = qty;
  let filledQty = 0;
  let notional = 0;
  const fills: { priceCents: number; qty: number }[] = [];

  if (side === 'BUY') {
    while (rem > 0 && nextAsks.length > 0 && priceCents >= nextAsks[0].priceCents) {
      const best = nextAsks[0];
      const take = Math.min(rem, best.qty);
      fills.push({ priceCents: best.priceCents, qty: take });
      filledQty += take;
      notional += take * best.priceCents;
      rem -= take;
      best.qty -= take;
      if (best.qty === 0) {
        nextAsks.shift();
      }
    }
    if (rem > 0) {
      const existing = nextBids.find((b) => b.priceCents === priceCents);
      if (existing) {
        existing.qty += rem;
      } else {
        nextBids.push({ priceCents, qty: rem });
        nextBids.sort((a, b) => b.priceCents - a.priceCents);
      }
    }
  } else {
    while (rem > 0 && nextBids.length > 0 && priceCents <= nextBids[0].priceCents) {
      const best = nextBids[0];
      const take = Math.min(rem, best.qty);
      fills.push({ priceCents: best.priceCents, qty: take });
      filledQty += take;
      notional += take * best.priceCents;
      rem -= take;
      best.qty -= take;
      if (best.qty === 0) {
        nextBids.shift();
      }
    }
    if (rem > 0) {
      const existing = nextAsks.find((a) => a.priceCents === priceCents);
      if (existing) {
        existing.qty += rem;
      } else {
        nextAsks.push({ priceCents, qty: rem });
        nextAsks.sort((a, b) => a.priceCents - b.priceCents);
      }
    }
  }

  return {
    bids: nextBids,
    asks: nextAsks,
    filledQty,
    fills,
    restingQty: rem,
    avgExecPriceCents: filledQty > 0 ? Math.round(notional / filledQty) : priceCents,
  };
}

export interface DeferraLedgerPlan {
  approved: boolean;
  amountPaise: number;
  baseEmiPaise: number;
  finalEmiPaise: number;
  remainderPaise: number;
  schedulePaise: number[];
  totalScheduledPaise: number;
  driftPaise: number;
}

/**
 * Integer-paise EMI schedule calculator with guaranteed zero drift.
 * Rounds rupee input before approval check and builds the exact installment array.
 */
export function computeDeferraPlan(
  amountRupees: number,
  tenure: 3 | 6 | 12,
  creditScore: number
): DeferraLedgerPlan {
  const roundedRupees = Math.round(amountRupees);
  const amountPaise = roundedRupees * 100;
  const approved = creditScore >= 650 && roundedRupees <= 50000 && roundedRupees >= 1000;
  const baseEmiPaise = Math.floor(amountPaise / tenure);
  const remainderPaise = amountPaise % tenure;
  const finalEmiPaise = baseEmiPaise + remainderPaise;
  const schedulePaise = Array.from({ length: tenure }, (_, idx) =>
    idx === tenure - 1 ? finalEmiPaise : baseEmiPaise
  );
  const totalScheduledPaise = schedulePaise.reduce((sum, val) => sum + val, 0);

  return {
    approved,
    amountPaise,
    baseEmiPaise,
    finalEmiPaise,
    remainderPaise,
    schedulePaise,
    totalScheduledPaise,
    driftPaise: amountPaise - totalScheduledPaise,
  };
}

export function formatInrFromPaise(paise: number): string {
  const sign = paise < 0 ? '-' : '';
  const abs = Math.abs(Math.trunc(paise));
  const rupees = Math.floor(abs / 100);
  const remPaise = abs % 100;
  const formattedRupees = rupees.toLocaleString('en-IN');
  return remPaise === 0
    ? `${sign}₹${formattedRupees}`
    : `${sign}₹${formattedRupees}.${String(remPaise).padStart(2, '0')}`;
}

export function utf8ByteLength(value: string): number {
  return new TextEncoder().encode(value).length;
}

/**
 * 32-bit FNV-1a hash over UTF-8 bytes, matching Verdis-Go's shard routing.
 */
export function hashKeyToShard(key: string): number {
  const bytes = new TextEncoder().encode(key);
  let h = 0x811c9dc5;
  for (let i = 0; i < bytes.length; i++) {
    h ^= bytes[i];
    h = Math.imul(h, 0x01000193);
  }
  return (h >>> 0) % 16;
}

export function encodeRespCommand(parts: string[]): string {
  const lines = [`*${parts.length}`];
  for (const p of parts) {
    lines.push(`$${utf8ByteLength(p)}`, p);
  }
  return lines.join('\\r\\n') + '\\r\\n';
}

export interface VerdisResult {
  nextStore: Map<string, string>;
  wireIn: string;
  wireOut: string;
  shard: number | null;
  key?: string;
  /** Set when the command gave the key a time to live. */
  ttlSeconds?: number;
}

const INT64_MIN = -9223372036854775808n;
const INT64_MAX = 9223372036854775807n;

/**
 * Executes a RESP command against a Map-backed store (safe from Object.prototype keys)
 * with strict Redis integer/arity rules, SET ... EX, and multi-key DEL.
 */
export function executeVerdisCommand(
  store: Map<string, string>,
  raw: string
): VerdisResult {
  const parts = raw.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) {
    return {
      nextStore: store,
      wireIn: '',
      wireOut: '-ERR empty command\\r\\n',
      shard: null,
    };
  }

  const op = parts[0].toUpperCase();
  const wireIn = encodeRespCommand(parts);

  if (op === 'SET') {
    if (parts.length === 3) {
      const [, key, val] = parts;
      const nextStore = new Map(store);
      nextStore.set(key, val);
      return {
        nextStore,
        wireIn,
        wireOut: '+OK\\r\\n',
        shard: hashKeyToShard(key),
        key,
      };
    }
    if (parts.length === 5 && parts[3].toUpperCase() === 'EX') {
      const [, key, val, , ttlStr] = parts;
      if (!/^[1-9]\d*$/.test(ttlStr)) {
        return {
          nextStore: store,
          wireIn,
          wireOut: '-ERR invalid expire time in \'set\' command\\r\\n',
          shard: null,
        };
      }
      const nextStore = new Map(store);
      nextStore.set(key, val);
      return {
        nextStore,
        wireIn,
        wireOut: '+OK\\r\\n',
        shard: hashKeyToShard(key),
        key,
        ttlSeconds: Number(ttlStr),
      };
    }
    return {
      nextStore: store,
      wireIn,
      wireOut: "-ERR wrong number of arguments for 'set' command\\r\\n",
      shard: null,
    };
  }

  if (op === 'GET') {
    if (parts.length !== 2) {
      return {
        nextStore: store,
        wireIn,
        wireOut: "-ERR wrong number of arguments for 'get' command\\r\\n",
        shard: null,
      };
    }
    const key = parts[1];
    const val = store.get(key);
    const wireOut =
      val !== undefined ? `$${utf8ByteLength(val)}\\r\\n${val}\\r\\n` : '$-1\\r\\n';
    return {
      nextStore: store,
      wireIn,
      wireOut,
      shard: hashKeyToShard(key),
      key,
    };
  }

  if (op === 'INCR') {
    if (parts.length !== 2) {
      return {
        nextStore: store,
        wireIn,
        wireOut: "-ERR wrong number of arguments for 'incr' command\\r\\n",
        shard: null,
      };
    }
    const key = parts[1];
    const existing = store.get(key);
    if (existing !== undefined && !/^-?\d+$/.test(existing)) {
      return {
        nextStore: store,
        wireIn,
        wireOut: '-ERR value is not an integer or out of range\\r\\n',
        shard: hashKeyToShard(key),
        key,
      };
    }
    const cur = existing === undefined ? 0n : BigInt(existing);
    if (cur < INT64_MIN || cur > INT64_MAX || cur + 1n > INT64_MAX) {
      return {
        nextStore: store,
        wireIn,
        wireOut: '-ERR increment or decrement would overflow\\r\\n',
        shard: hashKeyToShard(key),
        key,
      };
    }
    const next = (cur + 1n).toString();
    const nextStore = new Map(store);
    nextStore.set(key, next);
    return {
      nextStore,
      wireIn,
      wireOut: `:${next}\\r\\n`,
      shard: hashKeyToShard(key),
      key,
    };
  }

  if (op === 'DEL') {
    if (parts.length < 2) {
      return {
        nextStore: store,
        wireIn,
        wireOut: "-ERR wrong number of arguments for 'del' command\\r\\n",
        shard: null,
      };
    }
    const keys = parts.slice(1);
    const nextStore = new Map(store);
    let count = 0;
    for (const k of keys) {
      if (nextStore.delete(k)) count++;
    }
    return {
      nextStore,
      wireIn,
      wireOut: `:${count}\\r\\n`,
      shard: keys.length === 1 ? hashKeyToShard(keys[0]) : null,
      key: keys.length === 1 ? keys[0] : undefined,
    };
  }

  if (op === 'KEYS') {
    if (parts.length !== 2 || parts[1] !== '*') {
      return {
        nextStore: store,
        wireIn,
        wireOut: '-ERR usage: KEYS *\\r\\n',
        shard: null,
      };
    }
    const keys = Array.from(store.keys());
    const out = [`*${keys.length}`, ...keys.flatMap((k) => [`$${utf8ByteLength(k)}`, k])].join(
      '\\r\\n'
    );
    return {
      nextStore: store,
      wireIn,
      wireOut: `${out}\\r\\n`,
      shard: null,
    };
  }

  return {
    nextStore: store,
    wireIn,
    wireOut: `-ERR unknown command '${parts[0]}' (supported: SET, GET, INCR, DEL, KEYS *)\\r\\n`,
    shard: null,
  };
}
