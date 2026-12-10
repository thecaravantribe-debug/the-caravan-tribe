# The Caravan Tribe

The caravan marketplace from Raw Expeditions Pvt. Ltd.: rent a caravan, book a caravan park, or follow a self-drive Tribe Route across India.

This repo has three parts:

| Folder | What it is |
|---|---|
| `web/` | **The real app (v1).** React + TypeScript. Runs as a website (installable PWA) and as an Android app (`web/android`). Real accounts, listings, photo uploads, booking requests, host accept/decline, admin approvals. |
| `supabase/` | The database: tables, access rules, photo storage and sample listings, with tests. |
| root (`index.html`, `assets/`) | The clickable prototype and design showcase from before the build. Kept for reference and promotion. |

## The real app (`web/`)

**What works in v1**

- Sign in with a 6-digit code sent by email (phone/WhatsApp codes come later: SMS in India needs TRAI DLT registration first).
- Travellers: browse caravans and parks with search and filters, see live availability, send a booking request with dates, guests, delivery to a park, cancellation option and extras. All prices are all-in (fees and GST included). Trips page with status, UPI payment once accepted, host contact, cancel, and a review after the trip.
- Hosts: list a caravan or land in four steps with photos (shrunk on the phone before upload), send for review, accept or decline requests with a note, mark payment received and trip completed, block dates, pause a listing.
- Admin (Raw Expeditions): approve listings or send them back with a note; see all bookings.
- Every rule is enforced in the database, not just the app: hosts can't publish their own listings, nobody can accept clashing dates, prices can't be changed after a request, reviews only come from completed trips, phone numbers are shared only after acceptance. `npm run test:db` checks 35 of these against a real Postgres.

**Demo mode.** Without Supabase keys the app runs on sample data kept in the browser (sign-in code `123456`, every demo account is also an admin). Sample listings are labelled "Sample" and have no ratings.

**Run it on your Mac**

```
cd web
npm install
npm run dev          # http://localhost:5173
npm run android      # build and open the Android project (needs Android Studio)
npm test             # pricing tests
npm run test:db      # database rules tests
```

**Android app:** `web/android/` wraps the same app with Capacitor. GitHub builds the APK on every push and publishes it as a release; see [`docs/ANDROID.md`](docs/ANDROID.md) for installing, signing and the Play Store. iPhone: add the website to the home screen now; `web/ios/` is ready for an App Store build later ([`docs/IPHONE.md`](docs/IPHONE.md)).

**Go live:** follow [`docs/SETUP.md`](docs/SETUP.md) (about 15 minutes: create the Supabase project, paste two SQL files, set the email template, add five values on GitHub). Pushing to `main` then tests, builds and publishes to `https://thecaravantribe-debug.github.io/the-caravan-tribe/`.

**Not in v1 yet** (in rough order): email/WhatsApp alerts to hosts on new requests (until then, watch the Admin page), online payment checkout (Razorpay/Cashfree) and automatic host payouts, phone-number sign-in, host commission plans, the map, route builder and 360° view from the prototype, Hindi.

---

# Prototype and design showcase

Clickable prototype of The Caravan Tribe. It shows both sides of the platform:

- **Traveller app** — sign in with OTP, explore caravans / parks / Tribe Routes, a navigator's-chart map of parks, caravan and park details, dates and guests, review and pay, booking confirmation, trips and profile.
- **Partner app** — choose how to join (caravan owner or land/park owner), three-step listing flows that mirror the Notion signup forms, review status, dashboard, booking requests (accept / decline), listings and subscription plans.

## Design direction: "Padav"

*A six-ink field journal on a clean booking engine.* From the research report *Caravan Tribe design direction* (Nov 2026).

- **Palette — Deodar & Clay** (`assets/css/padav.css`): parchment `#F6F1E7`, forest text `#1F2A24`, deodar `#2F5D46`, ember `#A84E2A` (the only saturated colour, used once per screen for the commit action), turmeric `#C9962B` (fills only), Kangra indigo `#2B3A67` (trust block, sky bands). Modes: Day, Campfire night, Star-gazing (red only). Text pairs meet WCAG AA, most AAA.
- **Type:** Fraunces (headlines, one per screen) + Figtree (UI and body) + Mukta (Devanagari), self-hosted from Fontsource under the OFL.
- **Illustration:** six inks only, stepped bokashi skies, slight print misregistration, SVG paper grain. Illustrations stand in for platform-shot, dated host photos, which replace them at launch.
- **Map glyphs:** square courtyard "padav" for parks, 8-tick survey compass, dashed (never dotted) routes, contour-line backgrounds.
- **Booking patterns:** all-in totals on every card and the sticky bar, refundable deposit shown separately, indigo trust block, WhatsApp host and live walkaround, tiered cancellation with a refund timeline, add-ons unticked with neutral wording, UPI apps first with card/EMI/part-payment fallbacks, no fake urgency or viewer counts, "Find my caravan" guided choice, padav code on park pages.
- **Motion:** 280 ms enter with emphasized-decelerate, one signature moment (van drives to the padav on confirmation), all off under reduced motion.

## Platform requirements coverage

