# MAZAL Community / GN Club — Next.js Site

## 1. Overview

This repo is a Next.js 14 (App Router, TypeScript) marketing site serving two related brands from one codebase: **MAZAL**, a Philippine crypto/gold trading community (free to join, with free lessons, and a funded account needed for analyst setups and mentorship), and **GN Club**, the Web3 community/events agency that powers MAZAL and pitches brand partnerships. It also hosts two Facebook-ad landing pages (`/workshop`, `/live`) built to drive sign-ups for MAZAL's beginner trading workshop and weekly live Saturday session. The audience is threefold: prospective MAZAL community members (beginners and traders) landing on the homepage, brands/communities considering a partnership landing on `/gn-club`, and Facebook-ad traffic landing directly on `/workshop` or `/live` to fill out a sign-up form.

## 2. Stack

- **Framework**: Next.js 14.2.15, App Router, TypeScript, React 18.3 (`package.json`).
- **Styling**: a single hand-written `app/globals.css` (510 lines, no Tailwind/CSS framework) — CSS custom properties for theme tokens, `prefers-reduced-motion`/`prefers-reduced-transparency` handled explicitly, `IntersectionObserver`-driven scroll-reveal (`components/Reveal.tsx`) and per-word text animation (`components/Words.tsx`).
- **Key libraries**: none beyond `next`/`react`/`react-dom` — no UI kit, no animation library (GSAP/Framer), no form library, no analytics SDK visible in the code.
- **Backend/CMS**: no CMS — all copy is hardcoded in `.tsx` files. One real API route, `app/api/workshop-signup/route.ts`, validates the sign-up form server-side but is a **placeholder**: it only `console.log`s the submission and returns `{ ok: true }`; it does not persist form data or the uploaded proof-of-deposit file anywhere (Google Sheet / Formspree / Supabase are still an open decision — see `PLAN.md`).
- **Hosting**: deployed on Vercel — project `mazal-website`, org `theodore-von-joshua-bunquins-projects` (`.vercel/project.json`). `.env.local` currently holds only a Vercel OIDC token, no app secrets/env vars.
- **Fonts**: `next/font` families: Manrope (body), Josefin Sans Light caps (titles), Poppins (UI). The original owner-supplied `public/assets/fonts/asset-001.woff2`…`asset-005.woff2` stay in the repo, unreferenced.

## 3. Structure

### Routes (`app/`)

