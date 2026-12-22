export type RosterNameMap = Record<string, string>;

export interface WrappedKeyEnvelope {
  saltB64: string;
  ivB64: string;
  wrappedKeyB64: string;
  iterations: number;
}

export interface EncryptedRosterVault {
  version: 1;
  cipher: "AES-GCM-256";
  ivB64: string;
  ciphertextB64: string;
  passphraseWrap: WrappedKeyEnvelope;
  recoveryWrap: WrappedKeyEnvelope;
}

export const DEFAULT_PBKDF2_ITERATIONS = 310_000;
const MIN_PASSPHRASE_LENGTH = 8;
const RECOVERY_ALPHABET = "ABCDEFGHJKMNPQRSTVWXYZ23456789";

function toArrayBuffer(bytes: Uint8Array): ArrayBuffer {
  return bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength) as ArrayBuffer;
}

function bytesToBase64(bytes: Uint8Array): string {
  let binary = "";
  for (let i = 0; i < bytes.length; i += 1) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary);
}

function base64ToBytes(b64: string): Uint8Array {
  const binary = atob(b64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

function randomBytes(length: number): Uint8Array {
  const out = new Uint8Array(length);
  crypto.getRandomValues(out);
  return out;
}

export function generateRecoveryKey(): string {
  const raw = randomBytes(20);
  const chars: string[] = [];
  for (let i = 0; i < raw.length; i += 1) {
    chars.push(RECOVERY_ALPHABET[raw[i] % RECOVERY_ALPHABET.length]);
  }
  const groups = [
    chars.slice(0, 4).join(""),
    chars.slice(4, 8).join(""),
    chars.slice(8, 12).join(""),
    chars.slice(12, 16).join(""),
    chars.slice(16, 20).join(""),
  ];
  return `SPLV-${groups.join("-")}`;
}

export function normalizeRecoveryKey(key: string): string {
  return key.replace(/[\s-]+/g, "").toUpperCase();
}

async function deriveWrappingKey(
  secret: string,
  salt: Uint8Array,
  iterations: number
): Promise<CryptoKey> {
  const encoder = new TextEncoder();
  const baseKey = await crypto.subtle.importKey(
    "raw",
    encoder.encode(secret),
    "PBKDF2",
    false,
    ["deriveKey"]
  );
  return crypto.subtle.deriveKey(
    {
      name: "PBKDF2",
      salt: toArrayBuffer(salt),
      iterations,
      hash: "SHA-256",
    },
    baseKey,
    { name: "AES-GCM", length: 256 },
    false,
    ["encrypt", "decrypt"]
  );
}

async function wrapVaultKeyBytes(
  rawVaultKey: Uint8Array,
  secret: string,
  iterations: number
): Promise<WrappedKeyEnvelope> {
  const salt = randomBytes(16);
  const iv = randomBytes(12);
  const kek = await deriveWrappingKey(secret, salt, iterations);
  const wrapped = await crypto.subtle.encrypt(
    { name: "AES-GCM", iv: toArrayBuffer(iv) },
    kek,
    toArrayBuffer(rawVaultKey)
  );
  return {
    saltB64: bytesToBase64(salt),
    ivB64: bytesToBase64(iv),
    wrappedKeyB64: bytesToBase64(new Uint8Array(wrapped)),
    iterations,
  };
}

async function unwrapVaultKeyBytes(
  envelope: WrappedKeyEnvelope,
  secret: string
): Promise<Uint8Array> {
  const salt = base64ToBytes(envelope.saltB64);
  const iv = base64ToBytes(envelope.ivB64);
  const wrapped = base64ToBytes(envelope.wrappedKeyB64);
  const kek = await deriveWrappingKey(secret, salt, envelope.iterations);
  const raw = await crypto.subtle.decrypt(
    { name: "AES-GCM", iv: toArrayBuffer(iv) },
    kek,
    toArrayBuffer(wrapped)
  );
  return new Uint8Array(raw);
}

async function importVaultKey(rawBytes: Uint8Array, extractable = false): Promise<CryptoKey> {
  return crypto.subtle.importKey(
    "raw",
    toArrayBuffer(rawBytes),
    { name: "AES-GCM", length: 256 },
    extractable,
    ["encrypt", "decrypt"]
  );
}

async function encryptRosterJson(
  vaultKey: CryptoKey,
  names: RosterNameMap
): Promise<{ ivB64: string; ciphertextB64: string }> {
  const iv = randomBytes(12);
  const plaintext = new TextEncoder().encode(JSON.stringify(names));
  const ciphertext = await crypto.subtle.encrypt(
    { name: "AES-GCM", iv: toArrayBuffer(iv) },
    vaultKey,
    plaintext
  );
  return {
    ivB64: bytesToBase64(iv),
    ciphertextB64: bytesToBase64(new Uint8Array(ciphertext)),
  };
}

function assertValidPassphrase(passphrase: string): void {
  if (passphrase.trim().length < MIN_PASSPHRASE_LENGTH) {
    throw new Error(`Passphrase must be at least ${MIN_PASSPHRASE_LENGTH} characters.`);
  }
}

export async function createRosterVault(
  passphrase: string,
  names: RosterNameMap,
  opts: { iterations?: number } = {}
): Promise<{ payload: EncryptedRosterVault; recoveryKey: string }> {
  assertValidPassphrase(passphrase);
  const iterations = opts.iterations ?? DEFAULT_PBKDF2_ITERATIONS;
  const rawVaultKey = randomBytes(32);
  const vaultKey = await importVaultKey(rawVaultKey, false);
  const recoveryKey = generateRecoveryKey();

  const [passphraseWrap, recoveryWrap, encrypted] = await Promise.all([
    wrapVaultKeyBytes(rawVaultKey, passphrase, iterations),
    wrapVaultKeyBytes(rawVaultKey, normalizeRecoveryKey(recoveryKey), iterations),
    encryptRosterJson(vaultKey, names),
  ]);

  return {
    payload: {
      version: 1,
      cipher: "AES-GCM-256",
      ivB64: encrypted.ivB64,
      ciphertextB64: encrypted.ciphertextB64,
      passphraseWrap,
      recoveryWrap,
    },
    recoveryKey,
  };
}

export async function decryptRosterWithVaultKey(
  payload: EncryptedRosterVault,
  vaultKey: CryptoKey
): Promise<RosterNameMap> {
  const iv = base64ToBytes(payload.ivB64);
  const ciphertext = base64ToBytes(payload.ciphertextB64);
  const decrypted = await crypto.subtle.decrypt(
    { name: "AES-GCM", iv: toArrayBuffer(iv) },
    vaultKey,
    toArrayBuffer(ciphertext)
  );
  const parsed = JSON.parse(new TextDecoder().decode(decrypted)) as unknown;
  if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
    throw new Error("Decrypted roster vault payload is invalid.");
  }
  return parsed as RosterNameMap;
}

export async function unlockRosterVault(
  payload: EncryptedRosterVault,
  secret: string,
  mode: "passphrase" | "recovery"
): Promise<{ names: RosterNameMap; vaultKey: CryptoKey }> {
  const envelope = mode === "recovery" ? payload.recoveryWrap : payload.passphraseWrap;
  const normalizedSecret = mode === "recovery" ? normalizeRecoveryKey(secret) : secret;
  const rawVaultKey = await unwrapVaultKeyBytes(envelope, normalizedSecret);
  const vaultKey = await importVaultKey(rawVaultKey, false);
  const names = await decryptRosterWithVaultKey(payload, vaultKey);
  return { names, vaultKey };
}

export async function encryptRosterWithVaultKey(
  payload: EncryptedRosterVault,
  vaultKey: CryptoKey,
  names: RosterNameMap
): Promise<EncryptedRosterVault> {
  const encrypted = await encryptRosterJson(vaultKey, names);
  return {
    ...payload,
    ivB64: encrypted.ivB64,
    ciphertextB64: encrypted.ciphertextB64,
  };
}

export async function rotateVaultPassphrase(
  payload: EncryptedRosterVault,
  secret: string,
  mode: "passphrase" | "recovery",
  newPassphrase: string,
  opts: { iterations?: number } = {}
): Promise<EncryptedRosterVault> {
  assertValidPassphrase(newPassphrase);
  const envelope = mode === "recovery" ? payload.recoveryWrap : payload.passphraseWrap;
  const normalizedSecret = mode === "recovery" ? normalizeRecoveryKey(secret) : secret;
  const rawVaultKey = await unwrapVaultKeyBytes(envelope, normalizedSecret);
  const iterations = opts.iterations ?? DEFAULT_PBKDF2_ITERATIONS;
  const newPassphraseWrap = await wrapVaultKeyBytes(rawVaultKey, newPassphrase, iterations);

  return {
    ...payload,
    passphraseWrap: newPassphraseWrap,
  };
}
