"use client";

import { useState }      from "react";
import { dbSet, dbUpdate } from "@/lib/firebase";
import { RANKS, ROLES, ROLE_LABELS, TABLE_NUMBERS } from "@/constants";
import { getRankFromMMR } from "@/lib/ranking";
import { uid6, timeAgo } from "@/lib/utils";
import { Tag, Spinner }   from "@/components/ui";
import Avatar             from "@/components/ui/Avatar";
import RankBadge          from "@/components/ui/RankBadge";
import { btnPrimary, btnSecondary, btnGhost, Fg, inp, Empty } from "@/components/tournaments/TournamentsPage";
import type { AppData, User } from "@/types";
import type { ToastType } from "@/hooks/useToast";

interface Props { user: User; data: AppData; toast: (m: string, t?: ToastType) => void; }

export default function AdminPage({ user, data, toast }: Props) {
  const [tab, setTab] = useState<"overview" | "users" | "matches" | "distribution">("overview");

  const users    = Object.values(data.users);
  const tourns   = Object.values(data.tournaments);
  const matches  = Object.values(data.matches);

  async function updateRole(uid: string, role: User["role"]) {
    await dbUpdate(`users/${uid}`, { role });
    toast("Role updated", "ok");
  }

  async function adjustMMR(uid: string, delta: number) {
    const u = data.users?.[uid];
    if (!u) return;
    const newMMR  = Math.max(0, (u.mmr ?? 1000) + delta);
    const rank    = getRankFromMMR(newMMR);
    const history = [...(u.ratingHistory ?? [1000]), newMMR];
    await dbUpdate(`users/${uid}`, { mmr: newMMR, peakMmr: Math.max(u.peakMmr ?? 1000, newMMR), ratingHistory: history });
    await dbUpdate(`rankings/${uid}`, { mmr: newMMR, rank: rank.name, updatedAt: Date.now() });
    toast(`MMR → ${newMMR}`, "ok");
  }

  return (
    <div style={{ padding: 22 }}>
      {/* Header */}
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 20 }}>
        <div>
          <h1 style={{ fontFamily: "var(--font-display)", fontSize: 22, fontWeight: 900, marginBottom: 4 }}>Admin Panel</h1>
          <p style={{ fontSize: 12, color: "var(--muted)" }}>Platform management and controls</p>
        </div>
        <Tag variant="pk">⚙️ ADMIN</Tag>
      </div>

      {/* KPI row */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(4,1fr)", gap: 16, marginBottom: 20 }}>
        {[
          { v: users.length,                                                          l: "Total Users",    c: "var(--cy)" },
          { v: tourns.length,                                                         l: "Tournaments",    c: "var(--pu)" },
          { v: matches.filter(m => m.status === "live").length,                      l: "Live Matches",   c: "var(--pk)" },
          { v: matches.filter(m => m.status === "completed").length,                 l: "Matches Played", c: "var(--gn)" },
        ].map(s => (
          <div key={s.l} style={{ background: "var(--bg3)", border: "1px solid var(--b1)", borderRadius: 12, padding: "14px 18px" }}>
            <div style={{ fontFamily: "var(--font-display)", fontSize: 28, fontWeight: 900, color: s.c }}>{s.v}</div>
            <div style={{ fontSize: 10, color: "var(--muted)", textTransform: "uppercase", letterSpacing: 1, marginTop: 3 }}>{s.l}</div>
          </div>
        ))}
      </div>

      {/* Tabs */}
      <div style={{ display: "flex", borderBottom: "1px solid var(--b1)", marginBottom: 18 }}>
        {(["overview", "users", "matches", "distribution"] as const).map(t => (
          <button key={t} onClick={() => setTab(t)} style={{
            background: "none", border: "none", borderBottom: `2px solid ${tab === t ? "var(--cy)" : "transparent"}`,
            padding: "9px 16px", cursor: "pointer", fontSize: 13.5, fontWeight: 500,
            color: tab === t ? "var(--cy)" : "var(--tx2)", fontFamily: "var(--font-body)",
          }}>
            {t.charAt(0).toUpperCase() + t.slice(1)}
          </button>
        ))}
      </div>

      {tab === "overview" && <OverviewTab users={users} tourns={tourns} matches={matches} data={data} />}
      {tab === "users"    && <UsersTab users={users} onRoleChange={updateRole} onMMRAdjust={adjustMMR} />}
      {tab === "matches"  && <MatchesTab users={users} matches={matches} data={data} toast={toast} />}
      {tab === "distribution" && <DistributionTab users={users} />}
    </div>
  );
}

