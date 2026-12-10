"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import { ArrowDownUp, History, LayoutGrid, List, Plus } from "lucide-react";
import { PendingInvitations, type PendingInvitation } from "@/components/invitations/pending-invitations";
import { Button } from "@/components/ui/button";
import { useConfirm } from "@/components/ui/confirm-dialog";
import { PageHeader } from "@/components/ui/page-header";
import { SegmentedControl } from "@/components/ui/segmented-control";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { toast } from "@/components/ui/toaster";
import { PROJECTS_VIEW_COOKIE, type ProjectsView } from "@/lib/constants";
import { pluralize } from "@/lib/domain/format";
import { cn } from "@/lib/utils";
import { deleteProject, restoreProject, setProjectArchived } from "@/server/actions/projects";
import type { HomeProject, TrashedProject } from "@/server/queries/projects";
import { AddProjectTile } from "./add-project-tile";
import { CreateProjectDialog } from "./create-project-dialog";
import { FilteredEmptyState, FirstRunEmptyState, NoAssignedProjectsState } from "./home-empty-states";
import {
  applyHomeQuery,
  countByFilter,
  FILTER_LABELS,
  HOME_FILTERS,
  HOME_SORTS,
  homeQueryHref,
  homeSummary,
  parseHomeQuery,
  SORT_LABELS,
  type HomeFilter,
  type HomeQuery,
  type HomeSort,
} from "./home-filters";
import { ProjectCard } from "./project-card";
import { ProjectList } from "./project-list";
import { RecentlyDeletedSheet } from "./recently-deleted-sheet";
import { suggestedProjectColor } from "./trash";

export type ProjectsHomeProps = {
  projects: HomeProject[];
  /** Owner PM's trash; null for everyone else (no "Recently deleted"). */
  trash: TrashedProject[] | null;
  invitations: PendingInvitation[];
  canCreate: boolean;
  isOwner: boolean;
  companyId: string;
  companyName: string;
  email: string;
  /** Server render time (ISO) for relative times. */
  now: string;
  /** Cards or list, from the `PROJECTS_VIEW_COOKIE` cookie (so the first paint is right). */
  initialView?: ProjectsView;
};

const VIEW_OPTIONS = [
  { value: "cards", label: "Cards", icon: <LayoutGrid aria-hidden />, iconOnly: true },
  { value: "list", label: "List", icon: <List aria-hidden />, iconOnly: true },
] as const;

/** Remembers the chosen view for a year (read on the server by the home page). */
function storeView(view: ProjectsView) {
  document.cookie = `${PROJECTS_VIEW_COOKIE}=${view}; path=/; max-age=31536000; samesite=lax`;
}

/** Filters where the "Add project" tile makes sense (a new project starts in Planning). */
const TILE_FILTERS: ReadonlySet<HomeFilter> = new Set(["all", "planning", "active"]);

/**
 * The projects home for company members (mockups 6–7): header with a count summary, URL-synced
 * toolbar (status segments; sort sits beside "Add project"; searching is the top bar's ⌘K), the card grid with the "Add project" tile, the create dialog
 * (also opened by `/?new=1` from the command palette) and the Owner PM's "Recently deleted" drawer.
 */
