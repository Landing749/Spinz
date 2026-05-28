import type { BracketMatch, TournamentBracket, TournamentParticipant } from "@/types";

// ── Helpers ───────────────────────────────────────────────────────────────────

function nextPow2(n: number): number {
  return Math.pow(2, Math.ceil(Math.log2(Math.max(n, 2))));
}

function uid6(): string {
  return Math.random().toString(36).slice(2, 8) + Date.now().toString(36).slice(-4);
}

// ── Club separation ───────────────────────────────────────────────────────────
//
// After seeding, swap adjacent seeds if they share a club, working from the
// top of the bracket downward so high seeds don't get displaced significantly.
//
function separateClubs(seeded: (TournamentParticipant | null)[]): (TournamentParticipant | null)[] {
  const arr = [...seeded];
  const len = arr.length;

  for (let i = 0; i < len - 1; i += 2) {
    const a = arr[i], b = arr[i + 1];
    if (!a || !b) continue;
    if (a.clubId && b.clubId && a.clubId === b.clubId) {
      // Try to find the nearest player in a different club to swap with
      for (let j = i + 2; j < len; j++) {
        const c = arr[j];
        if (!c) continue;
        if (!a.clubId || c.clubId !== a.clubId) {
          arr[i + 1] = c;
          arr[j]     = b;
          break;
        }
      }
    }
  }
  return arr;
}

// ── Single Elimination ────────────────────────────────────────────────────────

export function buildSingleElimination(
  players: TournamentParticipant[]
): TournamentBracket {
  // Sort by MMR descending (seed #1 = highest MMR)
  const sorted  = [...players].sort((a, b) => (b.mmr ?? 1000) - (a.mmr ?? 1000));
  const size    = nextPow2(sorted.length);
  const byeSlots = size - sorted.length;

  // Pad with nulls (byes)
  const padded: (TournamentParticipant | null)[] = [
    ...separateClubs(sorted),
    ...Array(byeSlots).fill(null),
  ];

  const rounds  = Math.log2(size);
  const matches: Record<string, BracketMatch> = {};

  for (let r = 1; r <= rounds; r++) {
    const matchCount = size / Math.pow(2, r);
    for (let m = 1; m <= matchCount; m++) {
      const id = `r${r}m${m}`;
      matches[id] = {
        id,
        round:    r,
        matchNum: m,
        p1:       r === 1 ? (padded[(m - 1) * 2] ?? null)     : null,
        p2:       r === 1 ? (padded[(m - 1) * 2 + 1] ?? null) : null,
        s1:       0,
        s2:       0,
        winner:   null,
        status:   "pending",
      };
    }
  }

  return { size, rounds, matches, generatedAt: Date.now() };
}

// ── Round Robin ───────────────────────────────────────────────────────────────

export function buildRoundRobin(
  players: TournamentParticipant[]
): Pick<TournamentBracket, "matches" | "generatedAt"> {
  const matches: Record<string, BracketMatch> = {};
  let n = 0;

  for (let i = 0; i < players.length; i++) {
    for (let j = i + 1; j < players.length; j++) {
      const id = `rr${++n}`;
      matches[id] = {
        id,
        round:    1,
        matchNum: n,
        p1:       players[i],
        p2:       players[j],
        s1:       0,
        s2:       0,
        winner:   null,
        status:   "pending",
      };
    }
  }

  return { matches, generatedAt: Date.now() };
}

// ── Round name helper ─────────────────────────────────────────────────────────

export function getRoundName(round: number, totalRounds: number): string {
  const fromEnd = totalRounds - round;
  if (fromEnd === 0) return "Final";
  if (fromEnd === 1) return "Semifinal";
  if (fromEnd === 2) return "Quarterfinal";
  return `Round ${round}`;
}

// ── Advance bracket after match completion ────────────────────────────────────
//
// After a match is completed, place the winner into the correct next-round slot.
// Returns an update map suitable for a Firebase `update()` call.
//
export function advanceBracket(
  matches: Record<string, BracketMatch>,
  completedMatchId: string,
  winner: TournamentParticipant
): Record<string, unknown> {
  const match  = matches[completedMatchId];
  if (!match) return {};

  const nextRound = match.round + 1;
  const nextMatchNum = Math.ceil(match.matchNum / 2);
  const nextId = `r${nextRound}m${nextMatchNum}`;
  const nextMatch = matches[nextId];
  if (!nextMatch) return {};

  const slot = match.matchNum % 2 === 1 ? "p1" : "p2";
  return {
    [`${nextId}/${slot}`]: winner,
  };
}
