import { describe, expect, it } from "vitest";
import {
  createRosterVault,
  decryptRosterWithVaultKey,
  encryptRosterWithVaultKey,
  generateRecoveryKey,
  rotateVaultPassphrase,
  unlockRosterVault,
} from "./cryptoVault";

const FAST_OPTS = { iterations: 1000 };

describe("cryptoVault (Option B zero-knowledge roster overlay)", () => {
  it("generates formatted Crockford-safe recovery keys", () => {
    const key = generateRecoveryKey();
    expect(key).toMatch(/^SPLV(-[ABCDEFGHJKMNPQRSTVWXYZ23456789]{4}){5}$/);
  });

  it("encrypts without leaking plaintext names and unlocks with passphrase or recovery key", async () => {
    const names = {
      "blue-otter": "John Smith",
      "gold-robin": "Amira Patel",
    };

    const { payload, recoveryKey } = await createRosterVault(
      "oakwood-staff-passphrase",
      names,
      FAST_OPTS
    );

    const serialised = JSON.stringify(payload);
    expect(serialised).not.toContain("John Smith");
    expect(serialised).not.toContain("Amira Patel");

    const byPass = await unlockRosterVault(payload, "oakwood-staff-passphrase", "passphrase");
    expect(byPass.names).toEqual(names);

    const byRecovery = await unlockRosterVault(payload, recoveryKey.toLowerCase(), "recovery");
    expect(byRecovery.names).toEqual(names);

    await expect(
      unlockRosterVault(payload, "wrong-passphrase-123", "passphrase")
    ).rejects.toThrow();
  });

  it("supports updating names while keeping both unlock paths working", async () => {
    const { payload, recoveryKey } = await createRosterVault(
      "correct horse battery",
      { "blue-otter": "John Smith" },
      FAST_OPTS
    );
    const { vaultKey } = await unlockRosterVault(payload, "correct horse battery", "passphrase");
    const updatedNames = {
      "blue-otter": "John Smith",
      "mint-fox": "Noah Davies",
    };
    const updatedPayload = await encryptRosterWithVaultKey(payload, vaultKey, updatedNames);
    expect(JSON.stringify(updatedPayload)).not.toContain("Noah Davies");

    const reopened = await unlockRosterVault(updatedPayload, recoveryKey, "recovery");
    expect(reopened.names).toEqual(updatedNames);

    const directDecrypted = await decryptRosterWithVaultKey(updatedPayload, vaultKey);
    expect(directDecrypted).toEqual(updatedNames);
  });

  it("rotates passphrase via recovery key and invalidates the old passphrase", async () => {
    const names = { "star-puffin": "Maya Khan" };
    const { payload, recoveryKey } = await createRosterVault(
      "old-school-passphrase",
      names,
      FAST_OPTS
    );

    const rotated = await rotateVaultPassphrase(
      payload,
      recoveryKey,
      "recovery",
      "new-school-passphrase",
      FAST_OPTS
    );

    await expect(
      unlockRosterVault(rotated, "old-school-passphrase", "passphrase")
    ).rejects.toThrow();

    const byNew = await unlockRosterVault(rotated, "new-school-passphrase", "passphrase");
    expect(byNew.names).toEqual(names);

    const byRecovery = await unlockRosterVault(rotated, recoveryKey, "recovery");
    expect(byRecovery.names).toEqual(names);
  });

  it("rejects passphrases shorter than 8 characters", async () => {
    await expect(
      createRosterVault("short", { "blue-otter": "Test" }, FAST_OPTS)
    ).rejects.toThrow(/8 characters/);
  });
});
