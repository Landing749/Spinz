import type { DivisionKey, RankName, RankTier, Role, TournamentFormat } from "@/types";

// ── Rank tiers ─────────────────────────────────────────────────────────────────
export const RANKS: RankTier[] = [
  { name: "Beginner", min: 0,    max: 799,  color: "#94a3b8", glow: "rgba(148,163,184,0.25)", tier: 0 },
  { name: "D-",       min: 800,  max: 999,  color: "#fb923c", glow: "rgba(251,146,60,0.30)",  tier: 1 },
  { name: "D",        min: 1000, max: 1149, color: "#f97316", glow: "rgba(249,115,22,0.30)",  tier: 1 },
  { name: "D+",       min: 1150, max: 1299, color: "#ea580c", glow: "rgba(234,88,12,0.30)",   tier: 1 },
  { name: "C-",       min: 1300, max: 1449, color: "#fbbf24", glow: "rgba(251,191,36,0.35)",  tier: 2 },
  { name: "C",        min: 1450, max: 1599, color: "#f59e0b", glow: "rgba(245,158,11,0.35)",  tier: 2 },
  { name: "C+",       min: 1600, max: 1749, color: "#d97706", glow: "rgba(217,119,6,0.35)",   tier: 2 },
  { name: "B-",       min: 1750, max: 1899, color: "#34d399", glow: "rgba(52,211,153,0.35)",  tier: 3 },
  { name: "B",        min: 1900, max: 2049, color: "#10b981", glow: "rgba(16,185,129,0.35)",  tier: 3 },
  { name: "B+",       min: 2050, max: 2199, color: "#059669", glow: "rgba(5,150,105,0.35)",   tier: 3 },
  { name: "A-",       min: 2200, max: 2399, color: "#38bdf8", glow: "rgba(56,189,248,0.40)",  tier: 4 },
  { name: "A",        min: 2400, max: 2599, color: "#0ea5e9", glow: "rgba(14,165,233,0.40)",  tier: 4 },
  { name: "A+",       min: 2600, max: 9999, color: "#c084fc", glow: "rgba(192,132,252,0.50)", tier: 5 },
];

// ── Divisions ─────────────────────────────────────────────────────────────────
export const DIVISIONS: Record<DivisionKey, { name: string; tiers: number[] }> = {
  BEGINNER: { name: "Beginner Division", tiers: [0] },
  D:        { name: "D Division",        tiers: [1] },
  C:        { name: "C Division",        tiers: [2] },
  B:        { name: "B Division",        tiers: [3] },
  A:        { name: "A Division",        tiers: [4, 5] },
  OPEN:     { name: "Open Division",     tiers: [0, 1, 2, 3, 4, 5] },
};

// ── Tournament formats ────────────────────────────────────────────────────────
export const TOURNAMENT_FORMATS: TournamentFormat[] = [
  "Single Elimination",
  "Double Elimination",
  "Round Robin",
  "Group Stage + Knockout",
];

// ── Roles ────────────────────────────────────────────────────────────────────
export const ROLES: Role[] = [
  "player",
  "coach",
  "club_admin",
  "tournament_manager",
  "super_admin",
  "spectator",
];

export const ROLE_LABELS: Record<Role, string> = {
  player:               "Player",
  coach:                "Coach",
  club_admin:           "Club Admin",
  tournament_manager:   "Tournament Manager",
  super_admin:          "Super Admin",
  spectator:            "Spectator",
};

export const ADMIN_ROLES: Role[] = ["super_admin", "tournament_manager"];

// ── Club emoji choices ────────────────────────────────────────────────────────
export const CLUB_EMOJIS = ["🏓", "🥊", "⚡", "🔥", "💎", "🦅", "🐉", "🏆", "🌟", "⚔️"];

// ── Table count ───────────────────────────────────────────────────────────────
export const TABLE_NUMBERS = [1, 2, 3, 4, 5, 6, 7, 8];

// ── Philippine Regions & Provinces ───────────────────────────────────────────

export type PhRegion = "Luzon" | "Visayas" | "Mindanao";

export const PH_REGIONS: PhRegion[] = ["Luzon", "Visayas", "Mindanao"];

export const PH_PROVINCES: Record<PhRegion, string[]> = {
  Luzon: [
    // NCR
    "Metro Manila",
    // Ilocos Region
    "Ilocos Norte", "Ilocos Sur", "La Union", "Pangasinan",
    // CAR
    "Abra", "Apayao", "Benguet", "Ifugao", "Kalinga", "Mountain Province",
    // Cagayan Valley
    "Batanes", "Cagayan", "Isabela", "Nueva Vizcaya", "Quirino",
    // Central Luzon
    "Aurora", "Bataan", "Bulacan", "Nueva Ecija", "Pampanga", "Tarlac", "Zambales",
    // CALABARZON
    "Batangas", "Cavite", "Laguna", "Quezon", "Rizal",
    // MIMAROPA
    "Marinduque", "Occidental Mindoro", "Oriental Mindoro", "Palawan", "Romblon",
    // Bicol
    "Albay", "Camarines Norte", "Camarines Sur", "Catanduanes", "Masbate", "Sorsogon",
  ],
  Visayas: [
    // Western Visayas
    "Aklan", "Antique", "Capiz", "Guimaras", "Iloilo", "Negros Occidental",
    // Central Visayas
    "Bohol", "Cebu", "Negros Oriental", "Siquijor",
    // Eastern Visayas
    "Biliran", "Eastern Samar", "Leyte", "Northern Samar", "Samar", "Southern Leyte",
  ],
  Mindanao: [
    // Zamboanga Peninsula
    "Zamboanga del Norte", "Zamboanga del Sur", "Zamboanga Sibugay",
    // Northern Mindanao
    "Bukidnon", "Camiguin", "Lanao del Norte", "Misamis Occidental", "Misamis Oriental",
    // Davao Region
    "Davao de Oro", "Davao del Norte", "Davao del Sur", "Davao Occidental", "Davao Oriental",
    // SOCCSKSARGEN
    "Cotabato", "Sarangani", "South Cotabato", "Sultan Kudarat",
    // Caraga
    "Agusan del Norte", "Agusan del Sur", "Dinagat Islands", "Surigao del Norte", "Surigao del Sur",
    // BARMM
    "Basilan", "Lanao del Sur", "Maguindanao del Norte", "Maguindanao del Sur", "Sulu", "Tawi-Tawi",
  ],
};

/** Reverse-lookup: given a province, return its region */
export function getRegionOfProvince(province: string): PhRegion | null {
  for (const [region, provinces] of Object.entries(PH_PROVINCES)) {
    if (provinces.includes(province)) return region as PhRegion;
  }
  return null;
}

// ── Default new user ─────────────────────────────────────────────────────────
export const DEFAULT_MMR = 1000;
