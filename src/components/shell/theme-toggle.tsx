"use client";

import { useState, useSyncExternalStore } from "react";
import { flushSync } from "react-dom";
import { Moon, Sun } from "lucide-react";
import { useTheme } from "next-themes";
import { IconButton } from "@/components/ui/icon-button";
import { SegmentedControl } from "@/components/ui/segmented-control";
import { cn } from "@/lib/utils";

/** Two themes only: a click switches between them (no "System" choice). */
export type ThemeChoice = "light" | "dark";

export const THEME_OPTIONS = [
  { value: "light", label: "Light", icon: <Sun /> },
  { value: "dark", label: "Dark", icon: <Moon /> },
] as const satisfies ReadonlyArray<{ value: ThemeChoice; label: string; icon: React.ReactNode }>;

const noopSubscribe = () => () => {};

/** true after hydration — the stored theme is only known on the client. */
export function useMounted(): boolean {
  return useSyncExternalStore(noopSubscribe, () => true, () => false);
}

/** A screen point the theme change spreads from (viewport coordinates). */
export type RippleOrigin = { x: number; y: number };

/** Centre of an element, e.g. the button that was clicked. */
export function originOf(element: Element | null | undefined): RippleOrigin | undefined {
  if (!element) return undefined;
  const rect = element.getBoundingClientRect();
  return { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 };
}

type ViewTransitionDocument = Document & {
  startViewTransition?: (update: () => void) => { ready: Promise<void> };
};

/**
 * Switches the theme with a ripple (owner request 2026-12-10): the new theme grows as a circle from
 * `origin` (the clicked control; the screen centre otherwise) over the old one, using the View
 * Transitions API. Browsers without it, and people who prefer reduced motion, get the instant switch.
 */
export function switchThemeWithRipple(next: ThemeChoice, apply: (value: ThemeChoice) => void, origin?: RippleOrigin) {
  const doc = document as ViewTransitionDocument;
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (typeof doc.startViewTransition !== "function" || reduceMotion) {
    apply(next);
    return;
  }
  const root = document.documentElement;
  const x = origin?.x ?? window.innerWidth / 2;
  const y = origin?.y ?? window.innerHeight / 2;
  // Far enough to cover the farthest corner of the screen.
  const radius = Math.hypot(Math.max(x, window.innerWidth - x), Math.max(y, window.innerHeight - y));
  const transition = doc.startViewTransition(() => {
    // The new theme must be on the page when this returns: set next-themes' class here directly
    // (it applies the same class again after its own render) and render synchronously.
    root.classList.remove("light", "dark");
    root.classList.add(next);
    root.style.colorScheme = next;
    flushSync(() => apply(next));
  });
  transition.ready
    .then(() => {
      root.animate(
        { clipPath: [`circle(0px at ${x}px ${y}px)`, `circle(${radius}px at ${x}px ${y}px)`] },
        { duration: 550, easing: "cubic-bezier(0.65, 0, 0.35, 1)", pseudoElement: "::view-transition-new(root)" },
      );
    })
    .catch(() => undefined);
}

/**
 * The theme on screen and a setter that always stores an explicit light/dark choice. Until the
 * person picks one, the very first visit shows the device's setting (`resolvedTheme`). Both setters
 * ripple from `origin` when given.
 */
export function useThemeChoice(): {
  theme: ThemeChoice;
  mounted: boolean;
  setTheme: (value: ThemeChoice, origin?: RippleOrigin) => void;
  toggle: (origin?: RippleOrigin) => void;
} {
  const { resolvedTheme, setTheme } = useTheme();
  const mounted = useMounted();
  const theme: ThemeChoice = mounted && resolvedTheme === "dark" ? "dark" : "light";
  const set = (value: ThemeChoice, origin?: RippleOrigin) => {
    if (value === theme) return;
    switchThemeWithRipple(value, setTheme, origin);
  };
  return { theme, mounted, setTheme: set, toggle: (origin) => set(theme === "dark" ? "light" : "dark", origin) };
}

export type ThemeToggleProps = {
  /** `button`: round icon button that flips the theme on click (top bar). `segmented`: Light | Dark (settings). */
  variant?: "button" | "segmented";
  className?: string;
};

export function ThemeToggle({ variant = "button", className }: ThemeToggleProps) {
  const { theme, mounted, setTheme, toggle } = useThemeChoice();
  // Bumped on every click so the icon re-mounts and plays its spin. A keyframe animation, not a
  // transition: next-themes turns transitions off for the frame in which the theme changes.
  const [spins, setSpins] = useState(0);

  if (variant === "segmented") {
    return (
      <SegmentedControl
        aria-label="Theme"
        options={THEME_OPTIONS}
        value={theme}
        // The segment just clicked (or reached with the arrow keys) has focus: ripple from it.
        onValueChange={(value) => setTheme(value, originOf(document.activeElement))}
        className={className}
      />
    );
  }

  const isDark = theme === "dark";
  return (
    <IconButton
      aria-label="Dark mode"
      aria-pressed={mounted ? isDark : undefined}
      tooltip={isDark ? "Switch to light mode" : "Switch to dark mode"}
      variant="soft"
      className={className}
      onClick={(event) => {
        toggle(originOf(event.currentTarget));
        setSpins((n) => n + 1);
      }}
    >
      <span key={spins} aria-hidden className={cn("inline-flex", spins > 0 && "animate-theme-spin")}>
        <Sun className="motion-safe:group-hover/icon:rotate-45 dark:hidden" />
        <Moon className="hidden motion-safe:group-hover/icon:-rotate-[20deg] dark:block" />
      </span>
    </IconButton>
  );
}
