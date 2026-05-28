"use client";

import { useState }       from "react";
import { dbUpdate }        from "@/lib/firebase";
import { getRankFromMMR }  from "@/lib/ranking";
import { timeAgo }         from "@/lib/utils";
import { LiveBadge, RatingGraph }  from "@/components/ui";
import Avatar    from "@/components/ui/Avatar";
import RankBadge from "@/components/ui/RankBadge";
import { btnGhost, btnPrimary, btnSecondary, Empty } from "@/components/tournaments/TournamentsPage";
import type { AppData, Match, User } from "@/types";
import type { ToastType } from "@/hooks/useToast";

interface Props { user: User; data: AppData; toast: (m: string, t?: ToastType) => void; }

export default function LiveMatchesPage({ user, data, toast }: Props) {
  const [sel, setSel] = useState<Match | null>(null);

  const all    = Object.values(data.matches);
  const live   = all.filter(m => m.status === "live");
  const recent = all.filter(m => m.status === "completed")
    .sort((a, b) => (b.completedAt ?? 0) - (a.completedAt ?? 0)).slice(0, 15);

  if (sel) {
    // Always use the realtime version
    const realtime = data.matches[sel.id] ?? sel;
    return <MatchDetailPage m={realtime} user={user} data={data} toast={toast} onBack={() => setSel(null)} />;
  }

  return (
    <div style={{ padding: 22 }}>
      <div style={{ marginBottom: 20 }}>
        <h1 style={{ fontFamily: "var(--font-display)", fontSize: 22, fontWeight: 900, marginBottom: 4, display: "flex", alignItems: "center", gap: 10 }}>
          <LiveBadge /> Live Matches
        </h1>
        <p style={{ fontSize: 12, color: "var(--muted)" }}>{live.length} matches happening right now</p>
      </div>

      {live.length > 0 ? (
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(280px,1fr))", gap: 16, marginBottom: 28 }}>
          {live.map(m => <LiveMatchCard key={m.id} match={m} data={data} onClick={() => setSel(m)} />)}
        </div>
      ) : (
        <div style={{ marginBottom: 28 }}>
          <Empty icon="🏓" title="No Live Matches" sub="Matches appear here when tournaments go live" />
        </div>
      )}

      <h2 style={{ fontFamily: "var(--font-display)", fontSize: 17, fontWeight: 800, marginBottom: 14 }}>Recent Results</h2>
      <div style={{ background: "var(--bg2)", border: "1px solid var(--b1)", borderRadius: 12, overflow: "hidden" }}>
        {recent.length === 0 ? (
          <div style={{ padding: 32, textAlign: "center", color: "var(--muted)", fontSize: 13 }}>No recent matches</div>
        ) : recent.map(m => {
          const p1 = data.users?.[m.player1Id] as User | undefined;
          const p2 = data.users?.[m.player2Id] as User | undefined;
          return (
            <div key={m.id} onClick={() => setSel(m)} style={{ display: "flex", alignItems: "center", gap: 16, padding: "11px 14px", borderBottom: "1px solid var(--b1)", cursor: "pointer" }}
              onMouseEnter={e => (e.currentTarget as HTMLDivElement).style.background = "var(--bg3)"}
              onMouseLeave={e => (e.currentTarget as HTMLDivElement).style.background = ""}
            >
              <div style={{ display: "flex", alignItems: "center", gap: 8, flex: 1 }}>
                <Avatar name={p1?.displayName ?? "P1"} size={30} style={{ border: `2px solid ${m.winner === m.player1Id ? "var(--gn)" : "transparent"}` }} />
                <div>
                  <div style={{ fontWeight: 700, fontSize: 13 }}>{p1?.displayName ?? "Player 1"}</div>
                  <RankBadge mmr={p1?.mmr ?? 1000} size="sm" />
                </div>
              </div>
              <div style={{ fontFamily: "var(--font-display)", fontWeight: 900, fontSize: 20, textAlign: "center", minWidth: 64 }}>
                <span style={{ color: m.winner === m.player1Id ? "var(--gn)" : "var(--tx)" }}>{m.s1}</span>
                <span style={{ color: "var(--muted)", fontSize: 14 }}> : </span>
                <span style={{ color: m.winner === m.player2Id ? "var(--gn)" : "var(--tx)" }}>{m.s2}</span>
              </div>
              <div style={{ display: "flex", alignItems: "center", gap: 8, flex: 1, justifyContent: "flex-end" }}>
                <div style={{ textAlign: "right" }}>
                  <div style={{ fontWeight: 700, fontSize: 13 }}>{p2?.displayName ?? "Player 2"}</div>
                  <RankBadge mmr={p2?.mmr ?? 1000} size="sm" />
                </div>
                <Avatar name={p2?.displayName ?? "P2"} size={30} style={{ border: `2px solid ${m.winner === m.player2Id ? "var(--gn)" : "transparent"}` }} />
              </div>
              <span style={{ fontSize: 11, color: "var(--muted)", minWidth: 52, textAlign: "right" }}>{timeAgo(m.completedAt)}</span>
            </div>
          );
        })}
      </div>
    </div>
  );
}

