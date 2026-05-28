"use client";

import { useState }       from "react";
import { dbSet, dbUpdate, dbRemove } from "@/lib/firebase";
import { DIVISIONS }       from "@/constants";
import { getRankFromMMR, isEligibleForDivision } from "@/lib/ranking";
import { buildSingleElimination, buildRoundRobin, getRoundName } from "@/lib/bracket";
import { fmtDate, timeAgo } from "@/lib/utils";
import { LiveBadge, Spinner, Tag } from "@/components/ui";
import Avatar    from "@/components/ui/Avatar";
import RankBadge from "@/components/ui/RankBadge";
import { Fg, inp, btnPrimary, btnSecondary, btnGhost, Empty } from "./TournamentsPage";
import type { AppData, BracketMatch, Club, Tournament, TournamentParticipant, User } from "@/types";
import type { ToastType } from "@/hooks/useToast";

interface Props { t: Tournament; user: User; data: AppData; toast: (m: string, t?: ToastType) => void; onBack: () => void; }

/** Helper: get all clubIds from a user (multi-club aware) */
function getUserClubIds(u: User): string[] {
  const ids = new Set<string>();
  if (u.clubId) ids.add(u.clubId);
  if (u.clubIds) Object.keys(u.clubIds).forEach(id => ids.add(id));
  return Array.from(ids);
}

