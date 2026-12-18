// Verdis-Go's commands, replies and shard routing, as pure functions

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