// ── Live match card ───────────────────────────────────────────────────────────
function LiveMatchCard({ match: m, data, onClick }: { match: Match; data: AppData; onClick: () => void }) {
  const p1 = data.users?.[m.player1Id] as User | undefined;
  const p2 = data.users?.[m.player2Id] as User | undefined;

  return (
    <div onClick={onClick} style={{ background: "var(--bg2)", border: "1px solid rgba(255,61,113,.3)", borderRadius: 12, overflow: "hidden", cursor: "pointer", transition: "transform .2s" }}
      onMouseEnter={e => (e.currentTarget as HTMLDivElement).style.transform = "translateY(-2px)"}
      onMouseLeave={e => (e.currentTarget as HTMLDivElement).style.transform = ""}
    >
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "8px 12px", background: "var(--bg3)", borderBottom: "1px solid var(--b1)" }}>
        <LiveBadge />
        <span style={{ fontSize: 11, color: "var(--muted)" }}>{m.tournamentName ?? "Exhibition"} · Table {m.table ?? "?"}</span>
      </div>
      {[{ p: p1, s: m.s1, won: m.winner === m.player1Id }, { p: p2, s: m.s2, won: m.winner === m.player2Id }].map((row, i) => (
        <div key={i} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "10px 14px", borderBottom: i === 0 ? "1px solid var(--b1)" : "none" }}>
          <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
            <Avatar src={row.p?.avatar} name={row.p?.displayName ?? "?"} size={36} />
            <div>
              <div style={{ fontWeight: 700, fontSize: 14 }}>{row.p?.displayName ?? "Player"}</div>
              <RankBadge mmr={row.p?.mmr ?? 1000} size="sm" />
            </div>
          </div>
          <div style={{ fontFamily: "var(--font-display)", fontSize: 28, fontWeight: 900, color: row.s > (i === 0 ? m.s2 : m.s1) ? "var(--cy)" : "var(--tx)" }}>
            {row.s}
          </div>
        </div>
      ))}
    </div>
  );
}

