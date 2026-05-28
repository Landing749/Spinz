"use client";

import type { ViewId } from "./AppLayout";
import type { RankTier, User } from "@/types";
import Avatar   from "@/components/ui/Avatar";
import RankBadge from "@/components/ui/RankBadge";

interface NavItem { id: ViewId; icon: string; label: string; }

interface Props {
  nav:        NavItem[];
  activeView: ViewId;
  setView:    (v: ViewId) => void;
  user:       User;
  rank:       RankTier;
  liveCount:  number;
  onSignOut:  () => void;
}

const S: Record<string, React.CSSProperties> = {
  sidebar: {
    width: 224, minHeight: "100vh", background: "var(--bg2)",
    borderRight: "1px solid var(--b1)", display: "flex",
    flexDirection: "column", position: "fixed", top: 0, left: 0,
    zIndex: 200, overflowY: "auto",
  },
  logo: { padding: "20px 18px 16px", borderBottom: "1px solid var(--b1)" },
  section: {
    padding: "16px 18px 4px", fontSize: 9, letterSpacing: 2,
    textTransform: "uppercase", color: "var(--muted)", fontWeight: 700,
    fontFamily: "var(--font-display)",
  },
  userArea: { marginTop: "auto", padding: "12px 14px", borderTop: "1px solid var(--b1)" },
};

export default function Sidebar({ nav, activeView, setView, user, rank, liveCount, onSignOut }: Props) {
  return (
    <aside style={S.sidebar}>
      {/* Logo */}
      <div style={S.logo}>
        <div style={{ fontFamily: "var(--font-display)", fontSize: 22, fontWeight: 900, color: "var(--cy)", letterSpacing: 3, textTransform: "uppercase", display: "flex", alignItems: "center", gap: 8 }}>
          🏓 SPINZ
        </div>
        <div style={{ fontSize: 9, color: "var(--muted)", letterSpacing: 3, marginTop: 2, textTransform: "uppercase" }}>
          Competition Platform
        </div>
      </div>

      {/* Nav */}
      <div style={S.section}>Main</div>
      {nav.filter(n => n.id !== "admin").map(item => (
        <NavLink key={item.id} item={item} active={activeView === item.id} onClick={() => setView(item.id)}
          badge={item.id === "live" && liveCount > 0 ? liveCount : undefined}
        />
      ))}

      {nav.some(n => n.id === "admin") && (
        <>
          <div style={S.section}>Management</div>
          <NavLink
            item={{ id: "admin", icon: "⚙️", label: "Admin" }}
            active={activeView === "admin"}
            onClick={() => setView("admin")}
          />
        </>
      )}

      {/* User card */}
      <div style={S.userArea}>
        <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 8 }}>
          <Avatar
            src={user.avatar}
            name={user.displayName ?? "Player"}
            size={32}
            style={{ border: `2px solid ${rank.color}44`, flexShrink: 0 }}
          />
          <div style={{ flex: 1, overflow: "hidden" }}>
            <div style={{ fontSize: 13, fontWeight: 700, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
              {user.displayName ?? "Player"}
            </div>
            <RankBadge mmr={user.mmr ?? 1000} size="sm" />
          </div>
        </div>
        <button
          onClick={onSignOut}
          style={{
            width: "100%", background: "transparent", border: "1px solid var(--b1)",
            borderRadius: 8, padding: "5px 10px", color: "var(--muted)", fontSize: 11,
            cursor: "pointer", fontFamily: "var(--font-body)",
          }}
        >
          Sign Out
        </button>
      </div>
    </aside>
  );
}

function NavLink({ item, active, onClick, badge }: {
  item: NavItem; active: boolean; onClick: () => void; badge?: number;
}) {
  return (
    <div
      onClick={onClick}
      style={{
        display: "flex", alignItems: "center", gap: 10,
        padding: "9px 18px", cursor: "pointer", fontSize: 13.5, fontWeight: 500,
        borderLeft: `2px solid ${active ? "var(--cy)" : "transparent"}`,
        background: active ? "rgba(0,229,255,0.06)" : "transparent",
        color: active ? "var(--cy)" : "var(--tx2)",
        transition: "all .15s",
      }}
      onMouseEnter={e => { if (!active) { (e.currentTarget as HTMLDivElement).style.background = "var(--bg3)"; (e.currentTarget as HTMLDivElement).style.color = "var(--tx)"; }}}
      onMouseLeave={e => { if (!active) { (e.currentTarget as HTMLDivElement).style.background = "transparent"; (e.currentTarget as HTMLDivElement).style.color = "var(--tx2)"; }}}
    >
      <span style={{ fontSize: 16, width: 20, textAlign: "center", flexShrink: 0 }}>{item.icon}</span>
      <span style={{ flex: 1 }}>{item.label}</span>
      {badge !== undefined && (
        <span style={{ background: "var(--pk)", color: "#fff", fontSize: 9, borderRadius: 8, padding: "1px 6px", fontWeight: 800 }}>
          {badge}
        </span>
      )}
    </div>
  );
}
