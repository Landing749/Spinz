"use client";

import { useRef, useState }  from "react";
import { dbUpdate }           from "@/lib/firebase";
import { uploadImage }        from "@/lib/cloudinary";
import { getRankFromMMR, getNextRank, progressToNextRank, winRate } from "@/lib/ranking";
import { RANKS, PH_REGIONS, PH_PROVINCES } from "@/constants";
import type { PhRegion } from "@/constants";
import { timeAgo, fmtDate }   from "@/lib/utils";
import { RatingGraph, Tag, Spinner } from "@/components/ui";
import Avatar    from "@/components/ui/Avatar";
import RankBadge from "@/components/ui/RankBadge";
import { Fg, inp, btnPrimary, btnGhost, btnSecondary } from "@/components/tournaments/TournamentsPage";
import type { AppData, User } from "@/types";
import type { ToastType } from "@/hooks/useToast";

interface Props { user: User; setUser: (u: User) => void; data: AppData; toast: (m: string, t?: ToastType) => void; }

export default function ProfilePage({ user, setUser, data, toast }: Props) {
  const [tab, setTab]       = useState<"stats" | "matches" | "rating" | "journey">("stats");
  const [editing, setEdit]  = useState(false);
  const [form, setForm]     = useState({ displayName: user.displayName ?? "", region: user.region ?? "" });
  const [selectedRegion, setSelRegion] = useState<PhRegion | "">((PH_REGIONS.find(r => r === user.region) ?? "") as PhRegion | "");
  const [uploading, setUpl] = useState(false);
  const fileRef             = useRef<HTMLInputElement>(null);

  const rank  = getRankFromMMR(user.mmr ?? 1000);
  const next  = getNextRank(rank);
  const prog  = progressToNextRank(user.mmr ?? 1000);
  const wr    = winRate(user.wins ?? 0, user.losses ?? 0);
  const myMatches = Object.values(data.matches)
    .filter(m => m.player1Id === user.uid || m.player2Id === user.uid)
    .sort((a, b) => (b.completedAt ?? 0) - (a.completedAt ?? 0));

  async function saveProfile() {
    await dbUpdate(`users/${user.uid}`, form as Record<string, unknown>);
    await dbUpdate(`rankings/${user.uid}`, { displayName: form.displayName });
    setUser({ ...user, ...form });
    setEdit(false); toast("Profile saved!", "ok");
  }

  async function onFile(e: React.ChangeEvent<HTMLInputElement>) {
    const f = e.target.files?.[0]; if (!f) return;
    setUpl(true);
    try {
      const url = await uploadImage(f);
      await dbUpdate(`users/${user.uid}`, { avatar: url });
      setUser({ ...user, avatar: url });
      toast("Avatar updated!", "ok");
    } catch { toast("Upload failed", "err"); }
    finally { setUpl(false); }
  }

  return (
    <div style={{ padding: 22 }}>
      {/* Banner */}
      <div style={{
        background: `linear-gradient(135deg, ${rank.glow.replace("0.", "0.08,")} var(--bg3))`,
        border: `1px solid ${rank.color}44`, borderRadius: 16,
        padding: "22px 24px", marginBottom: 20, position: "relative", overflow: "hidden",
      }}>
        <div style={{ position: "absolute", top: -50, right: -50, width: 220, height: 220, borderRadius: "50%", background: `radial-gradient(circle, ${rank.glow} 0%, transparent 70%)`, pointerEvents: "none" }} />

        <div style={{ display: "flex", alignItems: "center", gap: 20 }}>
          {/* Avatar with upload */}
          <div style={{ position: "relative", cursor: "pointer" }} onClick={() => fileRef.current?.click()}>
            <Avatar src={user.avatar} name={user.displayName ?? "Player"} size={96}
              style={{ border: `3px solid ${rank.color}`, boxShadow: `0 0 24px ${rank.glow}` }} />
            <div style={{ position: "absolute", bottom: 0, right: 0, background: "var(--bg3)", border: "2px solid var(--b1)", borderRadius: "50%", width: 28, height: 28, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 13 }}>
              {uploading ? <Spinner size={14} /> : "📷"}
            </div>
            <input ref={fileRef} type="file" accept="image/*" style={{ display: "none" }} onChange={onFile} />
          </div>

          <div style={{ flex: 1 }}>
            {editing ? (
              <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                <input style={{ ...inp, fontSize: 18, fontWeight: 700 }} value={form.displayName} onChange={e => setForm({ ...form, displayName: e.target.value })} />
                <select style={{ ...inp, cursor: "pointer" }}
                  value={selectedRegion}
                  onChange={e => { setSelRegion(e.target.value as PhRegion | ""); setForm({ ...form, region: e.target.value }); }}>
                  <option value="">Select region…</option>
                  {PH_REGIONS.map(r => <option key={r} value={r}>{r}</option>)}
                </select>
                {selectedRegion && (
                  <select style={{ ...inp, cursor: "pointer" }}
                    value={selectedRegion && PH_PROVINCES[selectedRegion]?.includes(form.region) ? form.region : ""}
                    onChange={e => setForm({ ...form, region: e.target.value || selectedRegion })}>
                    <option value="">{selectedRegion} (whole region)</option>
                    {PH_PROVINCES[selectedRegion].map(p => <option key={p} value={p}>{p}</option>)}
                  </select>
                )}
                <div style={{ display: "flex", gap: 8 }}>
                  <button style={{ ...btnPrimary, fontSize: 12, padding: "5px 12px" }} onClick={saveProfile}>Save</button>
                  <button style={{ ...btnGhost, fontSize: 12, padding: "5px 12px" }} onClick={() => setEdit(false)}>Cancel</button>
                </div>
              </div>
            ) : (
              <>
                <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 8 }}>
                  <span style={{ fontFamily: "var(--font-display)", fontSize: 22, fontWeight: 900 }}>{user.displayName}</span>
                  <button onClick={() => setEdit(true)} style={{ background: "var(--bg3)", border: "1px solid var(--b1)", borderRadius: 8, padding: 6, cursor: "pointer", fontSize: 12 }}>✏️</button>
                </div>
                <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 8, flexWrap: "wrap" }}>
                  <RankBadge mmr={user.mmr ?? 1000} size="md" />
                  {user.region && <span style={{ fontSize: 13, color: "var(--muted)" }}>📍 {user.region}</span>}
                  <Tag variant="mu">{(user.role ?? "player").replace(/_/g, " ")}</Tag>
                </div>
                {(user.streak ?? 0) > 1 && <Tag variant="gn">🔥 {user.streak} win streak</Tag>}
                {user.clubId && data.clubs?.[user.clubId] && (
                  <div style={{ marginTop: 8 }}><Tag variant="mu">🏢 {data.clubs[user.clubId].name}</Tag></div>
                )}
              </>
            )}
          </div>

          <div style={{ textAlign: "center" }}>
            <div style={{ fontFamily: "var(--font-display)", fontSize: 52, fontWeight: 900, color: rank.color, textShadow: `0 0 30px ${rank.glow}`, lineHeight: 1 }}>{rank.name}</div>
            <div style={{ fontSize: 11, color: "var(--muted)", marginTop: 4 }}>CURRENT RANK</div>
            <div style={{ fontFamily: "var(--font-display)", fontSize: 13, fontWeight: 800, color: "var(--pu)", marginTop: 6 }}>
              Peak: {user.peakMmr ?? 1000}
            </div>
          </div>
        </div>

        {next && (
          <div style={{ marginTop: 16 }}>
            <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 4 }}>
              <span style={{ fontSize: 11, color: "var(--muted)" }}>{rank.name} → {next.name}</span>
              <span style={{ fontSize: 11, color: rank.color, fontWeight: 700 }}>{user.mmr ?? 1000}/{next.min}</span>
            </div>
            <div style={{ height: 6, background: "var(--bg4)", borderRadius: 3, overflow: "hidden" }}>
              <div style={{ height: "100%", width: `${prog}%`, background: `linear-gradient(90deg, ${rank.color}, ${next.color})` }} />
            </div>
          </div>
        )}
      </div>

      {/* Stats row */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(4,1fr)", gap: 16, marginBottom: 20 }}>
        {[
          { v: user.mmr ?? 1000,   l: "Rating",    c: rank.color },
          { v: `${wr}%`,           l: "Win Rate",  c: "var(--gn)" },
          { v: user.wins ?? 0,     l: "Wins",      c: "var(--gn)" },
          { v: user.losses ?? 0,   l: "Losses",    c: "var(--pk)" },
        ].map(s => (
          <div key={s.l} style={{ background: "var(--bg3)", border: "1px solid var(--b1)", borderRadius: 12, padding: "14px 18px" }}>
            <div style={{ fontFamily: "var(--font-display)", fontSize: 28, fontWeight: 900, color: s.c }}>{s.v}</div>
            <div style={{ fontSize: 10, color: "var(--muted)", textTransform: "uppercase", letterSpacing: 1, marginTop: 3 }}>{s.l}</div>
          </div>
        ))}
      </div>

      {/* Tabs */}
      <div style={{ display: "flex", borderBottom: "1px solid var(--b1)", marginBottom: 18 }}>
        {(["stats", "matches", "rating", "journey"] as const).map(t => (
          <button key={t} onClick={() => setTab(t)} style={{
            background: "none", border: "none", borderBottom: `2px solid ${tab === t ? "var(--cy)" : "transparent"}`,
            padding: "9px 16px", cursor: "pointer", fontSize: 13.5, fontWeight: 500,
            color: tab === t ? "var(--cy)" : "var(--tx2)", fontFamily: "var(--font-body)",
          }}>
            {t === "journey" ? "Rank Journey" : t.charAt(0).toUpperCase() + t.slice(1)}
          </button>
        ))}
      </div>

      {tab === "stats" && (
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 20 }}>
          <Card title="Performance">
            {[["Total Wins", user.wins ?? 0, "var(--gn)"], ["Total Losses", user.losses ?? 0, "var(--pk)"],
              ["Win Rate", `${wr}%`, "var(--cy)"], ["Current Streak", user.streak ?? 0, "var(--gn)"],
              ["Best Streak", user.bestStreak ?? 0, "var(--pu)"],
              ["Tournaments", Object.values(data.tournaments).filter(t => t.participants?.[user.uid]).length, "var(--cy)"],
            ].map(([k, v, c]) => (
              <div key={String(k)} style={{ display: "flex", justifyContent: "space-between", padding: "9px 0", borderBottom: "1px solid var(--b1)", fontSize: 13 }}>
                <span style={{ color: "var(--muted)" }}>{k}</span>
                <span style={{ fontFamily: "var(--font-display)", fontWeight: 900, fontSize: 16, color: String(c) }}>{v}</span>
              </div>
            ))}
          </Card>
          <Card title="Account">
            {[["Role", (user.role ?? "player").replace(/_/g, " ")], ["Member Since", fmtDate(user.createdAt)],
              ["Email", user.email ?? "—"], ["Club", user.clubId ? (data.clubs?.[user.clubId]?.name ?? "Unknown") : "None"],
              ["Peak MMR", user.peakMmr ?? 1000], ["Current MMR", user.mmr ?? 1000],
            ].map(([k, v]) => (
              <div key={String(k)} style={{ display: "flex", justifyContent: "space-between", padding: "9px 0", borderBottom: "1px solid var(--b1)", fontSize: 13 }}>
                <span style={{ color: "var(--muted)" }}>{k}</span>
                <span style={{ fontWeight: 700 }}>{v}</span>
              </div>
            ))}
          </Card>
        </div>
      )}

      {tab === "matches" && (
        <div style={{ background: "var(--bg2)", border: "1px solid var(--b1)", borderRadius: 12, overflow: "hidden" }}>
          {myMatches.length === 0 ? (
            <div style={{ padding: "52px 20px", textAlign: "center", color: "var(--muted)" }}>No matches yet</div>
          ) : (
            <div style={{ overflowX: "auto" }}>
              <table style={{ width: "100%", borderCollapse: "collapse" }}>
                <thead>
                  <tr>{["Opponent", "Score", "Result", "MMR Δ", "Date"].map(h => (
                    <th key={h} style={{ fontSize: 10, fontWeight: 700, color: "var(--muted)", textTransform: "uppercase", letterSpacing: 1, padding: "9px 13px", textAlign: "left", borderBottom: "1px solid var(--b1)" }}>{h}</th>
                  ))}</tr>
                </thead>
                <tbody>
                  {myMatches.map(m => {
                    const isP1 = m.player1Id === user.uid, won = m.winner === user.uid;
                    const opp  = data.users?.[isP1 ? m.player2Id : m.player1Id] as User | undefined;
                    const ms   = isP1 ? m.s1 : m.s2, os = isP1 ? m.s2 : m.s1;
                    const Δ    = m.mmrChange ?? 0;
                    return (
                      <tr key={m.id} style={{ borderBottom: "1px solid var(--b1)" }}>
                        <td style={{ padding: "11px 13px" }}>
                          <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                            <Avatar name={opp?.displayName ?? "?"} size={26} />
                            <span style={{ fontWeight: 700 }}>{opp?.displayName ?? "Unknown"}</span>
                          </div>
                        </td>
                        <td style={{ padding: "11px 13px", fontFamily: "var(--font-display)", fontWeight: 800 }}>{ms}—{os}</td>
                        <td style={{ padding: "11px 13px" }}>
                          <span style={{ background: won ? "var(--gn-dim)" : "var(--pk-dim)", color: won ? "var(--gn)" : "var(--pk)", padding: "2px 7px", borderRadius: 4, fontSize: 10.5, fontWeight: 600 }}>
                            {won ? "WIN" : "LOSS"}
                          </span>
                        </td>
                        <td style={{ padding: "11px 13px", fontFamily: "var(--font-display)", fontWeight: 700, color: Δ >= 0 ? "var(--gn)" : "var(--pk)" }}>
                          {Δ >= 0 ? "+" : ""}{Δ}
                        </td>
                        <td style={{ padding: "11px 13px", fontSize: 12, color: "var(--muted)" }}>{timeAgo(m.completedAt)}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {tab === "rating" && (
        <div style={{ background: "var(--bg2)", border: "1px solid var(--b1)", borderRadius: 12, padding: 18 }}>
          <div style={{ fontFamily: "var(--font-display)", fontWeight: 800, fontSize: 15, marginBottom: 14 }}>Rating History</div>
          <RatingGraph history={user.ratingHistory ?? [1000]} height={120} />
          <div style={{ display: "flex", justifyContent: "space-between", marginTop: 14 }}>
            <div>
              <div style={{ fontSize: 11, color: "var(--muted)" }}>Starting</div>
              <div style={{ fontFamily: "var(--font-display)", fontSize: 18, fontWeight: 900 }}>{user.ratingHistory?.[0] ?? 1000}</div>
            </div>
            <div style={{ textAlign: "center" }}>
              <div style={{ fontSize: 11, color: "var(--muted)" }}>Peak</div>
              <div style={{ fontFamily: "var(--font-display)", fontSize: 18, fontWeight: 900, color: "var(--pu)" }}>{user.peakMmr ?? 1000}</div>
            </div>
            <div style={{ textAlign: "right" }}>
              <div style={{ fontSize: 11, color: "var(--muted)" }}>Current</div>
              <div style={{ fontFamily: "var(--font-display)", fontSize: 18, fontWeight: 900, color: rank.color }}>{user.mmr ?? 1000}</div>
            </div>
          </div>
        </div>
      )}

      {tab === "journey" && (
        <div style={{ background: "var(--bg2)", border: "1px solid var(--b1)", borderRadius: 12, padding: 18 }}>
          <div style={{ fontFamily: "var(--font-display)", fontWeight: 800, fontSize: 15, marginBottom: 16 }}>Rank Journey</div>
          {RANKS.map(r => {
            const reached  = (user.peakMmr ?? user.mmr ?? 1000) >= r.min;
            const current  = rank.name === r.name;
            return (
              <div key={r.name} style={{ display: "flex", alignItems: "center", gap: 12, padding: "7px 0", borderBottom: "1px solid var(--b1)" }}>
                <div style={{ width: 8, height: 8, borderRadius: "50%", background: reached ? r.color : "var(--b2)", flexShrink: 0, boxShadow: current ? `0 0 8px ${r.color}` : "none" }} />
                <RankBadge mmr={r.min} size="sm" />
                <span style={{ flex: 1, fontSize: 13, color: reached ? r.color : "var(--muted)", fontWeight: current ? 800 : 400 }}>
                  {r.name} {current ? "← Current" : ""}
                </span>
                <span style={{ fontSize: 11, color: "var(--muted)" }}>{r.min}–{r.max === 9999 ? "∞" : r.max}</span>
                {reached && !current && <span style={{ background: "var(--gn-dim)", color: "var(--gn)", fontSize: 9, fontWeight: 800, padding: "1px 6px", borderRadius: 20 }}>✓</span>}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

function Card({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div style={{ background: "var(--bg2)", border: "1px solid var(--b1)", borderRadius: 12, padding: 18 }}>
      <div style={{ fontFamily: "var(--font-display)", fontWeight: 800, fontSize: 15, marginBottom: 14 }}>{title}</div>
      {children}
    </div>
  );
}
