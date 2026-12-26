# MAZAL Community / GN Club — Next.js Site

## 1. Overview

This repo is a Next.js 16 (App Router, TypeScript) marketing site serving two related brands from one codebase: **MAZAL**, a Philippine crypto/gold trading community (free to join, with free lessons, and a funded account needed for analyst setups and mentorship), and **GN Club**, the Web3 community/events agency that powers MAZAL and pitches brand partnerships. It also hosts two Facebook-ad landing pages (`/workshop`, `/live`) built to drive sign-ups for MAZAL's beginner trading workshop and weekly live Saturday session. The audience is threefold: prospective MAZAL community members (beginners and traders) landing on the homepage, brands/communities considering a partnership landing on `/gn-club`, and Facebook-ad traffic landing directly on `/workshop` or `/live` to fill out a sign-up form.

## 2. Stack

- **Framework**: Next.js 16, App Router, TypeScript, React 19 (`package.json`).
- **Styling**: hand-written CSS, no framework. `app/globals.css` for every page except the homepage, which has its own styles in its file. Everything that moves is in `public/brand/motion.css` and `motion.js`, shared by all pages (see Motion).
- **Key libraries**: `next`, `react`, and `lenis` for soft wheel scrolling. No UI kit, no animation library, no form library, no analytics SDK. The homepage loads its own copy of Lenis, `public/brand/lenis.min.js`: after an update of the package, a test says if that copy is out of date.
- **Backend/CMS**: no CMS — all copy is hardcoded in `.tsx` files. One real API route, `app/api/workshop-signup/route.ts`, validates the sign-up form server-side but is a **placeholder**: it only `console.log`s the submission and returns `{ ok: true }`; it does not persist form data or the uploaded proof-of-deposit file anywhere (Google Sheet / Formspree / Supabase are still an open decision — see `PLAN.md`).
- **Hosting**: deployed on Vercel — project `mazal-website`, org `theodore-von-joshua-bunquins-projects` (`.vercel/project.json`). `.env.local` currently holds only a Vercel OIDC token, no app secrets/env vars.
- **Fonts**: `next/font` families: Manrope (body), Josefin Sans Light caps (titles), Poppins (UI). The original owner-supplied `public/assets/fonts/asset-001.woff2`…`asset-005.woff2` stay in the repo, unreferenced.

## 3. Structure

### Routes (`app/`)

| Route | File | Description |
|---|---|---|
| `/` | `public/brand/index.html` | The homepage: one static page, served by a rewrite in `next.config.mjs`. Top to bottom: kit form, three steps, what membership includes, certificates, member stories, past calls, session booking, events, partners, questions, kit form again. `app/page.tsx` is an older homepage that no visitor sees while that rewrite exists. |
| `/gn-club` | `app/gn-club/page.tsx` | GN Club page: hero with a slideshow, 11 events in a grid with a slideshow each, reasons to partner and the booking link. |
| `/upskill` | `app/upskill/page.tsx` | What members learn. Its buttons lead to the kit form on the homepage. |
| `/join` | `app/join/page.tsx` | An older sign-up in steps. It works, but no page links to it: every page leads to the kit form. |
| `/workshop` | `app/workshop/page.tsx` | Facebook-ad landing page for the free beginner workshop: hero with a slideshow, who it is for, what you learn, how it works, sign-up form, questions, risk disclaimer; sticky "Join now" bar on phones. |
| `/live` | `app/live/page.tsx` | Landing page for the weekly Saturday session. Same parts as `/workshop`, with when and where instead of who it is for. |
| `/discord`, `/api/discord/*` | `app/discord/page.tsx`, `lib/discordJoin.ts` | "join with discord": adds a visitor to the Mazal server after they press Authorize. Shows the normal invite until its keys are set. Set-up: `docs/discord-bot-setup.md`. |
| `/lessons` | `app/lessons/page.tsx`, `lib/lessons.ts` | The 14 free lessons of the kit. The PDFs are in `public/lessons/`. |
| `/stop`, `/api/stop` | `app/stop/page.tsx`, `app/api/stop/route.ts` | Takes someone off the mailing list, from the link in the kit email. |
| any other address | `app/not-found.tsx` | "this page isn’t here", with a button to the homepage. |
| `/api/mazal-signup` | `app/api/mazal-signup/route.ts` | The homepage forms. Claiming the kit saves the person in Resend and sends the kit email. The emails after it: `docs/email-automation.md`. |
| `/api/workshop-signup` | `app/api/workshop-signup/route.ts` | `POST` handler for both sign-up forms — server-side validation + honeypot spam check, logs metadata, does not persist data (placeholder, see Stack). |
| `/check`, `/api/check`, `/api/event` | `next.config.mjs` rewrites | The Money Check quiz. It is built in `waitlist/` and served under this domain (assets come through `/early-assets`). Set `CHECK_ORIGIN` at build time for a deploy; development uses `http://localhost:3008`. Run both apps with `npm run dev`: this one on port 3001 (`npm run dev -- -p 3001`) and `waitlist/` on 3008. |