export default function TournamentDetail({ t, user, data, toast, onBack }: Props) {
  const [tab, setTab]       = useState<"overview" | "bracket" | "players" | "admin">("overview");
  const [regLoading, setRL] = useState(false);
  const [clubPicker, setClubPicker] = useState(false);

  const parts    = Object.values(t.participants ?? {});
  const isReg    = !!t.participants?.[user.uid];
  const myRank   = getRankFromMMR(user.mmr ?? 1000);
  const canReg   = isEligibleForDivision(user.mmr ?? 1000, t.division);
  const isAdmin  = ["super_admin", "tournament_manager"].includes(user.role) || t.clubId && data.clubs?.[t.clubId]?.adminId === user.uid;
  const sc: Record<string, string> = { registration: "var(--gn)", upcoming: "var(--cy)", live: "var(--pk)", completed: "var(--muted)" };

  // Determine if user is in multiple clubs
  const myClubIds = getUserClubIds(user);

  async function register(chosenClubId?: string | null) {
    if (!canReg) { toast("Your rank is not eligible for this division", "err"); return; }
    setRL(true);
    const clubId = chosenClubId !== undefined ? chosenClubId : (user.clubId ?? null);
    const clubName = clubId && data.clubs?.[clubId]?.name ? data.clubs[clubId].name : null;
    await dbSet(`tournaments/${t.id}/participants/${user.uid}`, {
      uid: user.uid, displayName: user.displayName,
      mmr: user.mmr ?? 1000, rank: myRank.name,
      clubId, clubName, registeredAt: Date.now(),
    });
    toast("Registered!", "ok"); setRL(false); setClubPicker(false);
  }

  function handleRegisterClick() {
    if (!canReg) { toast("Your rank is not eligible for this division", "err"); return; }
    // If player is in multiple clubs, show picker; otherwise register directly
    if (myClubIds.length > 1) {
      setClubPicker(true);
    } else {
      register(myClubIds[0] ?? null);
    }
  }

  async function withdraw() {
    await dbRemove(`tournaments/${t.id}/participants/${user.uid}`);
    toast("Withdrawn", "ok");
  }

  const tabs = ["overview", "bracket", "players", ...(isAdmin ? ["admin"] : [])] as const;

  return (
    <div style={{ padding: 22 }}>
      <button onClick={onBack} style={{ ...btnGhost, marginBottom: 16, fontSize: 12 }}>← Back</button>

      {/* Club picker modal */}
      {clubPicker && (
        <ClubPickerModal
          clubIds={myClubIds}
          clubs={data.clubs ?? {}}
          onPick={(cid) => register(cid)}
          onClose={() => setClubPicker(false)}
        />
      )}

      {/* Header */}
      <div style={{ background: "var(--bg2)", border: "1px solid rgba(0,229,255,.25)", borderRadius: 16, padding: "20px 24px", marginBottom: 20 }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
          <div style={{ flex: 1 }}>
            <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginBottom: 10 }}>
              {t.status === "live" ? <LiveBadge /> : (
                <span style={{ fontSize: 10, fontWeight: 800, color: sc[t.status] ?? "var(--muted)", textTransform: "uppercase", letterSpacing: 1 }}>{t.status}</span>
              )}
              <Tag variant="mu">{t.format}</Tag>
              <Tag variant="cy">{DIVISIONS[t.division]?.name ?? t.division}</Tag>
              {t.clubName && (
                <Tag variant="gn">🏠 {t.clubName}</Tag>
              )}
            </div>
            <h1 style={{ fontFamily: "var(--font-display)", fontSize: 26, fontWeight: 900, marginBottom: 6 }}>{t.name}</h1>
            <p style={{ fontSize: 13, color: "var(--muted)" }}>{t.description ?? "Compete and prove your worth"}</p>
          </div>
          <div>
            {t.status === "registration" && (
              isReg ? (
                <button style={{ ...btnGhost, color: "var(--pk)", borderColor: "rgba(255,61,113,.3)" }} onClick={withdraw}>Withdraw</button>
              ) : canReg ? (
                <button style={{ ...btnPrimary, fontSize: 16, padding: "11px 22px" }} onClick={handleRegisterClick} disabled={regLoading}>
                  {regLoading ? <Spinner size={16} /> : "Register Now"}
                </button>
              ) : (
                <Tag variant="pk">Not Eligible ({myRank.name})</Tag>
              )
            )}
          </div>
        </div>

        <div style={{ display: "grid", gridTemplateColumns: "repeat(4,1fr)", gap: 16, marginTop: 16 }}>
          {[
            { v: parts.length, l: "Players" },
            { v: t.maxPlayers ?? 16, l: "Max Size" },
            { v: Object.values(t.bracket?.matches ?? {}).filter(m => m.status === "completed").length, l: "Matches Done" },
            { v: t.prizePool ? `₱${t.prizePool}` : "—", l: "Prize Pool" },
          ].map(s => (
            <div key={s.l} style={{ background: "var(--bg3)", border: "1px solid var(--b1)", borderRadius: 12, padding: "14px 16px" }}>
              <div style={{ fontFamily: "var(--font-display)", fontSize: 26, fontWeight: 900 }}>{s.v}</div>
              <div style={{ fontSize: 10, color: "var(--muted)", textTransform: "uppercase", letterSpacing: 1, marginTop: 3 }}>{s.l}</div>
            </div>
          ))}
        </div>
      </div>

      {/* Tabs */}
      <div style={{ display: "flex", borderBottom: "1px solid var(--b1)", marginBottom: 18 }}>
        {tabs.map(tb => (
          <button key={tb} onClick={() => setTab(tb as typeof tab)} style={{
            background: "none", border: "none", borderBottom: `2px solid ${tab === tb ? "var(--cy)" : "transparent"}`,
            padding: "9px 16px", cursor: "pointer", fontSize: 13.5, fontWeight: 500,
            color: tab === tb ? "var(--cy)" : "var(--tx2)", fontFamily: "var(--font-body)",
          }}>
            {tb.charAt(0).toUpperCase() + tb.slice(1)}
          </button>
        ))}
      </div>

      {tab === "overview" && <TournOverview t={t} parts={parts} />}
      {tab === "bracket"  && <BracketView  t={t} data={data} />}
      {tab === "players"  && <TournPlayers parts={parts} data={data} />}
      {tab === "admin"    && <TournamentAdmin t={t} user={user} toast={toast} data={data} />}
    </div>
  );
}

// ── Overview ──────────────────────────────────────────────────────────────────
function TournOverview({ t, parts }: { t: Tournament; parts: TournamentParticipant[] }) {
  return (
    <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 20 }}>
      <Card>
        <CardTitle>Tournament Details</CardTitle>
        {[["Format", t.format], ["Division", DIVISIONS[t.division]?.name ?? t.division],
          ["Start Date", fmtDate(t.startDate)], ["Location", t.location ?? "TBD"],
          ["Organizer", t.organizerName ?? "Admin"],
        ].map(([k, v]) => (
          <Row key={k} label={k}><span style={{ fontWeight: 700 }}>{v}</span></Row>
        ))}
      </Card>
      <Card>
        <CardTitle>Top Seeds</CardTitle>
        {parts.sort((a, b) => b.mmr - a.mmr).slice(0, 7).map((p, i) => (
          <div key={p.uid} style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 10 }}>
            <span style={{ fontFamily: "var(--font-display)", fontWeight: 900, fontSize: 15, width: 24, color: "var(--muted)" }}>#{i + 1}</span>
            <Avatar name={p.displayName ?? "?"} size={28} />
            <span style={{ flex: 1, fontWeight: 700, fontSize: 13 }}>{p.displayName}</span>
            <RankBadge mmr={p.mmr} size="sm" />
          </div>
        ))}
      </Card>
    </div>
  );
}

