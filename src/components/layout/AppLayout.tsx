"use client";

import { useState }        from "react";
import { logOut }          from "@/lib/firebase";
import { getRankFromMMR }  from "@/lib/ranking";
import { useToast }        from "@/hooks/useToast";
import { ADMIN_ROLES }     from "@/constants";
import { Toaster }         from "@/components/ui";
import Avatar              from "@/components/ui/Avatar";
import RankBadge           from "@/components/ui/RankBadge";
import Sidebar             from "./Sidebar";
import Topbar              from "./Topbar";
import BottomNav           from "./BottomNav";
import Dashboard           from "@/components/dashboard/Dashboard";
import TournamentsPage     from "@/components/tournaments/TournamentsPage";
import LiveMatchesPage     from "@/components/matches/LiveMatchesPage";
import LeaderboardPage     from "@/components/leaderboard/LeaderboardPage";
import ProfilePage         from "@/components/profile/ProfilePage";
import ClubsPage           from "@/components/clubs/ClubsPage";
import AdminPage           from "@/components/admin/AdminPage";
import type { AppData, User } from "@/types";

export type ViewId =
  | "dashboard" | "tournaments" | "live"
  | "leaderboard" | "profile" | "clubs" | "admin";

export const NAV_ITEMS = [
  { id: "dashboard"   as ViewId, icon: "⚡", label: "Dashboard"   },
  { id: "tournaments" as ViewId, icon: "🏆", label: "Tournaments" },
  { id: "live"        as ViewId, icon: "🔴", label: "Live"        },
  { id: "leaderboard" as ViewId, icon: "🏅", label: "Leaderboard" },
  { id: "profile"     as ViewId, icon: "👤", label: "Profile"     },
  { id: "clubs"       as ViewId, icon: "🏢", label: "Clubs"       },
];

interface Props {
  user:    User;
  setUser: (u: User) => void;
  data:    AppData;
}

export default function AppLayout({ user, setUser, data }: Props) {
  const [view, setView]   = useState<ViewId>("dashboard");
  const { toasts, toast, removeToast } = useToast();
  const isAdmin = ADMIN_ROLES.includes(user.role);
  const allNav  = isAdmin ? [...NAV_ITEMS, { id: "admin" as ViewId, icon: "⚙️", label: "Admin" }] : NAV_ITEMS;
  const rank    = getRankFromMMR(user.mmr ?? 1000);
  const liveCount = Object.values(data.matches).filter(m => m.status === "live").length;

  async function handleSignOut() {
    await logOut();
  }

  function renderPage() {
    const props = { user, setUser, data, toast, setView };
    switch (view) {
      case "dashboard":   return <Dashboard    {...props} />;
      case "tournaments": return <TournamentsPage {...props} />;
      case "live":        return <LiveMatchesPage {...props} />;
      case "leaderboard": return <LeaderboardPage {...props} />;
      case "profile":     return <ProfilePage  {...props} />;
      case "clubs":       return <ClubsPage    {...props} />;
      case "admin":       return <AdminPage    {...props} />;
      default:            return <Dashboard    {...props} />;
    }
  }

  const currentNav = allNav.find(n => n.id === view);

  return (
    <div style={{ display: "flex", minHeight: "100vh", background: "var(--bg)" }}>
      {/* ── Sidebar (desktop) ─────────────────────────────── */}
      <Sidebar
        nav={allNav}
        activeView={view}
        setView={setView}
        user={user}
        rank={rank}
        liveCount={liveCount}
        onSignOut={handleSignOut}
      />

      {/* ── Main ─────────────────────────────────────────── */}
      <main style={{ marginLeft: 224, flex: 1, display: "flex", flexDirection: "column", minHeight: "100vh" }}>
        <Topbar
          title={`${currentNav?.icon ?? "⚡"} ${currentNav?.label ?? "Dashboard"}`}
          user={user}
          rank={rank}
          data={data}
          onProfileClick={() => setView("profile")}
        />
        <div style={{ flex: 1, overflowY: "auto" }}>{renderPage()}</div>
      </main>

      {/* ── Bottom nav (mobile) ───────────────────────────── */}
      <BottomNav nav={allNav.slice(0, 5)} activeView={view} setView={setView} />

      <Toaster toasts={toasts} remove={removeToast} />
    </div>
  );
}
