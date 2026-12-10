"use client";

import { useRef, useState } from "react";
import { SIDEBAR_WIDTH } from "@/lib/constants";
import { cn } from "@/lib/utils";

/** Dragged this far left of the minimum, the rail collapses to icons on release. */
const COLLAPSE_SLACK = 80;
const KEY_STEP = 16;

export type SidebarResizerProps = {
  width: number;
  /** Live width while dragging. */
  onResize: (width: number) => void;
  /** Final width (stored). */
  onCommit: (width: number) => void;
  onCollapse: () => void;
  /** Drag in progress (the shell turns its width animation off meanwhile). */
  onResizingChange: (resizing: boolean) => void;
};

/**
 * Handle on the sidebar's right edge (owner request 2026-12-10): drag to resize between
 * SIDEBAR_WIDTH.min and .max, drag far left to collapse, double-click to reset. Keyboard: it is a
 * focusable separator; ← / → move it (Shift for bigger steps), Home / End jump to the limits.
 */
export function SidebarResizer({ width, onResize, onCommit, onCollapse, onResizingChange }: SidebarResizerProps) {
  const drag = useRef<{ startX: number; startWidth: number; raw: number } | null>(null);
  const [dragging, setDragging] = useState(false);

  function finish(collapse: boolean) {
    const state = drag.current;
    drag.current = null;
    setDragging(false);
    onResizingChange(false);
    document.body.style.removeProperty("cursor");
    document.body.style.removeProperty("user-select");
    if (!state) return;
    if (collapse) onCollapse();
    else onCommit(state.raw);
  }

  return (
    <div
      role="separator"
      aria-orientation="vertical"
      aria-label="Resize sidebar"
      aria-valuemin={SIDEBAR_WIDTH.min}
      aria-valuemax={SIDEBAR_WIDTH.max}
      aria-valuenow={width}
      tabIndex={0}
      data-dragging={dragging || undefined}
      className={cn(
        "group/resize absolute inset-y-0 -right-2 z-20 hidden w-4 cursor-col-resize touch-none outline-none lg:block",
      )}
      onPointerDown={(event) => {
        if (event.button !== 0) return;
        event.preventDefault();
        event.currentTarget.setPointerCapture(event.pointerId);
        drag.current = { startX: event.clientX, startWidth: width, raw: width };
        setDragging(true);
        onResizingChange(true);
        document.body.style.cursor = "col-resize";
        document.body.style.userSelect = "none";
      }}
      onPointerMove={(event) => {
        const state = drag.current;
        if (!state) return;
        state.raw = state.startWidth + event.clientX - state.startX;
        onResize(state.raw);
      }}
      onPointerUp={() => {
        const state = drag.current;
        finish(Boolean(state && state.raw < SIDEBAR_WIDTH.min - COLLAPSE_SLACK));
      }}
      onPointerCancel={() => finish(false)}
      onDoubleClick={() => onCommit(SIDEBAR_WIDTH.default)}
      onKeyDown={(event) => {
        const step = event.shiftKey ? KEY_STEP * 3 : KEY_STEP;
        const next =
          event.key === "ArrowLeft"
            ? width - step
            : event.key === "ArrowRight"
              ? width + step
              : event.key === "Home"
                ? SIDEBAR_WIDTH.min
                : event.key === "End"
                  ? SIDEBAR_WIDTH.max
                  : null;
        if (next === null) return;
        event.preventDefault();
        onCommit(next);
      }}
    >
      {/* The visible line: shows on hover, focus and while dragging. */}
      <span
        aria-hidden
        className={cn(
          "absolute inset-y-2 left-1/2 w-1 -translate-x-1/2 rounded-full bg-primary opacity-0 transition-opacity duration-200",
          "group-hover/resize:opacity-60 group-focus-visible/resize:opacity-100 group-data-[dragging]/resize:opacity-100",
        )}
      />
    </div>
  );
}
