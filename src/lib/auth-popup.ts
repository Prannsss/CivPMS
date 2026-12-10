/**
 * "Continue with Google" in a small popup window for the Supabase OAuth flow (owner request
 * 2026-12-10; D50 covers Google's own popup when `NEXT_PUBLIC_GOOGLE_CLIENT_ID` is set).
 *
 * The opener opens a small window, sends it to Google through Supabase, and the window comes back
 * through `/auth/callback?popup=1`, which ends on `/auth/popup`. That page reports the result on a
 * BroadcastChannel and closes itself. A channel instead of `window.opener`: the site's
 * Cross-Origin-Opener-Policy (and Google's) cut the opener link once the window visits Google.
 *
 * Pure: no React, no Supabase.
 */
import { safeNextPath } from "./safe-next-path";

export const AUTH_POPUP_CHANNEL = "civpms-auth-popup";
export const AUTH_POPUP_PATH = "/auth/popup";
export const AUTH_POPUP_WINDOW_NAME = "civpms-google-sign-in";

const POPUP_WIDTH = 500;
const POPUP_HEIGHT = 640;

export type AuthPopupMessage =
  | { type: "civpms-auth-popup"; ok: true; next: string }
  | { type: "civpms-auth-popup"; ok: false; error: string };

/** Accepts only well-formed messages; `next` is made safe again on arrival. */
export function parseAuthPopupMessage(data: unknown, fallbackNext: string): AuthPopupMessage | null {
  if (typeof data !== "object" || data === null) return null;
  const message = data as Record<string, unknown>;
  if (message.type !== "civpms-auth-popup") return null;
  if (message.ok === true) {
    return { type: "civpms-auth-popup", ok: true, next: safeNextPath(message.next as string, fallbackNext) };
  }
  if (message.ok === false && typeof message.error === "string") {
    return { type: "civpms-auth-popup", ok: false, error: message.error };
  }
  return null;
}

/** `window.open` features for a small window centred over the current one. */
export function authPopupFeatures(screen: { x: number; y: number; width: number; height: number }): string {
  const width = Math.min(POPUP_WIDTH, Math.max(320, screen.width));
  const height = Math.min(POPUP_HEIGHT, Math.max(480, screen.height));
  const left = Math.max(0, Math.round(screen.x + (screen.width - width) / 2));
  const top = Math.max(0, Math.round(screen.y + (screen.height - height) / 2));
  return `popup=yes,width=${width},height=${height},left=${left},top=${top}`;
}

/** `/auth/popup?next=…` or `/auth/popup?error=…`: where `/auth/callback?popup=1` ends. */
export function authPopupResultPath(result: { next: string } | { error: string }): string {
  const params = new URLSearchParams("next" in result ? { next: result.next } : { error: result.error });
  return `${AUTH_POPUP_PATH}?${params.toString()}`;
}
