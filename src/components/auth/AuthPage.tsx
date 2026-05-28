"use client";

import { useState }      from "react";
import { signInEmail, registerEmail, signInGoogle, dbSet, dbGet } from "@/lib/firebase";
import { ROLES, ROLE_LABELS, DEFAULT_MMR } from "@/constants";
import { Spinner }       from "@/components/ui";
import type { User }     from "@/types";

interface Props { onAuth: (u: User) => void; }

export default function AuthPage({ onAuth }: Props) {
  const [mode, setMode]   = useState<"login" | "register">("login");
  const [name, setName]   = useState("");
  const [email, setEmail] = useState("");
  const [pass, setPass]   = useState("");
  const [role, setRole]   = useState<User["role"]>("player");
  const [loading, setL]   = useState(false);
  const [err, setErr]     = useState("");

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setL(true); setErr("");
    try {
      if (mode === "login") {
        const cred = await signInEmail(email, pass);
        const existing = await dbGet<User>(`users/${cred.user.uid}`);
        if (existing) onAuth(existing);
      } else {
        const cred = await registerEmail(email, pass);
        const newUser: User = {
          uid: cred.user.uid, email, displayName: name || email.split("@")[0],
          role, mmr: DEFAULT_MMR, peakMmr: DEFAULT_MMR,
          wins: 0, losses: 0, streak: 0, bestStreak: 0,
          clubId: null, avatar: null, region: "",
          ratingHistory: [DEFAULT_MMR], createdAt: Date.now(),
        };
        await dbSet(`users/${newUser.uid}`, newUser);
        await dbSet(`rankings/${newUser.uid}`, {
          uid: newUser.uid, displayName: newUser.displayName,
          mmr: DEFAULT_MMR, wins: 0, losses: 0, rank: "Beginner",
          avatar: null, updatedAt: Date.now(),
        });
        onAuth(newUser);
      }
    } catch (er: unknown) {
      const msg = er instanceof Error ? er.message : String(er);
      setErr(msg.replace("Firebase: ", "").replace(/\s*\(.*\)/, "").trim());
    } finally { setL(false); }
  }

  async function handleGoogle() {
    setL(true); setErr("");
    try {
      const cred     = await signInGoogle();
      const existing = await dbGet<User>(`users/${cred.user.uid}`);
      if (existing) { onAuth(existing); return; }
      const newUser: User = {
        uid: cred.user.uid, email: cred.user.email ?? "",
        displayName: cred.user.displayName ?? "Player",
        role: "player", mmr: DEFAULT_MMR, peakMmr: DEFAULT_MMR,
        wins: 0, losses: 0, streak: 0, bestStreak: 0,
        clubId: null, avatar: cred.user.photoURL ?? null,
        region: "", ratingHistory: [DEFAULT_MMR], createdAt: Date.now(),
      };
      await dbSet(`users/${newUser.uid}`, newUser);
      await dbSet(`rankings/${newUser.uid}`, {
        uid: newUser.uid, displayName: newUser.displayName,
        mmr: DEFAULT_MMR, wins: 0, losses: 0, rank: "Beginner",
        avatar: newUser.avatar, updatedAt: Date.now(),
      });
      onAuth(newUser);
    } catch (er: unknown) {
      const msg = er instanceof Error ? er.message : String(er);
      setErr(msg);
    } finally { setL(false); }
  }

  const inp: React.CSSProperties = {
    width: "100%", background: "var(--bg3)", border: "1px solid var(--b1)",
    borderRadius: 8, padding: "9px 13px", color: "var(--tx)", fontSize: 13.5,
    fontFamily: "var(--font-body)", outline: "none",
  };
  const lbl: React.CSSProperties = {
    fontSize: 11, fontWeight: 600, color: "var(--muted)", letterSpacing: 0.5,
    textTransform: "uppercase", display: "block", marginBottom: 5,
  };

  return (
    <div style={{ minHeight: "100vh", display: "flex", alignItems: "center", justifyContent: "center", background: "var(--bg)", position: "relative", overflow: "hidden" }}>
      {/* Background radial glows */}
      <div style={{ position: "absolute", inset: 0, background: "radial-gradient(ellipse at 15% 25%, rgba(0,229,255,.06) 0%, transparent 50%), radial-gradient(ellipse at 85% 75%, rgba(180,79,255,.06) 0%, transparent 50%)", pointerEvents: "none" }} />

      <div style={{ background: "var(--bg2)", border: "1px solid var(--b2)", borderRadius: 16, padding: 36, width: "100%", maxWidth: 420, zIndex: 1 }}>
        {/* Logo */}
        <div style={{ textAlign: "center", marginBottom: 28 }}>
          <div style={{ fontSize: 48, marginBottom: 4 }}>🏓</div>
          <div style={{ fontFamily: "var(--font-display)", fontSize: 26, fontWeight: 900, color: "var(--cy)", letterSpacing: 4 }}>SPINZ</div>
          <div style={{ fontSize: 9, color: "var(--muted)", letterSpacing: 3, marginTop: 2, textTransform: "uppercase" }}>Competitive Table Tennis Platform</div>
        </div>

        {/* Mode tabs */}
        <div style={{ display: "flex", borderBottom: "1px solid var(--b1)", marginBottom: 18 }}>
          {(["login", "register"] as const).map(m => (
            <button key={m} onClick={() => { setMode(m); setErr(""); }}
              style={{ flex: 1, background: "none", border: "none", borderBottom: `2px solid ${mode === m ? "var(--cy)" : "transparent"}`, padding: "9px 0", cursor: "pointer", fontSize: 13.5, fontWeight: 500, color: mode === m ? "var(--cy)" : "var(--tx2)", fontFamily: "var(--font-body)", transition: "all .15s" }}>
              {m === "login" ? "Sign In" : "Create Account"}
            </button>
          ))}
        </div>

        <form onSubmit={handleSubmit}>
          {mode === "register" && <>
            <div style={{ marginBottom: 14 }}>
              <label style={lbl}>Display Name</label>
              <input style={inp} placeholder="Your competitive name" value={name} onChange={e => setName(e.target.value)} required />
            </div>
            <div style={{ marginBottom: 14 }}>
              <label style={lbl}>Role</label>
              <select style={{ ...inp, cursor: "pointer" }} value={role} onChange={e => setRole(e.target.value as User["role"])}>
                {ROLES.map(r => <option key={r} value={r}>{ROLE_LABELS[r]}</option>)}
              </select>
            </div>
          </>}

          <div style={{ marginBottom: 14 }}>
            <label style={lbl}>Email</label>
            <input style={inp} type="email" placeholder="you@email.com" value={email} onChange={e => setEmail(e.target.value)} required />
          </div>
          <div style={{ marginBottom: 14 }}>
            <label style={lbl}>Password</label>
            <input style={inp} type="password" placeholder="••••••••" value={pass} onChange={e => setPass(e.target.value)} required />
          </div>

          {err && (
            <div style={{ background: "var(--pk-dim)", border: "1px solid rgba(255,61,113,.3)", borderRadius: 8, padding: "8px 11px", fontSize: 12, color: "var(--pk)", marginBottom: 12 }}>
              {err}
            </div>
          )}

          <Btn type="submit" disabled={loading} primary>
            {loading ? <Spinner size={18} /> : mode === "login" ? "Sign In →" : "Create Account →"}
          </Btn>
        </form>

        <Divider />
        <Btn onClick={handleGoogle} disabled={loading}>
          <span>🇬</span> Continue with Google
        </Btn>
      </div>
    </div>
  );
}

