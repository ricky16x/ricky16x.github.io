import { PROJECTS } from '../data/portfolio';

export type RouteState =
  | { page: 'overview' }
  | { page: 'projects'; projectId?: string; category?: string }
  | { page: 'experience' }
  | { page: 'about' }
  | { page: 'not-found'; rawHash: string };

export function parseHashRoute(rawHash: string): RouteState {
  const cleaned = rawHash.replace(/^#/, '').trim();
  if (!cleaned) {
    return { page: 'overview' };
  }

  const [pathPart, queryPart] = cleaned.split('?');
  // Accept "#projects" as well as "#/projects"
  const normalized = `/${pathPart.replace(/^\/+|\/+$/g, '')}`.toLowerCase();
  const params = new URLSearchParams(queryPart ?? '');
  const category = params.get('cat') ?? undefined;

  if (normalized === '/' || normalized === '/overview') {
    return { page: 'overview' };
  }

  if (normalized === '/projects') {
    return { page: 'projects', category };
  }

  if (normalized.startsWith('/projects/')) {
    const slug = normalized.slice('/projects/'.length);
    const match = PROJECTS.find((p) => p.id.toLowerCase() === slug);
    if (match) {
      return { page: 'projects', projectId: match.id, category };
    }
    return { page: 'not-found', rawHash: cleaned };
  }

  if (normalized === '/experience') {
    return { page: 'experience' };
  }

  if (normalized === '/about') {
    return { page: 'about' };
  }

  return { page: 'not-found', rawHash: cleaned };
}

export function buildHashUrl(route: RouteState): string {
  if (route.page === 'overview') return '#/';
  if (route.page === 'experience') return '#/experience';
  if (route.page === 'about') return '#/about';
  if (route.page === 'projects') {
    const base = route.projectId ? `#/projects/${route.projectId}` : '#/projects';
    if (route.category && route.category !== 'All') {
      return `${base}?cat=${encodeURIComponent(route.category)}`;
    }
    return base;
  }
  return `#/${route.rawHash.replace(/^\/+/, '')}`;
}

export function safeGetStorage(key: string): string | null {
  try {
    return window.localStorage.getItem(key);
  } catch {
    return null;
  }
}

export function safeSetStorage(key: string, value: string): void {
  try {
    window.localStorage.setItem(key, value);
  } catch {
    // Ignore storage errors in restricted environments
  }
}

export async function copyToClipboard(text: string): Promise<boolean> {
  if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
      // Fall through to execCommand fallback
    }
  }

  try {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.setAttribute('readonly', '');
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.select();
    const ok = document.execCommand('copy');
    document.body.removeChild(ta);
    return ok;
  } catch {
    return false;
  }
}

export async function sha256Hex(
  input: string
): Promise<{ hex: string; isRealSha256: boolean }> {
  if (typeof crypto !== 'undefined' && crypto.subtle) {
    const bytes = new TextEncoder().encode(input);
    const digest = await crypto.subtle.digest('SHA-256', bytes);
    const hex = Array.from(new Uint8Array(digest))
      .map((b) => b.toString(16).padStart(2, '0'))
      .join('');
    return { hex, isRealSha256: true };
  }
  let h1 = 0x811c9dc5;
  for (let i = 0; i < input.length; i++) {
    h1 ^= input.charCodeAt(i);
    h1 = Math.imul(h1, 0x01000193);
  }
  return { hex: (h1 >>> 0).toString(16).padStart(8, '0'), isRealSha256: false };
}

export async function encryptAesGcmFrame(
  plaintext: string,
  room: string
): Promise<{
  ivHex: string;
  ciphertextHex: string;
  tagHex: string;
  aad: string;
  cipherPlusTagBytes: number;
  kdfLabel: string;
}> {
  const aad = `room=${room || 'default'}`;
  const enc = new TextEncoder();

  if (typeof crypto !== 'undefined' && crypto.subtle) {
    const seedMaterial = await crypto.subtle.importKey(
      'raw',
      enc.encode(`demo-room-secret:${aad}`),
      'HKDF',
      false,
      ['deriveKey']
    );

    const aesKey = await crypto.subtle.deriveKey(
      {
        name: 'HKDF',
        hash: 'SHA-256',
        salt: enc.encode('cipherchat-salt-v1'),
        info: enc.encode(aad),
      },
      seedMaterial,
      { name: 'AES-GCM', length: 256 },
      false,
      ['encrypt']
    );

    const iv = crypto.getRandomValues(new Uint8Array(12));
    const sealed = new Uint8Array(
      await crypto.subtle.encrypt(
        { name: 'AES-GCM', iv, additionalData: enc.encode(aad), tagLength: 128 },
        aesKey,
        enc.encode(plaintext)
      )
    );

    const ciphertext = sealed.slice(0, sealed.length - 16);
    const tag = sealed.slice(sealed.length - 16);
    const toHex = (arr: Uint8Array) =>
      Array.from(arr)
        .map((b) => b.toString(16).padStart(2, '0'))
        .join('');

    return {
      ivHex: toHex(iv),
      ciphertextHex: toHex(ciphertext) || '(empty)',
      tagHex: toHex(tag),
      aad,
      cipherPlusTagBytes: sealed.length,
      kdfLabel: 'Demo HKDF-SHA256 (public room key) → AES-256-GCM',
    };
  }

  return {
    ivHex: 'unavailable-in-insecure-ctx',
    ciphertextHex: 'requires-https-or-localhost',
    tagHex: '00000000000000000000000000000000',
    aad,
    cipherPlusTagBytes: enc.encode(plaintext).length + 16,
    kdfLabel: 'WebCrypto unavailable (requires secure context)',
  };
}
