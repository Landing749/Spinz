"use client";

import { useRef, useState } from "react";
import { dbSet, dbUpdate, dbRemove } from "@/lib/firebase";
import { uploadImage } from "@/lib/cloudinary";
import { CLUB_EMOJIS, PH_REGIONS, PH_PROVINCES, getRegionOfProvince } from "@/constants";
import type { PhRegion } from "@/constants";
import { uid6 } from "@/lib/utils";
import { Tag, Spinner, Modal } from "@/components/ui";
import Avatar from "@/components/ui/Avatar";
import RankBadge from "@/components/ui/RankBadge";
import { Fg, inp, btnPrimary, btnGhost, btnSecondary, Empty } from "@/components/tournaments/TournamentsPage";
import type { AppData, Club, ClubOwner, Tournament, User } from "@/types";
import type { ToastType } from "@/hooks/useToast";
import { DIVISIONS, TOURNAMENT_FORMATS } from "@/constants";

// ── Shared style helpers ───────────────────────────────────────────────────────
const chipBase: React.CSSProperties = {
  borderRadius: 20, padding: "4px 12px", fontSize: 11, fontWeight: 700,
  display: "inline-flex", alignItems: "center", gap: 5, whiteSpace: "nowrap",
};

const socialBtn: React.CSSProperties = {
  display: "inline-flex", alignItems: "center", gap: 6,
  padding: "6px 12px", borderRadius: 8, fontSize: 12, fontWeight: 600,
  cursor: "pointer", border: "1px solid var(--b2)", background: "var(--bg3)",
  color: "var(--tx2)", textDecoration: "none", transition: "all .15s",
  fontFamily: "var(--font-body)",
};

const REGION_FLAGS: Record<string, string> = {
  Luzon: "🇵🇭", Visayas: "🌊", Mindanao: "🌿",
};
const REGION_COLOR: Record<string, string> = {
  Luzon: "#38bdf8", Visayas: "#34d399", Mindanao: "#fb923c",
};
const REGION_BG: Record<string, string> = {
  Luzon: "rgba(56,189,248,0.12)", Visayas: "rgba(52,211,153,0.12)", Mindanao: "rgba(251,146,60,0.12)",
};

interface Props {
  user: User;
  setUser: (u: User) => void;
  data: AppData;
  toast: (m: string, t?: ToastType) => void;
}

function getUserClubIds(user: User): Set<string> {
  const ids = new Set<string>();
  if (user.clubId) ids.add(user.clubId);
  if (user.clubIds) Object.keys(user.clubIds).forEach(id => ids.add(id));
  return ids;
}

