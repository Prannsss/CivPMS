"use client";

import { useCallback, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  ArrowLeft,
  CalendarDays,
  ChartGantt,
  ChartSpline,
  History,
  LayoutDashboard,
  ListTree,
  LogOut,
  PanelLeftClose,
  PanelLeftOpen,
  Settings,
  Users,
  type LucideIcon,
} from "lucide-react";
import { ProjectAvatar } from "@/components/ui/project-color";
import type { DerivedBadge, ProjectStatus } from "@/components/ui/status-badge";
import { Kbd } from "@/components/ui/kbd";
import { SimpleTooltip } from "@/components/ui/tooltip";
import { SIDEBAR_COLLAPSED_COOKIE, SIDEBAR_WIDTH, SIDEBAR_WIDTH_COOKIE } from "@/lib/constants";
import { cn } from "@/lib/utils";
import type { SignOutHandler } from "./user-menu";

export type ProjectNavItem = {
  id: string;
  label: string;
  href: string;
  icon: LucideIcon;
  /** Planned for a later phase: links to its "coming next" page and shows a "Soon" tag. */
  soon?: boolean;
  /** Rendered as a non-interactive item. */
  disabled?: boolean;
  /** Section heading shown above this item and the ones after it that share it ("Planning"). */
  group?: string;
  /** Keyboard shortcut (G then a letter), shown in the tooltip and the command palette. */
  shortcut?: string[];
};

/** "All projects" in the sidebar and the palette's home item. */
export const HOME_SHORTCUT = ["G", "H"];

export type ProjectSidebarProject = {
  name: string;
  /** A PROJECT_COLOR_KEYS key. */
  color?: string | null;
  status?: ProjectStatus;
  derivedBadges?: ReadonlyArray<DerivedBadge>;
};

/** Default project navigation (mockup 8 + spec §9). Gantt and S-Curve are "coming next" in Phase 0–1. */
export function getProjectNavItems(projectId: string, basePath = "/projects"): ProjectNavItem[] {
  const base = `${basePath}/${projectId}`;
  return [
    { id: "dashboard", label: "Dashboard", href: base, icon: LayoutDashboard, shortcut: ["G", "D"] },
    { id: "wbs", label: "Work Breakdown", href: `${base}/wbs`, icon: ListTree, group: "Planning", shortcut: ["G", "W"] },
    { id: "gantt", label: "Gantt Chart", href: `${base}/gantt`, icon: ChartGantt, group: "Planning", shortcut: ["G", "G"] },
    { id: "s-curve", label: "S-Curve", href: `${base}/s-curve`, icon: ChartSpline, group: "Planning", shortcut: ["G", "S"] },
    { id: "calendar", label: "Calendar", href: `${base}/calendar`, icon: CalendarDays, group: "Planning", shortcut: ["G", "C"] },
    { id: "collaborators", label: "Collaborators", href: `${base}/collaborators`, icon: Users, group: "Manage", shortcut: ["G", "T"] },
    { id: "audit", label: "Audit Trail", href: `${base}/audit`, icon: History, group: "Manage", shortcut: ["G", "A"] },
    { id: "settings", label: "Project Settings", href: `${base}/settings`, icon: Settings, group: "Manage", shortcut: ["G", "P"] },
  ];
}

/** Longest href that matches the current path wins (so Dashboard isn't active on every tab). */
export function findActiveNavId(items: ReadonlyArray<ProjectNavItem>, pathname: string | null): string | undefined {
  if (!pathname) return undefined;
  let best: ProjectNavItem | undefined;
  for (const item of items) {
    const matches = pathname === item.href || pathname.startsWith(`${item.href}/`);
    if (matches && (!best || item.href.length > best.href.length)) best = item;
  }
  return best?.id;
}

const sidebarFocus =
  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sidebar-fg";

/**
 * Rail labels stay mounted and fade, so nothing re-flows when the rail collapses: icons keep the
 * same x in both states (18 px padding centres a 20 px icon in the 80 px rail) and only the width
 * animates. Labels fade out quickly on collapse and fade in once the rail has mostly opened.
 */
function railLabel(collapsed: boolean) {
  return cn(
    "min-w-0 overflow-hidden whitespace-nowrap transition-opacity",
    // Collapsed it takes no room, so the icon centres in the 44 px square.
    collapsed ? "w-0 flex-none opacity-0 duration-100" : "flex-1 opacity-100 duration-200 delay-150",
  );
}

/**
 * Nav item / Logout box. Expanded: full width with 18 px padding. Collapsed: a 44 px square centred
 * in the rail (`mx-auto`), so the white active pill sits evenly around the icon; the icon keeps
 * the same x in both states (rail centre = 12 px nav padding + 18 + 10).
 */
