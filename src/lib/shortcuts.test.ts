import { describe, expect, it } from "vitest";
import { matchShortcut, shortcutSections, shortcutStrokes, strokeFromEvent } from "./shortcuts";

const items = [
  { id: "wbs", shortcut: ["G", "W"] },
  { id: "dash", shortcut: ["G", "D"] },
  { id: "theme", shortcut: ["⇧", "D"] },
  { id: "new", shortcut: ["N"] },
  { id: "none" },
];

describe("shortcutStrokes", () => {
  it("turns display keys into strokes", () => {
    expect(shortcutStrokes(["G", "W"])).toEqual(["G", "W"]);
    expect(shortcutStrokes(["⇧", "d"])).toEqual(["⇧D"]);
  });
});

describe("strokeFromEvent", () => {
  const base = { shiftKey: false, ctrlKey: false, metaKey: false, altKey: false };
  it("reads letters with or without Shift", () => {
    expect(strokeFromEvent({ ...base, key: "g" })).toBe("G");
    expect(strokeFromEvent({ ...base, key: "D", shiftKey: true })).toBe("⇧D");
  });
  it("ignores modified and non-letter keys", () => {
    expect(strokeFromEvent({ ...base, key: "k", ctrlKey: true })).toBeNull();
    expect(strokeFromEvent({ ...base, key: "Enter" })).toBeNull();
    expect(strokeFromEvent({ ...base, key: "Shift", shiftKey: true })).toBeNull();
  });
});

describe("matchShortcut", () => {
  it("waits after a sequence prefix and runs on completion", () => {
    expect(matchShortcut(items, ["G"])).toEqual({ kind: "pending" });
    expect(matchShortcut(items, ["G", "W"])).toEqual({ kind: "run", item: items[0] });
  });
  it("runs single strokes and Shift combos", () => {
    expect(matchShortcut(items, ["N"])).toEqual({ kind: "run", item: items[3] });
    expect(matchShortcut(items, ["⇧D"])).toEqual({ kind: "run", item: items[2] });
  });
  it("ignores everything else", () => {
    expect(matchShortcut(items, ["D"])).toEqual({ kind: "none" });
    expect(matchShortcut(items, ["G", "X"])).toEqual({ kind: "none" });
  });
});

describe("shortcutSections", () => {
  it("lists General first, then each group's shortcuts once, skipping disabled items", () => {
    const sections = shortcutSections(
      [
        { id: "project", heading: "Test Project", items: [{ id: "a", label: "Dashboard", shortcut: ["G", "D"] }, { id: "b", label: "Soon", shortcut: ["G", "X"], disabled: true }] },
        { id: "projects", heading: "Projects", items: [{ id: "c", label: "Bridge" }] },
        { id: "actions", heading: "Actions", items: [{ id: "d", label: "Dupe", shortcut: ["G", "D"] }, { id: "e", label: "Theme", shortcut: ["⇧", "D"] }] },
      ],
      "Ctrl",
    );
    expect(sections.map((section) => section.id)).toEqual(["general", "project", "actions"]);
    expect(sections[0].rows[0].keys).toEqual(["Ctrl", "K"]);
    expect(sections[1].rows.map((row) => row.label)).toEqual(["Dashboard"]);
    expect(sections[2].rows.map((row) => row.label)).toEqual(["Theme"]);
  });
});