// ── Overview ──────────────────────────────────────────────────────────────────
function OverviewTab({ users, tourns, matches, data }: {
  users: User[]; tourns: ReturnType<typeof Object.values<typeof data.tournaments>>;
  matches: ReturnType<typeof Object.values<typeof data.matches>>; data: AppData;
}) {
  return (
    <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 20 }}>
      <Card title="System Status">
        {[
          ["Firebase RTDB", "Connected",  "var(--gn)"],
          ["Auth Service",  "Active",     "var(--gn)"],
          ["Cloudinary CDN","Configured", "var(--cy)"],
          ["Realtime Sync", "Active",     "var(--gn)"],
          ["MMR Engine",    "Online",     "var(--gn)"],
          ["Bracket Engine","Online",     "var(--gn)"],
        ].map(([k, v, c]) => (
          <div key={k} style={{ display: "flex", justifyContent: "space-between", padding: "8px 0", borderBottom: "1px solid var(--b1)", fontSize: 13 }}>
            <span style={{ color: "var(--muted)" }}>{k}</span>
            <span style={{ fontSize: 12, color: c, fontWeight: 700 }}>● {v}</span>
          </div>
        ))}
      </Card>

      <Card title="Platform Breakdown">
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
          {[
            { v: users.filter(u => u.role === "player").length,             l: "Players",       c: "var(--cy)" },
            { v: users.filter(u => u.role === "coach").length,              l: "Coaches",       c: "var(--pu)" },
            { v: users.filter(u => u.role === "tournament_manager").length, l: "TM's",          c: "var(--yw)" },
            { v: Object.keys(data.clubs ?? {}).length,                      l: "Clubs",         c: "var(--gn)" },
            { v: tourns.filter(t => t.status === "live").length,            l: "Live Tourns",   c: "var(--pk)" },
            { v: tourns.filter(t => t.status === "registration").length,    l: "Open Reg",      c: "var(--gn)" },
          ].map(s => (
            <div key={s.l} style={{ background: "var(--bg3)", border: "1px solid var(--b1)", borderRadius: 10, padding: "11px 13px" }}>
              <div style={{ fontFamily: "var(--font-display)", fontSize: 22, fontWeight: 900, color: s.c }}>{s.v}</div>
              <div style={{ fontSize: 9, color: "var(--muted)", textTransform: "uppercase", letterSpacing: 1, marginTop: 2 }}>{s.l}</div>
            </div>
          ))}
        </div>
      </Card>
    </div>
  );
}

