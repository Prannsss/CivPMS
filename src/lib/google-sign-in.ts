/**
 * Google Identity Services (GIS) helpers for "Continue with Google" in a popup (D50).
 *
 * Pure and dependency-free so `next.config.ts` (security headers) and the browser button can both
 * import it. The button uses GIS only when `NEXT_PUBLIC_GOOGLE_CLIENT_ID` holds a valid web client
 * ID; otherwise it keeps the full-page Supabase OAuth redirect.
 */

/** Where Google's script, button iframe, styles and calls live (allowed in the CSP when enabled). */
export const GOOGLE_GSI_ORIGIN = "https://accounts.google.com";
export const GOOGLE_GSI_SCRIPT = `${GOOGLE_GSI_ORIGIN}/gsi/client`;

const CLIENT_ID_PATTERN = /^[0-9]+-[a-z0-9]+\.apps\.googleusercontent\.com$/;

/** A Google OAuth web client ID (`123-abc.apps.googleusercontent.com`), or `null` when unset/invalid. */
export function parseGoogleClientId(value: string | null | undefined): string | null {
  const trimmed = value?.trim().toLowerCase();
  return trimmed && CLIENT_ID_PATTERN.test(trimmed) ? trimmed : null;
}

function toHex(bytes: Uint8Array): string {
  return Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
}

/**
 * A fresh replay-protection nonce. Supabase hashes the raw `nonce` it receives (SHA-256, hex) and
 * compares it with the ID token's `nonce` claim, so Google gets `hashedNonce` and
 * `signInWithIdToken` gets `nonce`.
 */
export async function createGoogleNonce(
  cryptoImpl: Crypto = globalThis.crypto,
): Promise<{ nonce: string; hashedNonce: string }> {
  const nonce = toHex(cryptoImpl.getRandomValues(new Uint8Array(32)));
  const digest = await cryptoImpl.subtle.digest("SHA-256", new TextEncoder().encode(nonce));
  return { nonce, hashedNonce: toHex(new Uint8Array(digest)) };
}

/** Google's rendered button accepts 200–400 px; fill the column up to that. */
export function googleButtonWidth(containerWidth: number): number {
  return Math.round(Math.min(400, Math.max(200, containerWidth)));
}
