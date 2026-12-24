import { describe, expect, it } from "vitest";

import { bracketEntrants, bracketFinal } from "./matchups";

describe("bracketEntrants", () => {
  it("reads the seeded teams, not the later-round placeholders", () => {
    // The real 2026 redraft bracket (4 teams, no byes), mid-December.
    const bracket = [
      { m: 1, r: 1, t1: 10, t2: 6 },
      { m: 2, r: 1, t1: 5, t2: 8 },
      { m: 3, r: 2, t1: null, t2: null, t1_from: { w: 1 }, t2_from: { w: 2 } },
      { m: 4, r: 2, t1: null, t2: null, t1_from: { l: 1 }, t2_from: { l: 2 } },
    ];
    expect([...bracketEntrants(bracket)].sort((a, b) => a - b)).toEqual([5, 6, 8, 10]);
  });

  it("counts bye teams waiting in round 2", () => {
    const bracket = [
      { m: 1, r: 1, t1: 3, t2: 6 },
      { m: 2, r: 1, t1: 4, t2: 5 },
      { m: 3, r: 2, t1: 1, t2: null, t2_from: { w: 2 } },
      { m: 4, r: 2, t1: 2, t2: null, t2_from: { w: 1 } },
    ];
    expect([...bracketEntrants(bracket)].sort((a, b) => a - b)).toEqual([1, 2, 3, 4, 5, 6]);
  });

  it("doesn't double-count a team once later rounds are filled in", () => {
    const bracket = [
      { m: 1, r: 1, t1: 10, t2: 6, w: 10, l: 6 },
      { m: 3, r: 2, t1: 10, t2: null, t1_from: { w: 1 }, t2_from: { w: 2 } },
    ];
    expect([...bracketEntrants(bracket)].sort((a, b) => a - b)).toEqual([6, 10]);
  });
});

describe("bracketFinal", () => {
  const final = (w: number | null) => [
    { m: 1, r: 1, t1: 10, t2: 6, w: 6, l: 10 },
    { m: 2, r: 1, t1: 5, t2: 8, w: 5, l: 8 },
    { m: 3, r: 2, p: 1, t1: 6, t2: 5, w, t1_from: { w: 1 }, t2_from: { w: 2 } },
    { m: 4, r: 2, p: 3, t1: 10, t2: 8, w: null, t1_from: { l: 1 }, t2_from: { l: 2 } },
  ];

  it("reads the championship game's finalists, with no champion until it's played", () => {
    expect(bracketFinal(final(null))).toEqual({ finalists: [6, 5], champion: null });
  });

  it("names the champion once Sleeper records the winner", () => {
    expect(bracketFinal(final(5))).toEqual({ finalists: [6, 5], champion: 5 });
  });

  it("is null before the finalists are known", () => {
    expect(bracketFinal([{ m: 3, r: 2, p: 1, t1: null, t2: null, t1_from: { w: 1 }, t2_from: { w: 2 } }])).toBeNull();
  });
});
