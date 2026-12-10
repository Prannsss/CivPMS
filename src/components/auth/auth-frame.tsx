import Link from "next/link";
import { Logo } from "@/components/shell/logo";
import { ThemeToggle } from "@/components/shell/theme-toggle";
import { APP_NAME } from "@/lib/constants";
import { cn } from "@/lib/utils";
import { AuthShowcase } from "./auth-showcase";

export type AuthFrameProps = {
  children: React.ReactNode;
  /** The right-hand panel (hidden below lg). Defaults to the brand showcase. */
  aside?: React.ReactNode;
  /** `default` (400 px) for auth forms, `wide` (560 px) for onboarding and invitations. */
  width?: "default" | "wide";
  /** Extra content on the right of the header row (e.g. "Logged in as …"). */
  headerAside?: React.ReactNode;
};

/**
 * Split layout of the auth, onboarding and invitation screens (mockups 3–5): the form column on
 * the left and the rounded brand panel on the right from `lg`. From `lg` the panel carries the
 * logo and the theme toggle (top right); below `lg`, where the panel is hidden, a small header row
 * shows them above the form.
 */
export function AuthFrame({ children, aside, width = "default", headerAside }: AuthFrameProps) {
  return (
    <div className="flex min-h-dvh w-full bg-background">
      <a
        href="#main-content"
        className="sr-only z-50 rounded-md bg-surface px-4 py-2 text-sm font-medium text-foreground shadow-popover focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus-ring"
      >
        Skip to content
      </a>
      <div className="flex min-w-0 flex-1 flex-col px-4 sm:px-8 lg:px-12 xl:px-16">
        <header
          className={cn(
            "flex h-[72px] shrink-0 items-center justify-between gap-3 sm:h-20",
            headerAside ? "lg:justify-end" : "lg:hidden",
          )}
        >
          <Link href="/" aria-label={`${APP_NAME} home`} className="inline-flex rounded-md focus-ring lg:hidden">
            <Logo size="md" priority />
          </Link>
          <div className="flex min-w-0 items-center gap-2">
            {headerAside}
            <ThemeToggle className="lg:hidden" />
          </div>
        </header>
        <main id="main-content" tabIndex={-1} className="flex flex-1 flex-col justify-start pt-4 pb-8 outline-none sm:justify-center sm:py-12">
          <div className={cn("mx-auto w-full", width === "wide" ? "max-w-[560px]" : "max-w-[400px]")}>{children}</div>
        </main>
      </div>
      <aside
        aria-label={`About ${APP_NAME}`}
        className="sticky top-0 hidden h-dvh w-[48%] max-w-[880px] shrink-0 p-4 lg:flex xl:p-5"
      >
        {aside ?? <AuthShowcase />}
        {/* Level with the panel's logo (panel padding p-10 / xl:p-12 inside the aside's p-4 / xl:p-5). */}
        <div className="absolute top-[52px] right-[52px] xl:top-[64px] xl:right-[64px]">
          <ThemeToggle className="bg-white/15 text-white hover:bg-white/25 hover:text-white" />
        </div>
      </aside>
    </div>
  );
}

export type AuthHeadingProps = {
  title: React.ReactNode;
  description?: React.ReactNode;
  /** Small element above the title (step counter, icon). */
  eyebrow?: React.ReactNode;
  className?: string;
};

/** The page title block of an auth screen: display title + one-line tagline. */
export function AuthHeading({ title, description, eyebrow, className }: AuthHeadingProps) {
  return (
    <div className={cn("flex flex-col gap-2", className)}>
      {eyebrow}
      <h1 className="text-display text-balance text-foreground">{title}</h1>
      {description ? <p className="text-body-lg text-pretty text-muted-foreground">{description}</p> : null}
    </div>
  );
}

const authIconTones = {
  primary: "bg-primary-soft text-primary-text",
  warning: "bg-warning-soft text-warning-text",
} as const;

/** The icon tile above the title of a message-style auth screen (check email, expired link, …). */
export function AuthIcon({ tone = "primary", children }: { tone?: keyof typeof authIconTones; children: React.ReactNode }) {
  return (
    <span
      aria-hidden
      className={cn(
        "mb-4 grid size-14 place-items-center rounded-2xl ring-1 ring-current/15 [&_svg]:size-7",
        authIconTones[tone],
      )}
    >
      {children}
    </span>
  );
}

/** "or" separator between the email form and Google. */
export function AuthDivider({ label = "or" }: { label?: string }) {
  return (
    // Plain text between two decorative rules. No aria-label: "or use email" as a label would also
    // match getByLabel("Email") and confuse screen-reader label lookups.
    <div className="flex items-center gap-3">
      <span aria-hidden className="h-px flex-1 bg-border" />
      <span className="text-caption font-medium tracking-wide text-muted-foreground uppercase">{label}</span>
      <span aria-hidden className="h-px flex-1 bg-border" />
    </div>
  );
}