function Btn({ children, primary, disabled, onClick, type }: {
  children: React.ReactNode; primary?: boolean; disabled?: boolean;
  onClick?: () => void; type?: "submit" | "button";
}) {
  return (
    <button
      type={type ?? "button"}
      onClick={onClick}
      disabled={disabled}
      style={{
        width: "100%", display: "flex", alignItems: "center", justifyContent: "center", gap: 6,
        padding: "11px 22px", borderRadius: 8, fontSize: 15, fontWeight: primary ? 800 : 600,
        cursor: disabled ? "not-allowed" : "pointer", border: "none",
        fontFamily: "var(--font-display)", letterSpacing: primary ? 0.5 : 0,
        background: primary ? "var(--cy)" : "var(--bg3)",
        color: primary ? "#04040c" : "var(--tx)",
        opacity: disabled ? 0.5 : 1,
        ...(primary ? {} : { border: "1px solid var(--b2)" }),
      }}
    >
      {children}
    </button>
  );
}

function Divider() {
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 12, margin: "14px 0" }}>
      <div style={{ flex: 1, height: 1, background: "var(--b1)" }} />
      <span style={{ fontSize: 11, color: "var(--muted)" }}>OR</span>
      <div style={{ flex: 1, height: 1, background: "var(--b1)" }} />
    </div>
  );
}
