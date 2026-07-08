<div align="center">

<img src="icons/icon-192.png" width="96" height="96" alt="Workout Tracker icon" />

# Workout Tracker

**A fast, offline-first workout tracker — installable on your phone, no account, no backend.**

Built with plain HTML, CSS, and vanilla JavaScript. No frameworks. No build step.

[**▶ Live Demo**](https://deeptanshuyadav4.github.io/fitforge/)

</div>

---

## What it is

A mobile-first Progressive Web App (PWA) for logging gym workouts. It's designed for real gym use: a dark, high-contrast interface with big tap targets you can hit one-handed between sets. Everything is stored locally in the browser, so it works with no internet connection and requires no sign-up.

You can **install it to your home screen** (Add to Home Screen) and it opens full-screen like a native app.

## Features

- 🏋️ **Exercise library by muscle group** — Chest, Back, Legs, Shoulders, Biceps, Triceps, each pre-filled with common and niche exercises. Add your own custom exercises from the UI.
- ⚡ **Fast set logging** — pick a muscle group → exercise → log sets as *weight × reps* using large +/− steppers (no keyboard). Each new set pre-fills with your last-used weight and reps, so logging is near-zero taps.
- 👤 **Local profile** — a one-time setup (name, age, sex required; blood group and bodyweight optional) stored on-device. No cloud, no login.
- 📅 **History calendar** — a monthly calendar marks the days you trained; tap a day to see exactly what you logged.
- 🏆 **Automatic PR tracking** — detects your best weight and best estimated 1-rep-max per exercise, and flashes a **"New PR!"** badge when you beat one.
- ⚖️ **kg / lbs toggle** — switch units anywhere. Each set stores its raw value and unit, so switching only changes the *display* — your data is never rounded or corrupted.
- 📊 **Dashboard stats** — workouts logged, sessions this month, and distinct exercises trained, at a glance.
- 📴 **Fully offline** — a service worker caches the app shell; it loads instantly even with no signal.

### On the roadmap

- 📈 Progress graphs (per-exercise weight-over-time and volume-over-time, via Chart.js)
- ⏱️ Between-sets rest timer with presets and a finish alert
- 💡 Hardcoded insights ("Bench +2.5kg this month — progressing", "Back not trained in 7+ days")

## Tech stack

| Area | Choice | Why |
|------|--------|-----|
| Language | Vanilla JavaScript (ES modules) | No framework needed at this size; keeps it dependency-free and fast |
| Storage | Browser `localStorage` | Works offline, no backend, no database to host |
| Offline / install | Service Worker + Web App Manifest | Makes it a true installable PWA |
| Hosting | GitHub Pages (static) | Free, zero-config for static sites |

There is **no build step** — the files you see are the files that run.

## Architecture

The code is deliberately split by responsibility so each file has one job:

```
workout-tracker-pwa/
├── index.html              # The single-page shell — all screens live here, JS shows/hides them
├── manifest.json           # PWA metadata (name, icons, theme) for installability
├── sw.js                   # Service worker — offline caching (stale-while-revalidate)
├── css/
│   └── style.css           # Dark theme; design tokens (colors, sizes) at the top for easy tuning
├── icons/                  # App icons (192/512 PNG, maskable, apple-touch, favicon)
└── js/
    ├── data/
    │   └── exercises.js     # The exercise library — pure data, easy to edit and extend
    ├── units.js            # Pure logic: kg⇄lbs conversion + 1-rep-max estimation
    ├── storage.js          # The ONLY file that touches localStorage (the "data layer")
    └── app.js              # UI layer: renders views, handles taps, calls storage.js
```

**Design principle:** `app.js` (UI) never touches `localStorage` directly — it always goes through `storage.js`. And `units.js` is pure math with no UI or storage, so the conversion rules can be reasoned about (and tested) in isolation. This separation is what keeps the app readable as it grows.

## Data model

Everything lives under a few `localStorage` keys, each holding JSON:

- **`workoutTracker.sessions`** — one entry per day you trained:
  ```json
  [{
    "date": "2026-07-08",
    "entries": [{
      "exerciseId": "chest-flat-bench-press",
      "muscleGroup": "Chest",
      "sets": [{ "weight": 60, "unit": "kg", "reps": 8 }]
    }]
  }]
  ```
  Each set stores its **raw weight and its unit** — this is what makes the kg/lbs toggle non-destructive.
- **`workoutTracker.profile`** — `{ name, age, sex, bloodGroup, bodyweight }`
- **`workoutTracker.customExercises`** — exercises added from the UI
- **`workoutTracker.settings`** — `{ unit: "kg" | "lbs" }`

Personal records are **computed on the fly** from `sessions` (normalized to kg for comparison) rather than stored separately, so they can never drift out of sync with the actual logged data.

## Run it locally

The app uses ES modules, which browsers only load over HTTP (not by double-clicking the file). Any static server works:

```bash
# with Python 3 (no install needed)
python -m http.server 8080
```

Then open **http://localhost:8080**.

To test on your phone, run the server on your computer, find your computer's local IP (`ipconfig` / `ifconfig`), make sure your phone is on the same Wi-Fi, and visit `http://<your-computer-ip>:8080`.

## Deploy

Hosted free on **GitHub Pages** from the repository root. Any push to the `main` branch updates the live site automatically.

## License

MIT — free to use, learn from, and build on.
