# ⚡ DipRadar

> Smart stock market dip scanner that detects and classifies dips into **market-wide temporary drops** vs **company-specific risks** across 480+ US & Indian stocks.

<p align="center">
  <img src="assets/screenshot.jpg" width="300" alt="DipRadar App Screenshot" style="border-radius: 16px;" />
</p>

<p align="center">
  <a href="https://expo.dev/artifacts/eas/GJlx327zjmHAaR7H6Wk8lYFLLhHsBDl_pbEn2xBzPoM.apk"><b>📲 Download Pre-built Android APK</b></a> • 
  <a href="https://expo.dev/accounts/deep265/projects/dip-radar"><b>Expo Project Dashboard</b></a>
</p>

---

## 🛠️ Required Versions

- **Node.js**: `v22.x` (tested on `v22.22.2`)
- **Python**: `3.11.x` (tested on `3.11.0`)

---

## 📲 Install & Run Pre-built App

You can install the app directly on an Android device without building:

- **Direct APK Download**: [Download DipRadar Android APK (.apk)](https://expo.dev/artifacts/eas/GJlx327zjmHAaR7H6Wk8lYFLLhHsBDl_pbEn2xBzPoM.apk)
- **Expo EAS Build Page**: [Expo Build #95c28625](https://expo.dev/accounts/deep265/projects/dip-radar/builds/95c28625-9159-424f-a98a-8f24bf87b510)
- **Expo Project**: [expo.dev/accounts/deep265/projects/dip-radar](https://expo.dev/accounts/deep265/projects/dip-radar)

---

## 🚀 Quick Start (Development)

### 1. Run the Mobile App (React Native / Expo)

From the project root:

```bash
# Install dependencies
npm ci

# Start the Expo app
npx expo start -c
```

- **On Phone**: Open the **Expo Go** app and scan the terminal QR code.
- **On Android Emulator**: Press `a` in the terminal.

> **💡 Good to know**: The app works out of the box in **Embedded Mode** — it fetches real-time prices and scans for dips directly on your phone with zero backend setup required!

---

### 2. Run the Backend (Python FastAPI) — Optional

The backend powers automated email alerts and provides a local web dashboard:

```bash
cd backend

# Option A: Using uv (fastest)
uv run python server.py

# Option B: Using standard Python
python -m venv venv
.\venv\Scripts\Activate.ps1    # On Windows (use "source venv/bin/activate" on Mac/Linux)
pip install -r requirements.txt
python server.py
```

- **Web Dashboard**: [http://localhost:8000/dashboard](http://localhost:8000/dashboard)
- **API Docs**: [http://localhost:8000/docs](http://localhost:8000/docs)

---

## 📱 Core Features

- **🔍 480+ Stock Scanner**: Live dip scanning across US ($S\&P\ 500$, $NASDAQ$) and Indian equities ($NSE$, $BSE$) by sector.
- **🧠 Dip Classification**: Uses Beta-adjusted excess return to flag whether a dip is a **temporary market discount** or a **genuine fundamental risk**.
- **📊 In-Depth Analytics**: Interactive timeframe charts (`1D` to `5Y`), 52-week high/low progress bars, RSI, SMAs, EMAs, MACD, and news sentiment.
- **🔔 Real-Time Alerts**: On-device vibration and popups, background push notifications, and responsive dark-mode HTML email alerts.

---

## ⚙️ Configuration (In-App)

You can customize everything directly in the mobile app's **Settings** screen:
- **Threshold Slider**: Customize dip trigger percentage (1% to 10%).
- **Engine Mode**: Toggle between **Embedded (On-Device)** and **Server (Python API)**.
- **Email Alerts**: Add your email address to receive dip alerts.
- **Data Keys (Optional)**: Add free API keys for [Finnhub](https://finnhub.io) (news/sentiment) or [Resend](https://resend.com) (client-side email delivery).

---

## 📦 Building a New Standalone APK

To trigger a new build on Expo servers:

```bash
eas login
eas build:configure
eas build -p android --profile preview
```

---

## 📖 Documentation

For quantitative formulas, architecture diagrams, and complete API specifications, see **[DOCUMENTATION.md](DOCUMENTATION.md)**.
