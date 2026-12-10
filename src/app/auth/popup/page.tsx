import type { Metadata } from "next";
import { AuthPopupResult } from "@/components/auth/auth-popup-result";
import { ONBOARDING_PATH } from "@/lib/auth-routes";
import { authRedirectError } from "@/lib/errors";
import { safeNextPath } from "@/lib/safe-next-path";

export const metadata: Metadata = { title: "Google sign-in", robots: { index: false } };

/**
 * End of "Continue with Google" in a small window (`/auth/callback?popup=1` lands here). Tells the
 * page that opened the window how it went, then closes (src/lib/auth-popup.ts).
 */
export default async function AuthPopupPage({ searchParams }: PageProps<"/auth/popup">) {
  const params = await searchParams;
  const error = authRedirectError(typeof params.error === "string" ? params.error : null);
  const next = safeNextPath(typeof params.next === "string" ? params.next : null, ONBOARDING_PATH);
  return (
    <main className="flex min-h-dvh items-center justify-center bg-background p-6">
      <AuthPopupResult
        result={error ? { ok: false, error: error.code.toLowerCase(), message: error.message } : { ok: true, next }}
      />
    </main>
  );
}
