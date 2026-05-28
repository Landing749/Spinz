"use client";

import { getRankFromMMR, getNextRank, progressToNextRank, winRate } from "@/lib/ranking";
import { timeAgo, fmtDate } from "@/lib/utils";
import { StatCard, LiveBadge, RatingGraph, Tag } from "@/components/ui";
import Avatar    from "@/components/ui/Avatar";
import RankBadge from "@/components/ui/RankBadge";
import type { AppData, Match, User } from "@/types";
import type { ViewId } from "@/components/layout/AppLayout";

interface Props { user: User; data: AppData; setView: (v: ViewId) => void; }

export default function Dashboard({ user, data, setView }: Props) {
  const rank    = getRankFromMMR(user.mmr ?? 1000);
  const next    = getNextRank(rank);
  const prog    = progressToNextRank(user.mmr ?? 1000);
  const wr      = winRate(user.wins, user.losses);
  const top5    = Object.values(data.rankings).sort((a, b) => b.mmr - a.mmr).slice(0, 5);
  const live    = Object.values(data.matches).filter(m => m.status === "live").slice(0, 3);
  const recent  = Object.values(data.matches)
    .filter(m => (m.player1Id === user.uid || m.player2Id === user.uid) && m.status === "completed")
    .sort((a, b) => (b.completedAt ?? 0) - (a.completedAt ?? 0)).slice(0, 6);
  const upcoming = Object.values(data.tournaments)
    .filter(t => ["registration", "upcoming"].includes(t.status)).slice(0, 4);
  const globalPos = Object.values(data.rankings).sort((a, b) => b.mmr - a.mmr).findIndex(p => p.uid === user.uid) + 1;

  return (
    <div style={{ padding: 22 }}>
      {/* ── Hero card ────────────────────────────────────── */}
      <div style={{
        background: `linear-gradient(135deg, var(--bg2), var(--bg3))`,
        border: `1px solid ${rank.color}44`, borderRadius: 16,
        padding: "22px 24px", marginBottom: 20, position: "relative", overflow: "hidden",
      }}>
        <div style={{ position: "absolute", top: -50, right: -50, width: 220, height: 220, borderRadius: "50%", background: `radial-gradient(circle, ${rank.glow} 0%, transparent 70%)`, pointerEvents: "none" }} />
        <div style={{ display: "flex", alignItems: "center", gap: 20 }}>
          <Avatar src={user.avatar} name={user.displayName ?? "Player"} size={72}
            style={{ border: `3px solid ${rank.color}`, boxShadow: `0 0 20px ${rank.glow}` }} />

          <div style={{ flex: 1 }}>
            <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 8 }}>
              <span style={{ fontFamily: "var(--font-display)", fontSize: 22, fontWeight: 900 }}>{user.displayName}</span>
              <RankBadge mmr={user.mmr ?? 1000} size="md" />
              {(user.streak ?? 0) > 1 && <Tag variant="gn">🔥 {user.streak} Streak</Tag>}
            </div>
            <div style={{ display: "flex", gap: 24, marginBottom: 12 }}>
              {[
                { v: user.mmr ?? 1000, l: "Rating",   c: rank.color },
                { v: user.peakMmr ?? 1000, l: "Peak", c: "var(--pu)" },
                { v: `${wr}%`, l: "Win Rate",          c: "var(--gn)" },
                { v: `${user.wins}W / ${user.losses}L`, l: "Record", c: "var(--tx2)" },
              ].map(s => (
                <div key={s.l}>
                  <div style={{ fontFamily: "var(--font-display)", fontSize: 22, fontWeight: 900, color: s.c }}>{s.v}</div>
                  <div style={{ fontSize: 10, color: "var(--muted)", textTransform: "uppercase", letterSpacing: 1 }}>{s.l}</div>
                </div>
              ))}
            </div>
            {next && <>
              <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 4 }}>
                <span style={{ fontSize: 11, color: "var(--muted)" }}>Progress to {next.name}</span>
                <span style={{ fontSize: 11, color: rank.color, fontWeight: 700 }}>{prog}%</span>
              </div>
              <div style={{ height: 4, background: "var(--bg4)", borderRadius: 2, overflow: "hidden" }}>
                <div style={{ height: "100%", width: `${prog}%`, background: rank.color, transition: "width .5s" }} />
              </div>
              <div style={{ fontSize: 11, color: "var(--muted)", marginTop: 4 }}>{next.min - (user.mmr ?? 1000)} pts needed</div>
            </>}
          </div>

          <div style={{ textAlign: "center" }}>
            <div style={{ fontFamily: "var(--font-display)", fontSize: 52, fontWeight: 900, color: rank.color, textShadow: `0 0 28px ${rank.glow}`, lineHeight: 1 }}>
              {rank.name}
            </div>
            <div style={{ fontSize: 11, color: "var(--muted)", marginTop: 4 }}>CURRENT RANK</div>
            {globalPos > 0 && (
              <div style={{ fontFamily: "var(--font-display)", fontSize: 13, fontWeight: 800, color: "var(--muted)", marginTop: 8 }}>
                #{globalPos} Global
              </div>
            )}
          </div>
        </div>
      </div>

      {/* ── Quick stats ──────────────────────────────────── */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(4,1fr)", gap: 16, marginBottom: 20 }}>
        <StatCard value={user.mmr ?? 1000} label="Rating"   color="var(--cy)"  sub={`Peak ${user.peakMmr ?? 1000}`} />
        <StatCard value={`${wr}%`}         label="Win Rate"  color="var(--gn)"  sub={`${user.wins}W / ${user.losses}L`} />
        <StatCard value={user.streak ?? 0} label="Streak"   color="var(--pk)"  sub={`Best ${user.bestStreak ?? 0}`} />
        <StatCard value={Object.values(data.tournaments).filter(t => t.participants?.[user.uid]).length}
                  label="Tournaments" color="var(--pu)" sub="Entered" />
      </div>

      {/* ── 2-col grid ───────────────────────────────────── */}
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 20 }}>
        {/* Live matches */}
        <div>
          <SectionHeader title={<span style={{ display: "flex", alignItems: "center", gap: 8 }}><LiveBadge /> Live Now</span>} action={{ label: "View All", onClick: () => setView("live") }} />
          {live.length === 0 ? (
            <EmptyCard icon="🏓" msg="No live matches right now" />
          ) : (
            <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
              {live.map(m => <MiniMatchCard key={m.id} match={m} data={data} />)}
            </div>
          )}
        </div>

        {/* Top players */}
        <div>
          <SectionHeader title="Top Players" action={{ label: "Full Rankings", onClick: () => setView("leaderboard") }} />
          <Card style={{ padding: 0 }}>
            {top5.map((p, i) => (
              <div key={p.uid} style={{ display: "flex", alignItems: "center", gap: 11, padding: "11px 14px", borderBottom: i < top5.length - 1 ? "1px solid var(--b1)" : "none" }}>
                <span style={{ fontFamily: "var(--font-display)", fontSize: 17, fontWeight: 900, width: 30, textAlign: "center", color: i === 0 ? "#FFD700" : i === 1 ? "#C0C0C0" : i === 2 ? "#CD7F32" : "var(--muted)" }}>
                  {i < 3 ? ["🥇", "🥈", "🥉"][i] : `#${i + 1}`}
                </span>
                <Avatar name={p.displayName ?? "?"} size={30} />
                <div style={{ flex: 1 }}>
                  <div style={{ fontWeight: 700, fontSize: 13 }}>{p.displayName}</div>
                  <div style={{ fontSize: 11, color: "var(--muted)" }}>{p.wins ?? 0}W · {p.losses ?? 0}L</div>
                </div>
                <RankBadge mmr={p.mmr} size="sm" />
              </div>
            ))}
          </Card>
        </div>

        {/* Upcoming tournaments */}
        <div>
          <SectionHeader title="Upcoming Tournaments" action={{ label: "Browse All", onClick: () => setView("tournaments") }} />
          {upcoming.length === 0 ? (
            <EmptyCard icon="🏆" msg="No upcoming tournaments" />
          ) : (
            <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
              {upcoming.map(t => (
                <Card key={t.id} style={{ padding: "12px 14px" }}>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 6 }}>
                    <span style={{ fontSize: 10, fontWeight: 800, color: "var(--gn)", textTransform: "uppercase", letterSpacing: 1 }}>{t.status}</span>
                    <Tag variant="cy">{t.division}</Tag>
                  </div>
                  <div style={{ fontFamily: "var(--font-display)", fontWeight: 800, fontSize: 15, marginBottom: 4 }}>{t.name}</div>
                  <div style={{ display: "flex", justifyContent: "space-between", fontSize: 12, color: "var(--muted)" }}>
                    <span>{Object.keys(t.participants ?? {}).length}/{t.maxPlayers} players</span>
                    <span>{fmtDate(t.startDate)}</span>
                  </div>
                </Card>
              ))}
            </div>
          )}
        </div>

        {/* Recent matches */}
        <div>
          <SectionHeader title="Recent Matches" />
          {recent.length === 0 ? (
            <EmptyCard icon="🎮" msg="No matches yet — enter a tournament!" />
          ) : (
            <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
              {recent.map(m => <RecentRow key={m.id} match={m} uid={user.uid} data={data} />)}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

// ── Sub-components ─────────────────────────────────────────────────────────────

function MiniMatchCard({ match, data }: { match: Match; data: AppData }) {
  const p1 = data.users?.[match.player1Id] ?? {};
  const p2 = data.users?.[match.player2Id] ?? {};
  return (
    <Card style={{ padding: 0, overflow: "hidden" }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "8px 12px", background: "var(--bg3)", borderBottom: "1px solid var(--b1)" }}>
        <LiveBadge />
        <span style={{ fontSize: 11, color: "var(--muted)" }}>Table {match.table ?? "?"}</span>
      </div>
      <div style={{ display: "flex", alignItems: "center", gap: 12, padding: "12px 14px" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 8, flex: 1 }}>
          <Avatar name={(p1 as User).displayName ?? "P1"} size={32} />
          <div>
            <div style={{ fontWeight: 700, fontSize: 13 }}>{(p1 as User).displayName ?? "P1"}</div>
            <RankBadge mmr={(p1 as User).mmr ?? 1000} size="sm" />
          </div>
        </div>
        <div style={{ fontFamily: "var(--font-display)", fontSize: 24, fontWeight: 900, textAlign: "center", minWidth: 64 }}>
          <span style={{ color: match.s1 > match.s2 ? "var(--cy)" : "var(--tx)" }}>{match.s1}</span>
          <span style={{ color: "var(--muted)", fontSize: 16 }}> : </span>
          <span style={{ color: match.s2 > match.s1 ? "var(--cy)" : "var(--tx)" }}>{match.s2}</span>
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: 8, flex: 1, justifyContent: "flex-end" }}>
          <div style={{ textAlign: "right" }}>
            <div style={{ fontWeight: 700, fontSize: 13 }}>{(p2 as User).displayName ?? "P2"}</div>
            <RankBadge mmr={(p2 as User).mmr ?? 1000} size="sm" />
          </div>
          <Avatar name={(p2 as User).displayName ?? "P2"} size={32} />
        </div>
      </div>
    </Card>
  );
}

