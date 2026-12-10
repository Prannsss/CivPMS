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
