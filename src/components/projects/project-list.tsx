"use client";

import Link from "next/link";
import { Archive, MapPin } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { ProjectAvatar, getProjectColor } from "@/components/ui/project-color";
import { StatusBadge } from "@/components/ui/status-badge";
import { formatDateRange } from "@/lib/domain/format";
import { cn } from "@/lib/utils";
import type { HomeProject } from "@/server/queries/projects";
import { derivedFor, progressOf, ProjectActionsMenu, type ProjectCardActions } from "./project-card";

/** Columns from lg up: project · status · dates · progress · ⋯ */
const COLUMNS = "lg:grid-cols-[minmax(0,2.2fr)_minmax(0,1.6fr)_max-content_minmax(6rem,1fr)_2.25rem]";

/**
 * Projects home as a list (owner request 2026-12-10; the card grid is the other view). One row per
 * project: color avatar, name and site, status + warning badges, dates, progress and the same ⋯
 * menu as the card. The name is a link stretched over the row.
 */
export function ProjectList({ projects, onArchive, onDelete }: { projects: HomeProject[] } & ProjectCardActions) {
  return (
    <div className="overflow-hidden rounded-md border border-border bg-surface" data-testid="projects-list">
      <div
        aria-hidden
        className={cn(
          "hidden gap-4 border-b border-border bg-surface-muted px-4 py-2.5 text-xs leading-4 font-medium text-muted-foreground lg:grid",
          COLUMNS,
        )}
      >
        <span>Project</span>
        <span>Status</span>
        <span>Dates</span>
        <span>Progress</span>
        <span />
      </div>
      <ul role="list" className="divide-y divide-border">
        {projects.map((project) => (
          <li key={project.id}>
            <ProjectListRow project={project} onArchive={onArchive} onDelete={onDelete} />
          </li>
        ))}
      </ul>
    </div>
  );
}

function ProjectListRow({ project, onArchive, onDelete }: { project: HomeProject } & ProjectCardActions) {
  const href = `/projects/${project.id}`;
  const derived = derivedFor(project);
  const { percent, percentLabel } = progressOf(project);
  const color = getProjectColor(project.color);

  return (
    <article
      data-testid="project-row"
      data-project-id={project.id}
      aria-labelledby={`project-row-${project.id}-name`}
      className={cn(
        "group relative grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-4 gap-y-2 px-4 py-3",
        "transition-colors duration-200 ease-in-out hover:bg-surface-muted",
        "has-[[data-row-link]:focus-visible]:bg-surface-muted has-[[data-row-link]:focus-visible]:outline-2 has-[[data-row-link]:focus-visible]:-outline-offset-2 has-[[data-row-link]:focus-visible]:outline-ring",
        COLUMNS,
        project.isArchived && "text-muted-foreground",
      )}
    >
      {/* Project */}
      <div className="flex min-w-0 items-center gap-3">
        <ProjectAvatar
          name={project.name}
          color={project.color}
          className={cn("transition-[scale] duration-300 ease-in-out motion-safe:group-hover:scale-105", project.isArchived && "saturate-[.55]")}
        />
        <div className="flex min-w-0 flex-col">
          <h3 id={`project-row-${project.id}-name`} className="truncate text-sm leading-5 font-semibold text-foreground">
            <Link href={href} data-row-link className="outline-none after:absolute after:inset-0 after:content-['']">
              {project.name}
            </Link>
          </h3>
          <p className="flex min-w-0 items-center gap-1 text-xs leading-4 text-muted-foreground">
            <MapPin aria-hidden className="size-3 shrink-0" />
            <span className={cn("truncate", !project.siteName && "italic")}>{project.siteName ?? "No site yet"}</span>
          </p>
        </div>
      </div>

      {/* ⋯ (top right on phones, last column on desktop) */}
      <ProjectActionsMenu
        project={project}
        onArchive={onArchive}
        onDelete={onDelete}
        className={cn(
          "relative z-10 col-start-2 row-start-1 size-11 text-muted-foreground hover:bg-surface-sunken hover:text-foreground focus-visible:outline-ring sm:size-9",
          "lg:col-start-5",
          "[@media(hover:hover)]:opacity-0 [@media(hover:hover)]:group-hover:opacity-100 [@media(hover:hover)]:group-has-[[data-row-link]:focus-visible]:opacity-100",
          "focus-visible:opacity-100 data-[state=open]:opacity-100",
        )}
      />

      {/* Status */}
      <div className="col-span-2 flex min-w-0 flex-wrap items-center gap-1.5 pl-13 lg:col-span-1 lg:col-start-2 lg:row-start-1 lg:pl-0">
        <span className="sr-only">Status: </span>
        <StatusBadge status={project.status} />
        {derived.map((badge) => (
          <StatusBadge key={badge} status={badge} />
        ))}
        {project.isArchived ? (
          <Badge tone="neutral" icon={<Archive strokeWidth={2.25} />}>
            Archived
          </Badge>
        ) : null}
      </div>

      {/* Dates */}
      <p className="hidden text-[13px] leading-5 whitespace-nowrap tabular-nums text-muted-foreground lg:col-start-3 lg:row-start-1 lg:block">
        <span className="sr-only">Dates: </span>
        {formatDateRange(project.startDate, project.endDate)}
      </p>

      {/* Progress */}
      <div className="col-span-2 flex items-center gap-3 pl-13 lg:col-span-1 lg:col-start-4 lg:row-start-1 lg:pl-0">
        <div
          role="progressbar"
          aria-label="Progress"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={Math.round(percent)}
          aria-valuetext={project.leafCount === 0 ? "No activities yet" : `${percentLabel} complete`}
          className="h-1.5 flex-1 overflow-hidden rounded-full bg-surface-sunken"
        >
          <div className={cn("h-full rounded-full", color.solid)} style={{ width: `${percent}%` }} />
        </div>
        <span className="min-w-9 text-right text-xs font-semibold tabular-nums text-foreground">{percentLabel}</span>
      </div>
    </article>
  );
}
