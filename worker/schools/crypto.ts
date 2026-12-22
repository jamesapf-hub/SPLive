import { HANDLE_ADJECTIVES, PICTURE_PIN_ICONS } from "../../src/school/handleGenerator";

/**
 * Cloudflare Workers Web Crypto enforces a maximum of 100,000 PBKDF2 iterations.
 * (Browser-side E2EE vault in src/school/cryptoVault.ts remains at 310,000.)
 */
export const SERVER_PBKDF2_ITERATIONS = 100_000;

const BASE32_ALPHABET = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";

function toArrayBuffer(bytes: Uint8Array): ArrayBuffer {
  return bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength) as ArrayBuffer;
}

function bytesToHex(bytes: Uint8Array): string {
  let out = "";
  for (let i = 0; i < bytes.length; i += 1) {
    out += bytes[i].toString(16).padStart(2, "0");
  }
  return out;
}

function hexToBytes(hex: string): Uint8Array | null {
  if (hex.length === 0 || hex.length % 2 !== 0 || !/^[0-9a-f]+$/i.test(hex)) {
    return null;
  }
  const out = new Uint8Array(hex.length / 2);
  for (let i = 0; i < out.length; i += 1) {
    out[i] = parseInt(hex.slice(i * 2, i * 2 + 2), 16);
  }
  return out;
}

function randomBytes(length: number): Uint8Array {
  const buf = new Uint8Array(length);
  crypto.getRandomValues(buf);
  return buf;
}

function randomUint32(): number {
  const buf = new Uint32Array(1);
  crypto.getRandomValues(buf);
  return buf[0];
}

export async function sha256Hex(input: string): Promise<string> {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(input));
  return bytesToHex(new Uint8Array(digest));
}

export function randomTokenHex(bytes = 24): string {
  return bytesToHex(randomBytes(bytes));
}

export function timingSafeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i += 1) {
    diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  return diff === 0;
}

export async function hashSecret(
  secret: string,
  iterations = SERVER_PBKDF2_ITERATIONS
): Promise<string> {
  const safeIters = Math.min(Math.max(Math.trunc(iterations), 1000), SERVER_PBKDF2_ITERATIONS);
  const salt = randomBytes(16);
  const baseKey = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(secret),
    "PBKDF2",
    false,
    ["deriveBits"]
  );
  const bits = await crypto.subtle.deriveBits(
    {
      name: "PBKDF2",
      salt: toArrayBuffer(salt),
      iterations: safeIters,
      hash: "SHA-256",
    },
    baseKey,
    256
  );
  return `pbkdf2$${safeIters}$${bytesToHex(salt)}$${bytesToHex(new Uint8Array(bits))}`;
}

export async function verifySecret(secret: string, stored: string): Promise<boolean> {
  const parts = stored.split("$");
  if (parts.length !== 4 || parts[0] !== "pbkdf2") return false;
  const iterations = Number(parts[1]);
  if (!Number.isInteger(iterations) || iterations < 1000 || iterations > SERVER_PBKDF2_ITERATIONS) {
    return false;
  }
  const salt = hexToBytes(parts[2]);
  const expectedHex = parts[3].toLowerCase();
  if (!salt || expectedHex.length !== 64) return false;

  const baseKey = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(secret),
    "PBKDF2",
    false,
    ["deriveBits"]
  );
  const bits = await crypto.subtle.deriveBits(
    {
      name: "PBKDF2",
      salt: toArrayBuffer(salt),
      iterations,
      hash: "SHA-256",
    },
    baseKey,
    256
  );
  return timingSafeEqual(bytesToHex(new Uint8Array(bits)), expectedHex);
}

