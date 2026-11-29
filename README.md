# The Caravan Tribe — app showcase

Clickable prototype of The Caravan Tribe, the caravan marketplace from Raw Expeditions Pvt. Ltd. It shows both sides of the platform:

- **Traveller app** — sign in with OTP, explore caravans / parks / Tribe Routes, a navigator's-chart map of parks, caravan and park details, dates and guests, review and pay, booking confirmation, trips and profile.
- **Partner app** — choose how to join (caravan owner or land/park owner), three-step listing flows that mirror the Notion signup forms, review status, dashboard, booking requests (accept / decline), listings and subscription plans.

Plain HTML, CSS and JavaScript. No build step, no backend: all data is sample data in `assets/js/data.js`, and progress is kept in the browser's local storage (Profile → Reset demo clears it).

## Files

- `index.html` — showcase page: phone preview plus a side panel to jump between screens (on a phone it runs full screen).
- `assets/js/data.js` — caravans, parks, routes, partner requests, plans and fees. Edit this to change what the app shows.
- `assets/js/art.js` — icons and the illustrated scenes and caravans (SVG, no photos).
- `assets/js/app.js` — screens and navigation.
- `assets/css/tokens.css` — Raw Expeditions design tokens (same file as the RAW site).
- `assets/css/app.css` — app styles.

## Run it

```
python3 -m http.server 8000
```

then open http://localhost:8000. Opening `index.html` directly also works.

## Publish on GitHub Pages

Push to `main` on https://github.com/TPC26/the-caravan-tribe, then **Settings → Pages → Deploy from a branch → main / (root)**. It goes live at `https://tpc26.github.io/the-caravan-tribe/`.

## Placeholder numbers to confirm

Guest service fee 7% (+18% GST on the fee), delivery fee ₹2,500, host commission 15% / 8% / 5% on Basic / Pro (₹1,499/mo) / Park Partner (₹2,999/mo), and every rate, name and review in `data.js`.