function RecentRow({ match, uid, data }: { match: Match; uid: string; data: AppData }) {
  const isP1 = match.player1Id === uid;
  const won  = match.winner === uid;
  const opp  = data.users?.[isP1 ? match.player2Id : match.player1Id] as User | undefined;
  const ms   = isP1 ? match.s1 : match.s2;
  const os   = isP1 ? match.s2 : match.s1;
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 10, background: "var(--bg2)", border: "1px solid var(--b1)", borderRadius: 8, padding: "9px 12px" }}>
      <div style={{ width: 3, height: 34, borderRadius: 2, background: won ? "var(--gn)" : "var(--pk)", flexShrink: 0 }} />
      <Avatar name={opp?.displayName ?? "?"} size={28} />
      <div style={{ flex: 1 }}>
        <div style={{ fontWeight: 700, fontSize: 13 }}>{opp?.displayName ?? "Unknown"}</div>
        <div style={{ fontSize: 11, color: "var(--muted)" }}>{timeAgo(match.completedAt)}</div>
      </div>
      <div style={{ fontFamily: "var(--font-display)", fontSize: 16, fontWeight: 900, color: won ? "var(--gn)" : "var(--pk)" }}>
        {ms} — {os}
      </div>
      <div style={{ fontSize: 11, fontWeight: 700, minWidth: 36, textAlign: "right", color: (match.mmrChange ?? 0) >= 0 ? "var(--gn)" : "var(--pk)" }}>
        {(match.mmrChange ?? 0) >= 0 ? "+" : ""}{match.mmrChange ?? 0}
      </div>
    </div>
  );
}

function SectionHeader({ title, action }: { title: React.ReactNode; action?: { label: string; onClick: () => void } }) {
  return (
    <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 12 }}>
      <div style={{ fontFamily: "var(--font-display)", fontSize: 15, fontWeight: 800 }}>{title}</div>
      {action && (
        <button onClick={action.onClick} style={{ background: "transparent", border: "1px solid var(--b1)", borderRadius: 8, padding: "5px 11px", cursor: "pointer", fontSize: 12, color: "var(--muted)", fontFamily: "var(--font-body)" }}>
          {action.label}
        </button>
      )}
    </div>
  );
}

function Card({ children, style }: { children: React.ReactNode; style?: React.CSSProperties }) {
  return (
    <div style={{ background: "var(--bg2)", border: "1px solid var(--b1)", borderRadius: 12, ...style }}>
      {children}
    </div>
  );
}

function EmptyCard({ icon, msg }: { icon: string; msg: string }) {
  return (
    <Card style={{ padding: "28px 16px", textAlign: "center" }}>
      <div style={{ fontSize: 28, marginBottom: 6 }}>{icon}</div>
      <div style={{ fontSize: 13, color: "var(--muted)" }}>{msg}</div>
    </Card>
  );
}
