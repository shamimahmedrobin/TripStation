# Trip Station — tripstation.bd

Ultra-modern, super-fast website for **Trip Station** (Sylhet travel agency).

**Live:** https://shamimahmedrobin.github.io/TripStation/  
**Admin Panel:** footer-এর **Admin Panel** বাটনে ক্লিক করলেই যাওয়া যাবে (আপাতত লগইন ছাড়া; Supabase সিংক + অ্যাডমিন লগইন পরে যোগ হবে)।
**One Station, Endless Destinations** — DREAM • PLAN • TRAVEL.

## Stack (chosen for speed)

- **Astro** static site (MPA) — zero UI framework, near-zero JS
- One global CSS file, system fonts (no web-font download)
- One tiny vanilla-JS file (`public/assets/app.js`) for the shared data store,
  EN/BN language toggle, booking, verification and admin
- Hero: animated panoramic Sylhet tea-garden made of layered SVG + CSS
  `transform` only (GPU-friendly) — no video, no large images, no perf hit
- Compressed HTML, SEO meta + Open Graph + canonical + JSON-LD `TravelAgency`,
  `sitemap.xml`, `robots.txt`, semantic HTML

## Run / build

```bash
npm install
npm run dev      # local development
npm run build    # production build -> dist/
npm run preview  # preview the production build
```

## Routes

| Route | Page |
|---|---|
| `/` | Home (panoramic tea-garden hero, services, highlighted upcoming events, destinations) |
| `/event` (+ `/events`) | Tour events — Upcoming (highlighted) / Completed (auto) / Cancelled |
| `/flight` `/hotel` `/bus` `/car` | Booking pages with price estimate |
| `/custom-tour` (+ `/corporate`) | Corporate / institution / family customized tours |
| `/booking` | Book a tour event + track booking by reference or mobile |
| `/destination` | Jaflong, Sada Pathor, Sreemangal, Ratargul, Lalakhal, Shapla Bil, Cox's Bazar |
| `/employee` (+ `/employees`) | Employee ID-card QR verification + team list |
| `/about` `/contact` | About / contact |
| `/admin` | Admin panel (responsive, hamburger sidebar) |

The printed ID-card QR encodes `https://tripstation.bd/employees`, so both
`/employee` and `/employees` work. For one-scan verification, print future QRs
as `https://tripstation.bd/employees?id=TS-002` (the employee's own ID).

## Features

- **Language:** English by default on *every* load; বাংলা toggle in the header
  (choice is intentionally not saved). English is server-rendered for SEO.
- **Events:** upcoming always highlighted; after the date passes an event moves
  to **Completed automatically**; admin can mark **Cancelled** (sudden
  cancellation) and restore it.
- **Employees:** admin add / edit / delete / **hide**. Hidden employees never
  appear publicly and verify as "not found".
- **Booking:** flight / hotel / bus / car / tour event / corporate-custom, live
  price estimate, payment choice (bKash / Nagad / bank / cash — **manual**
  confirmation by phone, no live gateway), reference like `TS-ABC123`,
  trackable on `/booking`, manageable in admin.
- **Admin:** dashboard stats, bookings (status/delete), events CRUD +
  cancel/restore, employees CRUD + hide/show, responsive hamburger sidebar.
- **Responsive:** mobile hamburger menu, no horizontal overflow, 44px+ touch
  targets, tested layouts from small phones to desktop.

## Data & sync — honest status

Right now data lives in **localStorage**: admin changes reflect **instantly**
on public pages in the same browser (including other open tabs). Bookings made
on a customer's phone stay on that phone and do **not** reach the admin panel
on another device. No backend is faked.

### Connect Supabase for real multi-device sync (before launch)

1. Create a free project at [supabase.com](https://supabase.com).
2. Run `supabase/schema.sql` in the SQL editor (tables + RLS + seed employee).
3. Copy `.env.example` to `.env`; add `PUBLIC_SUPABASE_URL` and
   `PUBLIC_SUPABASE_ANON_KEY`.
4. In `public/assets/app.js`, replace the localStorage `load()/save()` store
   with Supabase REST/JS queries — the data shapes are identical.
5. **Protect `/admin` with Supabase Auth** and tighten the demo RLS policies
   in `schema.sql` (marked TODO) before going public.

## Deploy

Static output in `dist/` — deploy anywhere:

- **Vercel / Cloudflare Pages:** import the repo, build command `npm run build`,
  output directory `dist`.
- **GitHub Pages:** build and publish `dist/` (set the custom domain
  `tripstation.bd` in Pages settings + DNS).
- Point the `tripstation.bd` DNS to the host; canonical/OG/sitemap already use
  `https://tripstation.bd`.

## Business info used

Trip Station, 2nd Floor, Manru Shopping City, Chowhatta, Sylhet-3100 ·
Hotline +880 1960-174034 · WhatsApp +880 1805-048402 ·
tripstation43@gmail.com

Seed employee: Sazzadur Rahman Shihab (TS-001, Event Team, B+, valid to
31 Dec 2027). Seed events include upcoming Jan–Mar 2027 tours, one past event
(auto-Completed) and one clearly-labelled cancelled example — edit or delete
them in `/admin`.
