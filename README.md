# 🏓 SPINZ — Competitive Table Tennis Platform

A full-stack, production-ready competitive table tennis ecosystem built with
**Next.js 14 App Router**, **Firebase RTDB + Auth**, **Cloudinary**, and
deployed to **GitHub Pages** via GitHub Actions.

---

## ⚡ Quick Start

```bash
git clone https://github.com/YOUR_USERNAME/spinz-platform
cd spinz-platform
npm install
cp .env.example .env.local   # fill in your values
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

---

## 🔐 Environment Variables

Copy `.env.example` → `.env.local` and fill in your values.

| Variable | Value |
|---|---|
| `NEXT_PUBLIC_FIREBASE_API_KEY` | From Firebase console |
| `NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN` | `*.firebaseapp.com` |
| `NEXT_PUBLIC_FIREBASE_DATABASE_URL` | `https://*.firebaseio.com` |
| `NEXT_PUBLIC_FIREBASE_PROJECT_ID` | Firebase project ID |
| `NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET` | `*.firebasestorage.app` |
| `NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID` | Numeric sender ID |
| `NEXT_PUBLIC_FIREBASE_APP_ID` | Firebase App ID |
| `NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME` | Cloudinary cloud name |
| `NEXT_PUBLIC_CLOUDINARY_UPLOAD_PRESET` | Unsigned upload preset |
| `NEXT_PUBLIC_BASE_PATH` | Leave blank for local dev |

---

## 🚀 GitHub Pages Deployment

### 1 — Enable GitHub Pages

Go to your repo → **Settings → Pages → Source → GitHub Actions**.

### 2 — Add Repository Secrets

Go to **Settings → Secrets and variables → Actions → New repository secret**
and add every variable from the table above (without the `NEXT_PUBLIC_` prefix
is fine as secret names, but the workflow maps them with that prefix).

### 3 — Push to `main`

The `deploy.yml` workflow triggers automatically on every push to `main`.
It will:

1. Install dependencies (`npm ci`)
2. Run `next build` → outputs static files to `./out`
3. Upload `./out` as a Pages artifact
4. Deploy to `https://YOUR_USERNAME.github.io/spinz-platform/`

### 4 — Base Path

The `actions/configure-pages` step automatically resolves the correct
`basePath` for your repo and passes it as `NEXT_PUBLIC_BASE_PATH` to
`next build`. You don't need to set this manually.

---

## 📁 Project Structure

```
src/
├── app/
│   ├── layout.tsx          Root HTML shell + metadata
│   ├── page.tsx            Auth gate → AppLayout
│   └── globals.css         Design tokens + Tailwind base
│
├── components/
│   ├── ui/                 Shared primitives
│   │   ├── RankBadge.tsx   Glowing rank chip
│   │   ├── Avatar.tsx      Image or initials avatar
│   │   ├── Spinner.tsx     Loading spinner
│   │   └── index.ts        Spinner, Toast, Modal, Tag, LiveBadge,
│   │                       StatCard, RatingGraph, Toaster
│   │
│   ├── layout/
│   │   ├── AppLayout.tsx   Route switcher + toast wiring
│   │   ├── Sidebar.tsx     Desktop nav
│   │   ├── Topbar.tsx      Header + notifications
│   │   └── BottomNav.tsx   Mobile tab bar
│   │
│   ├── auth/
│   │   └── AuthPage.tsx    Email + Google sign-in/register
│   │
│   ├── dashboard/
│   │   └── Dashboard.tsx   Hero card, live feed, top players
│   │
│   ├── tournaments/
│   │   ├── TournamentsPage.tsx   Browse / create
│   │   └── TournamentDetail.tsx  Overview, bracket, players, admin
│   │                             + BracketView, TournamentAdmin,
│   │                               ScoreEditor
│   │
│   ├── matches/
│   │   └── LiveMatchesPage.tsx   Live feed + MatchDetailPage
│   │
│   ├── leaderboard/
│   │   └── LeaderboardPage.tsx   Global / seasonal / club
│   │
│   ├── profile/
│   │   └── ProfilePage.tsx       Stats, matches, rating, journey
│   │
│   ├── clubs/
│   │   └── ClubsPage.tsx         Browse, create, join, view
│   │
│   └── admin/
│       └── AdminPage.tsx         Users, matches, distribution
│
├── hooks/
│   ├── useAuth.ts          Firebase onAuthStateChanged wrapper
│   ├── useRealtimeData.ts  All RTDB subscriptions in one hook
│   └── useToast.ts         Toast queue
│
├── lib/
│   ├── firebase.ts         Singleton init + typed helpers
│   ├── cloudinary.ts       Unsigned image upload
│   ├── ranking.ts          getRankFromMMR, calcMMRDelta, eligibility
│   ├── bracket.ts          buildSingleElimination, buildRoundRobin
│   └── utils.ts            uid6, timeAgo, fmtDate, initials, etc.
│
├── types/
│   └── index.ts            All domain TypeScript interfaces
│
└── constants/
    └── index.ts            RANKS, DIVISIONS, ROLES, formats, etc.
```

---

## 🗄️ Firebase RTDB Schema

```
/users/{uid}                  User profile + MMR + role
/rankings/{uid}               Public leaderboard entry
/tournaments/{id}             Tournament + participants + bracket
/matches/{id}                 Live / completed match
/clubs/{id}                   Club + members
/notifications/{uid}/{id}     Per-user notifications
```

---

## 🏅 Ranking System

| Rank | MMR Range | Tier |
|------|-----------|------|
| Beginner | 0 – 799 | 0 |
| D− / D / D+ | 800 – 1299 | 1 |
| C− / C / C+ | 1300 – 1749 | 2 |
| B− / B / B+ | 1750 – 2199 | 3 |
| A− / A | 2200 – 2599 | 4 |
| A+ | 2600+ | 5 |

MMR changes use a modified Elo formula with dominance multipliers,
upset bonuses, and a provisional K-factor for new players. Players only
see visible rank names — raw MMR is hidden from the public UI.

---

## 🛡️ Tournament Division Restrictions

| Division | Allowed Tiers |
|----------|---------------|
| Beginner | 0 only |
| D Division | 1 only |
| C Division | 2 only |
| B Division | 3 only |
| A Division | 4, 5 |
| Open | All |

Once a player reaches C rank, they can never enter D or Beginner
tournaments again. The eligibility check runs at registration time.

---

## 👥 Roles

| Role | Capabilities |
|------|-------------|
| `super_admin` | Everything |
| `tournament_manager` | Create/manage tournaments, score matches |
| `coach` | View player stats, add training notes |
| `club_admin` | Create clubs, manage roster |
| `player` | Register, play, view |
| `spectator` | View only |

---

## 🔧 Scripts

| Command | Description |
|---------|-------------|
| `npm run dev` | Start local dev server |
| `npm run build` | Static export to `./out` |
| `npm run lint` | ESLint |
| `npm run type-check` | TypeScript check (no emit) |
