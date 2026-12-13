# Damgo, dark edition (alternative build)

A second take on the same prototype. It does not replace the app in the repo root: it lives in this folder only. If this branch is merged, it opens at `https://kattabeknorbaev.github.io/lumora/dark/` next to the main demo.

## What is different from the root app

- **Dark iOS look** with an ice-blue accent.
- **3D model with real ground.** The tour's drone panorama is laid on the ground, a photo sphere stands at each scene's GPS point, and the venue's promises are pinned where a guest can check them. Tap a sphere or a pin and you stand in that exact panorama.
- **Three sample venues**, including one whose tour has no GPS and no drone shot. That one gets a floor-plan layout drawn from the tour's links.
- **Each promise has a "See" button** that opens the panorama where it can be checked.
- **Reality check** uses the live panorama as the camera view and compares real frames.

## How the 3D model is made

Nothing is modelled by hand and there is no outside conversion service. The app reads the 360 tour that already exists on Panoee: the panoramas, the GPS point of each one, the links between them and the drone panorama. From that it builds the model in the browser with three.js. It is a site model made of panoramas, not a measured mesh of each room.

## What is real and what is not

No payment, booking, camera or AI call is real. The venues, names, prices, scores, reviews, guest videos and warnings are made up.

The 360° panoramas are real. They come from three public tours on Panoee and stand in for sample venues:

| Sample venue in the app | Source tour on Panoee |
| --- | --- |
| Ko‘l Nafasi Family Resort | [Hotel Laguna Azul](https://tour.panoee.net/hotel-laguna-azul) |
| Tog‘ Shabadasi Guesthouse | [Panorama Glass Lodge](https://tour.panoee.net/Panorama_Glass_Lodge_South) |
| Zumrad Sohil Resort | [Villas Bahia](https://tour.panoee.net/villasbahia) |

Nothing in the app describes those real places. The low score and the "pool closed" story are invented to show how the product works. The panoramas belong to their owners and are used here only as sample captures in a student prototype.

## Files

- `index.html`: the built app, one file, no server needed. Full-quality panoramas load from Panoee, so it needs internet.
- `source/src.html`: the app (markup, styles, screens).
- `source/k3d.js`: the 3D model and panorama viewer.
- `source/tourdata.js`: tour data of the three venues (scenes, GPS points, links, small previews), read from each tour's public page.
- `source/three.min.js`: three.js r149, MIT licence.
- `source/build.py`: joins the four files into `index.html`. Run `python3 dark/source/build.py`.
