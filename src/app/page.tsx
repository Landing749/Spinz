"use client";

import { useAuth }          from "@/hooks/useAuth";
import { useRealtimeData }  from "@/hooks/useRealtimeData";
import AuthPage             from "@/components/auth/AuthPage";
import AppLayout            from "@/components/layout/AppLayout";
import Spinner              from "@/components/ui/Spinner";

export default function Home() {
  const { user, loading, setUser } = useAuth();
  const data = useRealtimeData(user?.uid);

  /* ── Loading splash ──────────────────────────────────────────────────── */
  if (loading) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center gap-4"
           style={{ background: "var(--bg)" }}>
        <span style={{ fontSize: 52 }}>🏓</span>
        <span style={{
          fontFamily: "var(--font-display)",
          fontSize: 26,
          fontWeight: 900,
          letterSpacing: 5,
          color: "var(--cy)",
          textTransform: "uppercase",
        }}>
          SPINZ
        </span>
        <div className="flex items-center gap-2">
          <Spinner size={20} />
          <span style={{ fontSize: 12, color: "var(--muted)" }}>
            Initialising platform…
          </span>
        </div>
      </div>
    );
  }

  /* ── Auth gate ───────────────────────────────────────────────────────── */
  if (!user) return <AuthPage onAuth={setUser} />;

  /* ── App ─────────────────────────────────────────────────────────────── */
  return <AppLayout user={user} setUser={setUser} data={data} />;
}
