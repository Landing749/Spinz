"use client";

import { useState }      from "react";
import { getRankFromMMR, winRate } from "@/lib/ranking";
import { Tag }           from "@/components/ui";
import Avatar            from "@/components/ui/Avatar";
import RankBadge         from "@/components/ui/RankBadge";
import { PH_REGIONS, PH_PROVINCES, getRegionOfProvince } from "@/constants";
import type { PhRegion } from "@/constants";
import type { AppData, User } from "@/types";

interface Props { user: User; data: AppData; }

type RegionTab = "Global" | PhRegion;

const REGION_FLAGS: Record<string, string> = {
  Luzon: "🇵🇭",
  Visayas: "🌊",
  Mindanao: "🌿",
};

const REGION_COLORS: Record<string, string> = {
  Luzon:    "rgba(56,189,248,0.15)",
  Visayas:  "rgba(52,211,153,0.15)",
  Mindanao: "rgba(251,146,60,0.15)",
};

const REGION_ACCENT: Record<string, string> = {
  Luzon:    "#38bdf8",
  Visayas:  "#34d399",
  Mindanao: "#fb923c",
};

export default function LeaderboardPage({ user, data }: Props) {
  const [regionTab, setRegionTab]     = useState<RegionTab>("Global");
  const [provinceFilter, setProvince] = useState<string>("All");
  const [search, setSrch]             = useState("");

  const allSorted = Object.values(data.rankings).sort((a, b) => b.mmr - a.mmr);

  // Province options for current region
  const provinceOptions = regionTab !== "Global" ? PH_PROVINCES[regionTab as PhRegion] : [];

  // Get player's region from their user record
  function playerRegion(uid: string): string | null {
    const u = data.users?.[uid];
    if (!u) return null;
    return u.region ?? null;
  }

  // Filter by region tab
  const regionFiltered = allSorted.filter(p => {
    if (regionTab === "Global") return true;
    const u = data.users?.[p.uid];
    const clubId = u?.clubId;
    const club = clubId ? data.clubs?.[clubId] : null;
    const clubRegion = club?.region ?? getRegionOfProvince(club?.province ?? "");
    const pr = playerRegion(p.uid);
    // match if player region OR club region matches
    return clubRegion === regionTab || pr === regionTab;
  });

  // Filter by province
  const provinceFiltered = regionFiltered.filter(p => {
    if (provinceFilter === "All") return true;
    const u = data.users?.[p.uid];
    const club = u?.clubId ? data.clubs?.[u.clubId] : null;
    return club?.province === provinceFilter;
  });

  // Filter by search
  const filtered = provinceFiltered.filter(p =>
    !search || (p.displayName ?? "").toLowerCase().includes(search.toLowerCase())
  );

  const globalPos = allSorted.findIndex(p => p.uid === user.uid) + 1;
  const regionPos = regionFiltered.findIndex(p => p.uid === user.uid) + 1;
  const myPos     = regionTab === "Global" ? globalPos : regionPos;
  const prev      = myPos > 1 ? (regionTab === "Global" ? allSorted : regionFiltered)[myPos - 2] : null;

  const accent = regionTab !== "Global" ? REGION_ACCENT[regionTab] : "var(--cy)";

  return (
    <div style={{ padding: 22 }}>
      <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", marginBottom: 20 }}>
        <div>
          <h1 style={{ fontFamily: "var(--font-display)", fontSize: 22, fontWeight: 900, marginBottom: 4 }}>Leaderboards</h1>
          <p style={{ fontSize: 12, color: "var(--muted)" }}>
            {regionTab === "Global"
              ? `Live global rankings · ${allSorted.length} players`
              : `${REGION_FLAGS[regionTab]} ${regionTab} rankings · ${regionFiltered.length} players`}
          </p>
        </div>
        <input
          style={{ background: "var(--bg3)", border: "1px solid var(--b1)", borderRadius: 8, padding: "8px 13px", color: "var(--tx)", fontSize: 13.5, fontFamily: "var(--font-body)", outline: "none", width: 200 }}
          placeholder="🔍 Search players…" value={search} onChange={e => setSrch(e.target.value)}
        />
      </div>

      {/* Region Tabs */}
      <div style={{ display: "flex", gap: 8, marginBottom: 14, flexWrap: "wrap" }}>
        {(["Global", ...PH_REGIONS] as const).map(t => {
          const isActive = regionTab === t;
          const tabAccent = t === "Global" ? "var(--cy)" : REGION_ACCENT[t];
          return (
            <button key={t} onClick={() => { setRegionTab(t); setProvince("All"); }}
              style={{
                background: isActive ? (t === "Global" ? "var(--cy-dim)" : REGION_COLORS[t]) : "var(--bg3)",
                border: `1px solid ${isActive ? tabAccent : "var(--b1)"}`,
                color: isActive ? tabAccent : "var(--tx2)",
                borderRadius: 20, padding: "6px 16px", fontSize: 13.5, fontWeight: 700,
                cursor: "pointer", fontFamily: "var(--font-body)", transition: "all .15s",
                letterSpacing: 0.2,
              }}>
              {t === "Global" ? "🌏 Global" : `${REGION_FLAGS[t]} ${t}`}
            </button>
          );
        })}
      </div>

      {/* Province filter row (under region tab) */}
      {regionTab !== "Global" && (
        <div style={{ display: "flex", gap: 6, flexWrap: "wrap", marginBottom: 14 }}>
          <button onClick={() => setProvince("All")}
            style={{ background: provinceFilter === "All" ? "rgba(139,92,246,0.2)" : "var(--bg3)", border: `1px solid ${provinceFilter === "All" ? "#8b5cf6" : "var(--b1)"}`, color: provinceFilter === "All" ? "#c084fc" : "var(--tx2)", borderRadius: 16, padding: "4px 12px", fontSize: 12, fontWeight: 600, cursor: "pointer", fontFamily: "var(--font-body)" }}>
            All Provinces
          </button>
          {provinceOptions.map(prov => (
            <button key={prov} onClick={() => setProvince(prov)}
              style={{ background: provinceFilter === prov ? "rgba(139,92,246,0.2)" : "var(--bg4)", border: `1px solid ${provinceFilter === prov ? "#8b5cf6" : "var(--b1)"}`, color: provinceFilter === prov ? "#c084fc" : "var(--tx2)", borderRadius: 16, padding: "4px 10px", fontSize: 11.5, cursor: "pointer", fontFamily: "var(--font-body)", transition: "all .15s" }}>
              {prov}
            </button>
          ))}
        </div>
      )}

      {/* Regional rank card */}
      {regionTab !== "Global" && regionPos > 0 && !search && (
        <div style={{ background: REGION_COLORS[regionTab], border: `1px solid ${REGION_ACCENT[regionTab]}44`, borderRadius: 12, padding: "10px 14px", marginBottom: 12, display: "flex", alignItems: "center", gap: 10 }}>
          <span style={{ fontSize: 11, color: accent, fontWeight: 700, textTransform: "uppercase", letterSpacing: 1 }}>
            {REGION_FLAGS[regionTab]} {regionTab} rank
          </span>
          <span style={{ fontFamily: "var(--font-display)", fontSize: 22, fontWeight: 900, color: accent }}>#{regionPos}</span>
          <span style={{ fontSize: 11, color: "var(--muted)" }}>vs</span>
          <span style={{ fontFamily: "var(--font-display)", fontSize: 16, fontWeight: 700, color: "var(--muted)" }}>#{globalPos} global</span>
        </div>
      )}

      {/* Your position */}
      {myPos > 0 && !search && (
        <div style={{ background: "var(--bg2)", border: `1px solid ${accent}40`, borderRadius: 12, padding: "12px 16px", marginBottom: 16, display: "flex", alignItems: "center", gap: 16 }}>
          <div style={{ fontFamily: "var(--font-display)", fontSize: 34, fontWeight: 900, color: accent, minWidth: 56, textAlign: "center" }}>
            #{myPos}
          </div>
          <Avatar src={user.avatar} name={user.displayName ?? "?"} size={44} />
          <div style={{ flex: 1 }}>
            <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 4 }}>
              <span style={{ fontWeight: 700, fontSize: 14 }}>{user.displayName}</span>
              <Tag variant="cy">YOU</Tag>
            </div>
            <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
              <RankBadge mmr={user.mmr ?? 1000} size="sm" />
              <span style={{ fontSize: 12, color: "var(--muted)" }}>{user.mmr ?? 1000} MMR</span>
            </div>
          </div>
          {prev && (
            <div style={{ textAlign: "right" }}>
              <div style={{ color: accent, fontWeight: 700, fontSize: 13 }}>{prev.mmr - (user.mmr ?? 1000)} pts</div>
              <div style={{ fontSize: 11, color: "var(--muted)" }}>to #{myPos - 1}</div>
            </div>
          )}
        </div>
      )}

      {/* List */}
      <div style={{ background: "var(--bg2)", border: "1px solid var(--b1)", borderRadius: 12, overflow: "hidden" }}>
        {/* Table header */}
        <div style={{ display: "flex", alignItems: "center", gap: 11, padding: "8px 14px", borderBottom: "1px solid var(--b1)", background: "var(--bg3)" }}>
          <div style={{ width: 30 }} />
          <div style={{ width: 36 }} />
          <div style={{ flex: 1, fontSize: 10, fontWeight: 700, color: "var(--muted)", textTransform: "uppercase", letterSpacing: 1 }}>Player</div>
          <div style={{ fontSize: 10, fontWeight: 700, color: "var(--muted)", textTransform: "uppercase", letterSpacing: 1, minWidth: 60 }}>Rank</div>
          <div style={{ fontSize: 10, fontWeight: 700, color: "var(--muted)", textTransform: "uppercase", letterSpacing: 1, minWidth: 56, textAlign: "right" }}>MMR</div>
        </div>

        {filtered.length === 0 ? (
          <div style={{ padding: "52px 20px", textAlign: "center", color: "var(--muted)" }}>No players found</div>
        ) : filtered.map((p, _i) => {
          const rank    = getRankFromMMR(p.mmr ?? 1000);
          const isMe    = p.uid === user.uid;
          const wr      = winRate(p.wins ?? 0, p.losses ?? 0);
          const listPos = (regionTab === "Global" ? allSorted : regionFiltered).findIndex(x => x.uid === p.uid) + 1;

          // Club location
          const u      = data.users?.[p.uid];
          const club   = u?.clubId ? data.clubs?.[u.clubId] : null;
          const clubRegion = club?.region ?? getRegionOfProvince(club?.province ?? "");
          const location = club?.province ?? club?.city;

          return (
            <div key={p.uid} style={{
              display: "flex", alignItems: "center", gap: 11,
              padding: "11px 14px", borderBottom: "1px solid var(--b1)",
              background: isMe ? `${accent}08` : "transparent",
              cursor: "pointer",
            }}
              onMouseEnter={e => { if (!isMe) (e.currentTarget as HTMLDivElement).style.background = "var(--bg3)"; }}
              onMouseLeave={e => { if (!isMe) (e.currentTarget as HTMLDivElement).style.background = isMe ? `${accent}08` : "transparent"; }}
            >
              {/* Rank number */}
              <div style={{ fontFamily: "var(--font-display)", fontSize: 17, fontWeight: 900, width: 30, textAlign: "center",
                color: listPos === 1 ? "#FFD700" : listPos === 2 ? "#C0C0C0" : listPos === 3 ? "#CD7F32" : "var(--muted)" }}>
                {listPos <= 3 ? ["🥇", "🥈", "🥉"][listPos - 1] : `#${listPos}`}
              </div>

              <Avatar src={p.avatar} name={p.displayName ?? "?"} size={36} style={{ border: `2px solid ${rank.color}44` }} />

              <div style={{ flex: 1 }}>
                <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                  <span style={{ fontWeight: 700, fontSize: 14 }}>{p.displayName}</span>
                  {isMe && <Tag variant="cy" style={{ fontSize: "9px" }}>YOU</Tag>}
                </div>
                <div style={{ fontSize: 11, color: "var(--muted)", marginTop: 2, display: "flex", alignItems: "center", gap: 4 }}>
                  <span>{p.wins ?? 0}W {p.losses ?? 0}L · {wr}% WR</span>
                  {location && (
                    <>
                      <span style={{ opacity: 0.4 }}>·</span>
                      <span>{clubRegion ? REGION_FLAGS[clubRegion] : "📍"} {location}</span>
                    </>
                  )}
                </div>
              </div>

              <RankBadge mmr={p.mmr ?? 1000} size="sm" />

              <div style={{ textAlign: "right", minWidth: 56 }}>
                <div style={{ fontFamily: "var(--font-display)", fontSize: 17, fontWeight: 900, color: rank.color }}>
                  {p.mmr ?? 1000}
                </div>
                <div style={{ fontSize: 9, color: "var(--muted)" }}>MMR</div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