Built against *Caravan Tribe Platform Requirements* (customer front-end, customer dashboard, touring guide).

| Requirement | Where it is in the app |
|---|---|
| Fewer screens, search/comparison focus | Filters open as a sheet over Explore; compare runs from a dock, not extra steps |
| 360° 3D view of caravan | Caravan → **360° view**: drag, arrow keys or auto spin to turn a 3D model |
| Touring guide | 360° view → **Inside & guide**: floor plan with tap-to-learn hotspots (hookups, water, heater…) |
| Interactive walkthrough for new users | Four-step spotlight tour after first sign-in |
| Search & filters: location (destination + proximity), calendar type, occupancy, price, amenities, ratings | Search box + **Filters** sheet: region, *Near me* with distances, Exact / Flexible ±3 days / Weekends / Any time, guests, price slider, amenities (incl. survey must-haves), rating |
| Comparison | Tick **Compare** on up to 3 caravans → side-by-side table, best values highlighted |
| Calendar, real-time availability, step-by-step booking | Booking calendar with booked nights struck out and a *Live* marker; 3-step bar (Dates → Review & pay → Confirmed) |
| Ratings & reviews | Write a review from a past trip; it shows on the listing and is saved in the dashboard |
| Route builder | Routes → **Build your own route**: start city, add/reorder/remove parks, nights per stop, distance and driving time, caravan pick, book in one go |
| Payment gateway | Checkout with UPI / card / pay-at-pickup (gateway to be chosen) |
| Sign up / login | Phone OTP or WhatsApp |
| Support: AI chatbot, help desk, FAQs, email, call, SOS | **Help & support**: scripted assistant, FAQ list, help-desk ticket, email/call entries, SOS sheet (shows 112) |
| Dashboard: overview, profile, quick links (incl. support during tours), account & payments | **Me** tab: stats, quick links, "Tour support is on" during an upcoming trip, payment methods, privacy & security |
| Saving past reviews, community, rewards & loyalty, feedback | Me → My reviews, **Tribe Circle** Q&A, tiers and points, feedback box |
| Vendor front-end (to be defined) | Partner app: listing flows, requests, listings, plans |

## Photos and branding

- **Sample photos:** 16 photos free under the [Unsplash License](https://unsplash.com/license), each checked as free (not Unsplash+) and hot-linked as Unsplash asks. Every photo carries "Sample photo" and the photographer's name, with a link on detail pages. The list and credits are in `assets/js/data.js` → `TCT.data.photos`; replace each entry with your own photography before launch.
- **Fallback:** the illustrated scene always renders underneath. If a photo can't load (offline file, blocked network, the Claude preview), the illustration shows instead, with no broken images.
- **Raw Expeditions branding** only where the claim is ours: the round navigator's seal for *Inspected by Raw Expeditions* (vehicles), *Visited by Raw Expeditions* (parks) and *Route planned by us*; "by Raw Expeditions" beside the logo in the top bar; a company footer with Raw Expeditions Pvt. Ltd. details; and a company line on the landing page and the Me page. The logo file is `assets/img/raw-expeditions-logo.png`; swap in the new seal logo when it is final.

## Browser version and phone preview

- **Browser version (default on screens wider than 900 px):** a full website layout with a top navigation bar, a listings grid, two-column detail pages with a sticky booking card, and centred dialogs. Switch with the phone icon in the top bar.
- **Phone preview:** the original phone frame with the showcase panel and screen list. Add `?view=phone` to the URL, or use the button in the panel to go back to the browser version.
- **Phones:** always the native mobile layout with the bottom tab bar.
- **Opening intro:** the caravan sting (`assets/video/`) plays once per browser session as the loading screen, landscape on wide screens and vertical on phones. It starts muted (browsers block autoplaying sound) with "Sound on" and "Skip intro" buttons and a progress bar. Escape skips it, and it is replaced by a still under reduced-motion settings. Replay it from Me → Play the intro, or from the landing page.

Plain HTML, CSS and JavaScript. No build step, no backend: all data is sample data in `assets/js/data.js`, and progress is kept in the browser's local storage (Profile → Reset demo clears it).

## Files

- `index.html` — showcase page: phone preview plus a side panel to jump between screens (on a phone it runs full screen).
- `assets/js/data.js` — caravans, parks, routes, partner requests, plans and fees. Edit this to change what the app shows.
- `assets/js/art.js` — icons and the illustrated scenes and caravans (SVG, no photos).
- `assets/js/app.js` — screens and navigation.
- `assets/css/padav.css` — Padav design tokens (colours, modes, radii, easing).
- `assets/css/fonts.css` — self-hosted Fraunces, Figtree, Mukta.
- `assets/css/app.css` — app styles.

## Run it

```
python3 -m http.server 8000
```

then open http://localhost:8000. Opening `index.html` directly also works.

The GitHub Pages address now serves the real app (see above). The prototype can still be opened locally or as the single-file `The_Caravan_Tribe.html`.

## Placeholder numbers to confirm

Guest service fee 7% (+18% GST on the fee), delivery fee ₹2,500, host commission 15% / 8% / 5% on Basic / Pro (₹1,499/mo) / Park Partner (₹2,999/mo), and every rate, name and review in `data.js`.
