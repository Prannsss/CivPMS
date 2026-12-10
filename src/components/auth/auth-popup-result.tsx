"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { CheckCircle2, CircleAlert } from "lucide-react";
import { Button } from "@/components/ui/button";
import { AUTH_POPUP_CHANNEL, type AuthPopupMessage } from "@/lib/auth-popup";
import { LOGIN_PATH } from "@/lib/auth-routes";

type Result = { ok: true; next: string } | { ok: false; error: string; message: string };

/**
 * Runs inside the small Google sign-in window: reports the result to the page that opened it and
 * closes the window. If the browser keeps the window open (or nothing is listening), it offers to
 * carry on here instead.
 */
export function AuthPopupResult({ result }: { result: Result }) {
  const [stillOpen, setStillOpen] = useState(false);
  const sent = useRef(false);

  useEffect(() => {
    // Report once, even when React runs effects twice in development.
    if (sent.current) return;
    sent.current = true;
    const message: AuthPopupMessage = result.ok
      ? { type: "civpms-auth-popup", ok: true, next: result.next }
      : { type: "civpms-auth-popup", ok: false, error: result.error };
    if ("BroadcastChannel" in window) {
      const channel = new BroadcastChannel(AUTH_POPUP_CHANNEL);
      channel.postMessage(message);
      channel.close();
    }
    window.close();
    // Still here a moment later: the browser refused to close it, or it wasn't opened as a popup.
    window.setTimeout(() => setStillOpen(true), 600);
  }, [result]);

  const Icon = result.ok ? CheckCircle2 : CircleAlert;
  return (
    <div className="flex w-full max-w-sm flex-col items-center gap-4 text-center" role="status">
      <Icon aria-hidden className={result.ok ? "size-10 text-success" : "size-10 text-danger"} />
      <div className="space-y-1">
        <h1 className="text-h3">{result.ok ? "You're signed in" : "Couldn't sign in with Google"}</h1>
        <p className="text-sm text-muted-foreground">
          {result.ok
            ? stillOpen
              ? "You can close this window, or continue here."
              : "Closing this window…"
            : result.message}
        </p>
      </div>
      {stillOpen ? (
        <Button asChild className="w-full" variant={result.ok ? "primary" : "outline"}>
          <Link href={result.ok ? result.next : LOGIN_PATH}>{result.ok ? "Continue here" : "Back to log in"}</Link>
        </Button>
      ) : null}
    </div>
  );
}
