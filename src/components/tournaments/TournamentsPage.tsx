"use client";

import { useState }       from "react";
import { dbSet }          from "@/lib/firebase";
import { DIVISIONS, TOURNAMENT_FORMATS } from "@/constants";
import { isEligibleForDivision, getRankFromMMR } from "@/lib/ranking";
import { uid6, fmtDate } from "@/lib/utils";
import { Tag, Spinner, Modal } from "@/components/ui";
import RankBadge          from "@/components/ui/RankBadge";
import TournamentDetail   from "./TournamentDetail";
import type { AppData, Tournament, User } from "@/types";
import type { ToastType } from "@/hooks/useToast";

interface Props { user: User; data: AppData; toast: (m: string, t?: ToastType) => void; }

export default function TournamentsPage({ user, data, toast }: Props) {
  const [tab, setTab]       = useState<"browse" | "my" | "live" | "done">("browse");
  const [sel, setSel]       = useState<Tournament | null>(null);
  const [creating, setCreating] = useState(false);
  const isAdmin = ["super_admin", "tournament_manager"].includes(user.role);
  const all     = Object.values(data.tournaments);

  const filtered = all.filter(t => {
    if (tab === "my")   return !!t.participants?.[user.uid];
    if (tab === "live") return t.status === "live";
    if (tab === "done") return t.status === "completed";
    return t.status !== "completed";
  });

  if (sel) {
    const live = data.tournaments[sel.id] ?? sel; // always use realtime version
    return <TournamentDetail t={live} user={user} data={data} toast={toast} onBack={() => setSel(null)} />;
  }

  return (
    <div style={{ padding: 22 }}>
      <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", marginBottom: 20 }}>
        <div>
          <h1 style={{ fontFamily: "var(--font-display)", fontSize: 22, fontWeight: 900, marginBottom: 4 }}>Tournaments</h1>
          <p style={{ fontSize: 12, color: "var(--muted)" }}>Compete, rank up, become champion</p>
        </div>
        {isAdmin && (
          <button onClick={() => setCreating(true)} style={btnPrimary}>+ Create Tournament</button>
        )}
      </div>

      {/* Tabs */}
      <div style={{ display: "flex", borderBottom: "1px solid var(--b1)", marginBottom: 18 }}>
        {(["browse", "my", "live", "done"] as const).map(t => (
          <button key={t} onClick={() => setTab(t)} style={{
            background: "none", border: "none", borderBottom: `2px solid ${tab === t ? "var(--cy)" : "transparent"}`,
            padding: "9px 16px", cursor: "pointer", fontSize: 13.5, fontWeight: 500,
            color: tab === t ? "var(--cy)" : "var(--tx2)", fontFamily: "var(--font-body)",
          }}>
            {t === "browse" ? "Browse" : t === "my" ? "My Tournaments" : t === "live" ? "🔴 Live" : "Completed"}
          </button>
        ))}
      </div>

      {filtered.length === 0 ? (
        <Empty icon="🏆" title="No Tournaments" sub="Tournaments will appear here once created" />
      ) : (
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(260px,1fr))", gap: 16 }}>
          {filtered.map(t => (
            <TournamentCard key={t.id} t={t} user={user} onClick={() => setSel(t)} />
          ))}
        </div>
      )}

      {creating && <CreateTournamentModal onClose={() => setCreating(false)} user={user} toast={toast} />}
    </div>
  );
}