`app/layout.tsx` is the root layout (sets default `<title>`/`<meta description>`, loads the fonts and `app/globals.css`). `/gn-club`, `/workshop`, `/live` each override `metadata` in their own `page.tsx`.

### Key component directories

- `components/*.tsx` — parts shared by every page except the homepage: `Nav`, `Footer`, `FirstScreen` (the first screen of a landing page, as tall as the window), `PhotoShow` (photos that change by themselves), `Motion` and `SmoothScroll` (see Motion). `Hero`, `About`, `Highlights`, `Benefits`, `Performance`, `Partners`, `Testimonials`, `FAQ` and `CTA` belong to the older homepage in `app/page.tsx`.
- `components/gn/*.tsx` — GN Club page sections: `GNHero`, `GNPortfolio`, `EventPhotos` (one slideshow per event, only the row in the middle of the screen plays), `GNPartner`.
- `components/workshop/*.tsx` — shared building blocks for `/workshop`, `/live` and `/jumpstart`: `WorkshopHero`, `Points`, `HowItWorks`, `SignupForm`, `WorkshopFAQ`, `StickyJoinBar`, `RiskDisclaimer`.
- `public/assets/images/` (94 files) and `public/assets/fonts/` — real site assets, extracted via `scripts/extract-assets.cjs` from the original single-file HTML export.
- `public/videos/` — the two event aftermovie `.mp4` files used by `Highlights.tsx`.
- `mazal-website/` — the original pre-Next.js single-file HTML export, kept in the repo as source-of-truth reference (not served by the app).

## 4. What exists

- Homepage on one page, with one main action (get the free kit). Certificates, past calls and events change by themselves and have a pause button each. Every certificate shown is uncovered: six files whose name, amount or QR code is painted over are not on the page (`ron`, `j_perf`, `j_life`, `j_ftmor`, `j_split1`, `j_split2` in `public/brand/img/`). They can come back once there are clean files.
- GN Club page with ten events, each with its own slideshow, and "Tech Run 2026", marked "coming soon".
- Two working conversion landing pages (`/workshop`, `/live`) with a shared visual language, each including a client-validated sign-up form (`SignupForm.tsx`) that checks required fields, an BingX-UID numeric pattern, and file type/size (JPG/PNG, ≤10MB) before submit, plus a hidden honeypot field for spam.
- A sticky mobile-only "Join Now" bar on both landing pages.
- Reduced-motion and reduced-transparency support is explicitly handled in CSS (`@media (prefers-reduced-motion: reduce)` / `(prefers-reduced-transparency: reduce)`) in multiple places.
- Per-route `<title>`/`<meta description>` SEO metadata for all four pages.
- A server-side form-validation API route (`/api/workshop-signup`) with honeypot spam handling — functional but not wired to real storage (see Gaps).

