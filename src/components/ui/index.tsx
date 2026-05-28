"use client";

import React, { useEffect } from "react";
import { getRankFromMMR } from "@/lib/ranking";

// ── Spinner ───────────────────────────────────────────────────────────────────
interface SpinnerProps { size?: number; }
export function Spinner({ size = 20 }: SpinnerProps): React.ReactElement {
  return (
    <div
      style={{
        width: size, height: size,
        border: "2px solid var(--b2)",
        borderTopColor: "var(--cy)",
        borderRadius: "50%",
        animation: "spin 0.7s linear infinite",
        flexShrink: 0,
      }}
    />
  );
}

// ── Live badge ────────────────────────────────────────────────────────────────
export function LiveBadge(): React.ReactElement {
  return (
    <span style={{
      display: "inline-flex", alignItems: "center", gap: 5,
      background: "var(--pk-dim)", color: "var(--pk)",
      border: "1px solid rgba(255,61,113,.3)", borderRadius: 9999,
      padding: "2px 9px", fontSize: 10, fontWeight: 800, letterSpacing: 1,
    }}>
      <span className="live-dot" />
      LIVE
    </span>
  );
}

// ── Stat card ─────────────────────────────────────────────────────────────────
interface StatCardProps {
  value:    string | number;
  label:    string;
  sub?:     string;
  color?:   string;
  onClick?: () => void;
}
export function StatCard({ value, label, sub, color, onClick }: StatCardProps): React.ReactElement {
  return (
    <div
      onClick={onClick}
      style={{
        background: "var(--bg3)", border: "1px solid var(--b1)", borderRadius: 12,
        padding: "15px 18px", cursor: onClick ? "pointer" : "default",
        transition: "transform .2s",
      }}
      onMouseEnter={e => onClick && ((e.currentTarget as HTMLDivElement).style.transform = "translateY(-2px)")}
      onMouseLeave={e => onClick && ((e.currentTarget as HTMLDivElement).style.transform = "")}
    >
      <div style={{ fontFamily: "var(--font-display)", fontSize: 28, fontWeight: 900, lineHeight: 1, color: color ?? "var(--tx)" }}>
        {value}
      </div>
      <div style={{ fontSize: 10, color: "var(--muted)", marginTop: 3, textTransform: "uppercase", letterSpacing: 1 }}>
        {label}
      </div>
      {sub && <div style={{ fontSize: 12, color: "var(--muted)", marginTop: 6 }}>{sub}</div>}
    </div>
  );
}

// ── Tag ───────────────────────────────────────────────────────────────────────
type TagVariant = "cy" | "pk" | "gn" | "pu" | "yw" | "mu";
interface TagProps { children: React.ReactNode; variant?: TagVariant; className?: string; style?: React.CSSProperties; }
export function Tag({ children, variant = "mu", className = "", style }: TagProps): React.ReactElement {
  const styles: Record<TagVariant, React.CSSProperties> = {
    cy: { background: "var(--cy-dim)", color: "var(--cy)" },
    pk: { background: "var(--pk-dim)", color: "var(--pk)" },
    gn: { background: "var(--gn-dim)", color: "var(--gn)" },
    pu: { background: "var(--pu-dim)", color: "var(--pu)" },
    yw: { background: "rgba(251,191,36,.12)", color: "var(--yw)" },
    mu: { background: "var(--bg4)", color: "var(--muted)" },
  };
  return (
    <span className={className} style={{ ...style,
      display: "inline-flex", alignItems: "center", padding: "2px 7px",
      borderRadius: 4, fontSize: 10.5, fontWeight: 600, ...styles[variant],
    }}>
      {children}
    </span>
  );
}

