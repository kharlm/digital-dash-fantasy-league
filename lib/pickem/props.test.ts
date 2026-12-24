import { describe, expect, it } from "vitest";

import { buildProp, championsKey, formatLine, parseChampionsKey, suggestLine } from "./props";

const chris = { rosterId: 4, teamName: "Chris" };
const inkyu = { rosterId: 7, teamName: "Inkyu" };

describe("buildProp", () => {
  it("spread: reads like the commissioner's WhatsApp post", () => {
    const p = buildProp({ type: "spread", favorite: chris, underdog: inkyu, line: 10 });
    expect(p.question).toBe("Chris vs. Inkyu — Line: Chris -10.0");
    expect(p.options).toEqual([
      { key: "over", label: "Over: Chris wins by more than 10.0" },
      { key: "under", label: "Under: Chris wins by less than 10.0 or loses" },
    ]);
    expect(p.params).toEqual({ favoriteRosterId: 4, underdogRosterId: 7, line: 10 });
  });

  it("straight up: one option per team, keyed by roster id", () => {
    const p = buildProp({ type: "straight_up", a: chris, b: inkyu });
    expect(p.options.map((o) => o.key)).toEqual(["r4", "r7"]);
    expect(p.params).toEqual({ rosterIdA: 4, rosterIdB: 7 });
  });

  it("team total: over/under on that team's points", () => {
    const p = buildProp({ type: "team_total", team: chris, line: 120.5 });
    expect(p.question).toBe("Chris total points — Line: 120.5");
    expect(p.params).toEqual({ rosterId: 4, line: 120.5 });
  });

  it("league total: over/under on every team combined, teams fixed when set", () => {
    const p = buildProp({ type: "league_total", teams: [inkyu, chris], line: 1200 });
    expect(p.question).toBe("DDFL total score — all 2 teams combined — Line: 1200.0");
    expect(p.options.map((o) => o.key)).toEqual(["over", "under"]);
    expect(p.params).toEqual({ rosterIds: [4, inkyu.rosterId].sort((a, b) => a - b), line: 1200 });
  });

  it("top scorer: every team as an option, alphabetical", () => {
    const p = buildProp({ type: "top_scorer", teams: [inkyu, chris] });
    expect(p.options.map((o) => o.label)).toEqual(["Chris", "Inkyu"]);
  });
});

describe("suggestLine", () => {
  it("rounds a projected gap to the nearest half point", () => {
    expect(suggestLine(20.1)).toBe(20);
    expect(suggestLine(8.4)).toBe(8.5);
    expect(suggestLine(26.99)).toBe(27);
  });

  it("never suggests a line below 0.5", () => {
    expect(suggestLine(0.1)).toBe(0.5);
  });
});

it("formatLine always shows one decimal, like a sportsbook", () => {
  expect(formatLine(10)).toBe("10.0");
  expect(formatLine(7.5)).toBe("7.5");
});

it("makes the playoffs: one option per team, in the order picked", () => {
  const p = buildProp({
    type: "makes_playoffs",
    teams: [
      { rosterId: 1, teamName: "RoseGoes" },
      { rosterId: 6, teamName: "brownkiwi11" },
    ],
  });
  expect(p.question).toBe("Who makes the playoffs: RoseGoes or brownkiwi11?");
  expect(p.options).toEqual([
    { key: "r1", label: "RoseGoes" },
    { key: "r6", label: "brownkiwi11" },
  ]);
});

it("league champions: one option per (redraft, dynasty) pair", () => {
  const p = buildProp({
    type: "champions",
    redraft: [{ rosterId: 6, teamName: "Nobie" }, { rosterId: 5, teamName: "kharlm" }],
    dynasty: [{ rosterId: 2, teamName: "Celmo" }, { rosterId: 4, teamName: "ikkim12" }],
    onePickCents: 200,
  });
  expect(p.question).toBe("Who wins the Redraft and Dynasty championships?");
  expect(p.options).toEqual([
    { key: "r6.d2", label: "Redraft: Nobie · Dynasty: Celmo" },
    { key: "r6.d4", label: "Redraft: Nobie · Dynasty: ikkim12" },
    { key: "r5.d2", label: "Redraft: kharlm · Dynasty: Celmo" },
    { key: "r5.d4", label: "Redraft: kharlm · Dynasty: ikkim12" },
  ]);
  expect(p.params).toEqual({ redraft: [6, 5], dynasty: [2, 4], onePickCents: 200 });
});

it("champions keys round-trip, and anything else isn't one", () => {
  expect(parseChampionsKey(championsKey(6, 4))).toEqual({ redraft: 6, dynasty: 4 });
  expect(parseChampionsKey("r6")).toBeNull();
});