### First screens

The first screen of the homepage and of `/upskill`, `/gn-club`, `/workshop`, `/live` and `/jumpstart` is as tall as the window, whatever its size, with a "scroll down" link at its foot. The headline is made as large as its place allows. On the inner pages this is `components/FirstScreen.tsx`: its `fit` holds two measured widths of the headline, so measure them again after a change of the words. Three layouts, by the shape of the window and not by device: wide (words left, picture right), about square, and tall (centred, picture on top).

### Motion

Two files do it for every page: `public/brand/motion.css` (what moves and how) and `public/brand/motion.js` (when). The homepage links them, `app/layout.tsx` and `components/Motion.tsx` load them on the other pages.

- **Loading screen**: the M fills up while the type and the first pictures load, then flies to its place in the menu. At least a second on the first page of a visit, after that only as long as needed. It never stays: if the script is late or missing it goes away by itself after three and a half seconds.
- **Entrances**: headlines rise line by line, pictures open, list lines light up, numbers count, once each, when they come onto the screen. A new block is picked up by the list `BLOCKS` in `motion.js`.
- **Answers to the visitor**: buttons fill and their label rolls, links draw their line, answers fill when chosen, a certificate grows from its place when opened.
- **Rules**: one ease, nothing bounces, nothing follows the mouse, no picture is blurred, dimmed or covered. Without JavaScript, and for people who have turned motion off, every page is simply there.
- Links between pages are plain `<a>`, not `next/link`, so every page opens with the same loading screen.

## 5. What's missing / known gaps

- **No real backend for the sign-up forms.** `app/api/workshop-signup/route.ts` (lines 9–17, 72–81) only `console.log`s validated submissions and does not store the uploaded deposit-proof file or any submission data anywhere durable. `PLAN.md` records this as an open decision between Google Sheets/Apps Script, Formspree/Tally, or Supabase — nothing has been chosen yet.
- **`/workshop` and `/live` reuse event photos.** There are no photos made for these two pages yet.
- **`/live` has no fixed time or place.** The page says that sign-ups get the day, time and link.
- **GN Club event 11 of 11 ("Tech Run 2026") is "coming soon"**, with no photos.
- **No sitemap.xml or robots.txt** found anywhere in the repo (checked outside `node_modules`/`.next`).
- **No analytics/tracking code** (no GA/Meta Pixel/GTM) visible anywhere, despite `/workshop` and `/live` being built specifically as Facebook-ad landing pages — conversion tracking for the ad spend does not appear to be wired up.

## 6. Dev

```
npm install
npm run dev
```

Then open:
- `http://localhost:3000` — MAZAL homepage
- `http://localhost:3000/gn-club` — GN Club page
- `http://localhost:3000/workshop` — Beginner workshop landing page
- `http://localhost:3000/live` — Live Saturday workshop landing page

Other scripts (`package.json`): `npm run build` (production build), `npm run start` (serve the production build), `npm test` (form routes, emails, security headers, motion files). No custom dev port is configured: `next dev` uses Next's default port **3000**.

Homepage form protection (optional but recommended): create a Cloudflare Turnstile widget for the site's domains, then set `TURNSTILE_SITE_KEY` and `TURNSTILE_SECRET_KEY`. `/api/mazal-signup` then requires a passed check before it sends any email. With either value unset the check is off.

---

## CTA catalogue

Every call-to-action button/link on the site, by page. A CTA reused by a shared component across multiple routes is listed once per route it appears on.

### Menu (every page; the inner pages use `components/Nav.tsx`, the homepage has the same menu in its own file)

| Label | Destination |
|---|---|
| "mazal" (logo) | `/#home` |
| "how it works" | `/#how` |
| "proof" | `/#who` |
| "live sessions" | `/#live` |
| "events" | `/#events` |
| "upskill" | `/upskill` |
| "gn club" | `/gn-club` |
| "get the free kit" (the one main button) | `/#claim` |