function encodeBase32(bytes: Uint8Array): string {
  let bits = 0;
  let value = 0;
  let output = "";
  for (let i = 0; i < bytes.length; i += 1) {
    value = (value << 8) | bytes[i];
    bits += 8;
    while (bits >= 5) {
      output += BASE32_ALPHABET[(value >>> (bits - 5)) & 31];
      bits -= 5;
    }
  }
  if (bits > 0) {
    output += BASE32_ALPHABET[(value << (5 - bits)) & 31];
  }
  return output;
}

function decodeBase32(input: string): Uint8Array | null {
  const clean = input.replace(/[\s=-]+/g, "").toUpperCase();
  if (!clean) return null;
  let bits = 0;
  let value = 0;
  const bytes: number[] = [];
  for (let i = 0; i < clean.length; i += 1) {
    const idx = BASE32_ALPHABET.indexOf(clean[i]);
    if (idx === -1) return null;
    value = (value << 5) | idx;
    bits += 5;
    if (bits >= 8) {
      bytes.push((value >>> (bits - 8)) & 0xff);
      bits -= 8;
    }
  }
  return new Uint8Array(bytes);
}

export function generateTotpSecret(): string {
  return encodeBase32(randomBytes(20));
}

export function buildTotpUri(secret: string, accountEmail: string, schoolCode: string): string {
  const label = `SPLive School ${schoolCode}:${accountEmail}`;
  const encodedLabel = encodeURIComponent(label);
  const issuer = encodeURIComponent("SPLive");
  return `otpauth://totp/${encodedLabel}?secret=${encodeURIComponent(secret)}&issuer=${issuer}&algorithm=SHA1&digits=6&period=30`;
}

export async function generateTotpCode(
  secretBase32: string,
  timestampMs = Date.now()
): Promise<string> {
  const keyBytes = decodeBase32(secretBase32);
  if (!keyBytes || keyBytes.length === 0) {
    throw new Error("Invalid TOTP secret.");
  }
  const counter = Math.floor(timestampMs / 30_000);
  const counterBuf = new Uint8Array(8);
  const view = new DataView(counterBuf.buffer);
  const high = Math.floor(counter / 0x100000000);
  const low = counter >>> 0;
  view.setUint32(0, high, false);
  view.setUint32(4, low, false);

  const key = await crypto.subtle.importKey(
    "raw",
    toArrayBuffer(keyBytes),
    { name: "HMAC", hash: "SHA-1" },
    false,
    ["sign"]
  );
  const sig = new Uint8Array(await crypto.subtle.sign("HMAC", key, toArrayBuffer(counterBuf)));
  const offset = sig[sig.length - 1] & 0x0f;
  const binCode =
    ((sig[offset] & 0x7f) << 24) |
    ((sig[offset + 1] & 0xff) << 16) |
    ((sig[offset + 2] & 0xff) << 8) |
    (sig[offset + 3] & 0xff);
  return String(binCode % 1_000_000).padStart(6, "0");
}

export async function verifyTotpCode(
  secretBase32: string,
  code: string,
  timestampMs = Date.now(),
  windowSteps = 1
): Promise<boolean> {
  const cleaned = code.replace(/\s+/g, "");
  if (!/^\d{6}$/.test(cleaned)) return false;
  let matched = false;
  for (let delta = -windowSteps; delta <= windowSteps; delta += 1) {
    const candidate = await generateTotpCode(secretBase32, timestampMs + delta * 30_000);
    if (timingSafeEqual(candidate, cleaned)) {
      matched = true;
    }
  }
  return matched;
}

export function generateRandomPicturePin(): string {
  const picked: string[] = [];
  for (let i = 0; i < 3; i += 1) {
    const icon = PICTURE_PIN_ICONS[randomUint32() % PICTURE_PIN_ICONS.length];
    picked.push(icon.id);
  }
  return picked.join("-");
}

export function generateRandomWordPin(): string {
  const word = HANDLE_ADJECTIVES[randomUint32() % HANDLE_ADJECTIVES.length];
  const digit = 2 + (randomUint32() % 8);
  return `${word}${digit}`;
}
