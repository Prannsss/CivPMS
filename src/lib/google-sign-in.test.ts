import { createHash } from "node:crypto";
import { describe, expect, it } from "vitest";
import { createGoogleNonce, googleButtonWidth, parseGoogleClientId } from "./google-sign-in";

describe("parseGoogleClientId", () => {
  it("accepts a web client ID and normalises it", () => {
    expect(parseGoogleClientId(" 816752476190-abc123def.apps.googleusercontent.com ")).toBe(
      "816752476190-abc123def.apps.googleusercontent.com",
    );
  });

  it("rejects blanks and anything that isn't a client ID", () => {
    expect(parseGoogleClientId(undefined)).toBeNull();
    expect(parseGoogleClientId("")).toBeNull();
    expect(parseGoogleClientId("GOCSPX-secret")).toBeNull();
    expect(parseGoogleClientId("123-abc.apps.googleusercontent.com.evil.com")).toBeNull();
  });
});

describe("createGoogleNonce", () => {
  it("returns a random nonce and its SHA-256 hex digest", async () => {
    const a = await createGoogleNonce();
    const b = await createGoogleNonce();
    expect(a.nonce).toMatch(/^[0-9a-f]{64}$/);
    expect(a.nonce).not.toBe(b.nonce);
    expect(a.hashedNonce).toBe(createHash("sha256").update(a.nonce).digest("hex"));
  });
});

describe("googleButtonWidth", () => {
  it("fills the column within Google's 200–400 px range", () => {
    expect(googleButtonWidth(358)).toBe(358);
    expect(googleButtonWidth(520)).toBe(400);
    expect(googleButtonWidth(120)).toBe(200);
  });
});
