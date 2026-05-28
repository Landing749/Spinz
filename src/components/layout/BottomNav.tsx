"use client";

import type { ViewId } from "./AppLayout";

interface NavItem { id: ViewId; icon: string; label: string; }

interface Props {
  nav:        NavItem[];
  activeView: ViewId;
  setView:    (v: ViewId) => void;
}

export default function BottomNav({ nav, activeView, setView }: Props) {
  return (
    <nav style={{
      display: "none",
      position: "fixed", bottom: 0, left: 0, right: 0,
      background: "var(--bg2)", borderTop: "1px solid var(--b1)",
      zIndex: 200, paddingBottom: "max(8px, env(safe-area-inset-bottom))",
    }}
    className="bottom-nav-mobile"
    >
      <style>{`
        @media (max-width: 800px) {
          .bottom-nav-mobile { display: block !important; }
          .main-with-sidebar { margin-left: 0 !important; }
        }
      `}</style>
      <div style={{ display: "flex", justifyContent: "space-around" }}>
        {nav.map(item => {
          const active = activeView === item.id;
          return (
            <button
              key={item.id}
              onClick={() => setView(item.id)}
              style={{
                display: "flex", flexDirection: "column", alignItems: "center", gap: 2,
                padding: "6px 12px", background: "none", border: "none", cursor: "pointer",
                color: active ? "var(--cy)" : "var(--muted)", minWidth: 50,
                fontFamily: "var(--font-body)", fontSize: 10,
              }}
            >
              <span style={{ fontSize: 19 }}>{item.icon}</span>
              <span>{item.label}</span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}