function railItem(collapsed: boolean) {
  return collapsed ? "mx-auto w-11 justify-center gap-0 px-0" : "w-full gap-3 px-[18px]";
}

export type ProjectSidebarProps = {
  project: ProjectSidebarProject;
  items: ReadonlyArray<ProjectNavItem>;
  /** Active item id; derived from the URL when omitted. */
  activeId?: string;
  allProjectsHref?: string;
  signOut: SignOutHandler;
  /** Icon-only rail (lg+ only). */
  collapsed?: boolean;
  onCollapsedChange?: (collapsed: boolean) => void;
  /** Called after a nav link is clicked (closes the mobile sheet). */
  onNavigate?: () => void;
  /** `rail`: sticky desktop panel; `sheet`: inside the mobile drawer. */
  mode?: "rail" | "sheet";
  className?: string;
};

/** Project workspace navigation (mockup 8): blue panel, white active pill, red Logout at the bottom. */
export function ProjectSidebar({
  project,
  items,
  activeId,
  allProjectsHref = "/",
  signOut,
  collapsed = false,
  onCollapsedChange,
  onNavigate,
  mode = "rail",
  className,
}: ProjectSidebarProps) {
  const pathname = usePathname();
  const active = activeId ?? findActiveNavId(items, pathname);
  const isCollapsed = mode === "rail" && collapsed;
  const canCollapse = mode === "rail" && Boolean(onCollapsedChange);
  const groups = groupNavItems(items);

  return (
    <div
      data-collapsed={isCollapsed || undefined}
      className={cn("flex h-full min-h-0 flex-col overflow-hidden bg-sidebar-bg text-sidebar-fg", className)}
    >
      {/* Back link */}
      <div className="pt-3 pl-[22px]">
        <SimpleTooltip content={<ShortcutHint label="All projects" keys={HOME_SHORTCUT} />} side="right">
          <Link
            href={allProjectsHref}
            onClick={onNavigate}
            className={cn(
              "inline-flex h-9 items-center rounded-full px-2.5 text-[13px] font-medium text-sidebar-fg transition-colors hover:bg-sidebar-hover",
              sidebarFocus,
            )}
          >
            <ArrowLeft aria-hidden className="size-4 shrink-0" />
            {/* Width + opacity so the pill closes into a 36 px circle without a jump. */}
            <span
              className={cn(
                "overflow-hidden whitespace-nowrap transition-[max-width,margin,opacity] duration-300 ease-in-out",
                isCollapsed ? "ml-0 max-w-0 opacity-0" : "ml-2 max-w-40 opacity-100",
              )}
            >
              All projects
            </span>
          </Link>
        </SimpleTooltip>
      </div>

      {/* Project identity: avatar, name and the collapse toggle. Collapsed, the avatar itself expands
          the rail (it shows the expand icon on hover/focus). */}
      <div className={cn("flex items-center gap-3 pt-4 pb-5 pl-5", canCollapse ? "pr-3" : "pr-5")}>
        {canCollapse && isCollapsed ? (
          <SimpleTooltip content="Expand sidebar" side="right">
            <button
              type="button"
              onClick={() => onCollapsedChange?.(false)}
              aria-label="Expand sidebar"
              aria-expanded={false}
              className={cn("group/expand relative shrink-0 rounded-full", sidebarFocus)}
            >
              <ProjectAvatar
                name={project.name}
                color={project.color}
                size="md"
                className="ring-2 ring-sidebar-fg/40 transition-[width,height,font-size,opacity] duration-300 ease-in-out group-hover/expand:opacity-0 group-focus-visible/expand:opacity-0"
              />
              <span
                aria-hidden
                className="absolute inset-0 flex items-center justify-center rounded-full bg-sidebar-hover opacity-0 ring-2 ring-sidebar-fg/40 transition-opacity duration-200 group-hover/expand:opacity-100 group-focus-visible/expand:opacity-100"
              >
                <PanelLeftOpen className="size-5" />
              </span>
            </button>
          </SimpleTooltip>
        ) : (
          <ProjectAvatar
            name={project.name}
            color={project.color}
            size={isCollapsed ? "md" : "lg"}
            className="shrink-0 ring-2 ring-sidebar-fg/40 transition-[width,height,font-size] duration-300 ease-in-out"
          />
        )}
        {/* Fixed width in the rail so the name never re-wraps while the width animates.
            Status and badges live in the page header, not here. */}
        <p
          aria-hidden={isCollapsed || undefined}
          className={cn(
            "line-clamp-2 text-base leading-[1.3rem] font-semibold tracking-[-0.01em] break-words transition-opacity",
            // Rail: a width tied to the sidebar's (--sidebar-width, set by the shell; 284 − 140 = 9rem),
            // not to the animating box, so the name never re-wraps while the rail opens or closes.
            mode === "rail"
              ? canCollapse
                ? "w-[calc(var(--sidebar-width,17.75rem)-8.75rem)] shrink-0"
                : "w-[calc(var(--sidebar-width,17.75rem)-6.25rem)] shrink-0"
              : "min-w-0 flex-1",
            isCollapsed ? "opacity-0 duration-100" : "opacity-100 duration-200 delay-150",
          )}
        >
          {project.name}
        </p>
        {canCollapse ? (
          <SimpleTooltip content="Collapse sidebar" side="bottom" disabled={isCollapsed}>
            <button
              type="button"
              onClick={() => onCollapsedChange?.(true)}
              aria-label="Collapse sidebar"
              aria-expanded
              aria-hidden={isCollapsed || undefined}
              tabIndex={isCollapsed ? -1 : undefined}
              className={cn(
                "flex size-9 shrink-0 items-center justify-center rounded-md text-sidebar-fg transition-[background-color,opacity] hover:bg-sidebar-hover",
                sidebarFocus,
                isCollapsed ? "pointer-events-none opacity-0 duration-100" : "opacity-100 duration-200 delay-150",
              )}
            >
              <PanelLeftClose aria-hidden className="size-5" />
            </button>
          </SimpleTooltip>
        ) : null}
      </div>

      <div aria-hidden className="mx-4 h-px bg-sidebar-border" />

      {/* Navigation: Dashboard, then "Planning" and "Manage" groups. Collapsed, a group's heading
          becomes a thin divider in the same slot, so nothing moves. */}
      {/* overflow-x-hidden: an auto/scroll y-axis would otherwise make x scroll too. */}
      <nav aria-label="Project" className="min-h-0 flex-1 overflow-x-hidden overflow-y-auto px-3 py-3">
        {groups.map((group, groupIndex) => (
          <div key={group.label ?? `group-${groupIndex}`} className={cn(groupIndex > 0 && "mt-4")}>
            {group.label ? (
              <div className="relative mb-1 flex h-6 items-center px-[18px]">
                <span
                  aria-hidden
                  className={cn(
                    "absolute inset-x-3 top-1/2 h-px bg-sidebar-border transition-opacity",
                    isCollapsed ? "opacity-100 duration-200 delay-150" : "opacity-0 duration-100",
                  )}
                />
                <p
                  id={`nav-group-${groupIndex}`}
                  className={cn(
                    "text-[11px] leading-4 font-semibold tracking-[0.08em] whitespace-nowrap text-sidebar-fg uppercase transition-opacity",
                    isCollapsed ? "opacity-0 duration-100" : "opacity-100 duration-200 delay-150",
                  )}
                >
                  {group.label}
                </p>
              </div>
            ) : null}
            <ul className="flex flex-col gap-1" aria-labelledby={group.label ? `nav-group-${groupIndex}` : undefined}>
              {group.items.map((item) => {
                const Icon = item.icon;
                const isActive = item.id === active;
                const isDisabled = item.disabled;
                const inner = (
                  <>
                    <Icon
                      aria-hidden
                      className="size-5 shrink-0 transition-transform duration-300 ease-in-out motion-safe:[:hover>&]:scale-110"
                    />
                    <span className={railLabel(isCollapsed)}>{item.label}</span>
                    {!isCollapsed && item.soon ? (
                      <span
                        className={cn(
                          "rounded-full px-2 py-0.5 text-[10px] leading-4 font-semibold tracking-wide uppercase",
                          isActive
                            ? "bg-sidebar-bg text-sidebar-fg dark:bg-black/30 dark:text-white"
                            : "bg-black/25 text-white dark:bg-sidebar-hover dark:text-sidebar-fg",
                        )}
                      >
                        Soon
                      </span>
                    ) : null}
                  </>
                );
                const itemClass = cn(
                  "flex h-11 items-center rounded-md text-[15px] leading-5 font-medium transition-[background-color,color,box-shadow] duration-150",
                  railItem(isCollapsed),
                  sidebarFocus,
                  isActive
                    ? "bg-sidebar-active-bg text-sidebar-active-fg shadow-sm"
                    : "text-sidebar-fg hover:bg-sidebar-hover",
                  isDisabled && "cursor-not-allowed opacity-70 hover:bg-transparent",
                );
                const label = item.soon ? `${item.label} (coming soon)` : item.label;
                return (
                  <li key={item.id}>
                    {/* Collapsed: the name and its shortcut. Expanded (name visible): the shortcut only. */}
                    <SimpleTooltip
                      content={<ShortcutHint label={isCollapsed ? label : null} keys={item.shortcut} />}
                      side="right"
                      disabled={!isCollapsed && !item.shortcut}
                    >
                      {isDisabled ? (
                        <span role="link" aria-disabled="true" className={itemClass} tabIndex={-1}>
                          {inner}
                          {item.soon ? <span className="sr-only">(coming soon)</span> : null}
                        </span>
                      ) : (
                        <Link
                          href={item.href}
                          onClick={onNavigate}
                          aria-current={isActive ? "page" : undefined}
                          className={itemClass}
                        >
                          {inner}
                        </Link>
                      )}
                    </SimpleTooltip>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </nav>

      {/* Footer: Logout on its own */}
      <div aria-hidden className="mx-4 h-px bg-sidebar-border" />
      <div className="px-3 pt-3 pb-3">
        <SignOutButton signOut={signOut} collapsed={isCollapsed} />
      </div>
    </div>
  );
}

/** Tooltip text with the shortcut keys after it, styled for the dark tooltip surface. */
function ShortcutHint({ label, keys }: { label: string | null; keys?: ReadonlyArray<string> }) {
  return (
    <span className="inline-flex items-center gap-2">
      {label ? <span>{label}</span> : <span>Shortcut</span>}
      {keys ? (
        <span className="inline-flex items-center gap-1" aria-label={`Shortcut: ${keys.join(" then ")}`}>
          {keys.map((key, index) => (
            <Kbd key={`${key}-${index}`} className="border-inverse-foreground/25 bg-inverse-foreground/10 text-inverse-foreground">
              {key}
            </Kbd>
          ))}
        </span>
      ) : null}
    </span>
  );
}

type NavGroup = { label: string | null; items: ProjectNavItem[] };

/** Consecutive items with the same `group` form one section; items without a group stand alone. */
export function groupNavItems(items: ReadonlyArray<ProjectNavItem>): NavGroup[] {
  const groups: NavGroup[] = [];
  for (const item of items) {
    const label = item.group ?? null;
    const last = groups.at(-1);
    if (last && last.label === label) last.items.push(item);
    else groups.push({ label, items: [item] });
  }
  return groups;
}

function SignOutButton({ signOut, collapsed }: { signOut: SignOutHandler; collapsed: boolean }) {
  const className = cn(
    "flex h-11 items-center rounded-md bg-danger text-[15px] font-medium text-danger-foreground shadow-xs transition-colors hover:bg-danger-hover",
    railItem(collapsed),
    sidebarFocus,
  );
  const content = (
    <>
      <LogOut aria-hidden className="size-5 shrink-0" />
      <span className={cn(railLabel(collapsed), "text-left")}>Logout</span>
    </>
  );
  const button =
    "action" in signOut ? (
      <form action={signOut.action} method={typeof signOut.action === "string" ? "post" : undefined}>
        <button type="submit" className={className}>
          {content}
        </button>
      </form>
    ) : (
      <button type="button" onClick={signOut.onSignOut} className={className}>
        {content}
      </button>
    );
  return (
    <SimpleTooltip content="Logout" side="right" disabled={!collapsed}>
      {button}
    </SimpleTooltip>
  );
}


function writeCollapsedCookie(value: boolean) {
  document.cookie = `${SIDEBAR_COLLAPSED_COOKIE}=${value ? "1" : "0"}; path=/; max-age=31536000; samesite=lax`;
}

/**
 * Collapsed state for the desktop rail, per browser. The server renders from the cookie, so a
 * collapsed rail no longer paints expanded and then animates shut after hydration.
 */
export function useSidebarCollapsed(initial = false): [boolean, (value: boolean) => void] {
  const [collapsed, setCollapsed] = useState(initial);

  const update = useCallback((value: boolean) => {
    writeCollapsedCookie(value);
    setCollapsed(value);
  }, []);
  return [collapsed, update];
}

/**
 * Desktop rail width in px, per browser (owner request 2026-12-10: drag the sidebar's edge).
 * `setWidth` updates live while dragging; `commit` also stores it in the cookie the server reads.
 */
export function useSidebarWidth(initial: number = SIDEBAR_WIDTH.default): {
  width: number;
  setWidth: (value: number) => void;
  commit: (value: number) => void;
} {
  const [width, setWidthState] = useState(initial);
  const setWidth = useCallback((value: number) => {
    setWidthState(clampSidebarWidth(value));
  }, []);
  const commit = useCallback((value: number) => {
    const next = clampSidebarWidth(value);
    setWidthState(next);
    document.cookie = `${SIDEBAR_WIDTH_COOKIE}=${next}; path=/; max-age=31536000; samesite=lax`;
  }, []);
  return { width, setWidth, commit };
}

export function clampSidebarWidth(value: number): number {
  return Math.round(Math.min(SIDEBAR_WIDTH.max, Math.max(SIDEBAR_WIDTH.min, value)));
}
