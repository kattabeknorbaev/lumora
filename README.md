# Damgo — see it before you go

Working prototype for the Lumora × Samsung IT Case Competition (Case C: Trusted Recreation Information), team Huss huss huss.

**Live demo:** https://kattabeknorbaev.github.io/lumora/ (open on a phone, or on a laptop where it shows in a phone frame; → walks the demo, R restarts)

## What it does
Nodira asks Damgo for family places at Charvak, compares them by proof instead of ads, walks through the venue in 3D, books with the money held until checkout, checks in with a one-time code, films a 20-second reality check that AI compares with the 3D tour, and leaves one verified review that moves the trust score.

## The 3D model
- The venues use real public 360° tours from Panoee (Hotel Laguna Azul, Peru and Panorama Glass Lodge, Iceland) as stand-ins for sample venues; venue names, prices and scores are made up.
- The model is built from the tour itself: every Panoee scene has a GPS point, so each spot sits where it really is; links between spots come from the tour's hotspots, and each spot's compass heading is solved from those links.
- Tapping a spot opens that exact 360° photo (three.js), with Panoee's own hotspots to walk on. "Open in Panoee" opens the same scene in Panoee's viewer. VR works in headset browsers (WebXR).
- Day trips (Registan, Shah-i-Zinda, Amir Temur) open the original Panoee tours.

No backend, no build step: `index.html` plus `vendor/three.module.min.js` (three.js r170, MIT).
