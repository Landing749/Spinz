import { RANKS } from "@/constants";
import type { RankName, RankTier } from "@/types";

// ── Lookup ─────────────────────────────────────────────────────────────────────

export function getRankFromMMR(mmr: number): RankTier {
  return RANKS.find((r) => mmr >= r.min && mmr <= r.max) ?? RANKS[0];
}

export function getRankByName(name: RankName): RankTier {
  return RANKS.find((r) => r.name === name) ?? RANKS[0];
}

export function getNextRank(current: RankTier): RankTier | null {
  const idx = RANKS.findIndex((r) => r.name === current.name);
  return idx < RANKS.length - 1 ? RANKS[idx + 1] : null;
}

export function progressToNextRank(mmr: number): number {
  const rank = getRankFromMMR(mmr);
  const next = getNextRank(rank);
  if (!next) return 100;
  const range = rank.max - rank.min;
  return Math.round(((mmr - rank.min) / range) * 100);
}

// ── MMR delta calculation ─────────────────────────────────────────────────────
//
//  Uses a modified Elo formula with:
//  - Dominance multiplier  (blowout win = bigger gain)
//  - Upset multiplier      (beating higher-ranked = bigger gain)
//  - Choke penalty         (losing badly to a weaker opp = bigger loss)
//  - K-factor varies by total games played (provisional period)
//
export interface MMRDeltaInput {
  playerMMR:  number;
  opponentMMR: number;
  won:        boolean;
  /** Points won by the winner across all sets */
  pointsWon:  number;
  /** Points won by the loser across all sets */
  pointsLost: number;
  /** Total matches played by the player (for provisional K) */
  gamesPlayed?: number;
}

export function calcMMRDelta({
  playerMMR,
  opponentMMR,
  won,
  pointsWon,
  pointsLost,
  gamesPlayed = 50,
}: MMRDeltaInput): number {
  // K-factor: higher during provisional period
  const K = gamesPlayed < 20 ? 48 : gamesPlayed < 50 ? 36 : 32;

  const expected = 1 / (1 + Math.pow(10, (opponentMMR - playerMMR) / 400));
  const actual   = won ? 1 : 0;
  let delta      = K * (actual - expected);

  // Dominance factor: how one-sided was the match?
  const total     = pointsWon + pointsLost || 1;
  const dominance = pointsWon / total; // 0..1 from winner perspective

  if (won) {
    if (dominance > 0.72) delta *= 1.30; // crushing win
    if (dominance > 0.85) delta *= 1.15; // absolute dominance (stacks)
  } else {
    if (dominance < 0.30) delta *= 0.75; // lost badly
    if (dominance < 0.15) delta *= 0.85; // got completely destroyed
  }

  // Upset bonus / choke penalty
  const mmrDiff = opponentMMR - playerMMR;
  if (won && mmrDiff > 200)  delta *= 1.40 + mmrDiff / 2000; // upset win
  if (won && mmrDiff > 400)  delta *= 1.20; // major upset (stacks)
  if (!won && mmrDiff < -300) delta *= 1.20; // big choke penalty

  return Math.round(delta);
}

// ── Eligibility check ─────────────────────────────────────────────────────────

import { DIVISIONS } from "@/constants";
import type { DivisionKey } from "@/types";

export function isEligibleForDivision(mmr: number, division: DivisionKey): boolean {
  const rank  = getRankFromMMR(mmr);
  const div   = DIVISIONS[division] ?? DIVISIONS.OPEN;
  return div.tiers.includes(rank.tier);
}

// ── Win rate ──────────────────────────────────────────────────────────────────

export function winRate(wins: number, losses: number): number {
  const total = wins + losses;
  return total > 0 ? Math.round((wins / total) * 1000) / 10 : 0;
}