// ── Bracket ───────────────────────────────────────────────────────────────────
export function BracketView({ t, data }: { t: Tournament; data: AppData }) {
  const matches = Object.values(t.bracket?.matches ?? {});
  const rounds  = [...new Set(matches.map(m => m.round))].sort((a, b) => a - b);

  if (!matches.length) return (
    <Empty icon="🎯" title="Bracket Not Generated" sub="Admin will generate the bracket once registration closes" />
  );

  return (
    <div style={{ background: "var(--bg2)", border: "1px solid var(--b1)", borderRadius: 12, padding: 16, overflowX: "auto" }}>
      <div style={{ display: "flex", alignItems: "stretch", minWidth: "max-content", gap: 0 }}>
        {rounds.map(r => {
          const rm = matches.filter(m => m.round === r).sort((a, b) => a.matchNum - b.matchNum);
          return (
            <div key={r} style={{ minWidth: 190, padding: "0 12px" }}>
              <div style={{ fontSize: 10, fontWeight: 700, color: "var(--muted)", textTransform: "uppercase", letterSpacing: 1, textAlign: "center", marginBottom: 12 }}>
                {getRoundName(r, rounds.length)}
              </div>
              <div style={{ display: "flex", flexDirection: "column", gap: 32, justifyContent: "space-around" }}>
                {rm.map(m => <MatchSlot key={m.id} match={m} data={data} />)}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

function MatchSlot({ match: m, data }: { match: BracketMatch; data: AppData }) {
  const p1 = m.p1 ?? (m.p1Id ? data.users?.[m.p1Id] : null) as TournamentParticipant | null;
  const p2 = m.p2 ?? (m.p2Id ? data.users?.[m.p2Id] : null) as TournamentParticipant | null;

  return (
    <div style={{
      background: "var(--bg3)", border: `1px solid ${m.status === "live" ? "rgba(255,61,113,.5)" : "var(--b1)"}`,
      borderRadius: 8, overflow: "hidden",
      boxShadow: m.status === "live" ? "0 0 12px rgba(255,61,113,.1)" : "none",
    }}>
      {([{ p: p1, s: m.s1, wid: m.p1?.uid ?? m.p1Id }, { p: p2, s: m.s2, wid: m.p2?.uid ?? m.p2Id }] as const).map((row, ri) => (
        <div key={ri} style={{
          display: "flex", alignItems: "center", justifyContent: "space-between", padding: "7px 10px", fontSize: 12,
          borderBottom: ri === 0 ? "1px solid var(--b1)" : "none",
          background: m.winner && m.winner === row.wid ? "rgba(0,229,255,.07)" : "transparent",
          color: m.winner && m.winner === row.wid ? "var(--cy)" : "var(--tx)",
        }}>
          <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
            {row.p
              ? <Avatar name={(row.p as TournamentParticipant).displayName ?? "?"} size={18} />
              : <div style={{ width: 18, height: 18, borderRadius: "50%", background: "var(--bg4)" }} />}
            <span style={{ fontWeight: row.p ? 600 : 400, color: row.p ? "inherit" : "var(--muted)", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", maxWidth: 100 }}>
              {row.p ? (row.p as TournamentParticipant).displayName : "TBD"}
            </span>
          </div>
          <span style={{ fontFamily: "var(--font-display)", fontWeight: 800, fontSize: 13, color: m.winner === row.wid ? "var(--cy)" : "var(--tx)" }}>
            {m.status !== "pending" ? row.s : ""}
          </span>
        </div>
      ))}
      {m.status === "live" && <div style={{ padding: "3px 8px", textAlign: "center" }}><LiveBadge /></div>}
    </div>
  );
}

// ── Players list ──────────────────────────────────────────────────────────────
function TournPlayers({ parts, data }: { parts: TournamentParticipant[]; data: AppData }) {
  return (
    <div style={{ background: "var(--bg2)", border: "1px solid var(--b1)", borderRadius: 12, overflow: "hidden" }}>
      <div style={{ overflowX: "auto" }}>
        <table style={{ width: "100%", borderCollapse: "collapse" }}>
          <thead>
            <tr>{["Seed", "Player", "Rank", "Rating", "Club", "Registered"].map(h => (
              <th key={h} style={{ fontSize: 10, fontWeight: 700, color: "var(--muted)", textTransform: "uppercase", letterSpacing: 1, padding: "9px 13px", textAlign: "left", borderBottom: "1px solid var(--b1)" }}>{h}</th>
            ))}</tr>
          </thead>
          <tbody>
            {parts.sort((a, b) => b.mmr - a.mmr).map((p, i) => (
              <tr key={p.uid}>
                <td style={{ padding: "11px 13px", fontFamily: "var(--font-display)", fontWeight: 900, color: "var(--muted)" }}>#{i + 1}</td>
                <td style={{ padding: "11px 13px" }}>
                  <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                    <Avatar name={p.displayName ?? "?"} size={26} />
                    <span style={{ fontWeight: 700 }}>{p.displayName}</span>
                  </div>
                </td>
                <td style={{ padding: "11px 13px" }}><RankBadge mmr={p.mmr} size="sm" /></td>
                <td style={{ padding: "11px 13px", fontFamily: "var(--font-display)", fontWeight: 800 }}>{p.mmr}</td>
                <td style={{ padding: "11px 13px" }}>
                  <Tag variant="mu">{p.clubId ? (data.clubs?.[p.clubId]?.name ?? p.clubId) : "—"}</Tag>
                </td>
                <td style={{ padding: "11px 13px", fontSize: 12, color: "var(--muted)" }}>{timeAgo(p.registeredAt)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

// ── Admin panel ───────────────────────────────────────────────────────────────
export function TournamentAdmin({ t, user, toast, data }: { t: Tournament; user: User; toast: (m: string, t?: ToastType) => void; data?: AppData }) {
  const [gen, setGen]         = useState(false);
  const [playerSearch, setPSearch] = useState("");
  const [searchMode, setSMode] = useState<"club" | "global">("global");

  const allUsers    = data ? Object.values(data.users ?? {}) : [];
  const clubMembers = (t.clubId && data?.clubs?.[t.clubId])
    ? Object.values(data.clubs[t.clubId].members ?? {})
    : [];

  const searchResults = playerSearch.trim().length >= 2
    ? (searchMode === "club" ? clubMembers : allUsers.map(u => ({ uid: u.uid, displayName: u.displayName, mmr: u.mmr ?? 1000 })))
        .filter(p => p.displayName?.toLowerCase().includes(playerSearch.toLowerCase()) && !t.participants?.[p.uid])
        .slice(0, 8)
    : [];

  async function addPlayerToTournament(p: { uid: string; displayName: string; mmr: number }) {
    const { getRankFromMMR } = await import("@/lib/ranking");
    const rank = getRankFromMMR(p.mmr);
    const clubId = searchMode === "club" && t.clubId ? t.clubId : null;
    const clubName = clubId && data?.clubs?.[clubId]?.name ? data.clubs[clubId].name : null;
    await dbSet(`tournaments/${t.id}/participants/${p.uid}`, {
      uid: p.uid, displayName: p.displayName, mmr: p.mmr,
      rank: rank.name, clubId, clubName, registeredAt: Date.now(),
    });
    setPSearch("");
    toast(`Added ${p.displayName}`, "ok");
  }

  async function removePlayer(uid: string) {
    await dbRemove(`tournaments/${t.id}/participants/${uid}`);
    toast("Player removed", "ok");
  }

  async function generateBracket() {
    const parts = Object.values(t.participants ?? {});
    if (parts.length < 2) { toast("Need at least 2 players", "err"); return; }
    setGen(true);
    try {
      let result;
      if (t.format === "Round Robin") result = buildRoundRobin(parts);
      else result = buildSingleElimination(parts);
      const matchObj: Record<string, BracketMatch> = {};
      Object.values(result.matches).forEach(m => { matchObj[m.id] = m; });
      await dbSet(`tournaments/${t.id}/bracket`, { ...result, matches: matchObj, generatedAt: Date.now() });
      await dbUpdate(`tournaments/${t.id}`, { status: "upcoming", updatedAt: Date.now() });
      toast("Bracket generated!", "ok");
    } catch (e: unknown) { toast(e instanceof Error ? e.message : "Error", "err"); }
    finally { setGen(false); }
  }

  async function setStatus(s: Tournament["status"]) {
    await dbUpdate(`tournaments/${t.id}`, { status: s, updatedAt: Date.now() });
    toast(`Status → ${s}`, "ok");
  }

  const pending = Object.values(t.bracket?.matches ?? {})
    .filter(m => m.status === "live" || (m.status === "pending" && (m.p1 || m.p2))).slice(0, 5);

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 20 }}>
        <Card>
          <CardTitle>Tournament Control</CardTitle>
          <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
            <Fg label="Action">
              <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                <button style={btnSecondary} onClick={generateBracket} disabled={gen}>
                  {gen ? <Spinner size={16} /> : "🎯 Generate Bracket"}
                </button>
                <button style={btnSecondary} onClick={() => setStatus("registration")}>📝 Open Registration</button>
                <button style={btnSecondary} onClick={() => setStatus("upcoming")}>⏳ Set Upcoming</button>
                <button style={btnSecondary} onClick={() => setStatus("live")}>🔴 Start Tournament</button>
                <button style={btnSecondary} onClick={() => setStatus("completed")}>✅ Mark Completed</button>
                <button style={{ ...btnGhost, color: "var(--pk)", borderColor: "rgba(255,61,113,.3)", marginTop: 4 }}
                  onClick={() => setStatus("cancelled")}>Cancel Tournament</button>
              </div>
            </Fg>
          </div>
        </Card>

        <Card>
          <CardTitle>Score Entry</CardTitle>
          {pending.length === 0
            ? <p style={{ fontSize: 13, color: "var(--muted)" }}>Generate bracket first</p>
            : pending.map(m => <ScoreEditor key={m.id} match={m} tId={t.id} toast={toast} />)
          }
        </Card>
      </div>

      {/* ── Player Search & Management ── */}
      <Card>
        <CardTitle>Players ({Object.keys(t.participants ?? {}).length} / {t.maxPlayers})</CardTitle>

        {/* Search mode */}
        <div style={{ display: "flex", gap: 8, marginBottom: 12 }}>
          {(["global", "club"] as const).map(mode => {
            const disabled = mode === "club" && !t.clubId;
            return (
              <button key={mode} onClick={() => !disabled && setSMode(mode)}
                disabled={disabled}
                style={{ background: searchMode === mode ? "var(--cy-dim)" : "var(--bg3)", border: `1px solid ${searchMode === mode ? "var(--cy)" : "var(--b1)"}`, color: searchMode === mode ? "var(--cy)" : disabled ? "var(--muted)" : "var(--tx2)", borderRadius: 20, padding: "5px 14px", fontSize: 12, fontWeight: 600, cursor: disabled ? "not-allowed" : "pointer", fontFamily: "var(--font-body)", opacity: disabled ? 0.5 : 1 }}>
                {mode === "global" ? "🌐 Global" : `🏠 Club Members${t.clubId && data?.clubs?.[t.clubId] ? ` (${clubMembers.length})` : ""}`}
              </button>
            );
          })}
        </div>

        {/* Search input */}
        <input
          style={{ background: "var(--bg3)", border: "1px solid var(--b1)", borderRadius: 8, padding: "8px 13px", color: "var(--tx)", fontSize: 13, fontFamily: "var(--font-body)", outline: "none", width: "100%", boxSizing: "border-box", marginBottom: 6 }}
          placeholder={searchMode === "global" ? "Search any player by name…" : "Search club members…"}
          value={playerSearch}
          onChange={e => setPSearch(e.target.value)}
        />

        {/* Search results dropdown */}
        {searchResults.length > 0 && (
          <div style={{ background: "var(--bg4)", border: "1px solid var(--b1)", borderRadius: 8, marginBottom: 12, overflow: "hidden" }}>
            {searchResults.map((p, i) => (
              <div key={p.uid} onClick={() => addPlayerToTournament(p)}
                style={{ display: "flex", alignItems: "center", gap: 10, padding: "9px 14px", cursor: "pointer", borderBottom: i < searchResults.length - 1 ? "1px solid var(--b1)" : "none" }}
                onMouseEnter={e => (e.currentTarget as HTMLDivElement).style.background = "var(--bg3)"}
                onMouseLeave={e => (e.currentTarget as HTMLDivElement).style.background = ""}>
                <Avatar name={p.displayName} size={28} />
                <div style={{ flex: 1 }}>
                  <div style={{ fontSize: 13, fontWeight: 700 }}>{p.displayName}</div>
                  <div style={{ fontSize: 11, color: "var(--muted)" }}>{p.mmr} MMR</div>
                </div>
                <RankBadge mmr={p.mmr} size="sm" />
                <span style={{ fontSize: 12, color: "var(--cy)", fontWeight: 700 }}>+ Add</span>
              </div>
            ))}
          </div>
        )}

        {/* Registered players */}
        <div>
          {Object.values(t.participants ?? {}).map((p, i) => (
            <div key={p.uid} style={{ display: "flex", alignItems: "center", gap: 10, padding: "8px 0", borderBottom: "1px solid var(--b1)" }}>
              <span style={{ fontSize: 12, color: "var(--muted)", width: 20 }}>#{i + 1}</span>
              <Avatar name={p.displayName} size={28} />
              <div style={{ flex: 1 }}>
                <div style={{ fontSize: 13, fontWeight: 700 }}>{p.displayName}</div>
                {p.clubName && <div style={{ fontSize: 11, color: "var(--muted)" }}>🏠 {p.clubName}</div>}
              </div>
              <RankBadge mmr={p.mmr} size="sm" />
              <button onClick={() => removePlayer(p.uid)} style={{ background: "none", border: "none", cursor: "pointer", fontSize: 14, color: "var(--muted)", padding: "2px 6px" }}>✕</button>
            </div>
          ))}
        </div>
      </Card>
    </div>
  );
}

// ── Score editor ──────────────────────────────────────────────────────────────
export function ScoreEditor({ match: m, tId, toast }: { match: BracketMatch; tId: string; toast: (msg: string, t?: ToastType) => void }) {
  const [s1, setS1] = useState(m.s1 ?? 0);
  const [s2, setS2] = useState(m.s2 ?? 0);
  const [saving, setSaving] = useState(false);

  async function save() {
    setSaving(true);
    const winner = s1 > s2 ? (m.p1?.uid ?? m.p1Id ?? "") : (m.p2?.uid ?? m.p2Id ?? "");
    await dbUpdate(`tournaments/${tId}/bracket/matches/${m.id}`, { s1, s2, winner, status: "completed", completedAt: Date.now() });
    toast("Score saved", "ok"); setSaving(false);
  }

  async function setLive() {
    await dbUpdate(`tournaments/${tId}/bracket/matches/${m.id}`, { status: "live" });
    toast("Match is live", "ok");
  }

  return (
    <div style={{ background: "var(--bg3)", border: "1px solid var(--b1)", borderRadius: 8, padding: "10px 12px", marginBottom: 8 }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 8 }}>
        <span style={{ fontSize: 11, color: "var(--muted)" }}>R{m.round} · M{m.matchNum}</span>
        {m.status !== "live"
          ? <button onClick={setLive} style={{ ...btnGhost, fontSize: 10, padding: "2px 8px" }}>Set Live</button>
          : <LiveBadge />}
      </div>
      <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
        <span style={{ flex: 1, fontSize: 12, fontWeight: 700, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{m.p1?.displayName ?? "P1"}</span>
        <input type="number" min={0} max={99} value={s1} onChange={e => setS1(+e.target.value)}
          style={{ width: 52, textAlign: "center", fontFamily: "var(--font-display)", fontSize: 20, fontWeight: 900, background: "var(--bg4)", border: "1px solid var(--b2)", color: "var(--tx)", borderRadius: 8, padding: 5, outline: "none" }} />
        <span style={{ fontWeight: 900, color: "var(--muted)" }}>:</span>
        <input type="number" min={0} max={99} value={s2} onChange={e => setS2(+e.target.value)}
          style={{ width: 52, textAlign: "center", fontFamily: "var(--font-display)", fontSize: 20, fontWeight: 900, background: "var(--bg4)", border: "1px solid var(--b2)", color: "var(--tx)", borderRadius: 8, padding: 5, outline: "none" }} />
        <span style={{ flex: 1, fontSize: 12, fontWeight: 700, textAlign: "right", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{m.p2?.displayName ?? "P2"}</span>
        <button onClick={save} disabled={saving} style={{ ...btnPrimary, padding: "6px 10px" }}>
          {saving ? <Spinner size={12} /> : "✓"}
        </button>
      </div>
    </div>
  );
}

// ── Card helpers ──────────────────────────────────────────────────────────────
function Card({ children }: { children: React.ReactNode }) {
  return <div style={{ background: "var(--bg2)", border: "1px solid var(--b1)", borderRadius: 12, padding: 18 }}>{children}</div>;
}
function CardTitle({ children }: { children: React.ReactNode }) {
  return <div style={{ fontFamily: "var(--font-display)", fontWeight: 800, fontSize: 15, marginBottom: 16 }}>{children}</div>;
}
function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div style={{ display: "flex", justifyContent: "space-between", padding: "8px 0", borderBottom: "1px solid var(--b1)", fontSize: 13 }}>
      <span style={{ color: "var(--muted)" }}>{label}</span>{children}
    </div>
  );
}

// ── Club Picker Modal (shown when player is in multiple clubs) ────────────────

function ClubPickerModal({ clubIds, clubs, onPick, onClose }: {
  clubIds: string[];
  clubs: Record<string, Club>;
  onPick: (clubId: string | null) => void;
  onClose: () => void;
}) {
  return (
    <div style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.7)", zIndex: 1000, display: "flex", alignItems: "center", justifyContent: "center", padding: 20 }}>
      <div style={{ background: "var(--bg2)", border: "1px solid var(--b2)", borderRadius: 16, padding: 24, maxWidth: 380, width: "100%" }}>
        <div style={{ fontFamily: "var(--font-display)", fontSize: 18, fontWeight: 900, marginBottom: 6 }}>
          Which club are you representing?
        </div>
        <div style={{ fontSize: 13, color: "var(--muted)", marginBottom: 20 }}>
          You're a member of multiple clubs. Pick which one to represent in this tournament.
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: 10, marginBottom: 16 }}>
          {clubIds.map(cid => {
            const club = clubs[cid];
            if (!club) return null;
            return (
              <button key={cid} onClick={() => onPick(cid)}
                style={{ background: "var(--bg3)", border: "1px solid var(--b1)", borderRadius: 12, padding: "14px 16px", cursor: "pointer", display: "flex", alignItems: "center", gap: 12, textAlign: "left", fontFamily: "var(--font-body)", transition: "border-color .15s" }}
                onMouseEnter={e => (e.currentTarget as HTMLButtonElement).style.borderColor = "var(--cy)"}
                onMouseLeave={e => (e.currentTarget as HTMLButtonElement).style.borderColor = "var(--b1)"}>
                <div style={{ width: 40, height: 40, borderRadius: 8, background: "var(--bg4)", border: "2px solid var(--b1)", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 18, flexShrink: 0, overflow: "hidden" }}>
                  {club.logo
                    ? <img src={club.logo} alt="" style={{ width: "100%", height: "100%", objectFit: "cover" }} />
                    : club.emoji ?? "🏓"}
                </div>
                <div>
                  <div style={{ fontWeight: 700, fontSize: 14 }}>{club.name}</div>
                  {(club.province ?? club.city) && (
                    <div style={{ fontSize: 12, color: "var(--muted)" }}>📍 {club.province ?? club.city}</div>
                  )}
                </div>
              </button>
            );
          })}
          <button onClick={() => onPick(null)}
            style={{ background: "var(--bg3)", border: "1px solid var(--b1)", borderRadius: 12, padding: "12px 16px", cursor: "pointer", color: "var(--tx2)", fontSize: 13, fontFamily: "var(--font-body)" }}>
            No club / Independent
          </button>
        </div>

        <button onClick={onClose} style={btnGhost}>Cancel</button>
      </div>
    </div>
  );
}
