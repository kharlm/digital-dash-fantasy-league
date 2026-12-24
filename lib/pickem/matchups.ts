import "server-only";

import { LEAGUES, type LeagueType } from "@/config/leagues";
import { getLeague, getMatchups, getRosters, getUsers, getWinnersBracket } from "@/lib/sleeper/client";
import { teamNameFor } from "@/lib/sleeper/team-names";
import type { SleeperBracketMatch, SleeperMatchup } from "@/lib/sleeper/types";

export type PickemTeam = { rosterId: number; ownerId: string | null; teamName: string };
export type PickemMatchup = { matchupId: number; a: PickemTeam; b: PickemTeam };

/**
 * Every redraft team, by roster_id. Props reference roster_ids (stable all
 * season, and what Sleeper's matchups/scores are keyed by); the owner_id
 * links a roster back to a Pick'em manager.
 */
export async function getRedraftTeams(): Promise<Map<number, PickemTeam>> {
  return getLeagueTeams("redraft");
}

/** Every team in either league, by roster_id (a roster_id means nothing across leagues). */
export async function getLeagueTeams(league: LeagueType): Promise<Map<number, PickemTeam>> {
  const leagueId = LEAGUES[league].leagueId;
  const [rosters, users] = await Promise.all([getRosters(leagueId), getUsers(leagueId)]);
  return new Map(
    rosters.map((r) => [
      r.roster_id,
      { rosterId: r.roster_id, ownerId: r.owner_id ?? null, teamName: teamNameFor(r.roster_id, rosters, users) },
    ]),
  );
}

/** The redraft head-to-head pairings for a week — Sleeper publishes the whole season's schedule up front. */
export async function getRedraftMatchups(week: number): Promise<PickemMatchup[]> {
  const [matchups, teams] = await Promise.all([
    getMatchups(LEAGUES.redraft.leagueId, week),
    getRedraftTeams(),
  ]);

  const byId = new Map<number, SleeperMatchup[]>();
  for (const m of matchups) {
    if (m.matchup_id == null) continue;
    byId.set(m.matchup_id, [...(byId.get(m.matchup_id) ?? []), m]);
  }

  const pairs: PickemMatchup[] = [];
  for (const [matchupId, pair] of byId) {
    const [x, y] = pair;
    const a = x && teams.get(x.roster_id);
    const b = y && teams.get(y.roster_id);
    if (pair.length === 2 && a && b) pairs.push({ matchupId, a, b });
  }
  return pairs.sort((p, q) => p.matchupId - q.matchupId);
}

/** roster_id -> points for a week; what the grader reads once the week is final. */
export async function getRedraftScores(week: number): Promise<Map<number, number>> {
  const matchups = await getMatchups(LEAGUES.redraft.leagueId, week);
  return new Map(matchups.map((m) => [m.roster_id, m.points]));
}

/**
 * Every team seeded into the winners bracket: a slot filled directly rather
 * than "winner of match N" — round-1 teams, plus any bye teams waiting in
 * round 2.
 */
export function bracketEntrants(bracket: SleeperBracketMatch[]): Set<number> {
  const ids = new Set<number>();
  for (const m of bracket) {
    if (typeof m.t1 === "number" && !m.t1_from) ids.add(m.t1);
    if (typeof m.t2 === "number" && !m.t2_from) ids.add(m.t2);
  }
  return ids;
}

/**
 * The redraft playoff teams, or null until the regular season is fully
 * scored. Sleeper fills its bracket from the live standings all season long,
 * so it only counts once its last scored week reaches the week before the
 * playoffs.
 */
export async function getRedraftPlayoffField(): Promise<Set<number> | null> {
  const leagueId = LEAGUES.redraft.leagueId;
  const league = await getLeague(leagueId);
  const playoffWeekStart = Number(league.settings.playoff_week_start);
  const lastScored = Number(league.settings.last_scored_leg);
  if (!(playoffWeekStart > 0) || !(lastScored >= playoffWeekStart - 1)) return null;
  const field = bracketEntrants(await getWinnersBracket(leagueId));
  return field.size > 0 ? field : null;
}

/** The championship game in a winners bracket: Sleeper tags it p: 1 (it places 1st). */
export function bracketFinal(bracket: SleeperBracketMatch[]) {
  const final = bracket.find((m) => m.p === 1);
  if (!final || typeof final.t1 !== "number" || typeof final.t2 !== "number") return null;
  return { finalists: [final.t1, final.t2], champion: typeof final.w === "number" ? final.w : null };
}

export type ChampionshipFinal = { finalists: PickemTeam[]; champion: number | null };

/**
 * A league's championship game: both finalists once they're known, and the
 * champion once Sleeper has scored the final (a two-week final included —
 * Sleeper only fills in the winner when it's over).
 */
export async function getChampionshipFinal(league: LeagueType): Promise<ChampionshipFinal | null> {
  const [bracket, teams] = await Promise.all([getWinnersBracket(LEAGUES[league].leagueId), getLeagueTeams(league)]);
  const final = bracketFinal(bracket);
  if (!final) return null;
  const finalists = final.finalists.map((id) => teams.get(id));
  if (finalists.some((t) => !t)) return null;
  return { finalists: finalists as PickemTeam[], champion: final.champion };
}