// ── Tournament Card ────────────────────────────────────────────────────────────
function TournamentCard({ t, user, onClick }: { t: Tournament; user: User; onClick: () => void }) {
  const pc   = Object.keys(t.participants ?? {}).length;
  const pct  = (pc / (t.maxPlayers ?? 16)) * 100;
  const me   = !!t.participants?.[user.uid];
  const sc: Record<string, string> = { registration: "var(--gn)", upcoming: "var(--cy)", live: "var(--pk)", completed: "var(--muted)", cancelled: "var(--muted)" };
  const col  = sc[t.status] ?? "var(--muted)";

  return (
    <div onClick={onClick} style={{ background: "var(--bg2)", border: "1px solid var(--b1)", borderRadius: 12, padding: 18, cursor: "pointer", display: "flex", flexDirection: "column", gap: 10, transition: "transform .2s, border-color .15s" }}
      onMouseEnter={e => { (e.currentTarget as HTMLDivElement).style.transform = "translateY(-2px)"; (e.currentTarget as HTMLDivElement).style.borderColor = "var(--b2)"; }}
      onMouseLeave={e => { (e.currentTarget as HTMLDivElement).style.transform = ""; (e.currentTarget as HTMLDivElement).style.borderColor = "var(--b1)"; }}
    >
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
        <span style={{ fontSize: 10, fontWeight: 800, color: col, textTransform: "uppercase", letterSpacing: 1, background: `${col}22`, padding: "2px 8px", borderRadius: 4 }}>
          {t.status === "live" ? "🔴 " : ""}{t.status}
        </span>
        {me && <Tag variant="cy">Registered</Tag>}
      </div>
      <div>
        <div style={{ fontFamily: "var(--font-display)", fontWeight: 800, fontSize: 17, marginBottom: 6 }}>{t.name}</div>
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
          <Tag variant="cy">{DIVISIONS[t.division]?.name ?? t.division}</Tag>
          <Tag variant="mu">{t.format}</Tag>
          {t.clubName && <Tag variant="gn">🏠 {t.clubName}</Tag>}
        </div>
      </div>
      <div>
        <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 4 }}>
          <span style={{ fontSize: 12, color: "var(--muted)" }}>{pc}/{t.maxPlayers ?? 16} players</span>
          {t.prizePool && <span style={{ fontSize: 12, color: "var(--gn)", fontWeight: 700 }}>₱{t.prizePool}</span>}
        </div>
        <div style={{ height: 4, background: "var(--bg4)", borderRadius: 2, overflow: "hidden" }}>
          <div style={{ height: "100%", width: `${pct}%`, background: "var(--cy)" }} />
        </div>
      </div>
      <div style={{ display: "flex", justifyContent: "space-between", fontSize: 12, color: "var(--muted)" }}>
        <span>📅 {fmtDate(t.startDate)}</span>
        <span>{t.location ?? "TBD"}</span>
      </div>
    </div>
  );
}