| Route | File | Description |
|---|---|---|
| `/` | `app/page.tsx` | MAZAL homepage — Nav, Hero, About, Highlights (event aftermovies), Benefits, Performance, Partners, Testimonials, FAQ, CTA, Footer. |
| `/gn-club` | `app/gn-club/page.tsx` | GN Club agency/portfolio page — hero, scrolling stat ticker, 11-item portfolio of past events, "why partner with us," partner-inquiry CTA, mini footer. |
| `/workshop` | `app/workshop/page.tsx` | **Redirects to `/` for now ([#28](https://github.com/BunquinTheodore/mazal-website/issues/28)).** Facebook-ad landing page for the free beginner trading workshop; full funnel: hero → key message → who it's for → what you'll learn → photo gallery → how it works → perks → sign-up form → FAQ → repeat CTA → risk disclaimer; sticky mobile "Join Now" bar. |
| `/live` | `app/live/page.tsx` | **Redirects to `/` for now (#28).** Shorter landing page for the weekly Saturday live trading session; same funnel pattern minus "who it's for," "how it works," and "perks," plus a schedule block. |
| `/discord`, `/api/discord/*` | `app/discord/page.tsx`, `lib/discordJoin.ts` | "join with discord": adds a visitor to the Mazal server after they press Authorize. Shows the normal invite until its keys are set. Set-up: `docs/discord-bot-setup.md`. |
| `/lessons` | `app/lessons/page.tsx`, `lib/lessons.ts` | The 14 free lessons of the kit. The PDFs are in `public/lessons/`. |
| `/stop`, `/api/stop` | `app/stop/page.tsx`, `app/api/stop/route.ts` | Takes someone off the mailing list, from the link in the kit email. |
| `/api/mazal-signup` | `app/api/mazal-signup/route.ts` | The homepage forms. Claiming the kit saves the person in Resend and sends the kit email. The emails after it: `docs/email-automation.md`. |
| `/api/workshop-signup` | `app/api/workshop-signup/route.ts` | `POST` handler for both sign-up forms — server-side validation + honeypot spam check, logs metadata, does not persist data (placeholder, see Stack). |
| `/check`, `/api/check`, `/api/event` | `next.config.mjs` rewrites | The Money Check quiz. It is built in `waitlist/` and served under this domain (assets come through `/early-assets`). Set `CHECK_ORIGIN` at build time for a deploy; development uses `http://localhost:3008`. Run both apps with `npm run dev`: this one on port 3001 (`npm run dev -- -p 3001`) and `waitlist/` on 3008. |

`app/layout.tsx` is the root layout (sets default `<title>`/`<meta description>`, renders the animated background orbs). `/gn-club`, `/workshop`, `/live` each override `metadata` in their own `page.tsx`.

### Key component directories

- `components/*.tsx` — one component per MAZAL homepage section (`Hero`, `About`, `Highlights`, `Benefits`, `Performance`, `Partners`, `Testimonials`, `FAQ`, `CTA`, `Footer`, `Nav`), plus shared primitives `Reveal.tsx` (scroll-reveal), `Words.tsx` (per-word span splitting for the headline animation), `Counter.tsx` (animated stat counter), `AutoVideo.tsx` (plays/pauses video on scroll into view), `PoweredChip.tsx`.
- `components/gn/*.tsx` — GN Club page sections: `GNHero`, `GNTicker`, `GNPortfolio`, `GNWhy`, `GNPartnerCTA`, `GNFooter`.
- `components/workshop/*.tsx` — shared building blocks for `/workshop` and `/live`: `WorkshopHero`, `WhoItsFor`, `WhatYoullLearn`, `PhotoGallery` (renders dashed-border placeholder boxes, no real photos yet), `HowItWorks`, `Perks`, `SignupForm`, `WorkshopFAQ`, `StickyJoinBar`, `RiskDisclaimer`.
- `public/assets/images/` (94 files) and `public/assets/fonts/` — real site assets, extracted from the original single-file HTML export.
- `public/videos/` — the two event aftermovie `.mp4` files used by `Highlights.tsx`.

## 4. What exists

- Full MAZAL homepage: hero, "About" cards + logo marquee, two autoplay event aftermovie videos, a 9-card benefits grid, a stats/performance section with an animated counter (`8-part` workshop, etc.) and a "trade recaps" block, a 24-logo auto-scrolling partner marquee, 3 rotating member testimonials, a 4-item FAQ accordion, and a closing CTA section.
- Full GN Club page: image-collage hero with two anchor CTAs, an auto-scrolling achievement ticker, an 11-entry portfolio of past events/initiatives (each with copy + a 2–4 image gallery; the 11th, "Tech Run 2026," is explicitly marked "Coming Soon" with no real content yet), a 4-card "why partner with us" grid, and a "Book a Meeting" partner CTA section.
- Two working conversion landing pages (`/workshop`, `/live`) with a shared visual language, each including a client-validated sign-up form (`SignupForm.tsx`) that checks required fields, an BingX-UID numeric pattern, and file type/size (JPG/PNG, ≤10MB) before submit, plus a hidden honeypot field for spam.
- A sticky mobile-only "Join Now" bar on both landing pages, and a scroll-reveal system (`Reveal.tsx`) applied consistently across every section on every page.
- Reduced-motion and reduced-transparency support is explicitly handled in CSS (`@media (prefers-reduced-motion: reduce)` / `(prefers-reduced-transparency: reduce)`) in multiple places.
- Per-route `<title>`/`<meta description>` SEO metadata for all four pages.
- A server-side form-validation API route (`/api/workshop-signup`) with honeypot spam handling — functional but not wired to real storage (see Gaps).

## 5. What's missing / known gaps

- **No real backend for the sign-up forms.** `app/api/workshop-signup/route.ts` (lines 9–17, 72–81) only `console.log`s validated submissions and does not store the uploaded deposit-proof file or any submission data anywhere durable. `PLAN.md` records this as an open decision between Google Sheets/Apps Script, Formspree/Tally, or Supabase — nothing has been chosen yet.
- **All 13 photo slots on `/workshop` and `/live` are unfilled placeholders**, not real photos: `components/workshop/PhotoGallery.tsx` renders dashed-border boxes naming the expected filename (e.g. `trading-hero.jpg`, `trading-01.jpg`…`trading-06.jpg`, `trading-form.jpg` in `app/workshop/page.tsx`; `live-hero.jpg`, `live-01.jpg`…`live-05.jpg`, `live-form.jpg` in `app/live/page.tsx`). No actual image files exist for any of these filenames yet.
- **Placeholder/unfinished content, explicitly flagged in code with `TODO` badges:**
  - `components/workshop/WhatYoullLearn.tsx` (lines 13, 19) — "TODO: course program from Julia," plus a literal list item reading "Placeholder topic, final program pending."
  - `components/workshop/Perks.tsx` (line 13) — "TODO: perk details" for the merch giveaway/VIP perks.
  - `app/live/page.tsx` (line 63) — "TODO: time and venue/online link" for the Saturday session schedule; the day/time/venue fields all currently read "To be confirmed."
- **One broken/placeholder CTA link (`href="#"`, goes nowhere):**
  - `components/PoweredChip.tsx` (line 3) — the "Powered by GN Ventures" chip shown on every MAZAL homepage view links to `#` instead of the GN Ventures site.
- **Footer legal links are mislabeled placeholders.** `components/Footer.tsx` (lines 27–29): "Risk Disclaimer," "Privacy Policy," and "Terms of Service" all point to the same `#risk` anchor, which contains only the risk-disclaimer text — there is no actual Privacy Policy or Terms of Service content anywhere in the site.
- **No mobile navigation menu.** `app/globals.css` line 59 (`@media(max-width:900px){.navlinks{display:none}}`) hides the entire desktop nav link row (About/Highlights/Benefits/Events/Performance/Partners/FAQ) below 900px with no hamburger menu or other mobile replacement — on phones, `Nav.tsx` only exposes the logo and the "Join the community" button; in-page anchor navigation is effectively unreachable from the nav bar on mobile.
- **GN Club portfolio item 11/11 ("Tech Run 2026") is explicitly "Coming Soon"** (`components/gn/GNPortfolio.tsx` lines 166–171) with no real photos/copy yet — an implied future event with no content behind it.
- **No sitemap.xml or robots.txt** found anywhere in the repo (checked outside `node_modules`/`.next`).
- **No analytics/tracking code** (no GA/Meta Pixel/GTM) visible anywhere, despite `/workshop` and `/live` being built specifically as Facebook-ad landing pages — conversion tracking for the ad spend does not appear to be wired up.
- **`/live` photo fallback is an unresolved decision, not code.** A comment in `app/live/page.tsx` (lines 17–20) notes `/live` photos "can fall back" to reusing `/workshop` photos if live-specific shots aren't ready — this is only a comment, not implemented logic, since neither set of photos exists yet.
- **No automated tests** of any kind in the repo (no test runner configured, no `*.test.*`/`*.spec.*` files).

## 6. Dev

```
npm install
npm run dev
```

Then open:
- `http://localhost:3000` — MAZAL homepage
- `http://localhost:3000/gn-club` — GN Club page
- `http://localhost:3000/workshop` — Beginner workshop landing page (redirects to `/` for now, #28)
- `http://localhost:3000/live` — Live Saturday workshop landing page (redirects to `/` for now, #28)

Other scripts (`package.json`): `npm run build` (production build), `npm run start` (serve the production build). No custom dev port is configured anywhere (`next.config.mjs` is empty aside from the default export) — `next dev` uses Next's default port **3000**.

Homepage form protection (optional but recommended): create a Cloudflare Turnstile widget for the site's domains, then set `TURNSTILE_SITE_KEY` and `TURNSTILE_SECRET_KEY`. `/api/mazal-signup` then requires a passed check before it sends any email. With either value unset the check is off.

---

## CTA catalogue

Every call-to-action button/link on the site, by page. A CTA reused by a shared component across multiple routes is listed once per route it appears on.

### Global nav (`components/Nav.tsx` — rendered on `/`, `/gn-club`, `/workshop`, `/live`, `/join`)

| Label | Destination | Notes |
|---|---|---|
| "MAZAL" (logo) | `/` | Brand link |
| "About" | `/#about` | In-page anchor (cross-page from `/gn-club`, `/workshop`, `/live`) |
| "Highlights" | `/#highlights` | Same |
| "Benefits" | `/#benefits` | Same |
| "Events" | `/gn-club` | Route link, styled `.gn-tab`, active state on `/gn-club` |
| "Performance" | `/#performance` | Same as above |
| "Partners" | `/#partners` | Same as above |
| "How it works" | `/#access` | In-page anchor to the free and funded access section |
| "Money Check" ("Check" on small screens) | `/check?src=nav` | Plain link to the quiz app, served through the rewrite, tagged `nav` for the funnel counts |

### Homepage (`/`)

| Label | Section | Destination |
|---|---|---|
| "Join the Discord" | CTA section (`components/CTA.tsx`) | `https://discord.com/invite/joinmazal` (external, new tab) |
| "Take the Money Check" | Hero (`components/Hero.tsx`), CTA section (`components/CTA.tsx`) and the first path card | `/check?src=home-hero`, `/check?src=home-cta` and `/check?src=home-path` (plain link to the quiz app, tagged so the funnel counts split by link) |
| "Join the free Discord" | Hero and the "Working abroad" path card | `https://discord.com/invite/joinmazal` (external, new tab) |
| "See how access works" | "Already trading" path card | `#access` (in-page anchor) |
| "Discord" | Footer (`components/Footer.tsx`) | `https://discord.com/invite/joinmazal` (external, new tab) |
| "Facebook: @joinmazal" | Footer | `https://facebook.com/joinmazal` (external, new tab) |
| "Instagram: @joinmazal" | Footer | `https://instagram.com/joinmazal` (external, new tab) |
| "X: @joinmazal" | Footer | `https://x.com/joinmazal` (external, new tab) |
| "Message us on Discord" | Footer (Contact column) | `https://discord.com/invite/joinmazal` (external, new tab) |
| "DM on Facebook" | Footer (Contact column) | `https://facebook.com/joinmazal` (external, new tab) |
| "Risk Disclaimer" | Footer (Legal column) | `#risk` (in-page anchor) |
| "Privacy Policy" | Footer (Legal column) | `#risk` — **mislabeled**, points to risk disclaimer, no real privacy policy |
| "Terms of Service" | Footer (Legal column) | `#risk` — **mislabeled**, same anchor, no real ToS |
| "Powered by [GN Ventures logo]" | Floating chip (`components/PoweredChip.tsx`) | `#` — **broken, goes nowhere** |

### GN Club page (`/gn-club`)

| Label | Section | Destination |
|---|---|---|
| "Partner with us ↗" | Hero (`components/gn/GNHero.tsx`) | `#gn-partner` (in-page anchor, scrolls to partner CTA section) |
| "View portfolio ↓" | Hero | `#gn-portfolio` (in-page anchor, scrolls to portfolio section) |
| "Book a Meeting ↗" | Partner CTA (`components/gn/GNPartnerCTA.tsx`, `id="gnBookBtn"`) | `https://calendar.app.google/FEY9QLxYfq7FTqNp6` (Google Calendar booking page, external, new tab) |

### Workshop landing page (`/workshop`)

| Label | Section | Destination |
|---|---|---|
| "Join Now" | Hero (`WorkshopHero`) | `#signup` (in-page anchor) |
| "Reserve my spot" | Sign-up form (`SignupForm`) | Form submit → `POST /api/workshop-signup` |
| "Join our Discord / FB group" | Sign-up form success state | `https://discord.com/invite/joinmazal` (external, new tab) |
| "Join Now" | Repeat CTA section (`#cta-repeat`, inline in `app/workshop/page.tsx`) | `#signup` (in-page anchor) |
| "Join Now" | Sticky mobile bar (`StickyJoinBar`) | `#signup` (in-page anchor) |

### Live landing page (`/live`)

| Label | Section | Destination |
|---|---|---|
| "Join Now" | Hero (`WorkshopHero`) | `#signup` (in-page anchor) |
| "Reserve my spot" | Sign-up form (`SignupForm`) | Form submit → `POST /api/workshop-signup` |
| "Join our Discord / FB group" | Sign-up form success state | `https://discord.com/invite/joinmazal` (external, new tab) (shared component with `/workshop`) |
| "Join Now" | Repeat CTA section (`#cta-repeat`, inline in `app/live/page.tsx`) | `#signup` (in-page anchor) |
| "Join Now" | Sticky mobile bar (`StickyJoinBar`) | `#signup` (in-page anchor) |

**1 broken CTA total** (`href="#"` with no real destination): the `PoweredChip` on the homepage.

## Changelog

### 2026-12-17: Security, email and link previews ([PR #1](https://github.com/BunquinTheodore/mazal-website/pull/1))

- `waitlist/` and `fx/` accept same-origin submissions that were wrongly answered with "Request rejected."
- Join and workshop signup endpoints: origin check, rate limit, magic-byte upload checks, length caps, and a real error when Resend fails instead of a false success.
- Security headers on the main site. Next.js 14.2.15 to 14.2.35.
- Per-page link preview metadata and a new sharing image.
- Deploy note: `waitlist/` (early.joinmazal.org) is a separate Vercel project that does not deploy on merge to `main`. It needs its own deploy.
- Open: upload forms advertise 10 MB, but Vercel rejects request bodies over 4.5 MB.
- Open: the signup rate limit is 30 per IP per 10 minutes, which a room on one venue wifi could hit during a live workshop.

### 2026-12-28: Homepage polish and speed pass ([PR #21](https://github.com/BunquinTheodore/mazal-website/pull/21))

Read this before editing the homepage.

**Where things are**

- The homepage `/` is the static file `public/brand/index.html`, not `app/page.tsx`. It has very long lines, CRLF line endings and many non-breaking spaces, so plain find and replace can miss text.
- Liquid metal buttons come from `scripts/metal-home.jsx`, bundled into `public/brand/metal-home.js` (both committed). After editing the source, rebuild with the command in its header. The page loads the bundle only when a button that wears it comes near view.
- Booking answers and session values are matched exactly by `lib/mazalSignup.ts`. Change visible text only, never `value` or data attributes.

**Decided**

- Headings, titles and navigation use title case. Month names are capitalized. Headings carry no ending period.
- The homepage wordmark is the glass logo followed by "azal", because the logo is the M. Other page headers changed to match on 2026-12-29.
- Certificate, winning trade, trade card and past event rows move from left to right across the full width. No "pause motion" button: the owner said no. Rows pause on hover, focus and touch, and stay still under reduced motion.
- Inter is self hosted in `public/brand/fonts`. No Google Fonts request on the homepage.
- The old `mazal-website/` export and `scripts/extract-assets.cjs` were removed.

**Measured** (simulated slow phone, single runs): first load 2.92 MB to 329 KB, DOMContentLoaded 16.8 s to 2.1 s.

**Open**

- Not checked on a tablet, a real phone, Safari or Firefox.
- Desktop largest paint rose from about 0.34 s to 1.2 s. The cause is not confirmed.
- Some slow phone runs show a small layout shift (0.063).

**Correction to the 2026-12-17 deploy note:** a push to `main` now deploys all three Vercel projects, `waitlist/` included, through `.github/workflows/deploy.yml`.

### 2026-12-28: Handoff, work still in progress

**State**

- PR #21 is merged and live on www.joinmazal.org. All three deploy jobs succeeded.
- A follow up pull request (branch `fix/review-followups`) has these fixes: closing a dialog opened from a moving row's copy now returns focus to the original card, "hide" releases the rows that "view all" added, and the privacy, terms and waitlist headings use title case. Reviewed and checked in headless Chromium. `npm test` 83/83, waitlist 426/426.

**Not done**

- Testing on a tablet, a real phone, Safari and Firefox.
- Money Check quiz questions and result headlines in `waitlist/lib/moneyCheck` are still sentence case.
- Other page headers (`components/GlassPage.tsx`, `waitlist/components/Lockup.tsx`) still read "mazal".
- Desktop largest paint and the small slow phone layout shift (see above) are not investigated.
- `response.html` (a saved page from another project) and the drafts under `docs/` are untracked. Do not commit them by accident.

### 2026-12-29: Quiz title case and "azal" headers ([issue #24](https://github.com/BunquinTheodore/mazal-website/issues/24))

- Money Check questions and result headlines use title case. The result screen shows "Name, Your Money Is Sitting Still" with no ending period.
- Page headers on the Next.js and waitlist pages show the logo followed by "azal", like the homepage.
- A centered header is 20px narrower with the shorter word, so the two loader landing positions were updated (`app/globals.css`, `app/jumpstart/jumpstart.css`). No other style changed.
- Not changed: footers, body copy, the two onboarding screens, and `fx/`, whose wordmark already reads as M and AZAL FX. Answer options and the result's "Your first step" card titles stay in sentence case.
- This closes the quiz title case and header items listed as not done above.

### 2026-12-29: Homepage first paint and layout shift ([issue #26](https://github.com/BunquinTheodore/mazal-website/issues/26))

- The first page was painted, hidden by the page script and faded in again. Its entrance now starts at the first paint and keeps running.
- The entrance starts at opacity 0.01, not 0. It looks the same, and Chrome then counts the text as painted when the fade starts, not when it ends. Part of the largest paint gain is this measurement difference.
- The dark glow behind the quiz text hung on `.qc`, which moves during the entrance, so it jumped when the animation ended. It now hangs on `.qp`, its resting position.
- Measured locally in headless Chromium, 7 alternating runs each, median largest paint before and after: desktop 1140 to 304 ms, desktop throttled to 10 Mbps 1068 to 268 ms, slow phone 1136 to 604 ms. Layout shift is 0 in every run after (was 0.030 and 0.063).
- This closes the largest paint and layout shift items listed as open above.

### 2026-12-29: Phone footer and hidden pages ([issue #28](https://github.com/BunquinTheodore/mazal-website/issues/28))

- The homepage footer links wrap at 480px and below. In one line they printed over each other.
- `/workshop` and `/live` still have placeholder text, so `next.config.mjs` redirects them to `/` with a temporary redirect. Fill in the content, then remove their entries in `redirects()` and in `tests/hiddenPages.test.mjs`.