// ── Users ─────────────────────────────────────────────────────────────────────
function UsersTab({ users, onRoleChange, onMMRAdjust }: {
  users: User[];
  onRoleChange: (uid: string, role: User["role"]) => void;
  onMMRAdjust:  (uid: string, delta: number) => void;
}) {
  const [search, setSrch] = useState("");
  const filtered = users.filter(u =>
    !search || (u.displayName ?? "").toLowerCase().includes(search.toLowerCase()) ||
    (u.email ?? "").toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div>
      <div style={{ marginBottom: 14 }}>
        <input style={{ ...inp, width: 280 }} placeholder="🔍 Search users…" value={search} onChange={e => setSrch(e.target.value)} />
      </div>
      <div style={{ background: "var(--bg2)", border: "1px solid var(--b1)", borderRadius: 12, overflow: "hidden" }}>
        <div style={{ overflowX: "auto" }}>
          <table style={{ width: "100%", borderCollapse: "collapse" }}>
            <thead>
              <tr>
                {["User", "Role", "Rank", "MMR", "W/L", "Adjust MMR", "Joined"].map(h => (
                  <th key={h} style={{ fontSize: 10, fontWeight: 700, color: "var(--muted)", textTransform: "uppercase", letterSpacing: 1, padding: "9px 13px", textAlign: "left", borderBottom: "1px solid var(--b1)", whiteSpace: "nowrap" }}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {filtered.map(u => (
                <tr key={u.uid} style={{ borderBottom: "1px solid var(--b1)" }}
                  onMouseEnter={e => (e.currentTarget as HTMLTableRowElement).style.background = "var(--bg3)"}
                  onMouseLeave={e => (e.currentTarget as HTMLTableRowElement).style.background = ""}>
                  <td style={{ padding: "11px 13px" }}>
                    <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                      <Avatar src={u.avatar} name={u.displayName ?? "?"} size={28} />
                      <div>
                        <div style={{ fontWeight: 700, fontSize: 13 }}>{u.displayName ?? "User"}</div>
                        <div style={{ fontSize: 11, color: "var(--muted)" }}>{u.email}</div>
                      </div>
                    </div>
                  </td>
                  <td style={{ padding: "11px 13px" }}>
                    <select
                      value={u.role ?? "player"}
                      onChange={e => onRoleChange(u.uid, e.target.value as User["role"])}
                      style={{ background: "var(--bg4)", border: "1px solid var(--b1)", borderRadius: 6, padding: "4px 8px", color: "var(--tx)", fontSize: 12, fontFamily: "var(--font-body)", cursor: "pointer", outline: "none" }}
                    >
                      {ROLES.map(r => <option key={r} value={r}>{ROLE_LABELS[r]}</option>)}
                    </select>
                  </td>
                  <td style={{ padding: "11px 13px" }}><RankBadge mmr={u.mmr ?? 1000} size="sm" /></td>
                  <td style={{ padding: "11px 13px", fontFamily: "var(--font-display)", fontWeight: 800 }}>{u.mmr ?? 1000}</td>
                  <td style={{ padding: "11px 13px", fontSize: 13 }}>
                    <span style={{ color: "var(--gn)", fontWeight: 700 }}>{u.wins ?? 0}</span>
                    <span style={{ color: "var(--muted)" }}>/</span>
                    <span style={{ color: "var(--pk)", fontWeight: 700 }}>{u.losses ?? 0}</span>
                  </td>
                  <td style={{ padding: "11px 13px" }}>
                    <div style={{ display: "flex", gap: 4 }}>
                      {[-100, -50, +50, +100].map(d => (
                        <button key={d} onClick={() => onMMRAdjust(u.uid, d)}
                          style={{ background: d < 0 ? "var(--pk-dim)" : "var(--gn-dim)", border: `1px solid ${d < 0 ? "rgba(255,61,113,.3)" : "rgba(0,255,136,.3)"}`, borderRadius: 6, padding: "3px 7px", cursor: "pointer", fontSize: 11, fontWeight: 700, color: d < 0 ? "var(--pk)" : "var(--gn)", fontFamily: "var(--font-body)" }}>
                          {d > 0 ? `+${d}` : d}
                        </button>
                      ))}
                    </div>
                  </td>
                  <td style={{ padding: "11px 13px", fontSize: 12, color: "var(--muted)", whiteSpace: "nowrap" }}>
                    {timeAgo(u.createdAt)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

// ── Matches ───────────────────────────────────────────────────────────────────
function MatchesTab({ users, matches, data, toast }: {
  users: User[];
  matches: ReturnType<typeof Object.values<typeof data.matches>>;
  data: AppData;
  toast: (m: string, t?: ToastType) => void;
}) {
  const [p1, setP1]   = useState("");
  const [p2, setP2]   = useState("");
  const [tbl, setTbl] = useState(1);
  const [loading, setL] = useState(false);

  async function createMatch() {
    if (!p1 || !p2)      { toast("Select both players", "err"); return; }
    if (p1 === p2)       { toast("Players must be different", "err"); return; }
    setL(true);
    const id = uid6();
    await dbSet(`matches/${id}`, {
      id, player1Id: p1, player2Id: p2,
      s1: 0, s2: 0, status: "live",
      table: tbl, createdAt: Date.now(),
    });
    toast("Exhibition match created!", "ok");
    setL(false);
  }

  async function endMatch(matchId: string, winnerId: string, s1: number, s2: number) {
    await dbUpdate(`matches/${matchId}`, { status: "completed", winner: winnerId, completedAt: Date.now(), s1, s2 });
    toast("Match ended", "ok");
  }

  const sel: React.CSSProperties = { background: "var(--bg3)", border: "1px solid var(--b1)", borderRadius: 8, padding: "8px 12px", color: "var(--tx)", fontSize: 13, fontFamily: "var(--font-body)", outline: "none", cursor: "pointer" };

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
      {/* Create */}
      <Card title="Create Exhibition Match">
        <div style={{ display: "flex", gap: 10, flexWrap: "wrap", alignItems: "flex-end" }}>
          <div style={{ flex: 1, minWidth: 160 }}>
            <label style={{ fontSize: 11, fontWeight: 600, color: "var(--muted)", textTransform: "uppercase", letterSpacing: 0.5, display: "block", marginBottom: 5 }}>Player 1</label>
            <select style={sel} value={p1} onChange={e => setP1(e.target.value)}>
              <option value="">Select…</option>
              {users.map(u => <option key={u.uid} value={u.uid}>{u.displayName ?? u.email}</option>)}
            </select>
          </div>
          <span style={{ fontFamily: "var(--font-display)", fontWeight: 900, color: "var(--muted)", alignSelf: "flex-end", paddingBottom: 9 }}>VS</span>
          <div style={{ flex: 1, minWidth: 160 }}>
            <label style={{ fontSize: 11, fontWeight: 600, color: "var(--muted)", textTransform: "uppercase", letterSpacing: 0.5, display: "block", marginBottom: 5 }}>Player 2</label>
            <select style={sel} value={p2} onChange={e => setP2(e.target.value)}>
              <option value="">Select…</option>
              {users.map(u => <option key={u.uid} value={u.uid}>{u.displayName ?? u.email}</option>)}
            </select>
          </div>
          <div>
            <label style={{ fontSize: 11, fontWeight: 600, color: "var(--muted)", textTransform: "uppercase", letterSpacing: 0.5, display: "block", marginBottom: 5 }}>Table</label>
            <select style={{ ...sel, width: 90 }} value={tbl} onChange={e => setTbl(+e.target.value)}>
              {TABLE_NUMBERS.map(n => <option key={n} value={n}>Table {n}</option>)}
            </select>
          </div>
          <button onClick={createMatch} disabled={loading || !p1 || !p2} style={{ ...btnPrimary, alignSelf: "flex-end" }}>
            {loading ? <Spinner size={16} /> : "Create"}
          </button>
        </div>
      </Card>

      {/* Recent matches */}
      <div style={{ background: "var(--bg2)", border: "1px solid var(--b1)", borderRadius: 12, overflow: "hidden" }}>
        <div style={{ overflowX: "auto" }}>
          <table style={{ width: "100%", borderCollapse: "collapse" }}>
            <thead>
              <tr>
                {["Players", "Score", "Status", "Table", "Date"].map(h => (
                  <th key={h} style={{ fontSize: 10, fontWeight: 700, color: "var(--muted)", textTransform: "uppercase", letterSpacing: 1, padding: "9px 13px", textAlign: "left", borderBottom: "1px solid var(--b1)" }}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {[...matches].sort((a, b) => (b.createdAt ?? 0) - (a.createdAt ?? 0)).slice(0, 25).map(m => {
                const p1n = data.users?.[m.player1Id]?.displayName ?? "P1";
                const p2n = data.users?.[m.player2Id]?.displayName ?? "P2";
                return (
                  <tr key={m.id} style={{ borderBottom: "1px solid var(--b1)" }}
                    onMouseEnter={e => (e.currentTarget as HTMLTableRowElement).style.background = "var(--bg3)"}
                    onMouseLeave={e => (e.currentTarget as HTMLTableRowElement).style.background = ""}>
                    <td style={{ padding: "11px 13px", fontSize: 13 }}>
                      <span style={{ fontWeight: 600 }}>{p1n}</span>
                      <span style={{ color: "var(--muted)" }}> vs </span>
                      <span style={{ fontWeight: 600 }}>{p2n}</span>
                    </td>
                    <td style={{ padding: "11px 13px", fontFamily: "var(--font-display)", fontWeight: 800 }}>
                      {m.s1 ?? 0} : {m.s2 ?? 0}
                    </td>
                    <td style={{ padding: "11px 13px" }}>
                      <Tag variant={m.status === "live" ? "pk" : m.status === "completed" ? "gn" : "mu"}>
                        {m.status}
                      </Tag>
                    </td>
                    <td style={{ padding: "11px 13px", fontSize: 13, color: "var(--muted)" }}>
                      {m.table ?? "—"}
                    </td>
                    <td style={{ padding: "11px 13px", fontSize: 12, color: "var(--muted)", whiteSpace: "nowrap" }}>
                      {timeAgo(m.createdAt)}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

// ── Rank distribution ─────────────────────────────────────────────────────────
function DistributionTab({ users }: { users: User[] }) {
  const total = users.length || 1;

  return (
    <div style={{ background: "var(--bg2)", border: "1px solid var(--b1)", borderRadius: 12, padding: 20 }}>
      <div style={{ fontFamily: "var(--font-display)", fontWeight: 800, fontSize: 15, marginBottom: 20 }}>
        Rank Distribution · {users.length} players
      </div>
      <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
        {RANKS.map(r => {
          const count = users.filter(u => getRankFromMMR(u.mmr ?? 1000).name === r.name).length;
          const pct   = (count / total) * 100;
          return (
            <div key={r.name} style={{ display: "flex", alignItems: "center", gap: 12 }}>
              <div style={{ width: 58, textAlign: "right" }}>
                <span style={{
                  display: "inline-block", padding: "2px 8px", borderRadius: 9999,
                  fontSize: 10, fontWeight: 900, fontFamily: "var(--font-display)",
                  border: `1px solid ${r.color}`, color: r.color,
                  background: r.glow, letterSpacing: 0.5,
                }}>
                  {r.name}
                </span>
              </div>
              <div style={{ flex: 1, height: 22, background: "var(--bg4)", borderRadius: 4, overflow: "hidden", position: "relative" }}>
                <div style={{
                  height: "100%", width: `${pct}%`, background: r.color, borderRadius: 4,
                  transition: "width .6s ease", boxShadow: `0 0 8px ${r.glow}`,
                  display: "flex", alignItems: "center", justifyContent: "flex-end",
                  paddingRight: pct > 5 ? 8 : 0,
                }}>
                  {pct > 8 && (
                    <span style={{ fontSize: 10, fontWeight: 800, color: "#04040c" }}>
                      {pct.toFixed(0)}%
                    </span>
                  )}
                </div>
              </div>
              <div style={{ width: 28, textAlign: "right", fontFamily: "var(--font-display)", fontWeight: 800, fontSize: 13, color: "var(--muted)" }}>
                {count}
              </div>
            </div>
          );
        })}
      </div>

      {/* Role breakdown */}
      <div style={{ borderTop: "1px solid var(--b1)", marginTop: 24, paddingTop: 20 }}>
        <div style={{ fontFamily: "var(--font-display)", fontWeight: 800, fontSize: 14, marginBottom: 14 }}>Role Breakdown</div>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(3,1fr)", gap: 10 }}>
          {ROLES.map(role => {
            const count = users.filter(u => u.role === role).length;
            return (
              <div key={role} style={{ background: "var(--bg3)", border: "1px solid var(--b1)", borderRadius: 10, padding: "10px 12px" }}>
                <div style={{ fontFamily: "var(--font-display)", fontSize: 20, fontWeight: 900 }}>{count}</div>
                <div style={{ fontSize: 10, color: "var(--muted)", textTransform: "uppercase", letterSpacing: 1, marginTop: 2 }}>
                  {ROLE_LABELS[role]}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

// ── Card helper ───────────────────────────────────────────────────────────────
function Card({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div style={{ background: "var(--bg2)", border: "1px solid var(--b1)", borderRadius: 12, padding: 18 }}>
      <div style={{ fontFamily: "var(--font-display)", fontWeight: 800, fontSize: 15, marginBottom: 16 }}>{title}</div>
      {children}
    </div>
  );
}
