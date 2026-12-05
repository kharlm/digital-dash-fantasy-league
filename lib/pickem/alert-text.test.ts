import { describe, expect, it } from "vitest";

import { adminAlertEmail, type CorrectionAlert } from "./alert-text";

const correction: CorrectionAlert = {
  week: 11,
  question: "49IRs vs. Team Band-Aid — Line: 49IRs -2.5",
  before: "Over: 49IRs wins by more than 2.5",
  after: "Under: 49IRs wins by less than 2.5 or loses",
  nowPaid: ["Mario"],
  noLongerPaid: ["Binh", "Kharl"],
  payoutCents: 200,
  recapUrl: "https://digitaldashfl.com/pickem/2026/11/recap",
};

describe("admin alert email", () => {
  it("sends nothing on a quiet day", () => {
    expect(adminAlertEmail({ corrections: [], errors: [] })).toBeNull();
  });

  it("a stat correction leads the subject and says who gained and lost money", () => {
    const email = adminAlertEmail({ corrections: [correction], errors: [] })!;
    expect(email.subject).toBe("DDFL Pick'em: Week 11 result changed (stat correction)");
    expect(email.text).toContain("Now paid +$2: Mario");
    expect(email.text).toContain("No longer paid: Binh, Kharl");
  });

  it("a failure says what went wrong", () => {
    const email = adminAlertEmail({ corrections: [], errors: [{ week: 12, reason: "Sleeper down" }] })!;
    expect(email.subject).toBe("DDFL Pick'em: problem grading Week 12");
    expect(email.text).toContain("Error: Sleeper down");
  });
});
