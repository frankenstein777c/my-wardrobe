# My Wardrobe

Personal iPhone web app: a clothing capsule with outfit rules, fit checks and measurements.

- Static files, no build step. Serve over HTTPS (GitHub Pages), open in Safari, then Share → Add to Home Screen.
- Data stays on the phone. `keep.js` saves and backs up; `photos.js` keeps photos in IndexedDB.
- Weather comes from Open-Meteo using your location rounded to about 10 km.
- Outfit rules are in `rules.js`.
