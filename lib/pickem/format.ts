import type { PropParams, PropType } from "@/lib/db/schema";

/** Whole dollars print bare ("$2"), cents print in full ("$0.50") — auction dollars are almost always whole. */
export function formatMoney(cents: number): string {
  return cents % 100 === 0 ? `$${cents / 100}` : `$${(cents / 100).toFixed(2)}`;
}

// The league is in Florida, and everyone thinks in Eastern kickoff times —
// pinned so server rendering (UTC on Vercel) matches what people expect.
const EASTERN = new Intl.DateTimeFormat("en-US", {
  weekday: "short",
  month: "short",
  day: "numeric",
  hour: "numeric",
  minute: "2-digit",
  timeZone: "America/New_York",
  timeZoneName: "short",
});

export function formatEastern(date: Date): string {
  return EASTERN.format(date);
}

/** Why a push paid everyone, mid-sentence: "…, so every voter wins." */
export function pushReason(type: PropType): string {
  return type === "makes_playoffs" ? "none of the teams made the playoffs" : "it landed exactly on the line";
}

export const upperFirst = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

/** What a prop pays, after "Win": "$3", or "$5 for both · $2 for one" on a champions prop. */
export function prizeText(p: { payoutCents: number; params: PropParams }): string {
  return "onePickCents" in p.params
    ? `${formatMoney(p.payoutCents)} for both · ${formatMoney(p.params.onePickCents)} for one`
    : formatMoney(p.payoutCents);
}