export function ProjectsHome({
  projects,
  trash,
  invitations,
  canCreate,
  isOwner,
  companyId,
  companyName,
  email,
  now,
  initialView = "cards",
}: ProjectsHomeProps) {
  const [layout, setLayout] = useState<ProjectsView>(initialView);
  const searchParams = useSearchParams();
  const search = searchParams.toString();
  const confirm = useConfirm();
  const [trashOpen, setTrashOpen] = useState(false);

  // The toolbar state lives in the URL (?status=&q=&sort=). It is mirrored in local state so typing
  // never waits for the router, and re-read whenever the URL changes from elsewhere (palette, links).
  const [query, setQuery] = useState<HomeQuery>(() => parseHomeQuery(searchParams));
  const [seenSearch, setSeenSearch] = useState(search);
  const queryRef = useRef(query);
  if (seenSearch !== search) {
    setSeenSearch(search);
    const next = parseHomeQuery(searchParams);
    if (homeQueryHref(next) !== homeQueryHref(query)) setQuery(next);
  }
  useEffect(() => {
    queryRef.current = query;
  }, [query]);

  const createOpen = canCreate && searchParams.get("new") === "1";

  /** replaceState keeps the URL in sync without a server round trip (Next syncs useSearchParams). */
  const updateQuery = useCallback((patch: Partial<HomeQuery>) => {
    const next = { ...queryRef.current, ...patch };
    queryRef.current = next;
    setQuery(next);
    window.history.replaceState(null, "", homeQueryHref(next, window.location.search));
  }, []);

  const setCreateOpen = useCallback((open: boolean) => {
    const params = new URLSearchParams(window.location.search);
    if (open) params.set("new", "1");
    else params.delete("new");
    const next = params.toString();
    window.history.replaceState(null, "", next ? `/?${next}` : "/");
  }, []);

  // No search box on this page any more (the top bar's ⌘K searches projects): an old `?q=` link is
  // ignored rather than filtering invisibly, and the next change drops it from the URL.
  const view = useMemo<HomeQuery>(() => ({ ...query, q: "" }), [query]);
  const visible = useMemo(() => applyHomeQuery(projects, view), [projects, view]);
  const counts = useMemo(() => countByFilter(projects, ""), [projects]);
  const summary = homeSummary(projects);
  const hasAnyProject = projects.length > 0;
  const trashCount = trash?.length ?? 0;
  const filtered = query.filter !== "all";

  async function handleArchive(project: HomeProject, archived: boolean) {
    const result = await setProjectArchived({ projectId: project.id, archived });
    if (!result.ok) {
      toast.error(archived ? "Couldn't archive the project" : "Couldn't unarchive the project", {
        description: result.error.message,
      });
      return;
    }
    toast.undo(archived ? "Project archived" : "Project unarchived", async () => {
      const undo = await setProjectArchived({ projectId: project.id, archived: !archived });
      if (!undo.ok) toast.error("Couldn't undo", { description: undo.error.message });
    }, {
      description: archived ? `${project.name} moved to Archived.` : `${project.name} is back on your list.`,
    });
  }

  async function handleDelete(project: HomeProject) {
    const ok = await confirm({
      title: `Delete “${project.name}”?`,
      description:
        "The project, its WBS, calendar and team access disappear for everyone. You can restore it from Recently deleted within 30 days.",
      tone: "danger",
      confirmLabel: "Delete project",
      confirmText: project.name,
    });
    if (!ok) return;
    const result = await deleteProject({ projectId: project.id });
    if (!result.ok) {
      toast.error("Couldn't delete the project", { description: result.error.message });
      return;
    }
    toast.undo("Project deleted", async () => {
      const undo = await restoreProject({ projectId: project.id });
      if (!undo.ok) toast.error("Couldn't restore the project", { description: undo.error.message });
      else toast.success("Project restored", { description: undo.data.name });
    }, { description: `${project.name} is in Recently deleted for 30 days.` });
  }

  const headerActions = (
    <>
      {isOwner && trashCount > 0 ? (
        <Button variant="ghost" onClick={() => setTrashOpen(true)} data-testid="open-trash" aria-label={`Recently deleted (${trashCount})`}>
          <History aria-hidden />
          {/* Icon + count on phones, so the actions fit beside the title. */}
          <span className="hidden sm:inline">Recently deleted</span>
          <span className="grid h-5 min-w-5 place-items-center rounded-full bg-surface-sunken px-1.5 text-[11px] leading-4 font-semibold tabular-nums text-muted-foreground">
            {trashCount}
          </span>
        </Button>
      ) : null}
      {hasAnyProject ? <SortSelect sort={query.sort} onChange={(sort) => updateQuery({ sort, q: "" })} /> : null}
      {canCreate && hasAnyProject ? (
        <Button onClick={() => setCreateOpen(true)} data-testid="add-project">
          <Plus aria-hidden className="motion-safe:group-hover/button:rotate-90" />
          Add project
        </Button>
      ) : null}
    </>
  );

  return (
    <>
      <PageHeader
        title="Projects"
        description={
          hasAnyProject
            ? summary
            : canCreate
              ? `${companyName} has no projects yet.`
              : "Projects you're added to show up here."
        }
        actions={headerActions}
        actionsInline
      />

      <div className="flex flex-col gap-8">
        <PendingInvitations
          invitations={invitations}
          currentCompanyId={companyId}
          currentCompanyName={companyName}
          description="Accept to open the project."
        />

        {!hasAnyProject ? (
          canCreate ? (
            <FirstRunEmptyState onAddProject={() => setCreateOpen(true)} isOwner={isOwner} />
          ) : (
            <NoAssignedProjectsState email={email} companyName={companyName} />
          )
        ) : (
          <section aria-labelledby="projects-grid-heading" className="flex flex-col gap-5">
            <h2 id="projects-grid-heading" className="sr-only">
              Your projects
            </h2>
            <Toolbar
              query={query}
              counts={counts}
              onChange={(patch) => updateQuery({ ...patch, q: "" })}
              layout={layout}
              onLayoutChange={(next) => {
                setLayout(next);
                storeView(next);
              }}
            />
            <p className="sr-only" role="status" aria-live="polite">
              {filtered ? `Showing ${pluralize(visible.length, "project")}.` : ""}
            </p>

            {visible.length === 0 ? (
              <FilteredEmptyState
                filter={query.filter}
                query=""
                onReset={() => updateQuery({ filter: "all", q: "" })}
              />
            ) : layout === "list" ? (
              <ProjectList projects={visible} onArchive={handleArchive} onDelete={handleDelete} />
            ) : (
              <ul role="list" className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4" data-testid="projects-grid">
                {visible.map((project) => (
                  <li key={project.id} className="flex flex-col [&>article]:flex-1">
                    <ProjectCard project={project} onArchive={handleArchive} onDelete={handleDelete} />
                  </li>
                ))}
                {canCreate && TILE_FILTERS.has(query.filter) ? (
                  <li className="flex flex-col">
                    <AddProjectTile onClick={() => setCreateOpen(true)} />
                  </li>
                ) : null}
              </ul>
            )}
          </section>
        )}
      </div>

      {canCreate ? (
        <CreateProjectDialog
          open={createOpen}
          onOpenChange={setCreateOpen}
          suggestedColor={suggestedProjectColor(projects.length)}
          companyName={companyName}
        />
      ) : null}
      {trash ? <RecentlyDeletedSheet open={trashOpen} onOpenChange={setTrashOpen} items={trash} now={now} /> : null}
    </>
  );
}

