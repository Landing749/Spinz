"use client";

import { useState }       from "react";
import { dbUpdate }       from "@/lib/firebase";
import { timeAgo }        from "@/lib/utils";
import Avatar             from "@/components/ui/Avatar";
import RankBadge          from "@/components/ui/RankBadge";
import type { AppData, RankTier, User } from "@/types";

interface Props {
  title:          string;
  user:           User;
  rank:           RankTier;
  data:           AppData;
  onProfileClick: () => void;
}

export default function Topbar({ title, user, rank, data, onProfileClick }: Props) {
  const [notifOpen, setNotifOpen] = useState(false);

  const notifs     = Object.values(data.notifications?.[user.uid] ?? {})
    .sort((a, b) => b.ts - a.ts).slice(0, 12);
  const unread     = notifs.filter(n => !n.read).length;
  const liveCount  = Object.values(data.matches).filter(m => m.status === "live").length;

  async function markAll() {
    const updates: Record<string, boolean> = {};
    notifs.filter(n => !n.read).forEach(n => { updates[`${n.id}/read`] = true; });
    if (Object.keys(updates).length)
      await dbUpdate(`notifications/${user.uid}`, updates as Record<string, unknown>);
  }

  return (
    <header style={{
      height: 54, background: "var(--bg2)", borderBottom: "1px solid var(--b1)",
      display: "flex", alignItems: "center", justifyContent: "space-between",
      padding: "0 22px", position: "sticky", top: 0, zIndex: 100,
    }}>
      {/* Page title */}
      <span style={{ fontFamily: "var(--font-display)", fontSize: 15, fontWeight: 800, letterSpacing: 1.5, textTransform: "uppercase" }}>
        {title}
      </span>

      {/* Right cluster */}
      <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
        {/* Live indicator */}
        {liveCount > 0 && (
          <div style={{ display: "flex", alignItems: "center", gap: 5 }}>
            <span style={{ width: 7, height: 7, borderRadius: "50%", background: "var(--pk)", display: "inline-block", animation: "pulse 1.4s infinite" }} />
            <span style={{ fontSize: 11, color: "var(--muted)" }}>{liveCount} live</span>
          </div>
        )}

        {/* Notifications */}
        <div style={{ position: "relative" }}>
          <button
            onClick={() => setNotifOpen(o => !o)}
            style={{ background: "var(--bg3)", border: "1px solid var(--b1)", borderRadius: 8, padding: 7, cursor: "pointer", fontSize: 15, lineHeight: 1, display: "inline-flex" }}
          >
            🔔
          </button>
          {unread > 0 && (
            <div style={{ position: "absolute", top: -3, right: -3, background: "var(--pk)", color: "#fff", fontSize: 9, fontWeight: 800, borderRadius: "50%", width: 14, height: 14, display: "flex", alignItems: "center", justifyContent: "center" }}>
              {unread}
            </div>
          )}
          {notifOpen && (
            <div style={{
              position: "absolute", top: "calc(100% + 6px)", right: 0, width: 320,
              background: "var(--bg2)", border: "1px solid var(--b2)", borderRadius: 12,
              boxShadow: "0 8px 32px rgba(0,0,0,.5)", zIndex: 9000, overflow: "hidden",
            }}>
              <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "11px 14px", borderBottom: "1px solid var(--b1)" }}>
                <span style={{ fontFamily: "var(--font-display)", fontSize: 14, fontWeight: 800 }}>Notifications</span>
                <button onClick={markAll} style={{ background: "none", border: "1px solid var(--b1)", borderRadius: 6, padding: "3px 8px", cursor: "pointer", fontSize: 11, color: "var(--muted)", fontFamily: "var(--font-body)" }}>
                  Mark all read
                </button>
              </div>
              {notifs.length === 0 ? (
                <div style={{ padding: "24px 14px", textAlign: "center", color: "var(--muted)", fontSize: 13 }}>
                  No notifications
                </div>
              ) : notifs.map(n => (
                <div
                  key={n.id}
                  style={{
                    display: "flex", gap: 10, padding: "11px 14px",
                    borderBottom: "1px solid var(--b1)", cursor: "pointer",
                    background: !n.read ? "rgba(0,229,255,0.04)" : "transparent",
                  }}
                >
                  <span style={{ fontSize: 18, flexShrink: 0 }}>{n.icon ?? "🔔"}</span>
                  <div style={{ flex: 1 }}>
                    <div style={{ fontSize: 13, fontWeight: 700 }}>{n.title}</div>
                    <div style={{ fontSize: 12, color: "var(--muted)" }}>{n.body}</div>
                  </div>
                  <div style={{ fontSize: 11, color: "var(--muted)", flexShrink: 0 }}>{timeAgo(n.ts)}</div>
                </div>
              ))}
            </div>
          )}
        </div>

        <RankBadge mmr={user.mmr ?? 1000} size="sm" />

        <Avatar
          src={user.avatar}
          name={user.displayName ?? "Player"}
          size={30}
          style={{ cursor: "pointer", border: `2px solid ${rank.color}44` }}
          onClick={onProfileClick}
        />
      </div>
    </header>
  );
}
