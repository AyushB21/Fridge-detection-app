# 🍳 Ten-Minute Fridge Chef (React)

**🔗 Live demo: https://fridge-detection-app.vercel.app**

Snap a photo of your fridge and let AI turn it into quick, delicious recipes — in 10 minutes or less. Built with **React + Vite**, powered by **Google Gemini**.

## ✨ Features

- **Landing page** with feature highlights and a sponsored slot.
- **Snap & Detect** — upload or photograph your fridge; the AI identifies your ingredients.
- **Make Your Own Meal** — a chat-style section: type any dish and get the full ingredient list, prep time and steps.
- **Multiple dish ideas** — get 3–5 candidate dishes per scan and pick one from a popup.
- **Healthy Mode** — high-protein, wholesome recipes with per-serving nutrition estimates.
- **Indian-first** bias (works for continental too), plus cuisine / spice / veg-non-veg / morning-drink controls.
- **Model picker** — choose the Gemini model; it's validated with your key before use.
- **Built-in 10-minute cooking timer** with a radial progress ring and alerts.
- **Elaborate Steps** on demand, **light/dark theme**, and full **back-button routing**.

## 🗂️ Tech

```
index.html            # Vite entry
src/
  main.jsx            # React bootstrap
  App.jsx             # State, routing, API orchestration
  styles.css          # Full design system (light/dark, animations)
  lib/gemini.js       # Gemini API client + prompts
  hooks/              # useTheme, useTimer
  components/
    Header.jsx, DishModal.jsx
    screens/          # Landing, ApiKey, Dashboard, Loading, Recipe, MakeMeal
```

The app is a **static SPA** — all Gemini calls are made client-side from the browser.

## 🔑 Gemini API key

1. Go to [Google AI Studio](https://aistudio.google.com/).
2. Sign in → **Create API Key**.
3. Paste it into the app when you start scanning. It's stored only in your browser's `localStorage`.

## 🚀 Run locally

```bash
npm install
npm run dev      # start Vite dev server
npm run build    # production build -> dist/
npm run preview  # preview the production build
```

## ☁️ Deploy to Vercel

Zero-config — Vercel auto-detects Vite. Import the repo at [vercel.com/new](https://vercel.com/new) (Framework preset: **Vite**, Build: `npm run build`, Output: `dist`). `vercel.json` is included.

## ⚠️ Notes

- The API key lives in the user's browser only. For a shared/production deployment, proxy Gemini through a backend so the key isn't exposed client-side.
- Nutrition figures are AI estimates — treat them as guidance, not exact values.