function Toolbar({
  query,
  counts,
  onChange,
  layout,
  onLayoutChange,
}: {
  query: HomeQuery;
  counts: Record<HomeFilter, number>;
  onChange: (patch: Partial<HomeQuery>) => void;
  layout: ProjectsView;
  onLayoutChange: (layout: ProjectsView) => void;
}) {
  return (
    <div className="flex items-center gap-3">
      {/* Spans the row; seven segments don't fit a phone, so there the status row scrolls sideways
          from the page gutter (min-w-max) instead of squeezing the labels. Cards | List stays put at
          the right end, under "Add project". */}
      <div className="-my-1 -ml-4 min-w-0 flex-1 overflow-x-auto py-1 pl-4 [scrollbar-width:none] sm:-ml-6 sm:pl-6 lg:ml-0 lg:pl-0 [&::-webkit-scrollbar]:hidden">
        <SegmentedControl
          aria-label="Filter projects by status"
          fullWidth
          className="min-w-max lg:min-w-0"
          value={query.filter}
          onValueChange={(filter) => onChange({ filter })}
          options={HOME_FILTERS.map((filter) => ({
            value: filter,
            label: (
              <span className="inline-flex items-center gap-1.5">
                {FILTER_LABELS[filter]}
                {counts[filter] > 0 || filter === query.filter ? (
                  <span
                    className={cn(
                      "min-w-4 rounded-full px-1.5 text-center text-[11px] leading-4 font-semibold tabular-nums",
                      filter === "attention" && counts.attention > 0
                        ? "bg-danger-soft text-danger-text"
                        : "bg-surface-sunken text-muted-foreground in-data-[state=on]:bg-surface-muted",
                    )}
                  >
                    {counts[filter]}
                  </span>
                ) : null}
              </span>
            ),
          }))}
        />
      </div>
      <SegmentedControl
        aria-label="Show projects as"
        options={VIEW_OPTIONS}
        value={layout}
        onValueChange={onLayoutChange}
        className="shrink-0"
      />
    </div>
  );
}

function SortSelect({ sort, onChange }: { sort: HomeSort; onChange: (sort: HomeSort) => void }) {
  return (
    <Select value={sort} onValueChange={(next) => onChange(next as HomeSort)}>
      <SelectTrigger aria-label="Sort projects" className="w-auto shrink-0 gap-2 sm:w-[13.5rem]">
        <ArrowDownUp aria-hidden className="size-4 shrink-0 text-muted-foreground" />
        <span className="hidden sm:inline">
          <SelectValue />
        </span>
      </SelectTrigger>
      <SelectContent align="end" className="min-w-[13.5rem]">
        {HOME_SORTS.map((option) => (
          <SelectItem key={option} value={option}>
            {SORT_LABELS[option]}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}
