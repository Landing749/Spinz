import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  darkMode: "class",
  theme: {
    extend: {
      // ── Brand colours ────────────────────────────────────
      colors: {
        bg: {
          DEFAULT: "#05050d",
          2: "#090916",
          3: "#0e0e22",
          4: "#131330",
        },
        border: {
          DEFAULT: "#16163a",
          2: "#1f1f48",
          3: "#282860",
        },
        tx: {
          DEFAULT: "#e8e8f8",
          2: "#a0a0c0",
          muted: "#58587a",
          muted2: "#3a3a58",
        },
        cy:  { DEFAULT: "#00e5ff", dim: "rgba(0,229,255,0.12)" },
        pk:  { DEFAULT: "#ff3d71", dim: "rgba(255,61,113,0.12)" },
        gn:  { DEFAULT: "#00ff88", dim: "rgba(0,255,136,0.12)" },
        pu:  { DEFAULT: "#b44fff", dim: "rgba(180,79,255,0.12)" },
        yw:  { DEFAULT: "#fbbf24", dim: "rgba(251,191,36,0.12)" },
        // Rank tier colours
        rank: {
          beginner: "#94a3b8",
          d:  "#f97316",
          c:  "#f59e0b",
          b:  "#10b981",
          a:  "#0ea5e9",
          aplus: "#c084fc",
        },
      },
      // ── Typography ───────────────────────────────────────
      fontFamily: {
        display: ["var(--font-display)", "system-ui", "sans-serif"],
        body:    ["var(--font-body)",    "system-ui", "sans-serif"],
      },
      // ── Border radius ────────────────────────────────────
      borderRadius: {
        sm:  "6px",
        DEFAULT: "8px",
        lg:  "12px",
        xl:  "16px",
        "2xl": "20px",
      },
      // ── Box shadow (glow effects) ─────────────────────────
      boxShadow: {
        "glow-cy":  "0 0 20px rgba(0,229,255,0.15)",
        "glow-pk":  "0 0 20px rgba(255,61,113,0.15)",
        "glow-gn":  "0 0 20px rgba(0,255,136,0.15)",
        "glow-pu":  "0 0 20px rgba(180,79,255,0.15)",
        "rank-badge": "0 0 8px var(--rank-glow)",
      },
      // ── Animation ────────────────────────────────────────
      keyframes: {
        pulse: {
          "0%, 100%": { opacity: "1",   transform: "scale(1)"   },
          "50%":       { opacity: "0.5", transform: "scale(0.8)" },
        },
        spin: {
          to: { transform: "rotate(360deg)" },
        },
        "slide-up": {
          from: { opacity: "0", transform: "translateY(12px)" },
          to:   { opacity: "1", transform: "translateY(0)"     },
        },
        "fade-in": {
          from: { opacity: "0" },
          to:   { opacity: "1" },
        },
      },
      animation: {
        pulse:     "pulse 1.4s ease-in-out infinite",
        "spin-slow": "spin 0.7s linear infinite",
        "slide-up": "slide-up 0.2s ease-out",
        "fade-in":  "fade-in 0.15s ease-out",
      },
    },
  },
  plugins: [],
};

export default config;