// ── Modal ────────────────────────────────────────────────────────────────────
interface ModalProps {
  title:    string;
  onClose:  () => void;
  children: React.ReactNode;
  wide?:    boolean;
}
export function Modal({ title, onClose, children, wide = false }: ModalProps): React.ReactElement {
  return (
    <div
      style={{
        position: "fixed", inset: 0, background: "rgba(0,0,0,.75)",
        display: "flex", alignItems: "center", justifyContent: "center",
        zIndex: 9000, padding: 14, animation: "fade-in .15s",
      }}
      onClick={e => e.target === e.currentTarget && onClose()}
    >
      <div style={{
        background: "var(--bg2)", border: "1px solid var(--b2)", borderRadius: 16,
        padding: 26, width: "100%", maxWidth: wide ? 700 : 500,
        maxHeight: "90vh", overflowY: "auto",
      }}>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 18 }}>
          <span style={{ fontFamily: "var(--font-display)", fontSize: 18, fontWeight: 900 }}>{title}</span>
          <button onClick={onClose} style={{
            background: "var(--bg3)", border: "1px solid var(--b1)", borderRadius: 8,
            padding: 7, cursor: "pointer", color: "var(--tx2)", fontSize: 15, lineHeight: 1,
          }}>✕</button>
        </div>
        {children}
      </div>
    </div>
  );
}

// ── Toast ─────────────────────────────────────────────────────────────────────
import type { ToastItem } from "@/hooks/useToast";

interface ToastProps { toast: ToastItem; onClose: () => void; }
export function Toast({ toast: t, onClose }: ToastProps): React.ReactElement {
  useEffect(() => { const timer = setTimeout(onClose, 3200); return () => clearTimeout(timer); }, [onClose]);
  const icon  = t.type === "ok" ? "✓" : t.type === "err" ? "✕" : "ℹ";
  const color = t.type === "ok" ? "var(--gn)" : t.type === "err" ? "var(--pk)" : "var(--cy)";
  const bdr   = t.type === "ok" ? "rgba(0,255,136,.35)" : t.type === "err" ? "rgba(255,61,113,.35)" : "rgba(0,229,255,.35)";
  return (
    <div style={{
      background: "var(--bg3)", border: `1px solid ${bdr}`, borderRadius: 8,
      padding: "11px 16px", display: "flex", alignItems: "center", gap: 9,
      boxShadow: "0 8px 32px rgba(0,0,0,.5)", maxWidth: 320, animation: "slide-up .2s",
    }}>
      <span style={{ color, fontWeight: 800, flexShrink: 0 }}>{icon}</span>
      <span style={{ fontSize: 13.5, flex: 1 }}>{t.msg}</span>
      <button onClick={onClose} style={{ background: "none", border: "none", cursor: "pointer", color: "var(--muted)", fontSize: 12, flexShrink: 0 }}>✕</button>
    </div>
  );
}

export function Toaster({ toasts, remove }: { toasts: ToastItem[]; remove: (id: string) => void }): React.ReactElement {
  return (
    <div style={{ position: "fixed", bottom: 18, right: 18, zIndex: 9999, display: "flex", flexDirection: "column", gap: 8 }}>
      {toasts.map(t => <Toast key={t.id} toast={t} onClose={() => remove(t.id)} />)}
    </div>
  );
}

// ── Rating graph ──────────────────────────────────────────────────────────────
interface RatingGraphProps { history: number[]; height?: number; }
export function RatingGraph({ history, height = 100 }: RatingGraphProps): React.ReactElement {
  const h   = history.length ? history : [1000, 1050, 980, 1100, 1200, 1180, 1260];
  const mx  = Math.max(...h), mn = Math.min(...h), rng = mx - mn || 1;
  return (
    <div style={{
      background: "var(--bg3)", border: "1px solid var(--b1)", borderRadius: 8,
      padding: 12, height, display: "flex", alignItems: "flex-end", gap: 2, overflow: "hidden",
    }}>
      {h.slice(-28).map((v, i) => {
        const r = getRankFromMMR(v);
        const pct = ((v - mn) / rng) * 100;
        return (
          <div
            key={i}
            className="rating-bar"
            style={{
              flex: 1, minWidth: 3, borderRadius: "2px 2px 0 0",
              height: `${Math.max(pct, 4)}%`,
              background: r.color,
              opacity: 0.4 + (i / h.length) * 0.6,
            }}
          />
        );
      })}
    </div>
  );
}

// ── Barrel ────────────────────────────────────────────────────────────────────
export { default as RankBadge } from "./RankBadge";
export { default as Avatar }    from "./Avatar";
export default Spinner;
