# Ko‘rdim

**"Ko‘rdim" means "I saw it".** A booking app for family recreation where every promise a venue makes is checked by guests who really stayed there.

Prototype for the Lumora × Samsung IT Case Competition, Case C: Trusted Recreation Information. Team Huss huss huss.

## Open the demo

- **Live demo:** https://kattabeknorbaev.github.io/lumora/ (best on a phone, or any desktop browser)
- **Or locally:** download `index.html` and open it. It is one file with no build step, no server and no login.

Keys on desktop: `→` next step, `←` back, `R` restart.

## The flow (about 90 seconds)

1. **Home**: "Where is the family going?", search and the AI assistant.
2. **AI assistant**: "3 best family places at Charvak for Dec 28 to 30, compare them".
3. **Comparison**: trust score, overall rating against the verified-guest rating, price, availability, age of the 3D tour, and a "Reality gap" warning.
4. **Venue page**: live 3D model with the venue's promises pinned on it, trust score you can tap to see why, rating breakdown (80% ID-verified guests, 20% phone-verified, unverified not counted).
5. **3D tour**: 360° Panoee tour and a 3D model you can rotate, with "Updated 6 days ago, confirmed by 14 guest videos".
6. **Dates and booking**: the money is held by the bank partner until checkout.
7. **Arrival**: one-time code plus location check, "+1% credit".
8. **Reality check**: a 20-second live video walk, compared with the 3D tour by AI, "Matches 96%".
9. **Verified review**: the trust score moves from 9.2 to 9.3.
10. **Payout**: from every $100, $93 goes to the owner and $7 to Ko‘rdim, of which $2 goes back to the guest.

The venue-owner view (Profile → Venue owner view) shows what a resort sees when a guest reports a broken promise.

## What is real and what is not

This is a clickable prototype. The three venues are **sample venues** with made-up names, all data is mock data, and no payment, booking, camera or AI call is real. The 360° tours are sample Panoee captures used to show how a venue tour would look inside the app.

## Settings

All at the top of `index.html`:

| Constant | What it does |
| --- | --- |
| `PANOEE_TOUR_URL`, `PANOEE_TOUR_URL_2`, `PANOEE_TOUR_URL_3` | Panoee tour link for each of the three venues. Empty string shows the built-in panorama. |
| `PANOEE_TOUR_NAMES` | Caption shown under each tour. |
| `USD_TO_SOM` | Demo exchange rate, 1 USD = 12,500 so‘m. |

## Built with

Plain HTML, CSS and JavaScript in a single file. The 3D models are drawn live with [three.js](https://threejs.org) r149 (MIT licence), which is included in the file so the demo also works offline.
