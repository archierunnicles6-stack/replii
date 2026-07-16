# Landed

Live AI interview coach — desktop app + marketing site.

## What it does

Landed is a **desktop application** for interviews:

- **Live overlay** — real-time coaching during interviews
- **Dashboard** — Activity, upcoming pre-interview briefs, session notes
- **Interview modes** — Behavioral, Technical, Offer & Salary, Panel & Final
- **Customize** — system prompts, playbooks, knowledge base
- **Settings & billing** — overlay display, languages, plans

## Marketing site

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

Deploy production:

```bash
npm run deploy:prod
```

## Desktop app

```bash
cd desktop
cp .env.example .env   # fill in keys
npm install
npm run dev
```

Or from the repo root: `npm run desktop:dev`

### Onboarding flow

| Step | Screen |
|------|--------|
| 1 | Welcome |
| 2 | Auth (email or Google via Supabase) |
| 3 | Profile setup |
| 4 | Role setup |
| 5 | Shortcut tutorial (`/try`) |
| 6 | Paywall (Stripe checkout) |
| 7 | Dashboard |

### Overlay shortcuts

- `⌘ Enter` — Assist
- `⌘ R` — Clear session
- `⌘ ← →` — Move overlay
- `⌘ \` — Hide / show

## Environment

Copy `.env.example` → `.env` at the repo root and `desktop/.env.example` → `desktop/.env`.

Required for production:

- **OpenAI** — `OPENAI_API_KEY` on the Next.js/Vercel server only (never in the desktop client)
- **Supabase** — URL, anon key, service role; run `supabase db push`
- **Stripe** — live secret key, webhook secret, and price IDs on Vercel
- **Google OAuth** — see comments in `.env.example`

## Release

```bash
# Build + install locally (Mac)
npm run local:setup

# Publish installers to GitHub Releases (Mac DMG + Windows Landed-Setup.exe)
git tag v0.1.1 && git push origin v0.1.1
```

Signed Mac builds: `desktop/build-release.command` (requires `desktop/.release-secrets.local`).

**Windows installer** (`Landed-Setup.exe`) must be built on Windows — NSIS does not run on macOS. Push `.github/workflows/desktop-release.yml`, then either tag a release or run **Actions → Desktop Release → Run workflow** with platform `windows` to replace an old zip with the NSIS installer.

### GitHub Actions secrets (desktop release)

Configure these in **Settings → Secrets and variables → Actions** before tagging a release:

| Secret | Purpose |
|--------|---------|
| `VITE_SUPABASE_URL` | Auth |
| `VITE_SUPABASE_ANON_KEY` | Auth |
| `VITE_GOOGLE_CLIENT_ID` | Google sign-in |
| `VITE_API_BASE_URL` | Billing + AI API (default: `https://landed-lac.vercel.app`) |
| `VITE_LEGAL_BASE_URL` | Legal pages (default: `https://landed-ai.com`) |

OpenAI, Stripe, and `ADMIN_EMAIL` stay on Vercel — desktop never ships secret API keys.

### Launch checklist

**Vercel (site + API)**

- [ ] Set all root `.env` vars on Vercel (OpenAI, Supabase, Stripe live keys + price IDs, `ADMIN_EMAIL`)
- [ ] `NEXT_PUBLIC_SITE_URL=https://landed-ai.com` and custom domain `landed-ai.com` on the project
- [ ] Stripe webhook → `https://landed-lac.vercel.app/api/webhooks/stripe` (live mode)
- [ ] `npm run deploy:prod` or push to `main` if connected to Vercel
- [ ] Verify `/download`, `/pricing`, `/app`, and legal pages load on `landed-ai.com`

**Supabase**

- [ ] `supabase db push` — migrations applied (includes billing-plan lock trigger)
- [ ] Google OAuth redirect: `https://<project>.supabase.co/auth/v1/callback`
- [ ] Redirect URLs include `http://127.0.0.1:42817/auth/callback` (desktop) and `https://landed-ai.com/auth/callback`

**Desktop**

- [ ] Fill `desktop/.env` with production `VITE_*` keys (match Vercel/Supabase)
- [ ] Set `VITE_ADMIN_EMAIL` for admin panel access
- [ ] Tag `v0.1.1` (or current `package.json` version) to trigger **Desktop Release** workflow
- [ ] Confirm GitHub Release has `Landed.dmg` and `Landed-Setup.exe`
- [ ] Mac public releases: sign+notarize locally with `npm run package:mac:release` (CI ships unsigned DMG)
- [ ] Test download buttons on the marketing site

**Smoke test**

- [ ] Sign up (email + Google) → permissions → try shortcuts → paywall → dashboard
- [ ] Start a session, overlay assist works, free quota drains, meeting saves to Activity
- [ ] Pro checkout + billing portal + screen-share hide toggle

## Stack

- **Site:** Next.js 15, React 19, Tailwind CSS, Supabase, Stripe
- **Desktop:** Electron, React, Vite, Zustand, Tailwind CSS