// ── Main Page ─────────────────────────────────────────────────────────────────
export default function ClubsPage({ user, setUser, data, toast }: Props) {
  const [creating, setCreating] = useState(false);
  const [selected, setSelected] = useState<Club | null>(null);
  const [filterRegion, setFR] = useState<PhRegion | "All">("All");
  const [filterProvince, setFP] = useState<string>("All");
  const [search, setSearch] = useState("");
  const [view, setView] = useState<"grid" | "list">("grid");

  const clubs = Object.values(data.clubs);
  const myClubIds = getUserClubIds(user);
  const myClubs = clubs.filter(c => myClubIds.has(c.id));
  const canCreate = ["super_admin", "club_admin"].includes(user.role);
  const provinceOptions = filterRegion === "All" ? [] : PH_PROVINCES[filterRegion];

  const filtered = clubs.filter(club => {
    if (search && !(club.name ?? "").toLowerCase().includes(search.toLowerCase()) &&
      !(club.city ?? "").toLowerCase().includes(search.toLowerCase())) return false;
    if (filterRegion !== "All") {
      const clubRegion = club.region ?? getRegionOfProvince(club.province ?? "");
      if (clubRegion !== filterRegion) return false;
    }
    if (filterProvince !== "All" && club.province !== filterProvince) return false;
    return true;
  });

  async function joinClub(clubId: string) {
    const club = data.clubs[clubId];
    if (!club) return;
    await dbUpdate("", {
      [`users/${user.uid}/clubIds/${clubId}`]: true,
      ...(user.clubId ? {} : { [`users/${user.uid}/clubId`]: clubId }),
      [`clubs/${clubId}/members/${user.uid}`]: {
        uid: user.uid, displayName: user.displayName ?? "Player",
        mmr: user.mmr ?? 1000, role: "member", joinedAt: Date.now(),
      },
    } as Record<string, unknown>);
    const newClubIds = { ...(user.clubIds ?? {}), [clubId]: true as boolean };
    setUser({ ...user, clubIds: newClubIds, clubId: user.clubId ?? clubId });
    toast(`Joined ${club.name}!`, "ok");
  }

  async function leaveClub(clubId: string) {
    const club = data.clubs[clubId];
    if (!club) return;
    const remaining = Object.keys(user.clubIds ?? {}).filter(id => id !== clubId && id !== user.clubId);
    if (user.clubId === clubId) remaining.push(...(user.clubIds ? Object.keys(user.clubIds).filter(id => id !== clubId) : []));
    const newPrimary = remaining[0] ?? null;
    await dbUpdate("", {
      [`clubs/${clubId}/members/${user.uid}`]: null,
      [`users/${user.uid}/clubIds/${clubId}`]: null,
      [`users/${user.uid}/clubId`]: newPrimary,
    } as Record<string, unknown>);
    const newClubIds = { ...(user.clubIds ?? {}) };
    delete newClubIds[clubId];
    setUser({ ...user, clubIds: newClubIds, clubId: newPrimary });
    toast(`Left ${club.name}`, "ok");
  }

  return (
    <div style={{ padding: "20px 20px 80px" }}>

      {/* ── Page Header ─────────────────────────────────────────── */}
      <div style={{ marginBottom: 24 }}>
        <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", gap: 12 }}>
          <div>
            <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 4 }}>
              <span style={{ fontSize: 28 }}>🏓</span>
              <h1 style={{ fontFamily: "var(--font-display)", fontSize: 26, fontWeight: 900, margin: 0, letterSpacing: "-0.5px" }}>
                Clubs
              </h1>
            </div>
            <p style={{ fontSize: 13, color: "var(--muted)", margin: 0 }}>
              {clubs.length} active club{clubs.length !== 1 ? "s" : ""} across the Philippines
            </p>
          </div>
          {canCreate && (
            <button onClick={() => setCreating(true)} style={{ ...btnPrimary, display: "flex", alignItems: "center", gap: 6, whiteSpace: "nowrap" }}>
              <span style={{ fontSize: 16 }}>+</span> Create Club
            </button>
          )}
        </div>
      </div>

      {/* ── My Clubs strip ──────────────────────────────────────── */}
      {myClubs.length > 0 && (
        <div style={{ marginBottom: 28 }}>
          <div style={{ fontSize: 11, fontWeight: 800, color: "var(--muted)", textTransform: "uppercase", letterSpacing: 1.5, marginBottom: 10 }}>
            My Clubs
          </div>
          <div style={{ display: "flex", gap: 10, overflowX: "auto", paddingBottom: 6 }}>
            {myClubs.map(myClub => (
              <div
                key={myClub.id}
                onClick={() => setSelected(myClub)}
                style={{
                  background: "var(--bg2)", border: "1px solid rgba(0,229,255,.3)",
                  borderRadius: 14, padding: "12px 16px", cursor: "pointer",
                  display: "flex", alignItems: "center", gap: 12,
                  minWidth: 200, flexShrink: 0,
                  transition: "border-color .15s, transform .15s",
                  boxShadow: "0 0 20px rgba(0,229,255,.04)",
                }}
                onMouseEnter={e => { (e.currentTarget as HTMLDivElement).style.transform = "translateY(-2px)"; (e.currentTarget as HTMLDivElement).style.borderColor = "rgba(0,229,255,.55)"; }}
                onMouseLeave={e => { (e.currentTarget as HTMLDivElement).style.transform = ""; (e.currentTarget as HTMLDivElement).style.borderColor = "rgba(0,229,255,.3)"; }}
              >
                <ClubLogo club={myClub} size={40} />
                <div style={{ flex: 1, overflow: "hidden" }}>
                  <div style={{ fontFamily: "var(--font-display)", fontWeight: 800, fontSize: 14, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                    {myClub.name}
                  </div>
                  <div style={{ fontSize: 11, color: "var(--muted)", marginTop: 2 }}>
                    {Object.keys(myClub.members ?? {}).length} members
                  </div>
                </div>
                {myClub.adminId === user.uid && (
                  <span style={{ fontSize: 9, fontWeight: 800, color: "var(--pk)", background: "var(--pk-dim)", borderRadius: 4, padding: "2px 6px", textTransform: "uppercase", letterSpacing: 1 }}>
                    Admin
                  </span>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ── Search + Filters ──────────────────────────────────────── */}
      <div style={{ marginBottom: 20 }}>
        {/* Search bar */}
        <div style={{ position: "relative", marginBottom: 12 }}>
          <span style={{ position: "absolute", left: 14, top: "50%", transform: "translateY(-50%)", fontSize: 14, pointerEvents: "none" }}>🔍</span>
          <input
            style={{
              ...inp, paddingLeft: 40, width: "100%", boxSizing: "border-box",
              background: "var(--bg2)", border: "1px solid var(--b2)",
              borderRadius: 12, fontSize: 14, height: 44,
            }}
            placeholder="Search clubs or cities…"
            value={search}
            onChange={e => setSearch(e.target.value)}
          />
          {search && (
            <button onClick={() => setSearch("")}
              style={{ position: "absolute", right: 12, top: "50%", transform: "translateY(-50%)", background: "none", border: "none", color: "var(--muted)", cursor: "pointer", fontSize: 16 }}>
              ✕
            </button>
          )}
        </div>

        {/* Region filter pills */}
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginBottom: 10 }}>
          {(["All", ...PH_REGIONS] as const).map(r => {
            const active = filterRegion === r;
            const ac = r !== "All" ? REGION_COLOR[r] : "var(--cy)";
            const bg = r !== "All" ? REGION_BG[r] : "var(--cy-dim)";
            return (
              <button key={r} onClick={() => { setFR(r); setFP("All"); }}
                style={{
                  background: active ? bg : "var(--bg3)",
                  border: `1px solid ${active ? ac : "var(--b1)"}`,
                  color: active ? ac : "var(--tx2)",
                  borderRadius: 20, padding: "6px 15px", fontSize: 13, fontWeight: 700,
                  cursor: "pointer", fontFamily: "var(--font-body)", transition: "all .15s",
                }}>
                {r === "All" ? "🌏 All" : `${REGION_FLAGS[r]} ${r}`}
              </button>
            );
          })}
        </div>

        {/* Province filter */}
        {filterRegion !== "All" && (
          <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
            <button onClick={() => setFP("All")}
              style={{ ...chipBase, background: filterProvince === "All" ? "rgba(139,92,246,0.2)" : "var(--bg3)", border: `1px solid ${filterProvince === "All" ? "#8b5cf6" : "var(--b1)"}`, color: filterProvince === "All" ? "#c084fc" : "var(--tx2)", cursor: "pointer", fontFamily: "var(--font-body)" }}>
              All Provinces
            </button>
            {provinceOptions.map(prov => (
              <button key={prov} onClick={() => setFP(prov)}
                style={{ ...chipBase, background: filterProvince === prov ? "rgba(139,92,246,0.2)" : "var(--bg4)", border: `1px solid ${filterProvince === prov ? "#8b5cf6" : "var(--b1)"}`, color: filterProvince === prov ? "#c084fc" : "var(--tx2)", cursor: "pointer", fontFamily: "var(--font-body)", transition: "all .15s" }}>
                {prov}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* ── Region browse (when no filter) ─────────────────────── */}
      {filterRegion === "All" && !search && clubs.length > 0 && (
        <div style={{ marginBottom: 24 }}>
          {PH_REGIONS.map(region => {
            const regionClubs = clubs.filter(c => {
              const cr = c.region ?? getRegionOfProvince(c.province ?? "");
              return cr === region;
            });
            if (regionClubs.length === 0) return null;
            const byProvince: Record<string, number> = {};
            regionClubs.forEach(c => {
              const prov = c.province ?? c.city ?? "Unknown";
              byProvince[prov] = (byProvince[prov] ?? 0) + 1;
            });
            const ac = REGION_COLOR[region];
            const bg = REGION_BG[region];
            return (
              <div key={region} style={{ marginBottom: 14 }}>
                <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 8 }}>
                  <span style={{ fontFamily: "var(--font-display)", fontSize: 13, fontWeight: 800, color: ac }}>
                    {REGION_FLAGS[region]} {region}
                  </span>
                  <span style={{ fontSize: 11, color: "var(--muted)" }}>{regionClubs.length} club{regionClubs.length !== 1 ? "s" : ""}</span>
                </div>
                <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
                  {Object.entries(byProvince).sort((a, b) => b[1] - a[1]).map(([prov, count]) => (
                    <button key={prov} onClick={() => { setFR(region); setFP(prov); }}
                      style={{ background: bg, border: `1px solid ${ac}33`, borderRadius: 20, padding: "5px 12px", fontSize: 12, color: ac, fontWeight: 600, cursor: "pointer", fontFamily: "var(--font-body)", display: "flex", alignItems: "center", gap: 5, transition: "all .15s" }}>
                      📍 {prov}
                      <span style={{ background: ac, color: "#000", borderRadius: 10, padding: "1px 6px", fontSize: 10, fontWeight: 800 }}>{count}</span>
                    </button>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* ── Result count ─────────────────────────────────────────── */}
      {(filterRegion !== "All" || search) && (
        <div style={{ fontSize: 12, color: "var(--muted)", marginBottom: 14 }}>
          {filtered.length} club{filtered.length !== 1 ? "s" : ""} found
          {filterRegion !== "All" ? ` in ${filterRegion}` : ""}
          {filterProvince !== "All" ? ` · ${filterProvince}` : ""}
        </div>
      )}

      {/* ── Club grid ─────────────────────────────────────────────── */}
      {filtered.length === 0 ? (
        <Empty icon="🏓" title="No Clubs Found"
          sub={filterRegion !== "All" ? `No clubs in ${filterProvince !== "All" ? filterProvince : filterRegion} yet` : "Create or join a club to train and compete together"} />
      ) : (
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(280px,1fr))", gap: 16 }}>
          {filtered.map(club => {
            const mc = Object.keys(club.members ?? {}).length;
            const isJoined = myClubIds.has(club.id);
            const topMMR = Math.max(...Object.values(club.members ?? {}).map(m => m.mmr ?? 1000));
            const clubTournaments = Object.values(data.tournaments ?? {}).filter(t => t.clubId === club.id);
            const clubRegion = club.region ?? getRegionOfProvince(club.province ?? "");
            const ac = clubRegion ? REGION_COLOR[clubRegion] : "var(--cy)";
            const owners = Object.values(club.owners ?? {});

            return (
              <div
                key={club.id}
                onClick={() => setSelected(club)}
                style={{
                  background: "var(--bg2)",
                  border: `1px solid ${isJoined ? "rgba(0,229,255,.3)" : "var(--b1)"}`,
                  borderRadius: 16, overflow: "hidden", cursor: "pointer",
                  transition: "transform .2s, box-shadow .2s, border-color .15s",
                  position: "relative",
                }}
                onMouseEnter={e => {
                  (e.currentTarget as HTMLDivElement).style.transform = "translateY(-3px)";
                  (e.currentTarget as HTMLDivElement).style.boxShadow = `0 8px 32px rgba(0,0,0,.4)`;
                }}
                onMouseLeave={e => {
                  (e.currentTarget as HTMLDivElement).style.transform = "";
                  (e.currentTarget as HTMLDivElement).style.boxShadow = "";
                }}
              >
                {/* Cover / color bar */}
                {club.coverImage ? (
                  <div style={{ height: 72, overflow: "hidden", position: "relative" }}>
                    <img src={club.coverImage} alt="" style={{ width: "100%", height: "100%", objectFit: "cover" }} />
                    <div style={{ position: "absolute", inset: 0, background: "linear-gradient(to bottom, transparent 30%, var(--bg2))" }} />
                  </div>
                ) : (
                  <div style={{
                    height: 6,
                    background: `linear-gradient(90deg, ${ac}, ${ac}44)`,
                  }} />
                )}

                <div style={{ padding: "16px 18px 18px" }}>
                  {/* Logo + name row */}
                  <div style={{ display: "flex", alignItems: "flex-start", gap: 14, marginBottom: 12 }}>
                    <ClubLogo club={club} size={52} />
                    <div style={{ flex: 1, overflow: "hidden", paddingTop: 2 }}>
                      <div style={{ fontFamily: "var(--font-display)", fontWeight: 900, fontSize: 16, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", marginBottom: 3 }}>
                        {club.name}
                      </div>
                      {club.tagline && (
                        <div style={{ fontSize: 11, color: "var(--tx2)", fontStyle: "italic", marginBottom: 4, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                          "{club.tagline}"
                        </div>
                      )}
                      <div style={{ display: "flex", gap: 5, flexWrap: "wrap" }}>
                        {clubRegion && (
                          <span style={{ ...chipBase, background: REGION_BG[clubRegion] ?? "var(--bg3)", color: ac, border: `1px solid ${ac}33`, fontSize: 10 }}>
                            {REGION_FLAGS[clubRegion]} {clubRegion}
                          </span>
                        )}
                        {(club.province ?? club.city) && (
                          <span style={{ ...chipBase, background: "var(--bg4)", border: "1px solid var(--b1)", color: "var(--tx2)", fontSize: 10 }}>
                            📍 {club.province ?? club.city}
                          </span>
                        )}
                        {club.foundedYear && (
                          <span style={{ ...chipBase, background: "var(--bg4)", border: "1px solid var(--b1)", color: "var(--muted)", fontSize: 10 }}>
                            Est. {club.foundedYear}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Description */}
                  {club.description && (
                    <p style={{ fontSize: 12, color: "var(--tx2)", margin: "0 0 12px", lineHeight: 1.5, display: "-webkit-box", WebkitLineClamp: 2, WebkitBoxOrient: "vertical" as const, overflow: "hidden" }}>
                      {club.description}
                    </p>
                  )}

                  {/* Owners row */}
                  {owners.length > 0 && (
                    <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 12, padding: "8px 10px", background: "var(--bg3)", borderRadius: 10, border: "1px solid var(--b1)" }}>
                      <div style={{ display: "flex" }}>
                        {owners.slice(0, 3).map((o, i) => (
                          o.pfp
                            ? <img key={o.uid} src={o.pfp} alt={o.displayName}
                                style={{ width: 26, height: 26, borderRadius: "50%", objectFit: "cover", border: "2px solid var(--bg3)", marginLeft: i > 0 ? -8 : 0, zIndex: 3 - i }} />
                            : <div key={o.uid} style={{ width: 26, height: 26, borderRadius: "50%", background: `hsl(${o.uid.charCodeAt(0) * 37 % 360},60%,35%)`, border: "2px solid var(--bg3)", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 11, fontWeight: 700, marginLeft: i > 0 ? -8 : 0, zIndex: 3 - i }}>
                                {o.displayName[0]}
                              </div>
                        ))}
                      </div>
                      <div style={{ fontSize: 11, color: "var(--tx2)" }}>
                        <span style={{ fontWeight: 700, color: "var(--tx)" }}>
                          {owners.length === 1 ? owners[0].displayName : `${owners[0].displayName} +${owners.length - 1}`}
                        </span>
                        {" · "}
                        <span style={{ color: "var(--muted)" }}>{owners[0].title ?? "Owner"}</span>
                      </div>
                    </div>
                  )}

                  {/* Members + stats row */}
                  <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
                    <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                      {/* Member avatars stack */}
                      <div style={{ display: "flex" }}>
                        {Object.values(club.members ?? {}).slice(0, 4).map((m, i) => (
                          <Avatar key={m.uid} name={m.displayName ?? "?"} size={22}
                            style={{ marginLeft: i > 0 ? -7 : 0, border: "2px solid var(--bg2)", zIndex: 4 - i }} />
                        ))}
                        {mc > 4 && (
                          <div style={{ width: 22, height: 22, borderRadius: "50%", background: "var(--bg4)", border: "2px solid var(--bg2)", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 8, color: "var(--muted)", marginLeft: -7 }}>
                            +{mc - 4}
                          </div>
                        )}
                      </div>
                      <span style={{ fontSize: 11, color: "var(--muted)" }}>{mc} members</span>
                      {clubTournaments.length > 0 && (
                        <span style={{ fontSize: 10, color: "var(--cy)", background: "var(--cy-dim)", borderRadius: 10, padding: "2px 7px", fontWeight: 700 }}>
                          🏆 {clubTournaments.length}
                        </span>
                      )}
                    </div>
                    {isJoined
                      ? <span style={{ ...chipBase, background: "var(--cy-dim)", color: "var(--cy)", border: "1px solid rgba(0,229,255,.3)", fontSize: 11 }}>✓ Joined</span>
                      : (
                        <button
                          onClick={e => { e.stopPropagation(); joinClub(club.id); }}
                          style={{ ...btnGhost, fontSize: 12, padding: "5px 14px", borderRadius: 20 }}>
                          + Join
                        </button>
                      )
                    }
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {creating && (
        <CreateClubModal onClose={() => setCreating(false)} user={user} setUser={setUser} toast={toast} data={data} />
      )}
      {selected && (
        <ClubModal
          club={selected} user={user} setUser={setUser} data={data}
          onClose={() => setSelected(null)} toast={toast}
          onJoin={joinClub} onLeave={leaveClub}
        />
      )}
    </div>
  );
}

// ── Club Logo ──────────────────────────────────────────────────────────────────
function ClubLogo({ club, size = 48 }: { club: Club; size?: number }) {
  if (club.logo) {
    return (
      <img src={club.logo} alt={club.name}
        style={{ width: size, height: size, borderRadius: size * 0.22, objectFit: "cover", border: "2px solid var(--b1)", flexShrink: 0 }} />
    );
  }
  return (
    <div style={{ width: size, height: size, borderRadius: size * 0.22, background: "var(--bg4)", border: "2px solid var(--b1)", display: "flex", alignItems: "center", justifyContent: "center", fontSize: size * 0.45, flexShrink: 0 }}>
      {club.emoji ?? "🏓"}
    </div>
  );
}

// ── Create Club Modal ──────────────────────────────────────────────────────────
function CreateClubModal({ onClose, user, setUser, toast, data }: {
  onClose: () => void; user: User; setUser: (u: User) => void;
  toast: (m: string, t?: ToastType) => void; data: AppData;
}) {
  const [f, setF] = useState({
    name: "", tagline: "", city: "", description: "", emoji: "🏓",
    region: "" as PhRegion | "", province: "",
    foundedYear: "", venueAddress: "", trainingSchedule: "",
    website: "", instagram: "", facebook: "", contactNumber: "",
  });
  const [logo, setLogo] = useState<string | null>(null);
  const [coverImage, setCoverImage] = useState<string | null>(null);
  const [loading, setL] = useState(false);
  const [uploading, setU] = useState<"logo" | "cover" | null>(null);
  const [tab, setTab] = useState<"basic" | "details" | "owners">("basic");
  // Owner being added (self by default)
  const [ownerBio, setOwnerBio] = useState("");
  const [ownerTitle, setOwnerTitle] = useState("Founder");
  const [ownerPfp, setOwnerPfp] = useState<string | null>(user.avatar ?? null);
  const [uploadingOwnerPfp, setUOP] = useState(false);
  const logoRef = useRef<HTMLInputElement>(null);
  const coverRef = useRef<HTMLInputElement>(null);
  const ownerPfpRef = useRef<HTMLInputElement>(null);
  const provinceList = f.region ? PH_PROVINCES[f.region as PhRegion] : [];

  async function onLogoFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]; if (!file) return;
    setU("logo");
    try { const url = await uploadImage(file); setLogo(url); }
    catch { toast("Logo upload failed", "err"); }
    finally { setU(null); }
  }
  async function onCoverFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]; if (!file) return;
    setU("cover");
    try { const url = await uploadImage(file); setCoverImage(url); }
    catch { toast("Cover upload failed", "err"); }
    finally { setU(null); }
  }
  async function onOwnerPfpFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]; if (!file) return;
    setUOP(true);
    try { const url = await uploadImage(file); setOwnerPfp(url); }
    catch { toast("Photo upload failed", "err"); }
    finally { setUOP(false); }
  }

  async function create() {
    if (!f.name) { toast("Club name is required", "err"); return; }
    setL(true);
    try {
      const id = uid6();
      const ownerEntry: ClubOwner = {
        uid: user.uid, displayName: user.displayName ?? "Admin",
        title: ownerTitle || "Founder",
        bio: ownerBio || undefined,
        pfp: ownerPfp || null,
        joinedAt: Date.now(),
      };
      const club: Club = {
        id, name: f.name, tagline: f.tagline || undefined,
        city: f.city || undefined, description: f.description || undefined,
        emoji: f.emoji, logo: logo || null, coverImage: coverImage || null,
        region: (f.region as any) || undefined, province: f.province || undefined,
        adminId: user.uid,
        owners: { [user.uid]: ownerEntry },
        members: { [user.uid]: { uid: user.uid, displayName: user.displayName ?? "Admin", mmr: user.mmr ?? 1000, role: "admin", joinedAt: Date.now() } },
        createdAt: Date.now(),
        foundedYear: f.foundedYear ? parseInt(f.foundedYear) : undefined,
        venueAddress: f.venueAddress || undefined,
        trainingSchedule: f.trainingSchedule || undefined,
        website: f.website || undefined,
        instagram: f.instagram || undefined,
        facebook: f.facebook || undefined,
        contactNumber: f.contactNumber || undefined,
      };
      await dbUpdate("", {
        [`clubs/${id}`]: club,
        [`users/${user.uid}/clubIds/${id}`]: true,
        [`users/${user.uid}/clubId`]: user.clubId ?? id,
      } as Record<string, unknown>);
      setUser({ ...user, clubIds: { ...(user.clubIds ?? {}), [id]: true }, clubId: user.clubId ?? id });
      toast("Club created! 🏓", "ok");
      onClose();
    } catch (e: unknown) {
      toast(e instanceof Error ? e.message : "Error", "err");
    } finally { setL(false); }
  }

  const tabStyle = (t: string): React.CSSProperties => ({
    background: "none", border: "none",
    borderBottom: `2px solid ${tab === t ? "var(--cy)" : "transparent"}`,
    padding: "8px 16px", cursor: "pointer", fontSize: 13, fontWeight: 600,
    color: tab === t ? "var(--cy)" : "var(--tx2)", fontFamily: "var(--font-body)",
  });

  return (
    <Modal title="Create Club" onClose={onClose} wide>
      {/* Tabs */}
      <div style={{ display: "flex", borderBottom: "1px solid var(--b1)", marginBottom: 20, marginTop: -4 }}>
        <button style={tabStyle("basic")} onClick={() => setTab("basic")}>Basic Info</button>
        <button style={tabStyle("details")} onClick={() => setTab("details")}>Details & Socials</button>
        <button style={tabStyle("owners")} onClick={() => setTab("owners")}>Owner Profile</button>
      </div>

      {/* ── Tab: Basic ── */}
      {tab === "basic" && (
        <>
          {/* Cover image */}
          <div style={{ marginBottom: 16, borderRadius: 12, overflow: "hidden", border: "1px dashed var(--b2)", cursor: "pointer", position: "relative" }}
            onClick={() => coverRef.current?.click()}>
            {coverImage
              ? <img src={coverImage} alt="cover" style={{ width: "100%", height: 100, objectFit: "cover", display: "block" }} />
              : <div style={{ height: 80, background: "var(--bg3)", display: "flex", alignItems: "center", justifyContent: "center", gap: 8, color: "var(--muted)", fontSize: 13 }}>
                  {uploading === "cover" ? <Spinner size={18} /> : <><span>🖼️</span> Add Cover Image (optional)</>}
                </div>
            }
            <input ref={coverRef} type="file" accept="image/*" style={{ display: "none" }} onChange={onCoverFile} />
          </div>

          <div style={{ display: "flex", gap: 14, marginBottom: 14 }}>
            {/* Logo upload */}
            <div onClick={() => logoRef.current?.click()}
              style={{ width: 68, height: 68, borderRadius: 14, background: "var(--bg3)", border: "2px dashed var(--b2)", display: "flex", alignItems: "center", justifyContent: "center", cursor: "pointer", overflow: "hidden", flexShrink: 0, transition: "border-color .15s" }}
              onMouseEnter={e => (e.currentTarget as HTMLDivElement).style.borderColor = "var(--cy)"}
              onMouseLeave={e => (e.currentTarget as HTMLDivElement).style.borderColor = "var(--b2)"}>
              {uploading === "logo" ? <Spinner size={20} />
                : logo ? <img src={logo} alt="logo" style={{ width: "100%", height: "100%", objectFit: "cover" }} />
                  : <span style={{ fontSize: 30 }}>{f.emoji}</span>}
            </div>
            <input ref={logoRef} type="file" accept="image/*" style={{ display: "none" }} onChange={onLogoFile} />
            <div style={{ flex: 1 }}>
              <Fg label="Club Name">
                <input style={inp} placeholder="e.g. Manila Spinners" value={f.name} onChange={e => setF({ ...f, name: e.target.value })} />
              </Fg>
            </div>
          </div>

          <Fg label="Tagline (optional)">
            <input style={inp} placeholder={'e.g. \u201cWe spin, we win\u201d'} value={f.tagline} onChange={e => setF({ ...f, tagline: e.target.value })} />
          </Fg>

          {/* Emoji picker */}
          <Fg label="Club Icon">
            <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
              {CLUB_EMOJIS.map(em => (
                <div key={em} onClick={() => setF({ ...f, emoji: em })}
                  style={{ fontSize: 22, padding: 6, borderRadius: 8, cursor: "pointer", background: f.emoji === em ? "var(--cy-dim)" : "var(--bg3)", border: `1px solid ${f.emoji === em ? "var(--cy)" : "var(--b1)"}`, transition: "all .1s" }}>
                  {em}
                </div>
              ))}
            </div>
          </Fg>

          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
            <Fg label="Region">
              <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
                {["Luzon", "Visayas", "Mindanao"].map(r => (
                  <button key={r} onClick={() => setF({ ...f, region: r as PhRegion, province: "" })}
                    style={{ background: f.region === r ? "var(--cy-dim)" : "var(--bg3)", border: `1px solid ${f.region === r ? "var(--cy)" : "var(--b1)"}`, color: f.region === r ? "var(--cy)" : "var(--tx2)", borderRadius: 20, padding: "5px 12px", fontSize: 12, fontWeight: 600, cursor: "pointer", fontFamily: "var(--font-body)" }}>
                    {r === "Luzon" ? "🇵🇭" : r === "Visayas" ? "🌊" : "🌿"} {r}
                  </button>
                ))}
              </div>
            </Fg>
            {f.region && (
              <Fg label="Province">
                <select style={{ ...inp, cursor: "pointer" }} value={f.province} onChange={e => setF({ ...f, province: e.target.value })}>
                  <option value="">Select province…</option>
                  {provinceList.map(p => <option key={p} value={p}>{p}</option>)}
                </select>
              </Fg>
            )}
          </div>

          <Fg label="City / Venue (optional)">
            <input style={inp} placeholder="e.g. Quezon City" value={f.city} onChange={e => setF({ ...f, city: e.target.value })} />
          </Fg>

          <Fg label="About">
            <textarea style={{ ...inp, resize: "vertical", minHeight: 72 }} placeholder="What your club is about…" value={f.description} onChange={e => setF({ ...f, description: e.target.value })} />
          </Fg>
        </>
      )}

      {/* ── Tab: Details & Socials ── */}
      {tab === "details" && (
        <>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
            <Fg label="Founded Year">
              <input style={inp} placeholder="e.g. 2015" type="number" value={f.foundedYear} onChange={e => setF({ ...f, foundedYear: e.target.value })} />
            </Fg>
            <Fg label="Contact Number">
              <input style={inp} placeholder="+63 9xx xxx xxxx" value={f.contactNumber} onChange={e => setF({ ...f, contactNumber: e.target.value })} />
            </Fg>
          </div>

          <Fg label="Training Venue / Address">
            <input style={inp} placeholder="e.g. SM City Fairview Badminton Courts, Level 3" value={f.venueAddress} onChange={e => setF({ ...f, venueAddress: e.target.value })} />
          </Fg>

          <Fg label="Training Schedule">
            <input style={inp} placeholder="e.g. Tuesdays & Thursdays 6PM–9PM, Saturdays 8AM–12PM" value={f.trainingSchedule} onChange={e => setF({ ...f, trainingSchedule: e.target.value })} />
          </Fg>

          <div style={{ height: 1, background: "var(--b1)", margin: "8px 0 16px" }} />
          <div style={{ fontSize: 11, fontWeight: 800, color: "var(--muted)", textTransform: "uppercase", letterSpacing: 1.5, marginBottom: 12 }}>Social Links</div>

          <Fg label="Website">
            <div style={{ position: "relative" }}>
              <span style={{ position: "absolute", left: 12, top: "50%", transform: "translateY(-50%)", fontSize: 13 }}>🌐</span>
              <input style={{ ...inp, paddingLeft: 36 }} placeholder="https://yourclub.com" value={f.website} onChange={e => setF({ ...f, website: e.target.value })} />
            </div>
          </Fg>

          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
            <Fg label="Instagram">
              <div style={{ position: "relative" }}>
                <span style={{ position: "absolute", left: 12, top: "50%", transform: "translateY(-50%)", fontSize: 13 }}>📸</span>
                <input style={{ ...inp, paddingLeft: 36 }} placeholder="@yourclub" value={f.instagram} onChange={e => setF({ ...f, instagram: e.target.value.replace(/^@/, "") })} />
              </div>
            </Fg>
            <Fg label="Facebook">
              <div style={{ position: "relative" }}>
                <span style={{ position: "absolute", left: 12, top: "50%", transform: "translateY(-50%)", fontSize: 13 }}>📘</span>
                <input style={{ ...inp, paddingLeft: 36 }} placeholder="Page name or URL" value={f.facebook} onChange={e => setF({ ...f, facebook: e.target.value })} />
              </div>
            </Fg>
          </div>
        </>
      )}

      {/* ── Tab: Owner Profile ── */}
      {tab === "owners" && (
        <>
          <div style={{ fontSize: 13, color: "var(--tx2)", marginBottom: 16, lineHeight: 1.6 }}>
            Add yourself as the club owner. You can add more owners after creating the club.
          </div>

          {/* Owner pfp */}
          <div style={{ display: "flex", alignItems: "center", gap: 16, marginBottom: 20 }}>
            <div style={{ position: "relative" }}>
              <div onClick={() => ownerPfpRef.current?.click()}
                style={{ width: 72, height: 72, borderRadius: "50%", overflow: "hidden", border: "3px solid var(--b2)", cursor: "pointer", background: "var(--bg3)", display: "flex", alignItems: "center", justifyContent: "center", transition: "border-color .15s" }}
                onMouseEnter={e => (e.currentTarget as HTMLDivElement).style.borderColor = "var(--cy)"}
                onMouseLeave={e => (e.currentTarget as HTMLDivElement).style.borderColor = "var(--b2)"}>
                {uploadingOwnerPfp ? <Spinner size={20} />
                  : ownerPfp ? <img src={ownerPfp} alt="pfp" style={{ width: "100%", height: "100%", objectFit: "cover" }} />
                    : <span style={{ fontSize: 28 }}>👤</span>}
              </div>
              <div style={{ position: "absolute", bottom: 0, right: 0, background: "var(--cy)", borderRadius: "50%", width: 22, height: 22, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 11, cursor: "pointer", border: "2px solid var(--bg2)" }}
                onClick={() => ownerPfpRef.current?.click()}>
                📷
              </div>
              <input ref={ownerPfpRef} type="file" accept="image/*" style={{ display: "none" }} onChange={onOwnerPfpFile} />
            </div>
            <div style={{ flex: 1 }}>
              <div style={{ fontFamily: "var(--font-display)", fontWeight: 800, fontSize: 15 }}>{user.displayName}</div>
              <div style={{ fontSize: 12, color: "var(--muted)", marginTop: 2 }}>Club Owner</div>
            </div>
          </div>

          <Fg label="Your Title">
            <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginBottom: 8 }}>
              {["Founder", "Head Coach", "President", "Club Manager", "Director"].map(t => (
                <button key={t} onClick={() => setOwnerTitle(t)}
                  style={{ background: ownerTitle === t ? "var(--cy-dim)" : "var(--bg3)", border: `1px solid ${ownerTitle === t ? "var(--cy)" : "var(--b1)"}`, color: ownerTitle === t ? "var(--cy)" : "var(--tx2)", borderRadius: 20, padding: "5px 12px", fontSize: 12, fontWeight: 600, cursor: "pointer", fontFamily: "var(--font-body)" }}>
                  {t}
                </button>
              ))}
            </div>
            <input style={inp} placeholder="Or type a custom title…" value={ownerTitle} onChange={e => setOwnerTitle(e.target.value)} />
          </Fg>

          <Fg label="Your Bio">
            <textarea
              style={{ ...inp, resize: "vertical", minHeight: 90 }}
              placeholder="Tell players about yourself — your experience, achievements, coaching style…"
              value={ownerBio}
              onChange={e => setOwnerBio(e.target.value)}
            />
          </Fg>
        </>
      )}

      <div style={{ display: "flex", gap: 8, marginTop: 8 }}>
        <button onClick={onClose} style={{ ...btnGhost, flex: 1 }}>Cancel</button>
        <button onClick={create} disabled={loading || !f.name} style={{ ...btnPrimary, flex: 1 }}>
          {loading ? <Spinner size={16} /> : "Create Club 🏓"}
        </button>
      </div>
    </Modal>
  );
}

// ── Club Detail Modal ──────────────────────────────────────────────────────────
function ClubModal({ club, user, setUser, data, onClose, toast, onJoin, onLeave }: {
  club: Club; user: User; setUser: (u: User) => void; data: AppData;
  onClose: () => void; toast: (m: string, t?: ToastType) => void;
  onJoin: (id: string) => void; onLeave: (id: string) => void;
}) {
  const [tab, setTab] = useState<"about" | "owners" | "members" | "tournaments">("about");
  const [uploading, setU] = useState<"logo" | "cover" | null>(null);
  const [creatingTourn, setCreatingTourn] = useState(false);
  const [editingOwner, setEditingOwner] = useState(false);
  const logoRef = useRef<HTMLInputElement>(null);
  const coverRef = useRef<HTMLInputElement>(null);

  const members = Object.values(club.members ?? {}).sort((a, b) => b.mmr - a.mmr);
  const owners = Object.values(club.owners ?? {});
  const isAdmin = club.adminId === user.uid || user.role === "super_admin";
  const myClubIds = getUserClubIds(user);
  const isJoined = myClubIds.has(club.id);
  const clubRegion = club.region ?? getRegionOfProvince(club.province ?? "");
  const clubTournaments = Object.values(data.tournaments ?? {}).filter(t => t.clubId === club.id).sort((a, b) => b.createdAt - a.createdAt);
  const ac = clubRegion ? REGION_COLOR[clubRegion] : "var(--cy)";

  async function uploadLogo(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]; if (!file) return;
    setU("logo");
    try { const url = await uploadImage(file); await dbUpdate(`clubs/${club.id}`, { logo: url }); toast("Logo updated!", "ok"); }
    catch { toast("Upload failed", "err"); }
    finally { setU(null); }
  }
  async function uploadCover(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]; if (!file) return;
    setU("cover");
    try { const url = await uploadImage(file); await dbUpdate(`clubs/${club.id}`, { coverImage: url }); toast("Cover updated!", "ok"); }
    catch { toast("Upload failed", "err"); }
    finally { setU(null); }
  }

  const tabStyle = (t: string): React.CSSProperties => ({
    background: "none", border: "none",
    borderBottom: `2px solid ${tab === t ? ac : "transparent"}`,
    padding: "9px 14px", cursor: "pointer", fontSize: 13, fontWeight: 600,
    color: tab === t ? ac : "var(--tx2)", fontFamily: "var(--font-body)",
    whiteSpace: "nowrap",
  });

  return (
    <Modal title="" onClose={onClose} wide>
      {/* ── Hero / Cover ─────────────────────────────────────── */}
      <div style={{ margin: "-20px -20px 0", position: "relative", borderRadius: "12px 12px 0 0", overflow: "hidden" }}>
        {club.coverImage
          ? <img src={club.coverImage} alt="" style={{ width: "100%", height: 140, objectFit: "cover", display: "block" }} />
          : <div style={{ height: 90, background: `linear-gradient(135deg, ${ac}22, ${ac}08, var(--bg3))`, borderBottom: `1px solid ${ac}22` }} />
        }
        {/* Accent bar at bottom */}
        <div style={{ position: "absolute", bottom: 0, left: 0, right: 0, height: 3, background: `linear-gradient(90deg, ${ac}, ${ac}44)` }} />
        {isAdmin && (
          <button onClick={() => coverRef.current?.click()}
            style={{ position: "absolute", top: 10, right: 10, background: "rgba(0,0,0,.5)", border: "1px solid rgba(255,255,255,.2)", borderRadius: 8, padding: "5px 10px", fontSize: 11, color: "#fff", cursor: "pointer", display: "flex", alignItems: "center", gap: 5, backdropFilter: "blur(4px)" }}>
            {uploading === "cover" ? <Spinner size={12} /> : "📷 Cover"}
          </button>
        )}
        <input ref={coverRef} type="file" accept="image/*" style={{ display: "none" }} onChange={uploadCover} />
      </div>

      {/* ── Identity row ──────────────────────────────────────── */}
      <div style={{ display: "flex", alignItems: "flex-end", gap: 16, margin: "-28px 0 16px" }}>
        <div style={{ position: "relative", flexShrink: 0 }}>
          <ClubLogo club={club} size={72} />
          {isAdmin && (
            <div onClick={() => logoRef.current?.click()}
              style={{ position: "absolute", bottom: -4, right: -4, background: "var(--bg3)", border: "2px solid var(--b1)", borderRadius: "50%", width: 26, height: 26, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 12, cursor: "pointer" }}>
              {uploading === "logo" ? <Spinner size={12} /> : "📷"}
            </div>
          )}
          <input ref={logoRef} type="file" accept="image/*" style={{ display: "none" }} onChange={uploadLogo} />
        </div>

        <div style={{ flex: 1, paddingBottom: 2 }}>
          <h2 style={{ fontFamily: "var(--font-display)", fontWeight: 900, fontSize: 20, margin: "0 0 2px", letterSpacing: "-0.3px" }}>{club.name}</h2>
          {club.tagline && <p style={{ fontSize: 12, color: "var(--tx2)", fontStyle: "italic", margin: "0 0 6px" }}>"{club.tagline}"</p>}
          <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
            {clubRegion && (
              <span style={{ ...chipBase, background: REGION_BG[clubRegion] ?? "var(--bg3)", color: ac, border: `1px solid ${ac}33`, fontSize: 10 }}>
                {REGION_FLAGS[clubRegion]} {clubRegion}
              </span>
            )}
            {(club.province ?? club.city) && (
              <span style={{ ...chipBase, background: "var(--bg4)", border: "1px solid var(--b1)", color: "var(--tx2)", fontSize: 10 }}>
                📍 {club.province ?? club.city}
              </span>
            )}
            {club.foundedYear && (
              <span style={{ ...chipBase, background: "var(--bg4)", border: "1px solid var(--b1)", color: "var(--muted)", fontSize: 10 }}>
                Est. {club.foundedYear}
              </span>
            )}
          </div>
        </div>

        <div style={{ display: "flex", gap: 8, flexShrink: 0 }}>
          {isJoined
            ? <button onClick={() => onLeave(club.id)} style={{ ...btnGhost, fontSize: 12, color: "var(--pk)", borderColor: "rgba(255,61,113,.3)" }}>Leave</button>
            : <button onClick={() => onJoin(club.id)} style={{ ...btnPrimary, fontSize: 13 }}>+ Join</button>
          }
        </div>
      </div>

      {/* ── Stats bar ─────────────────────────────────────────── */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(4,1fr)", gap: 10, marginBottom: 20 }}>
        {[
          { v: members.length, l: "Members", icon: "👥" },
          { v: Math.max(...members.map(m => m.mmr ?? 1000)), l: "Top MMR", icon: "⚡" },
          { v: Math.round(members.reduce((s, m) => s + (m.mmr ?? 1000), 0) / (members.length || 1)), l: "Avg MMR", icon: "📊" },
          { v: clubTournaments.length, l: "Events", icon: "🏆" },
        ].map(s => (
          <div key={s.l} style={{ background: "var(--bg3)", border: "1px solid var(--b1)", borderRadius: 12, padding: "12px 14px", textAlign: "center" }}>
            <div style={{ fontSize: 16, marginBottom: 2 }}>{s.icon}</div>
            <div style={{ fontFamily: "var(--font-display)", fontSize: 19, fontWeight: 900 }}>{s.v}</div>
            <div style={{ fontSize: 9, color: "var(--muted)", textTransform: "uppercase", letterSpacing: 1 }}>{s.l}</div>
          </div>
        ))}
      </div>

      {/* ── Tabs ──────────────────────────────────────────────── */}
      <div style={{ display: "flex", borderBottom: "1px solid var(--b1)", marginBottom: 18, overflowX: "auto" }}>
        <button style={tabStyle("about")} onClick={() => setTab("about")}>About</button>
        <button style={tabStyle("owners")} onClick={() => setTab("owners")}>
          Owners {owners.length > 0 ? `(${owners.length})` : ""}
        </button>
        <button style={tabStyle("members")} onClick={() => setTab("members")}>Members ({members.length})</button>
        <button style={tabStyle("tournaments")} onClick={() => setTab("tournaments")}>Events ({clubTournaments.length})</button>
      </div>

      {/* ── Tab: About ──────────────────────────────────────────── */}
      {tab === "about" && (
        <div>
          {club.description && (
            <p style={{ fontSize: 14, color: "var(--tx2)", lineHeight: 1.7, margin: "0 0 20px" }}>{club.description}</p>
          )}

          <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
            {club.venueAddress && (
              <div style={{ display: "flex", gap: 12, alignItems: "flex-start", padding: "12px 14px", background: "var(--bg3)", borderRadius: 10, border: "1px solid var(--b1)" }}>
                <span style={{ fontSize: 18, flexShrink: 0 }}>📍</span>
                <div>
                  <div style={{ fontSize: 10, fontWeight: 800, color: "var(--muted)", textTransform: "uppercase", letterSpacing: 1, marginBottom: 2 }}>Training Venue</div>
                  <div style={{ fontSize: 13, color: "var(--tx)" }}>{club.venueAddress}</div>
                </div>
              </div>
            )}
            {club.trainingSchedule && (
              <div style={{ display: "flex", gap: 12, alignItems: "flex-start", padding: "12px 14px", background: "var(--bg3)", borderRadius: 10, border: "1px solid var(--b1)" }}>
                <span style={{ fontSize: 18, flexShrink: 0 }}>🗓️</span>
                <div>
                  <div style={{ fontSize: 10, fontWeight: 800, color: "var(--muted)", textTransform: "uppercase", letterSpacing: 1, marginBottom: 2 }}>Training Schedule</div>
                  <div style={{ fontSize: 13, color: "var(--tx)" }}>{club.trainingSchedule}</div>
                </div>
              </div>
            )}
            {club.contactNumber && (
              <div style={{ display: "flex", gap: 12, alignItems: "center", padding: "12px 14px", background: "var(--bg3)", borderRadius: 10, border: "1px solid var(--b1)" }}>
                <span style={{ fontSize: 18 }}>📱</span>
                <div>
                  <div style={{ fontSize: 10, fontWeight: 800, color: "var(--muted)", textTransform: "uppercase", letterSpacing: 1, marginBottom: 2 }}>Contact</div>
                  <div style={{ fontSize: 13, color: "var(--tx)" }}>{club.contactNumber}</div>
                </div>
              </div>
            )}
          </div>

          {/* Social links */}
          {(club.website || club.instagram || club.facebook) && (
            <div style={{ marginTop: 16 }}>
              <div style={{ fontSize: 10, fontWeight: 800, color: "var(--muted)", textTransform: "uppercase", letterSpacing: 1.5, marginBottom: 10 }}>Links</div>
              <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                {club.website && (
                  <a href={club.website} target="_blank" rel="noopener noreferrer" style={socialBtn}>
                    🌐 Website
                  </a>
                )}
                {club.instagram && (
                  <a href={`https://instagram.com/${club.instagram}`} target="_blank" rel="noopener noreferrer"
                    style={{ ...socialBtn, color: "#e1306c", borderColor: "rgba(225,48,108,.3)" }}>
                    📸 @{club.instagram}
                  </a>
                )}
                {club.facebook && (
                  <a href={club.facebook.startsWith("http") ? club.facebook : `https://facebook.com/${club.facebook}`} target="_blank" rel="noopener noreferrer"
                    style={{ ...socialBtn, color: "#1877f2", borderColor: "rgba(24,119,242,.3)" }}>
                    📘 {club.facebook}
                  </a>
                )}
              </div>
            </div>
          )}

          {!club.description && !club.venueAddress && !club.trainingSchedule && !club.contactNumber && !club.website && !club.instagram && !club.facebook && (
            <Empty icon="📝" title="No details yet" sub={isAdmin ? "Edit your club to add description, venue, schedule & social links" : "This club hasn't added details yet"} />
          )}
        </div>
      )}

      {/* ── Tab: Owners ─────────────────────────────────────────── */}
      {tab === "owners" && (
        <div>
          {owners.length === 0 ? (
            <Empty icon="👑" title="No owners listed" sub={isAdmin ? "Add owner profiles to show who runs this club" : "This club hasn't listed its owners yet"} />
          ) : (
            <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
              {owners.map(owner => (
                <OwnerCard key={owner.uid} owner={owner} isAdmin={isAdmin} clubId={club.id} toast={toast} />
              ))}
            </div>
          )}
          {isAdmin && (
            <AddOwnerSection club={club} data={data} toast={toast} />
          )}
        </div>
      )}

      {/* ── Tab: Members ────────────────────────────────────────── */}
      {tab === "members" && members.map((m, i) => (
        <div key={m.uid} style={{ display: "flex", alignItems: "center", gap: 12, padding: "11px 0", borderBottom: "1px solid var(--b1)" }}>
          <span style={{ fontFamily: "var(--font-display)", fontWeight: 900, fontSize: 13, width: 24, color: i < 3 ? ac : "var(--muted)", textAlign: "center" }}>
            {i === 0 ? "🥇" : i === 1 ? "🥈" : i === 2 ? "🥉" : `#${i + 1}`}
          </span>
          <Avatar name={m.displayName ?? "?"} size={34} />
          <div style={{ flex: 1 }}>
            <div style={{ fontWeight: 700, fontSize: 14 }}>{m.displayName}</div>
            <div style={{ fontSize: 11, color: "var(--muted)", textTransform: "capitalize" }}>
              {m.role === "admin" ? "👑 Admin" : "Member"}
            </div>
          </div>
          <RankBadge mmr={m.mmr ?? 1000} size="sm" />
          <div style={{ fontFamily: "var(--font-display)", fontSize: 15, fontWeight: 800, minWidth: 44, textAlign: "right", color: ac }}>
            {m.mmr ?? 1000}
          </div>
        </div>
      ))}

      {/* ── Tab: Tournaments ──────────────────────────────────────── */}
      {tab === "tournaments" && (
        <div>
          {isAdmin && (
            <button onClick={() => setCreatingTourn(true)} style={{ ...btnPrimary, marginBottom: 16, width: "100%" }}>
              + Create Club Tournament
            </button>
          )}
          {clubTournaments.length === 0
            ? <Empty icon="🏆" title="No Tournaments Yet" sub={isAdmin ? "Create a tournament for your club members" : "This club hasn't hosted any tournaments yet"} />
            : clubTournaments.map(t => <TournamentCard key={t.id} t={t} data={data} />)
          }
        </div>
      )}

      {creatingTourn && (
        <CreateClubTournamentModal
          club={club} user={user} data={data}
          onClose={() => setCreatingTourn(false)}
          toast={toast}
        />
      )}
    </Modal>
  );
}

// ── Owner Card ─────────────────────────────────────────────────────────────────
function OwnerCard({ owner, isAdmin, clubId, toast }: {
  owner: ClubOwner; isAdmin: boolean; clubId: string;
  toast: (m: string, t?: ToastType) => void;
}) {
  const [editing, setEditing] = useState(false);
  const [bio, setBio] = useState(owner.bio ?? "");
  const [title, setTitle] = useState(owner.title ?? "");
  const [pfp, setPfp] = useState<string | null>(owner.pfp ?? null);
  const [uploading, setU] = useState(false);
  const [saving, setSaving] = useState(false);
  const pfpRef = useRef<HTMLInputElement>(null);

  async function onPfpFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]; if (!file) return;
    setU(true);
    try { const url = await uploadImage(file); setPfp(url); }
    catch { toast("Upload failed", "err"); }
    finally { setU(false); }
  }
  async function save() {
    setSaving(true);
    try {
      await dbUpdate(`clubs/${clubId}/owners/${owner.uid}`, { bio, title, pfp });
      toast("Owner profile updated!", "ok");
      setEditing(false);
    } catch { toast("Save failed", "err"); }
    finally { setSaving(false); }
  }

  return (
    <div style={{ background: "var(--bg3)", border: "1px solid var(--b1)", borderRadius: 16, padding: 18, position: "relative" }}>
      {!editing ? (
        <>
          <div style={{ display: "flex", gap: 16, alignItems: "flex-start" }}>
            {/* PFP */}
            <div style={{ width: 64, height: 64, borderRadius: "50%", overflow: "hidden", border: "3px solid var(--b2)", flexShrink: 0 }}>
              {owner.pfp
                ? <img src={owner.pfp} alt={owner.displayName} style={{ width: "100%", height: "100%", objectFit: "cover" }} />
                : <div style={{ width: "100%", height: "100%", background: `hsl(${owner.uid.charCodeAt(0) * 37 % 360},55%,30%)`, display: "flex", alignItems: "center", justifyContent: "center", fontFamily: "var(--font-display)", fontWeight: 900, fontSize: 22, color: "#fff" }}>
                    {owner.displayName[0]}
                  </div>
              }
            </div>
            <div style={{ flex: 1 }}>
              <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 3 }}>
                <span style={{ fontFamily: "var(--font-display)", fontWeight: 900, fontSize: 16 }}>{owner.displayName}</span>
                <span style={{ fontSize: 10, fontWeight: 800, color: "var(--cy)", background: "var(--cy-dim)", border: "1px solid rgba(0,229,255,.25)", borderRadius: 6, padding: "2px 8px", textTransform: "uppercase", letterSpacing: 0.5 }}>
                  👑 {owner.title ?? "Owner"}
                </span>
              </div>
              {owner.bio && (
                <p style={{ fontSize: 13, color: "var(--tx2)", margin: 0, lineHeight: 1.65 }}>{owner.bio}</p>
              )}
              {!owner.bio && <p style={{ fontSize: 13, color: "var(--muted)", margin: 0, fontStyle: "italic" }}>No bio yet.</p>}
            </div>
          </div>
          {isAdmin && (
            <button onClick={() => setEditing(true)}
              style={{ position: "absolute", top: 14, right: 14, background: "var(--bg4)", border: "1px solid var(--b2)", borderRadius: 8, padding: "4px 10px", fontSize: 11, color: "var(--tx2)", cursor: "pointer" }}>
              ✏️ Edit
            </button>
          )}
        </>
      ) : (
        <>
          {/* Edit mode */}
          <div style={{ display: "flex", gap: 14, alignItems: "center", marginBottom: 14 }}>
            <div style={{ position: "relative" }}>
              <div onClick={() => pfpRef.current?.click()}
                style={{ width: 64, height: 64, borderRadius: "50%", overflow: "hidden", border: "3px solid var(--cy)", cursor: "pointer" }}>
                {uploading ? <div style={{ width: "100%", height: "100%", display: "flex", alignItems: "center", justifyContent: "center", background: "var(--bg4)" }}><Spinner size={18} /></div>
                  : pfp ? <img src={pfp} alt="" style={{ width: "100%", height: "100%", objectFit: "cover" }} />
                    : <div style={{ width: "100%", height: "100%", background: `hsl(${owner.uid.charCodeAt(0) * 37 % 360},55%,30%)`, display: "flex", alignItems: "center", justifyContent: "center", fontFamily: "var(--font-display)", fontWeight: 900, fontSize: 22 }}>
                        {owner.displayName[0]}
                      </div>
                }
              </div>
              <div style={{ position: "absolute", bottom: 0, right: 0, background: "var(--cy)", borderRadius: "50%", width: 20, height: 20, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 10, cursor: "pointer", border: "2px solid var(--bg3)" }}
                onClick={() => pfpRef.current?.click()}>
                📷
              </div>
              <input ref={pfpRef} type="file" accept="image/*" style={{ display: "none" }} onChange={onPfpFile} />
            </div>
            <div style={{ fontFamily: "var(--font-display)", fontWeight: 800, fontSize: 15 }}>{owner.displayName}</div>
          </div>
          <div style={{ marginBottom: 10 }}>
            <div style={{ fontSize: 11, color: "var(--muted)", marginBottom: 5, fontWeight: 600 }}>Title</div>
            <input style={inp} value={title} onChange={e => setTitle(e.target.value)} placeholder="e.g. Founder, Head Coach…" />
          </div>
          <div style={{ marginBottom: 14 }}>
            <div style={{ fontSize: 11, color: "var(--muted)", marginBottom: 5, fontWeight: 600 }}>Bio</div>
            <textarea style={{ ...inp, resize: "vertical", minHeight: 80 }} value={bio} onChange={e => setBio(e.target.value)} placeholder="Tell players about yourself…" />
          </div>
          <div style={{ display: "flex", gap: 8 }}>
            <button onClick={() => setEditing(false)} style={{ ...btnGhost, flex: 1, fontSize: 13 }}>Cancel</button>
            <button onClick={save} disabled={saving} style={{ ...btnPrimary, flex: 1, fontSize: 13 }}>
              {saving ? <Spinner size={14} /> : "Save"}
            </button>
          </div>
        </>
      )}
    </div>
  );
}

// ── Add Owner Section ──────────────────────────────────────────────────────────
function AddOwnerSection({ club, data, toast }: { club: Club; data: AppData; toast: (m: string, t?: ToastType) => void }) {
  const [search, setSearch] = useState("");
  const [adding, setAdding] = useState<string | null>(null);
  const [title, setTitle] = useState("Co-Owner");
  const existingOwnerIds = new Set(Object.keys(club.owners ?? {}));
  const results = search.trim().length >= 2
    ? Object.values(data.users ?? {}).filter(u => u.displayName?.toLowerCase().includes(search.toLowerCase()) && !existingOwnerIds.has(u.uid)).slice(0, 5)
    : [];

  async function addOwner(u: User) {
    try {
      const owner: ClubOwner = { uid: u.uid, displayName: u.displayName ?? "Player", title, pfp: u.avatar ?? null, joinedAt: Date.now() };
      await dbUpdate(`clubs/${club.id}/owners`, { [u.uid]: owner });
      toast(`${u.displayName} added as owner!`, "ok");
      setSearch(""); setAdding(null);
    } catch { toast("Failed to add owner", "err"); }
  }

  return (
    <div style={{ marginTop: 20, padding: 16, background: "var(--bg3)", borderRadius: 12, border: "1px dashed var(--b2)" }}>
      <div style={{ fontSize: 11, fontWeight: 800, color: "var(--muted)", textTransform: "uppercase", letterSpacing: 1.5, marginBottom: 12 }}>Add Owner</div>
      <input style={{ ...inp, marginBottom: 8 }} placeholder="Search player by name…" value={search} onChange={e => setSearch(e.target.value)} />
      {results.length > 0 && (
        <div style={{ background: "var(--bg4)", border: "1px solid var(--b1)", borderRadius: 8, overflow: "hidden" }}>
          {results.map((u, i) => (
            <div key={u.uid}
              style={{ display: "flex", alignItems: "center", gap: 10, padding: "10px 14px", cursor: "pointer", borderBottom: i < results.length - 1 ? "1px solid var(--b1)" : "none" }}
              onMouseEnter={e => (e.currentTarget as HTMLDivElement).style.background = "var(--bg3)"}
              onMouseLeave={e => (e.currentTarget as HTMLDivElement).style.background = ""}
              onClick={() => setAdding(adding === u.uid ? null : u.uid)}>
              <Avatar name={u.displayName ?? "?"} size={30} />
              <div style={{ flex: 1 }}>
                <div style={{ fontSize: 13, fontWeight: 700 }}>{u.displayName}</div>
                <div style={{ fontSize: 11, color: "var(--muted)" }}>{u.mmr ?? 1000} MMR</div>
              </div>
              {adding === u.uid ? (
                <div style={{ display: "flex", gap: 6, alignItems: "center" }} onClick={e => e.stopPropagation()}>
                  <input style={{ ...inp, width: 120, padding: "4px 10px", fontSize: 12 }} value={title} onChange={e => setTitle(e.target.value)} placeholder="Title…" />
                  <button onClick={() => addOwner(u as User)} style={{ ...btnPrimary, fontSize: 12, padding: "5px 12px" }}>Add</button>
                </div>
              ) : (
                <span style={{ fontSize: 12, color: "var(--cy)" }}>+ Add</span>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

// ── Tournament Card ────────────────────────────────────────────────────────────
function TournamentCard({ t, data }: { t: Tournament; data: AppData }) {
  const sc: Record<string, string> = { registration: "var(--gn)", upcoming: "var(--cy)", live: "var(--pk)", completed: "var(--muted)" };
  const parts = Object.keys(t.participants ?? {}).length;
  return (
    <div style={{ background: "var(--bg3)", border: "1px solid var(--b1)", borderRadius: 12, padding: "14px 16px", marginBottom: 10 }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
        <div>
          <div style={{ fontFamily: "var(--font-display)", fontWeight: 800, fontSize: 15, marginBottom: 4 }}>{t.name}</div>
          <div style={{ display: "flex", gap: 6, flexWrap: "wrap", marginBottom: 6 }}>
            <span style={{ fontSize: 10, fontWeight: 800, color: sc[t.status] ?? "var(--muted)", textTransform: "uppercase" }}>{t.status}</span>
            <span style={{ fontSize: 11, color: "var(--tx2)", background: "var(--bg4)", borderRadius: 10, padding: "1px 8px" }}>{t.format}</span>
          </div>
          <div style={{ fontSize: 12, color: "var(--muted)" }}>{parts} / {t.maxPlayers} players</div>
        </div>
        {t.prizePool && <div style={{ fontFamily: "var(--font-display)", fontWeight: 900, fontSize: 16, color: "var(--cy)" }}>₱{t.prizePool}</div>}
      </div>
    </div>
  );
}

// ── Create Club Tournament Modal ───────────────────────────────────────────────
function CreateClubTournamentModal({ club, user, data, onClose, toast }: {
  club: Club; user: User; data: AppData;
  onClose: () => void; toast: (m: string, t?: ToastType) => void;
}) {
  const [f, setF] = useState({
    name: `${club.name} Open`, format: "Single Elimination" as Tournament["format"],
    division: "OPEN" as Tournament["division"], maxPlayers: 16,
    startDate: "", location: club.city ?? "", prizePool: "", description: "",
    searchMode: "club" as "club" | "global", playerSearch: "",
  });
  const [loading, setL] = useState(false);
  const [addedPlayers, setAdded] = useState<Record<string, { uid: string; displayName: string; mmr: number }>>({});
  const allUsers = Object.values(data.users ?? {});
  const clubMembers = Object.values(club.members ?? {});
  const searchResults = f.playerSearch.trim().length >= 2
    ? (f.searchMode === "club" ? clubMembers : allUsers.map(u => ({ uid: u.uid, displayName: u.displayName, mmr: u.mmr ?? 1000 })))
      .filter(p => p.displayName?.toLowerCase().includes(f.playerSearch.toLowerCase()) && !addedPlayers[p.uid]).slice(0, 8)
    : [];
  function addPlayer(p: { uid: string; displayName: string; mmr: number }) {
    setAdded(prev => ({ ...prev, [p.uid]: p }));
    setF(prev => ({ ...prev, playerSearch: "" }));
  }
  async function create() {
    if (!f.name) { toast("Tournament name required", "err"); return; }
    setL(true);
    try {
      const id = uid6();
      const { getRankFromMMR } = await import("@/lib/ranking");
      const participants: Record<string, unknown> = {};
      Object.values(addedPlayers).forEach(p => {
        const rank = getRankFromMMR(p.mmr);
        participants[p.uid] = { uid: p.uid, displayName: p.displayName, mmr: p.mmr, rank: rank.name, clubId: club.id, clubName: club.name, registeredAt: Date.now() };
      });
      const tourn = {
        id, name: f.name, format: f.format, division: f.division,
        maxPlayers: Number(f.maxPlayers), status: "registration",
        startDate: f.startDate || undefined, location: f.location || undefined,
        prizePool: f.prizePool || undefined, description: f.description || undefined,
        organizerId: user.uid, organizerName: user.displayName,
        clubId: club.id, clubName: club.name, participants, createdAt: Date.now(),
      };
      await dbSet(`tournaments/${id}`, tourn);
      toast("Tournament created!", "ok");
      onClose();
    } catch (e: unknown) {
      toast(e instanceof Error ? e.message : "Error", "err");
    } finally { setL(false); }
  }
  return (
    <Modal title={`New Tournament · ${club.name}`} onClose={onClose} wide>
      <Fg label="Tournament Name"><input style={inp} value={f.name} onChange={e => setF({ ...f, name: e.target.value })} /></Fg>
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
        <Fg label="Format">
          <select style={{ ...inp, cursor: "pointer" }} value={f.format} onChange={e => setF({ ...f, format: e.target.value as Tournament["format"] })}>
            {TOURNAMENT_FORMATS.map(fmt => <option key={fmt} value={fmt}>{fmt}</option>)}
          </select>
        </Fg>
        <Fg label="Division">
          <select style={{ ...inp, cursor: "pointer" }} value={f.division} onChange={e => setF({ ...f, division: e.target.value as Tournament["division"] })}>
            {Object.entries(DIVISIONS).map(([k, v]) => <option key={k} value={k}>{v.name}</option>)}
          </select>
        </Fg>
      </div>
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
        <Fg label="Max Players">
          <select style={{ ...inp, cursor: "pointer" }} value={f.maxPlayers} onChange={e => setF({ ...f, maxPlayers: Number(e.target.value) })}>
            {[4, 8, 16, 32, 64].map(n => <option key={n} value={n}>{n}</option>)}
          </select>
        </Fg>
        <Fg label="Start Date"><input type="date" style={inp} value={f.startDate} onChange={e => setF({ ...f, startDate: e.target.value })} /></Fg>
      </div>
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
        <Fg label="Location"><input style={inp} placeholder="Venue or city" value={f.location} onChange={e => setF({ ...f, location: e.target.value })} /></Fg>
        <Fg label="Prize Pool (₱)"><input style={inp} placeholder="e.g. 5000" value={f.prizePool} onChange={e => setF({ ...f, prizePool: e.target.value })} /></Fg>
      </div>
      <Fg label="Description"><textarea style={{ ...inp, resize: "vertical", minHeight: 60 }} value={f.description} onChange={e => setF({ ...f, description: e.target.value })} /></Fg>
      <Fg label="Add Players">
        <div style={{ display: "flex", gap: 8, marginBottom: 10 }}>
          {(["club", "global"] as const).map(mode => (
            <button key={mode} onClick={() => setF({ ...f, searchMode: mode, playerSearch: "" })}
              style={{ background: f.searchMode === mode ? "var(--cy-dim)" : "var(--bg3)", border: `1px solid ${f.searchMode === mode ? "var(--cy)" : "var(--b1)"}`, color: f.searchMode === mode ? "var(--cy)" : "var(--tx2)", borderRadius: 20, padding: "5px 14px", fontSize: 12, fontWeight: 600, cursor: "pointer", fontFamily: "var(--font-body)" }}>
              {mode === "club" ? `🏠 Club (${clubMembers.length})` : "🌐 Global"}
            </button>
          ))}
        </div>
        <input style={inp} placeholder={f.searchMode === "club" ? "Search club members…" : "Search any player…"} value={f.playerSearch} onChange={e => setF({ ...f, playerSearch: e.target.value })} />
        {searchResults.length > 0 && (
          <div style={{ background: "var(--bg4)", border: "1px solid var(--b1)", borderRadius: 8, marginTop: 6, overflow: "hidden" }}>
            {searchResults.map((p, i) => (
              <div key={p.uid} onClick={() => addPlayer(p)}
                style={{ display: "flex", alignItems: "center", gap: 10, padding: "9px 14px", cursor: "pointer", borderBottom: i < searchResults.length - 1 ? "1px solid var(--b1)" : "none" }}
                onMouseEnter={e => (e.currentTarget as HTMLDivElement).style.background = "var(--bg3)"}
                onMouseLeave={e => (e.currentTarget as HTMLDivElement).style.background = ""}>
                <Avatar name={p.displayName} size={28} />
                <div style={{ flex: 1 }}><div style={{ fontSize: 13, fontWeight: 700 }}>{p.displayName}</div><div style={{ fontSize: 11, color: "var(--muted)" }}>{p.mmr} MMR</div></div>
                <span style={{ fontSize: 12, color: "var(--cy)" }}>+ Add</span>
              </div>
            ))}
          </div>
        )}
        {Object.values(addedPlayers).length > 0 && (
          <div style={{ marginTop: 10 }}>
            <div style={{ fontSize: 11, color: "var(--muted)", marginBottom: 6 }}>Added ({Object.keys(addedPlayers).length})</div>
            <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
              {Object.values(addedPlayers).map(p => (
                <div key={p.uid} style={{ display: "flex", alignItems: "center", gap: 6, background: "var(--cy-dim)", border: "1px solid var(--cy)", borderRadius: 20, padding: "3px 10px 3px 8px", fontSize: 12, color: "var(--cy)" }}>
                  <Avatar name={p.displayName} size={18} />
                  {p.displayName}
                  <span onClick={() => setAdded(prev => { const n = { ...prev }; delete n[p.uid]; return n; })} style={{ cursor: "pointer", marginLeft: 2, opacity: 0.7 }}>✕</span>
                </div>
              ))}
            </div>
          </div>
        )}
      </Fg>
      <div style={{ display: "flex", gap: 8 }}>
        <button onClick={onClose} style={{ ...btnGhost, flex: 1 }}>Cancel</button>
        <button onClick={create} disabled={loading || !f.name} style={{ ...btnPrimary, flex: 1 }}>
          {loading ? <Spinner size={16} /> : "Create Tournament"}
        </button>
      </div>
    </Modal>
  );
}