// ── Create Tournament Modal ────────────────────────────────────────────────────
function CreateTournamentModal({ onClose, user, toast }: { onClose: () => void; user: User; toast: (m: string, t?: ToastType) => void }) {
  const [f, setF] = useState({
    name: "", format: "Single Elimination" as Tournament["format"],
    division: "OPEN" as Tournament["division"], maxPlayers: 16,
    startDate: "", location: "", prizePool: "", description: "",
  });
  const [loading, setL] = useState(false);

  async function create() {
    if (!f.name) { toast("Name required", "err"); return; }
    setL(true);
    try {
      const id = uid6();
      await dbSet(`tournaments/${id}`, {
        id, ...f, maxPlayers: Number(f.maxPlayers),
        status: "registration", participants: {}, bracket: null,
        organizerId: user.uid, organizerName: user.displayName,
        createdAt: Date.now(),
      });
      toast("Tournament created!", "ok");
      onClose();
    } catch (e: unknown) {
      toast(e instanceof Error ? e.message : "Error", "err");
    } finally { setL(false); }
  }

  return (
    <Modal title="Create Tournament" onClose={onClose}>
      <Fg label="Tournament Name">
        <input style={inp} placeholder="e.g. Metro Open 2025" value={f.name} onChange={e => setF({ ...f, name: e.target.value })} />
      </Fg>
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 14 }}>
        <Fg label="Format">
          <select style={inp} value={f.format} onChange={e => setF({ ...f, format: e.target.value as typeof f.format })}>
            {TOURNAMENT_FORMATS.map(fm => <option key={fm}>{fm}</option>)}
          </select>
        </Fg>
        <Fg label="Division">
          <select style={inp} value={f.division} onChange={e => setF({ ...f, division: e.target.value as typeof f.division })}>
            {Object.entries(DIVISIONS).map(([k, v]) => <option key={k} value={k}>{v.name}</option>)}
          </select>
        </Fg>
      </div>
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 14 }}>
        <Fg label="Max Players">
          <select style={inp} value={f.maxPlayers} onChange={e => setF({ ...f, maxPlayers: Number(e.target.value) })}>
            {[4, 8, 16, 32, 64].map(n => <option key={n} value={n}>{n}</option>)}
          </select>
        </Fg>
        <Fg label="Prize Pool (₱)">
          <input style={inp} type="number" placeholder="0" value={f.prizePool} onChange={e => setF({ ...f, prizePool: e.target.value })} />
        </Fg>
      </div>
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 14 }}>
        <Fg label="Start Date">
          <input style={inp} type="datetime-local" value={f.startDate} onChange={e => setF({ ...f, startDate: e.target.value })} />
        </Fg>
        <Fg label="Location">
          <input style={inp} placeholder="Venue" value={f.location} onChange={e => setF({ ...f, location: e.target.value })} />
        </Fg>
      </div>
      <Fg label="Description">
        <textarea style={{ ...inp, resize: "vertical", minHeight: 64 }} placeholder="Tournament details…" value={f.description} onChange={e => setF({ ...f, description: e.target.value })} />
      </Fg>
      <div style={{ display: "flex", gap: 8 }}>
        <button onClick={onClose} style={btnGhost}>Cancel</button>
        <button onClick={create} disabled={loading || !f.name} style={btnPrimary}>
          {loading ? <Spinner size={16} /> : "Create Tournament"}
        </button>
      </div>
    </Modal>
  );
}

// ── Shared helpers ─────────────────────────────────────────────────────────────
export function Fg({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div style={{ marginBottom: 14 }}>
      <label style={{ fontSize: 11, fontWeight: 600, color: "var(--muted)", letterSpacing: 0.5, textTransform: "uppercase", display: "block", marginBottom: 5 }}>{label}</label>
      {children}
    </div>
  );
}

export const inp: React.CSSProperties = {
  width: "100%", background: "var(--bg3)", border: "1px solid var(--b1)", borderRadius: 8,
  padding: "9px 13px", color: "var(--tx)", fontSize: 13.5, fontFamily: "var(--font-body)", outline: "none",
};

export const btnPrimary: React.CSSProperties = {
  display: "inline-flex", alignItems: "center", justifyContent: "center", gap: 6,
  padding: "9px 18px", borderRadius: 8, fontSize: 14, fontWeight: 700,
  cursor: "pointer", border: "none", background: "var(--cy)", color: "#04040c",
  fontFamily: "var(--font-display)", letterSpacing: 0.3,
};

export const btnGhost: React.CSSProperties = {
  ...btnPrimary, background: "transparent", color: "var(--tx2)",
  border: "1px solid var(--b1)", fontWeight: 500,
};

export const btnSecondary: React.CSSProperties = {
  ...btnPrimary, background: "var(--bg3)", color: "var(--tx)",
  border: "1px solid var(--b2)", fontWeight: 500,
};

export function Empty({ icon, title, sub }: { icon: string; title: string; sub?: string }) {
  return (
    <div style={{ display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", padding: "52px 20px", color: "var(--muted)", textAlign: "center", gap: 10 }}>
      <span style={{ fontSize: 44, opacity: 0.35 }}>{icon}</span>
      <span style={{ fontFamily: "var(--font-display)", fontSize: 17, fontWeight: 700 }}>{title}</span>
      {sub && <span style={{ fontSize: 13, maxWidth: 260, lineHeight: 1.5 }}>{sub}</span>}
    </div>
  );
}
