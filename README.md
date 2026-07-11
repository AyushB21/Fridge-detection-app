# 🍳 Ten-Minute Fridge Chef

Snap a photo of your fridge and let AI turn it into quick, delicious recipes — in 10 minutes or less. Powered by Google Gemini.

## ✨ Features

- **Snap & Detect** — upload or photograph your fridge; the AI identifies your ingredients.
- **Multiple dish ideas** — get 3–5 candidate dishes per scan and pick the one you want from a popup.
- **Healthy Mode** — high-protein, wholesome recipes with per-serving nutrition estimates.
- **Indian-first** — biased toward authentic, popular Indian dishes (works for continental too).
- **Taste controls** — cuisine, spice level, veg/non-veg, optional morning drink.
- **Built-in 10-minute cooking timer** with a radial progress ring and alerts.
- **Elaborate Steps** — expand any recipe into detailed, timed instructions on demand.
- **Light / Dark theme** toggle (remembers your choice).

## 🗂️ Project structure

```
index.html      # App markup (single-page, multi-view)
style.css       # Styling, theming, animations
app.js          # App logic + Gemini API client (runs entirely in the browser)
vercel.json     # Static hosting config for Vercel
```

The app is **fully static** — all Gemini calls are made client-side from the browser. The `server/` folder is a placeholder and is not required to run the app.

## 🔑 Getting a Gemini API key

1. Go to [Google AI Studio](https://aistudio.google.com/).
2. Sign in and click **Create API Key**.
3. Paste it into the app on first launch. It is stored only in your browser's `localStorage`.

## 🚀 Run locally

Because it's static, just serve the folder with any static server:

```bash
npx serve .
# or
python -m http.server 8000
```

Then open the printed URL. (Opening `index.html` directly also works, though a local server is recommended for camera access.)

## ☁️ Deploy to Vercel

This repo is Vercel-ready via `vercel.json` (no build step).

**Option A — Dashboard:** Import the GitHub repo at [vercel.com/new](https://vercel.com/new) and deploy. Framework preset: **Other**.

**Option B — CLI:**

```bash
npm i -g vercel
vercel        # preview
vercel --prod # production
```

## ⚠️ Notes

- The API key lives in the user's browser only. For a shared/production deployment, consider proxying Gemini through a backend so the key is never exposed client-side.
- Nutrition figures are AI estimates — treat them as guidance, not exact values.