// ── Match detail ──────────────────────────────────────────────────────────────
function MatchDetailPage({ m, user, data, toast, onBack }: { m: Match; user: User; data: AppData; toast: (msg: string, t?: ToastType) => void; onBack: () => void }) {
  const [s1, setS1] = useState(m.s1 ?? 0);
  const [s2, setS2] = useState(m.s2 ?? 0);
  const isAdmin = ["super_admin", "tournament_manager"].includes(user.role);
  const p1  = data.users?.[m.player1Id] as User | undefined;
  const p2  = data.users?.[m.player2Id] as User | undefined;
  const p1r = getRankFromMMR(p1?.mmr ?? 1000);
  const p2r = getRankFromMMR(p2?.mmr ?? 1000);

  const h2h  = Object.values(data.matches).filter(x =>
    (x.player1Id === m.player1Id && x.player2Id === m.player2Id) ||
    (x.player1Id === m.player2Id && x.player2Id === m.player1Id));
  const w1 = h2h.filter(x => x.winner === m.player1Id).length;
  const w2 = h2h.filter(x => x.winner === m.player2Id).length;

  async function updateScore(ns1: number, ns2: number, done = false) {
    const upd: Record<string, unknown> = { s1: ns1, s2: ns2 };
    if (done) { upd.winner = ns1 > ns2 ? m.player1Id : m.player2Id; upd.status = "completed"; upd.completedAt = Date.now(); }
    if (m.tournamentId && m.bracketMatchId)
      await dbUpdate(`tournaments/${m.tournamentId}/bracket/matches/${m.bracketMatchId}`, upd);
    await dbUpdate(`matches/${m.id}`, upd);
    toast(done ? "Match ended" : "Score updated", "ok");
  }

  return (
    <div style={{ padding: 22 }}>
      <button onClick={onBack} style={{ ...btnGhost, marginBottom: 16, fontSize: 12 }}>← Back</button>

      <div style={{ background: "linear-gradient(135deg, var(--bg2), var(--bg3))", border: "1px solid var(--b1)", borderRadius: 16, padding: "22px 24px", marginBottom: 20 }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16 }}>
          {m.status === "live" ? <LiveBadge /> : <span style={{ fontSize: 12, color: "var(--muted)" }}>{m.status}</span>}
          <span style={{ fontSize: 12, color: "var(--muted)" }}>{m.tournamentName ?? "Exhibition"} · Table {m.table ?? "?"}</span>
        </div>

        <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
          {/* P1 */}
          <PlayerPanel p={p1} rank={p1r} data={data} />

          {/* Score */}
          <div style={{ display: "flex", flexDirection: "column", alignItems: "center", minWidth: 120 }}>
            <div style={{ fontFamily: "var(--font-display)", fontSize: 52, fontWeight: 900, lineHeight: 1 }}>
              <span style={{ color: s1 > s2 ? "var(--cy)" : "var(--tx)" }}>{s1}</span>
              <span style={{ color: "var(--muted)", fontSize: 28 }}>:</span>
              <span style={{ color: s2 > s1 ? "var(--cy)" : "var(--tx)" }}>{s2}</span>
            </div>
            {m.status === "live" && isAdmin && (
              <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 8, marginTop: 10 }}>
                <div style={{ display: "flex", gap: 6 }}>
                  <button style={{ ...btnSecondary, fontSize: 12, padding: "5px 10px" }} onClick={() => { const n = s1 + 1; setS1(n); updateScore(n, s2); }}>+P1</button>
                  <button style={{ ...btnSecondary, fontSize: 12, padding: "5px 10px" }} onClick={() => { const n = s2 + 1; setS2(n); updateScore(s1, n); }}>+P2</button>
                </div>
                <button style={{ ...btnPrimary, fontSize: 12, padding: "6px 14px" }} onClick={() => updateScore(s1, s2, true)}>End Match</button>
              </div>
            )}
            {m.status === "completed" && <span style={{ marginTop: 8, background: "var(--gn-dim)", color: "var(--gn)", fontSize: 11, fontWeight: 800, padding: "2px 10px", borderRadius: 20 }}>FINAL</span>}
          </div>

          {/* P2 */}
          <PlayerPanel p={p2} rank={p2r} data={data} />
        </div>
      </div>

      {/* H2H */}
      <div style={{ background: "var(--bg2)", border: "1px solid var(--b1)", borderRadius: 12, padding: 18 }}>
        <div style={{ fontFamily: "var(--font-display)", fontWeight: 800, fontSize: 15, marginBottom: 14 }}>Head to Head · {h2h.length} matches</div>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 8 }}>
          <span style={{ fontFamily: "var(--font-display)", fontSize: 28, fontWeight: 900, color: "var(--cy)" }}>{w1}</span>
          <span style={{ fontSize: 12, color: "var(--muted)" }}>All Time</span>
          <span style={{ fontFamily: "var(--font-display)", fontSize: 28, fontWeight: 900, color: "var(--pk)" }}>{w2}</span>
        </div>
        {h2h.length > 0 && (
          <div style={{ height: 8, borderRadius: 4, background: "var(--bg4)", overflow: "hidden", display: "flex" }}>
            <div style={{ width: `${w1 / (w1 + w2) * 100}%`, background: "var(--cy)" }} />
            <div style={{ width: `${w2 / (w1 + w2) * 100}%`, background: "var(--pk)" }} />
          </div>
        )}
      </div>
    </div>
  );
}

function PlayerPanel({ p, rank, data }: { p: User | undefined; rank: ReturnType<typeof getRankFromMMR>; data: AppData }) {
  return (
    <div style={{ flex: 1, textAlign: "center" }}>
      <Avatar src={p?.avatar} name={p?.displayName ?? "?"} size={80}
        style={{ margin: "0 auto 10px", border: `3px solid ${rank.color}`, boxShadow: `0 0 20px ${rank.glow}` }} />
      <div style={{ fontFamily: "var(--font-display)", fontSize: 18, fontWeight: 900 }}>{p?.displayName ?? "Player"}</div>
      <div style={{ marginTop: 4 }}><RankBadge mmr={p?.mmr ?? 1000} size="md" /></div>
      {p?.clubId && data.clubs?.[p.clubId] && (
        <div style={{ marginTop: 6, display: "inline-block", background: "var(--bg4)", border: "1px solid var(--b1)", borderRadius: 4, padding: "2px 8px", fontSize: 11, color: "var(--muted)" }}>
          🏢 {data.clubs[p.clubId].name}
        </div>
      )}
    </div>
  );
}
