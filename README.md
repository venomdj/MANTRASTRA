# CHAYAN

Placement readiness and drive management platform for **Madan Mohan Malaviya University of Technology (MMMUT)**.

## Portals & Features
- **Public:** Product overview, interactive eligibility preview, role entry points, registration (`Student` / `Company`; `Admin / T&P` is provisioned-only).
- **Student:** Academic profile, 4-condition eligibility breakdown (listing every failed check), single-apply drive flow, application tracker, Readiness Quest (`40% skill tree + 20% profile + 25% mock interviews + 15% activity`, `150 XP` daily cap, `level = 1 + floor(totalXp / 200)`), season leaderboard, interview experiences, notifications.
- **Company:** Organisation profile, verification status gate, drive submission for Admin/T&P review, applicants scoped to own drives, shortlist recommendations & round feedback.
- **Admin / T&P:** Company verification, drive approval/publishing/closing, eligibility preview, CSV shortlist export, trigger-based automation simulation log, round-result confirmation, experience moderation (`+40 XP` once on approval), Recharts analytics, reports.

## Themes
- **Day — Arctic Ice:** `#E6F8FF`, `#A9E4F7`, `#4DB6D6`, `#1E7EA0`, `#104E6F`, `#0B2A3D`
- **Night — Cherry Cola:** `#2B010B`, `#540012`, `#8F001A`, `#D4193C`, `#FF6B7A`, `#FFE7EA`

## Run Locally
```bash
npm install
npm run dev      # http://localhost:3000
npm run lint     # tsc --noEmit
npm run build    # vite build
npx tsx src/domain/calculations.test.ts
```

> **Demo notice:** All seeded accounts, drives, notifications, and analytics run locally in a fictional client-side demo store (`3` companies, `5` drives, `30` students). Connect Supabase Auth/PostgreSQL/RLS/Storage/`pg_cron` behind `src/services/store.ts` for production.
