import React, { useEffect, useState } from 'react';
import { Send } from 'lucide-react';
import { executeVerdisCommand, hashKeyToShard } from '../lib/engines';
import { encryptAesGcmFrame } from '../lib/browser';
import { Frame, Label } from './PlaygroundFrame';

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
                  className={`flex aspect-square flex-col items-center justify-center rounded-xl border text-center ${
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
