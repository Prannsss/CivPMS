/**
 * Keyboard shortcuts for command-palette items (owner request 2026-12-10). Pure: no React.
 *
 * A shortcut is the keys shown in the palette, e.g. ["G", "W"] (press G, then W) or ["⇧", "D"]
 * (Shift+D). Sequences must be finished within SEQUENCE_TIMEOUT_MS.
 */
export const SEQUENCE_TIMEOUT_MS = 1200;
export const SHIFT_KEY = "⇧";

/** Display keys → the strokes to press: ["G","W"] → ["G","W"]; ["⇧","D"] → ["⇧D"]. */
export function shortcutStrokes(keys: ReadonlyArray<string>): string[] {
  const strokes: string[] = [];
  let shift = false;
  for (const key of keys) {
    if (key === SHIFT_KEY) {
      shift = true;
      continue;
    }
    strokes.push(`${shift ? SHIFT_KEY : ""}${key.toUpperCase()}`);
    shift = false;
  }
  return strokes;
}

/** A keydown as a stroke ("W", "⇧D"); null for keys shortcuts never use (modifiers, Enter, …). */
export function strokeFromEvent(event: { key: string; shiftKey: boolean; ctrlKey: boolean; metaKey: boolean; altKey: boolean }): string | null {
  if (event.ctrlKey || event.metaKey || event.altKey) return null;
  if (!/^[a-z0-9]$/i.test(event.key)) return null;
  return `${event.shiftKey ? SHIFT_KEY : ""}${event.key.toUpperCase()}`;
}

export type ShortcutMatch<T> = { kind: "run"; item: T } | { kind: "pending" } | { kind: "none" };

/**
 * What `pressed` (the strokes so far in this sequence) means for `items`: one complete match runs
 * it, a prefix of some shortcut waits for the next key, anything else is ignored.
 */
export function matchShortcut<T extends { shortcut?: ReadonlyArray<string> }>(
  items: ReadonlyArray<T>,
  pressed: ReadonlyArray<string>,
): ShortcutMatch<T> {
  let pending = false;
  for (const item of items) {
    if (!item.shortcut) continue;
    const strokes = shortcutStrokes(item.shortcut);
    if (strokes.length < pressed.length) continue;
    if (!pressed.every((stroke, index) => strokes[index] === stroke)) continue;
    if (strokes.length === pressed.length) return { kind: "run", item };
    pending = true;
  }
  return pending ? { kind: "pending" } : { kind: "none" };
}

/** Typing in a field, or keys meant for a widget that handles its own keyboard: no shortcuts. */
export function isShortcutTarget(target: EventTarget | null): boolean {
  if (!(target instanceof Element)) return true;
  if (target.closest("input, textarea, select, [contenteditable=''], [contenteditable='true']")) return false;
  if (target.closest('[role="grid"], [role="treegrid"], [role="application"], [role="dialog"], [role="menu"], [role="listbox"]')) {
    return false;
  }
  return true;
}

export type ShortcutRow = { id: string; label: string; keys: ReadonlyArray<string> };
export type ShortcutSection = { id: string; heading: string; rows: ShortcutRow[] };

/**
 * The "?" list: General (palette, help, Esc), then each group's items that have a shortcut, each
 * key combination once (the first item wins) and disabled items left out.
 */
export function shortcutSections(
  groups: ReadonlyArray<{
    id: string;
    heading: string;
    items: ReadonlyArray<{ id: string; label: string; shortcut?: ReadonlyArray<string>; disabled?: boolean }>;
  }>,
  modifier: string,
): ShortcutSection[] {
  const seen = new Set<string>();
  const sections: ShortcutSection[] = [
    {
      id: "general",
      heading: "General",
      rows: [
        { id: "palette", label: "Search and commands", keys: [modifier, "K"] },
        { id: "help", label: "Keyboard shortcuts", keys: ["?"] },
        { id: "close", label: "Close a dialog or menu", keys: ["Esc"] },
      ],
    },
  ];
  for (const group of groups) {
    const rows: ShortcutRow[] = [];
    for (const item of group.items) {
      if (!item.shortcut || item.disabled) continue;
      const key = item.shortcut.join(" ");
      if (seen.has(key)) continue;
      seen.add(key);
      rows.push({ id: item.id, label: item.label, keys: item.shortcut });
    }
    if (rows.length > 0) sections.push({ id: group.id, heading: group.heading, rows });
  }
  return sections;
}
