// ─────────────────────────────────────────────────────────────────────────────
// Core domain types for SPINZ
// ─────────────────────────────────────────────────────────────────────────────

export type Role =
  | "player"
  | "coach"
  | "club_admin"
  | "tournament_manager"
  | "super_admin"
  | "spectator";

export type RankName =
  | "Beginner"
  | "D-" | "D" | "D+"
  | "C-" | "C" | "C+"
  | "B-" | "B" | "B+"
  | "A-" | "A" | "A+";

export type TournamentStatus =
  | "registration"
  | "upcoming"
  | "live"
  | "completed"
  | "cancelled";

export type MatchStatus = "pending" | "live" | "completed" | "walkover";

export type TournamentFormat =
  | "Single Elimination"
  | "Double Elimination"
  | "Round Robin"
  | "Group Stage + Knockout";

export type DivisionKey = "BEGINNER" | "D" | "C" | "B" | "A" | "OPEN";

// ── Ranking ───────────────────────────────────────────────────────────────────

export interface RankTier {
  name: RankName;
  min: number;
  max: number;
  color: string;
  glow: string;
  tier: number;
}

// ── User ──────────────────────────────────────────────────────────────────────

export interface User {
  uid: string;
  email: string;
  displayName: string;
  role: Role;
  mmr: number;
  peakMmr: number;
  wins: number;
  losses: number;
  streak: number;
  bestStreak: number;
  /** Primary club (legacy / first club joined) */
  clubId: string | null;
  /** Multi-club memberships: map of clubId → true */
  clubIds?: Record<string, boolean>;
  avatar: string | null;
  region: string;
  ratingHistory: number[];
  createdAt: number;
}

export interface RankingEntry {
  uid: string;
  displayName: string;
  mmr: number;
  wins: number;
  losses: number;
  rank: RankName;
  avatar?: string | null;
  updatedAt: number;
}

// ── Tournament ────────────────────────────────────────────────────────────────

export interface TournamentParticipant {
  uid: string;
  displayName: string;
  mmr: number;
  rank: RankName;
  /** Club the player is representing in this tournament */
  clubId: string | null;
  /** Display name of the club they're representing */
  clubName?: string | null;
  registeredAt: number;
}

export interface BracketMatch {
  id: string;
  round: number;
  matchNum: number;
  p1: TournamentParticipant | null;
  p2: TournamentParticipant | null;
  p1Id?: string;
  p2Id?: string;
  s1: number;
  s2: number;
  winner: string | null;
  status: MatchStatus;
  table?: number;
  completedAt?: number;
}

export interface TournamentBracket {
  size: number;
  rounds: number;
  matches: Record<string, BracketMatch>;
  generatedAt: number;
}

export interface Tournament {
  id: string;
  name: string;
  format: TournamentFormat;
  division: DivisionKey;
  maxPlayers: number;
  status: TournamentStatus;
  startDate?: string;
  location?: string;
  prizePool?: string;
  description?: string;
  organizerId: string;
  organizerName: string;
  /** If hosted by a club, this is the club's id */
  clubId?: string | null;
  /** Display name of the hosting club */
  clubName?: string | null;
  participants: Record<string, TournamentParticipant>;
  bracket?: TournamentBracket | null;
  createdAt: number;
  updatedAt?: number;
}

// ── Match ─────────────────────────────────────────────────────────────────────

export interface Match {
  id: string;
  player1Id: string;
  player2Id: string;
  s1: number;
  s2: number;
  winner?: string | null;
  status: MatchStatus;
  table?: number;
  tournamentId?: string;
  tournamentName?: string;
  bracketMatchId?: string;
  mmrChange?: number;
  completedAt?: number;
  createdAt: number;
}

// ── Club ──────────────────────────────────────────────────────────────────────

export interface ClubMember {
  uid: string;
  displayName: string;
  mmr: number;
  role: "admin" | "member";
  joinedAt: number;
}

export interface ClubOwner {
  uid: string;
  displayName: string;
  title?: string;      // e.g. "Head Coach", "Club Founder", "President"
  bio?: string;        // Short biography
  pfp?: string | null; // Profile picture URL (Cloudinary)
  joinedAt: number;
}

export interface Club {
  id: string;
  name: string;
  tagline?: string;     // Short punchy tagline
  city?: string;
  region?: string;   // "Luzon" | "Visayas" | "Mindanao"
  province?: string; // e.g. "Metro Manila", "Cebu", "Davao del Sur"
  description?: string;
  emoji?: string;
  /** Cloudinary URL for the club logo (replaces emoji when set) */
  logo?: string | null;
  /** Club cover/banner image */
  coverImage?: string | null;
  adminId: string;
  /** Multiple owners with bios and pfp */
  owners?: Record<string, ClubOwner>;
  members: Record<string, ClubMember>;
  createdAt: number;
  /** Year the club was founded */
  foundedYear?: number;
  /** Physical venue / training address */
  venueAddress?: string;
  /** Training schedule description */
  trainingSchedule?: string;
  /** Website URL */
  website?: string;
  /** Instagram handle (without @) */
  instagram?: string;
  /** Facebook page name/URL */
  facebook?: string;
  /** Contact number */
  contactNumber?: string;
}

// ── Notification ──────────────────────────────────────────────────────────────

export interface Notification {
  id: string;
  title: string;
  body: string;
  icon?: string;
  read: boolean;
  ts: number;
  link?: string;
}

// ── Global app data shape (mirrors Firebase RTDB) ─────────────────────────────

export interface AppData {
  users:         Record<string, User>;
  tournaments:   Record<string, Tournament>;
  matches:       Record<string, Match>;
  rankings:      Record<string, RankingEntry>;
  clubs:         Record<string, Club>;
  notifications: Record<string, Record<string, Notification>>;
}
