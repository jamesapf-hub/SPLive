import { describe, expect, it } from "vitest";
import {
  SERVER_PBKDF2_ITERATIONS,
  buildTotpUri,
  generateRandomPicturePin,
  generateRandomWordPin,
  generateTotpCode,
  generateTotpSecret,
  hashSecret,
  verifySecret,
  verifyTotpCode,
} from "../../worker/schools/crypto";
import { normalizePicturePin } from "./handleGenerator";

describe("worker/schools/crypto", () => {
  it("caps server PBKDF2 iterations at Cloudflare Workers maximum (100,000)", () => {
    expect(SERVER_PBKDF2_ITERATIONS).toBe(100_000);
  });

  it("hashes and verifies secrets with PBKDF2-SHA256", async () => {
    const hash = await hashSecret("strong-staff-password", 1000);
    expect(hash).toMatch(/^pbkdf2\$1000\$[0-9a-f]{32}\$[0-9a-f]{64}$/);
    expect(await verifySecret("strong-staff-password", hash)).toBe(true);
    expect(await verifySecret("wrong-staff-password", hash)).toBe(false);
    expect(await verifySecret("strong-staff-password", "malformed")).toBe(false);
  });

  it("implements RFC 6238 TOTP generation and windowed verification", async () => {
    const secret = generateTotpSecret();
    expect(secret).toMatch(/^[A-Z2-7]{32}$/);

    const uri = buildTotpUri(secret, "head@school.sch.uk", "0123");
    expect(uri).toContain("otpauth://totp/");
    expect(uri).toContain(`secret=${secret}`);
    expect(uri).toContain("issuer=SPLive");

    const now = 1_700_000_000_000;
    const codeNow = await generateTotpCode(secret, now);
    const codePrev = await generateTotpCode(secret, now - 30_000);
    const codeFar = await generateTotpCode(secret, now - 120_000);

    expect(codeNow).toMatch(/^\d{6}$/);
    expect(await verifyTotpCode(secret, codeNow, now)).toBe(true);
    expect(await verifyTotpCode(secret, codePrev, now)).toBe(true);
    if (codeFar !== codeNow && codeFar !== codePrev) {
      expect(await verifyTotpCode(secret, codeFar, now)).toBe(false);
    }
    expect(await verifyTotpCode(secret, "abc123", now)).toBe(false);
  });

  it("generates valid primary-safe Picture and Word PINs", () => {
    for (let i = 0; i < 20; i += 1) {
      const pic = generateRandomPicturePin();
      expect(normalizePicturePin(pic.split("-"))).toBe(pic);
      const word = generateRandomWordPin();
      expect(word).toMatch(/^[a-z]+[2-9]$/);
    }
  });
});
