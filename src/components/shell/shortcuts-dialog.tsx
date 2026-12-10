"use client";

import { Fragment } from "react";
import { Dialog, DialogBody, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Kbd } from "@/components/ui/kbd";
import { SHIFT_KEY, shortcutSections } from "@/lib/shortcuts";
import type { CommandPaletteGroup } from "./command-palette";

/** Keys of one shortcut: "G then W" for sequences, "⇧ D" / "Ctrl K" for combinations. */
function Keys({ keys }: { keys: ReadonlyArray<string> }) {
  const combo = keys.length > 1 && (keys[0] === SHIFT_KEY || keys[0] === "Ctrl" || keys[0] === "⌘");
  return (
    <span className="inline-flex shrink-0 items-center gap-1 text-xs text-muted-foreground">
      {keys.map((key, index) => (
        <Fragment key={`${key}-${index}`}>
          {index > 0 && !combo ? <span>then</span> : null}
          <Kbd className="h-6 min-w-6 px-1.5 text-xs">{key}</Kbd>
        </Fragment>
      ))}
    </span>
  );
}

/** "?" — every keyboard shortcut on this page (owner request 2026-12-10). */
export function ShortcutsDialog({
  open,
  onOpenChange,
  groups,
  modifier,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  groups: ReadonlyArray<CommandPaletteGroup>;
  modifier: string;
}) {
  const sections = shortcutSections(groups, modifier);
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent size="lg">
        <DialogHeader>
          <DialogTitle>Keyboard shortcuts</DialogTitle>
          <DialogDescription>They work anywhere except while you’re typing in a field.</DialogDescription>
        </DialogHeader>
        <DialogBody className="grid gap-x-8 gap-y-6 sm:grid-cols-2">
          {sections.map((section) => (
            <section key={section.id} aria-labelledby={`shortcuts-${section.id}`} className="min-w-0">
              <h3 id={`shortcuts-${section.id}`} className="mb-2 text-xs leading-4 font-medium text-muted-foreground">
                {section.heading}
              </h3>
              <ul className="divide-y divide-border">
                {section.rows.map((row) => (
                  <li key={row.id} className="flex min-h-10 items-center justify-between gap-3 py-1.5 text-sm">
                    <span className="min-w-0 truncate">{row.label}</span>
                    <Keys keys={row.keys} />
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </DialogBody>
      </DialogContent>
    </Dialog>
  );
}
