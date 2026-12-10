"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Script from "next/script";
import { useRouter } from "next/navigation";
import { useTheme } from "next-themes";
import { Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { toast } from "@/components/ui/toaster";
import { AUTH_POPUP_CHANNEL, AUTH_POPUP_WINDOW_NAME, authPopupFeatures, parseAuthPopupMessage } from "@/lib/auth-popup";
import { ONBOARDING_PATH } from "@/lib/auth-routes";
import { publicGoogleClientId } from "@/lib/env";
import { authRedirectError, DEFAULT_MESSAGES, toAppError } from "@/lib/errors";
import { createGoogleNonce, GOOGLE_GSI_SCRIPT, googleButtonWidth } from "@/lib/google-sign-in";
import { createClient } from "@/lib/supabase/client";
import { cleanNext } from "./auth-flow";

/**
 * Google's "G" mark. Third-party brand artwork must keep Google's own colors, so this is the one
 * place in the app with literal fills instead of design tokens.
 */
function GoogleMark() {
  return (
    <svg aria-hidden viewBox="0 0 24 24" className="size-[18px]">
      <path
        fill="#4285F4"
        d="M23.52 12.27c0-.85-.08-1.67-.22-2.45H12v4.64h6.46a5.52 5.52 0 0 1-2.4 3.62v3h3.88c2.27-2.09 3.58-5.17 3.58-8.81Z"
      />
      <path
        fill="#34A853"
        d="M12 24c3.24 0 5.96-1.07 7.94-2.91l-3.88-3.01c-1.07.72-2.45 1.15-4.06 1.15-3.12 0-5.77-2.11-6.71-4.95H1.28v3.11A12 12 0 0 0 12 24Z"
      />
      <path
        fill="#FBBC05"
        d="M5.29 14.28A7.2 7.2 0 0 1 4.91 12c0-.79.14-1.56.38-2.28V6.61H1.28A12 12 0 0 0 0 12c0 1.94.46 3.77 1.28 5.39l4.01-3.11Z"
      />
      <path
        fill="#EA4335"
        d="M12 4.77c1.76 0 3.34.61 4.59 1.8l3.44-3.44C17.95 1.19 15.24 0 12 0A12 12 0 0 0 1.28 6.61l4.01 3.11C6.23 6.88 8.88 4.77 12 4.77Z"
      />
    </svg>
  );
}

export type GoogleButtonProps = {
  /**
   * Whether Google is switched on in Supabase (from `getAuthProviders()`); `null` when unknown,
   * in which case the button tries and the callback reports problems.
   */
  enabled: boolean | null;
  /** Where to land after signing in (made safe). Defaults to onboarding, which sends onboarded people home. */
  next?: string | null;
  label?: string;
};

/**
 * "Continue with Google". With `NEXT_PUBLIC_GOOGLE_CLIENT_ID` set (and Google on in Supabase) it is
 * Google's own button, which signs in through a small Google popup or the browser's sign-in dialog
 * and shows this site's domain (D50). Otherwise, or if Google's script can't load, it is our button,
 * which runs Supabase's Google OAuth in a small popup window (full-page if popups are blocked).
 */
export function GoogleButton(props: GoogleButtonProps) {
  if (publicGoogleClientId && props.enabled !== false) {
    return <GoogleIdentityButton {...props} clientId={publicGoogleClientId} />;
  }
  return <RedirectGoogleButton {...props} />;
}

/**
 * Supabase OAuth (PKCE) in a small popup window (owner request 2026-12-10): the window returns
 * through /auth/callback?popup=1 → /auth/popup, which reports back on a BroadcastChannel and
 * closes (src/lib/auth-popup.ts). If the browser blocks the popup, the same flow runs full-page.
 */
function RedirectGoogleButton({ enabled, next, label = "Continue with Google" }: GoogleButtonProps) {
  const router = useRouter();
  const [pending, setPending] = useState(false);
  const destination = cleanNext(next) ?? ONBOARDING_PATH;

  // The popup's verdict. Session cookies are already set by then, so a navigation is enough.
  useEffect(() => {
    if (!("BroadcastChannel" in window)) return;
    const channel = new BroadcastChannel(AUTH_POPUP_CHANNEL);
    channel.onmessage = (event: MessageEvent) => {
      const message = parseAuthPopupMessage(event.data, destination);
      if (!message) return;
      setPending(false);
      if (message.ok) {
        router.replace(message.next);
        router.refresh();
        return;
      }
      const failure = authRedirectError(message.error);
      if (failure?.code === "OAUTH_NOT_CONFIGURED") {
        toast.info("Google sign-in isn't set up yet", { description: failure.message });
      } else {
        toast.error("Couldn't sign in with Google", { description: failure?.message ?? DEFAULT_MESSAGES.OAUTH_FAILED });
      }
    };
    return () => channel.close();
  }, [destination, router]);

  async function start() {
    if (enabled === false) {
      toast.info("Google sign-in isn't set up yet", {
        description: "Use your email and password for now. Your administrator can turn Google on later.",
      });
      return;
    }
    // Open the window now, inside the click, or the browser's popup blocker steps in; its address
    // is set once Supabase has built the Google URL.
    const popup =
      "BroadcastChannel" in window
        ? window.open(
            "",
            AUTH_POPUP_WINDOW_NAME,
            authPopupFeatures({
              x: window.screenX,
              y: window.screenY,
              width: window.outerWidth,
              height: window.outerHeight,
            }),
          )
        : null;
    setPending(true);
    const params = new URLSearchParams({ next: destination });
    if (popup) params.set("popup", "1");
    const redirectTo = `${window.location.origin}/auth/callback?${params.toString()}`;
    try {
      const { data, error } = await createClient().auth.signInWithOAuth({
        provider: "google",
        options: { redirectTo, skipBrowserRedirect: popup !== null },
      });
      if (error) throw error;
      if (popup) {
        popup.location.href = data.url;
        popup.focus();
        setPending(false);
      }
      // Without a popup the browser is now leaving for Google; keep the spinner until it does.
    } catch (error) {
      popup?.close();
      setPending(false);
      const appError = toAppError(error);
      if (appError.code === "OAUTH_NOT_CONFIGURED") {
        toast.info("Google sign-in isn't set up yet", { description: DEFAULT_MESSAGES.OAUTH_NOT_CONFIGURED });
      } else {
        toast.error("Couldn't start Google sign-in", { description: appError.message });
      }
    }
  }

  return (
    <Button
      variant="outline"
      size="lg"
      className="w-full"
      onClick={start}
      loading={pending}
      loadingText="Opening Google…"
      data-testid="google-sign-in"
    >
      <GoogleMark />
      {label}
    </Button>
  );
}

// ---------------------------------------------------------------------------
// Google Identity Services (popup / FedCM)
// ---------------------------------------------------------------------------

type GoogleCredentialResponse = { credential?: string };

type GoogleIdentity = {
  initialize(config: {
    client_id: string;
    callback: (response: GoogleCredentialResponse) => void;
    nonce: string;
    ux_mode: "popup";
    use_fedcm_for_button: boolean;
    auto_select: boolean;
    context: "signin" | "signup" | "use";
  }): void;
  renderButton(
    parent: HTMLElement,
    options: {
      type: "standard";
      theme: "outline" | "filled_black";
      size: "large";
      text: "continue_with";
      shape: "rectangular";
      logo_alignment: "center";
      width: number;
      locale: string;
    },
  ): void;
};

function googleIdentity(): GoogleIdentity | null {
  const google = (window as Window & { google?: { accounts?: { id?: GoogleIdentity } } }).google;
  return google?.accounts?.id ?? null;
}

/** How long to wait for Google's script before falling back to the redirect button. */
const SCRIPT_TIMEOUT_MS = 8000;

function GoogleIdentityButton({ enabled, next, label, clientId }: GoogleButtonProps & { clientId: string }) {
  const router = useRouter();
  const { resolvedTheme } = useTheme();
  const slotRef = useRef<HTMLDivElement>(null);
  const nonceRef = useRef<string | null>(null);
  const [scriptReady, setScriptReady] = useState(false);
  const [status, setStatus] = useState<"loading" | "ready" | "failed">("loading");
  const [signingIn, setSigningIn] = useState(false);
  // Bumped after a failed sign-in so the button is set up again with a fresh nonce.
  const [attempt, setAttempt] = useState(0);
  const theme = resolvedTheme === "dark" ? "filled_black" : "outline";

  const onCredential = useCallback(
    async (response: GoogleCredentialResponse) => {
      if (!response.credential) return;
      setSigningIn(true);
      const { error } = await createClient().auth.signInWithIdToken({
        provider: "google",
        token: response.credential,
        nonce: nonceRef.current ?? undefined,
      });
      if (error) {
        setSigningIn(false);
        setAttempt((n) => n + 1);
        const appError = toAppError(error);
        if (appError.code === "OAUTH_NOT_CONFIGURED") {
          toast.info("Google sign-in isn't set up yet", { description: DEFAULT_MESSAGES.OAUTH_NOT_CONFIGURED });
        } else {
          toast.error("Couldn't sign in with Google", { description: DEFAULT_MESSAGES.OAUTH_FAILED });
        }
        return;
      }
      router.replace(cleanNext(next) ?? ONBOARDING_PATH);
      router.refresh();
    },
    [next, router],
  );
  // Google keeps the callback passed to initialize(); route it through a ref so it stays current.
  const onCredentialRef = useRef(onCredential);
  useEffect(() => {
    onCredentialRef.current = onCredential;
  }, [onCredential]);

  // Give up on Google's script (offline, blocked by an extension) and show the redirect button.
  useEffect(() => {
    if (scriptReady) return;
    const timer = window.setTimeout(() => setStatus((s) => (s === "loading" ? "failed" : s)), SCRIPT_TIMEOUT_MS);
    return () => window.clearTimeout(timer);
  }, [scriptReady]);

  // Set up Google's button (again on a new attempt); a fresh nonce each time.
  useEffect(() => {
    if (!scriptReady) return;
    let cancelled = false;
    void (async () => {
      const gis = googleIdentity();
      if (!gis) {
        setStatus("failed");
        return;
      }
      const { nonce, hashedNonce } = await createGoogleNonce();
      if (cancelled) return;
      nonceRef.current = nonce;
      gis.initialize({
        client_id: clientId,
        callback: (response) => void onCredentialRef.current(response),
        nonce: hashedNonce,
        ux_mode: "popup",
        use_fedcm_for_button: true,
        auto_select: false,
        context: "signin",
      });
      setStatus("ready");
    })();
    return () => {
      cancelled = true;
    };
  }, [scriptReady, clientId, attempt]);

  // Draw (and redraw on theme or width changes) Google's button into the slot.
  useEffect(() => {
    const slot = slotRef.current;
    const gis = googleIdentity();
    if (status !== "ready" || !slot || !gis) return;
    let drawnWidth = 0;
    const draw = () => {
      const width = googleButtonWidth(slot.clientWidth);
      if (width === drawnWidth) return;
      drawnWidth = width;
      gis.renderButton(slot, {
        type: "standard",
        theme,
        size: "large",
        text: "continue_with",
        shape: "rectangular",
        logo_alignment: "center",
        width,
        // The app is in English; without this Google follows the browser's language.
        locale: "en",
      });
    };
    draw();
    const observer = new ResizeObserver(draw);
    observer.observe(slot);
    return () => observer.disconnect();
  }, [status, theme, attempt]);

  if (status === "failed") {
    return <RedirectGoogleButton enabled={enabled} next={next} label={label} />;
  }

  return (
    <div className="relative min-h-11">
      <Script src={GOOGLE_GSI_SCRIPT} strategy="afterInteractive" onReady={() => setScriptReady(true)} onError={() => setStatus("failed")} />
      {/* Google renders its button (an iframe) in here; it can't be restyled beyond its options. */}
      {/* color-scheme: light — Google's iframe document is light; when the page is dark, browsers
          paint an opaque backdrop behind an iframe whose color scheme differs (the white box in dark
          mode). Matching it keeps the iframe transparent around Google's button. */}
      <div
        ref={slotRef}
        className="flex w-full justify-center [color-scheme:light]"
        data-testid="google-sign-in"
        aria-busy={signingIn}
      />
      {status === "loading" ? <Skeleton className="absolute inset-0 h-11 rounded-md" aria-hidden /> : null}
      {signingIn ? (
        <div
          role="status"
          className="absolute inset-0 flex items-center justify-center gap-2 rounded-md bg-surface text-sm font-medium text-muted-foreground"
        >
          <Loader2 className="size-4 animate-spin motion-reduce:animate-none" aria-hidden />
          Signing in with Google…
        </div>
      ) : null}
    </div>
  );
}
