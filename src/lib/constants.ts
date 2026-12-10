export const APP_NAME = "CivPMS";
export const APP_TAGLINE = "Project management for engineering and construction teams.";

/** Business timezone for "today", Delayed checks, logs and exports (spec §17.1). */
export const BUSINESS_TIMEZONE = "Asia/Manila";

/** Project card colors (mockup 7). Red/orange/yellow are excluded on purpose: they mean warnings (docs/DECISIONS.md D30). */
export const PROJECT_COLOR_KEYS = ["blue", "green", "pink", "purple", "teal", "graphite"] as const;
export type ProjectColorKey = (typeof PROJECT_COLOR_KEYS)[number];

/** Budget allocation share at which "Near Budget Limit" shows (spec §5.3, A9). */
export const NEAR_BUDGET_THRESHOLD = 0.9;

export const PASSWORD_MIN_LENGTH = 10;
export const INVITATION_TTL_DAYS = 7;
export const SOFT_DELETE_RESTORE_DAYS = 30;
export const WBS_MAX_DEPTH = 3;

/** Desktop project-sidebar collapsed flag ("1"/"0"): read by the project layout so the first paint has the right width. */
export const SIDEBAR_COLLAPSED_COOKIE = "civpms-sidebar-collapsed";

/** Desktop project-sidebar width in px (owner request 2026-12-10: drag the edge to resize). */
export const SIDEBAR_WIDTH_COOKIE = "civpms-sidebar-width";
export const SIDEBAR_WIDTH = { min: 240, default: 284, max: 392 } as const;

/** Cookie value → a width within the limits (the default when missing or invalid). */
export function parseSidebarWidth(value: string | null | undefined): number {
  const width = Number(value);
  if (!value || !Number.isFinite(width)) return SIDEBAR_WIDTH.default;
  return Math.round(Math.min(SIDEBAR_WIDTH.max, Math.max(SIDEBAR_WIDTH.min, width)));
}

/** Projects home layout ("cards" | "list"): read by the home page so the first paint shows the chosen view. */
export const PROJECTS_VIEW_COOKIE = "civpms-projects-view";
export const PROJECTS_VIEWS = ["cards", "list"] as const;
export type ProjectsView = (typeof PROJECTS_VIEWS)[number];

export function parseProjectsView(value: string | null | undefined): ProjectsView {
  return value === "list" ? "list" : "cards";
}
