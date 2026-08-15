# Dip Radar — React Native (Expo) project

Personal dip-detection app: scans your watchlist, classifies each dip as
**market-wide**, **company-specific**, or **mixed** using beta-adjusted
excess return, and gives you a swipeable feed + watchlist + settings.

This ships with **demo data** (`src/data/stocks.js` → `fetchLatestMoves`).
Wire that function to your real backend to get live prices and real alerts.

## 1. Install prerequisites

- Node.js 18+ (`node -v` to check)
- An Expo account (free) — sign up at https://expo.dev
- The EAS CLI: `npm install -g eas-cli`

## 2. Install project dependencies

```bash
cd dip-radar-app
npm install
```

## 3. Run it on your phone first (fastest way to check it works)

```bash
npx expo start
```

Scan the QR code with the **Expo Go** app (install from Play Store) on your
Android phone. The app loads live — no build needed yet. Good for iterating.

## 4. Build a real, installable APK

```bash
eas login
eas build:configure     # links this project to your Expo account, updates app.json's projectId
eas build -p android --profile preview
```

This uploads the project to Expo's build servers and compiles a real `.apk`.
Takes ~10-15 minutes. When done, EAS gives you a download link — open it on
your phone (or `adb install` it) to install the app directly, no Play Store
needed.

> The `preview` profile in `eas.json` is set to build a plain `.apk`
> (installable directly). The `production` profile builds an `.aab`, which is
> what you'd need if you ever publish to the Play Store instead.

## 5. Wire up real data (next step)

Replace the body of `fetchLatestMoves()` in `src/data/stocks.js` with a
`fetch()` call to a backend endpoint that:

1. Pulls current + historical prices (yfinance / Alpha Vantage / Polygon.io)
2. Computes each stock's beta vs. its index over a trailing window
3. Computes today's excess return = actual move − (beta × index move)
4. Pulls recent news (NewsAPI / Finnhub) and volume vs. average
5. Returns the same JSON shape this file already produces

That backend is also where email (SendGrid/SES) and push (Firebase Cloud
Messaging) delivery should live — a phone app can't reliably run scheduled
background jobs or send emails on its own. Ask me to scaffold that Python
service next and I'll match its output shape to this file exactly, so the
swap is a one-line change.

## Project structure

```
App.js                        Root component, tab switching, shared state
src/theme/theme.js             Color tokens
src/data/stocks.js              Demo data + classification logic (swap for real API)
src/components/DipCard.js       Expandable dip card w/ signal bar
src/screens/FeedScreen.js       Main dashboard
src/screens/WatchlistScreen.js  Add/remove tracked tickers
src/screens/SettingsScreen.js   Threshold + alert toggles
```

## Notes

- Not investment advice — this is a personal signal tool, not a research report.
- If you plan to ever share this beyond yourself, check local securities
  regulations before distributing alerts to other people.
