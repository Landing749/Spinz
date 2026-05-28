// ── ID generation ─────────────────────────────────────────────────────────────

export function uid6(): string {
  return Math.random().toString(36).slice(2, 8) + Date.now().toString(36).slice(-4);
}

// ── Dates ─────────────────────────────────────────────────────────────────────

export function timeAgo(ts?: number): string {
  if (!ts) return "—";
  const diff = Date.now() - ts;
  const mins  = Math.floor(diff / 60_000);
  const hours = Math.floor(diff / 3_600_000);
  const days  = Math.floor(diff / 86_400_000);
  if (mins < 1)  return "Just now";
  if (mins < 60) return `${mins}m ago`;
  if (hours < 24) return `${hours}h ago`;
  return `${days}d ago`;
}

export function fmtDate(ts?: string | number): string {
  if (!ts) return "TBD";
  return new Date(ts).toLocaleDateString("en-PH", {
    month: "short",
    day:   "numeric",
    year:  "numeric",
  });
}

// ── Strings ───────────────────────────────────────────────────────────────────

export function titleCase(str: string): string {
  return str.replace(/_/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());
}

export function initials(name: string): string {
  return name
    .split(" ")
    .map((w) => w[0])
    .join("")
    .toUpperCase()
    .slice(0, 2);
}

// ── Avatar colour palette (deterministic from name) ───────────────────────────

const PALETTE = ["#00e5ff", "#ff3d71", "#00ff88", "#b44fff", "#fbbf24", "#f97316"];

export function avatarColor(name: string): string {
  return PALETTE[(name.charCodeAt(0) ?? 0) % PALETTE.length];
}

// ── Clamp ─────────────────────────────────────────────────────────────────────

export function clamp(val: number, min: number, max: number): number {
  return Math.min(Math.max(val, min), max);
}