On `/lessons` and `/kit` the button is "join the discord": people there have the kit already. `/jumpstart` has only the logo and a Discord link. `/discord`, `/stop` and the 404 page have only the logo.

### Footer (every page with a menu, and `/jumpstart`)

Facebook, Instagram, X, questions (`/#faq`), upskill, GN Club, Money Check (`/check?src=footer`), privacy, terms. The inner pages (`components/Footer.tsx`) also have Discord.

### Homepage (`/`)

| Label | Section | What it does |
|---|---|---|
| "get the free kit" | First screen | Form, `POST /api/mazal-signup` with `kind: "package"` |
| "send me the kit" | Closing form (`#claim`) | The same, with two optional questions |
| "save my seat" | Live sessions (`#live`) | Form, `POST /api/mazal-signup` with `kind: "booking"` |
| "join the discord" | Only after a sign-up: under the form, and in the menu in place of the kit button | `https://discord.gg/joinmazal` |
| "watch the video" | Events | Opens the Facebook video in a window on the page |
| Names over the certificates, past calls and events | `#who`, `#trades`, `#events` | Show that person, call or event. They also change by themselves. "all" brings every certificate back. |

### GN Club page (`/gn-club`)

| Label | Section | Destination |
|---|---|---|
| "Partner with us" | Hero (`components/gn/GNHero.tsx`) | `#gn-partner` (in-page anchor, scrolls to partner CTA section) |
| "View portfolio" | Hero | `#gn-portfolio` (in-page anchor, scrolls to portfolio section) |
| "Book a Meeting" | Partner section (`components/gn/GNPartner.tsx`, `id="gnBookBtn"`) | `https://calendar.app.google/FEY9QLxYfq7FTqNp6` (Google Calendar booking page, external, new tab) |

### Workshop landing page (`/workshop`)

| Label | Section | Destination |
|---|---|---|
| "Join Now" | Hero (`WorkshopHero`) | `#signup` (in-page anchor) |
| "Reserve my spot" | Sign-up form (`SignupForm`) | Form submit → `POST /api/workshop-signup` |
| "Join our Discord" | Sign-up form success state | `https://discord.com/invite/joinmazal` (external, new tab) |
| "Join Now" | Sticky mobile bar (`StickyJoinBar`) | `#signup` (in-page anchor) |

### Live landing page (`/live`)

| Label | Section | Destination |
|---|---|---|
| "Join Now" | Hero (`WorkshopHero`) | `#signup` (in-page anchor) |
| "Reserve my spot" | Sign-up form (`SignupForm`) | Form submit → `POST /api/workshop-signup` |
| "Join our Discord" | Sign-up form success state | `https://discord.com/invite/joinmazal` (external, new tab) (shared component with `/workshop`) |
| "Join Now" | Sticky mobile bar (`StickyJoinBar`) | `#signup` (in-page anchor) |

## Changelog

### 2026-12-17: Security, email and link previews ([PR #1](https://github.com/BunquinTheodore/mazal-website/pull/1))

- `waitlist/` and `fx/` accept same-origin submissions that were wrongly answered with "Request rejected."
- Join and workshop signup endpoints: origin check, rate limit, magic-byte upload checks, length caps, and a real error when Resend fails instead of a false success.
- Security headers on the main site. Next.js 14.2.15 to 14.2.35.
- Per-page link preview metadata and a new sharing image.
- Deploy note: `waitlist/` (early.joinmazal.org) is a separate Vercel project that does not deploy on merge to `main`. It needs its own deploy.
- Open: upload forms advertise 10 MB, but Vercel rejects request bodies over 4.5 MB.
- Open: the signup rate limit is 30 per IP per 10 minutes, which a room on one venue wifi could hit during a live workshop.
