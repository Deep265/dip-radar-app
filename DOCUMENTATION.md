# DipRadar — Complete Architecture & Engineering Documentation

## 1. Executive Summary & Overview

**DipRadar** is an intelligent stock market dip detection, decomposition, and alert platform. Unlike standard alert tools that notify users whenever a stock drops by an arbitrary percentage, DipRadar mathematically decomposes price declines into:
- **Market-wide systemic drag** (Beta-adjusted market drops, often representing temporary valuation discounts / buying opportunities).
- **Company-specific idiosyncratic risk** (Drops driven by earnings cuts, accounting queries, or management exits, indicating genuine fundamental risk).
- **Mixed drag** (Combination of sector rotation and company headwind).

DipRadar operates as a **hybrid multi-platform ecosystem**:
1. **Cross-Platform Mobile App (React Native / Expo)**: Features an interactive 480+ stock universe scanner, an INDmoney/TradingView-style stock intelligence dashboard, background scanning with local push notifications, haptic alerts, and a standalone on-device calculation engine.
2. **Backend Engine (Python FastAPI)**: High-performance asynchronous analytics server that calculates beta regressions, executes market scans, manages email subscriber databases, renders responsive HTML alert templates, and dispatches real-time emails via SMTP.
3. **Web Preview Dashboard**: Built-in dark-themed web management interface served directly by the backend for monitoring live scanner results, previewing formatted HTML emails, and registering subscriber alerts.

---

## 2. System Architecture & Data Flow

```mermaid
flowchart TD
    subgraph MobileApp["Mobile App (React Native / Expo)"]
        UI["UI Screens\n(Feed / Watchlist / StockDetail / Settings)"]
        Engine["Dual Engine Selector\n(Embedded vs Server Mode)"]
        Embedded["Embedded Analyzer & Technical Indicators\n(RSI, MACD, SMA, EMA)"]
        BGTask["Background Scanner Task\n(expo-background-fetch / task-manager)"]
        ClientEmail["Client-side Dispatcher\n(Resend API / Webhook Relay)"]
    end

    subgraph ExternalAPIs["External Market Data Providers"]
        YF["Yahoo Finance v8 Chart & Screener API\n(Real-time quotes, 2Y history, 52W range)"]
        FH["Finnhub REST API\n(Company profiles, metrics, news sentiment)"]
        AV["Alpha Vantage API\n(Technical indicators fallback)"]
    end

    subgraph BackendSystem["Backend Service (FastAPI / Python)"]
        API["FastAPI REST Endpoints\n(/api/dips, /api/subscribe, /api/trigger-alerts)"]
        Decomp["Dip Decomposition Engine\n(CAPM Expected Move & Excess Return)"]
        MailEngine["Responsive HTML Emailer\n(MIME / SMTP Client)"]
        WebDash["Web Management Dashboard\n(/dashboard)"]
    end

    subgraph NotificationChannels["Delivery & Alerts"]
        Push["On-Device Push Notifications & Haptics"]
        SMTPMail["Email Inbox Delivery (SMTP / Resend)"]
    end

    UI --> Engine
    Engine -->|Embedded Mode| Embedded
    Engine -->|Server Mode| API
    
    Embedded --> YF
    UI --> FH
    UI --> AV
    
    API --> Decomp
    Decomp --> YF
    API --> MailEngine
    API --> WebDash

    BGTask --> Embedded
    BGTask --> Push
    BGTask --> ClientEmail
    ClientEmail --> SMTPMail
    MailEngine --> SMTPMail
```

---

## 3. Quantitative Dip Decomposition Math Model

The engine implements principles derived from the **Capital Asset Pricing Model (CAPM)** to decouple systemic beta risk from company-specific shocks.

### 3.1 Mathematical Formulations

1. **Benchmark Assignment**:
   - Indian Equities (`.NS`, `.BO`): Benchmark index is NIFTY 50 (`^NSEI`).
   - US Equities: Benchmark index is S&P 500 (`^GSPC`).

2. **Expected Systemic Move**:
   $$\text{Expected Move} = \beta_i \times \Delta_{\text{Index}}$$
   Where:
   - $\beta_i$ is the stock's sensitivity relative to its benchmark index.
   - $\Delta_{\text{Index}}$ is the percentage move of the benchmark index over the session.

3. **Excess (Idiosyncratic) Return**:
   $$\text{Excess Return} = \Delta_{\text{Actual}} - \text{Expected Move}$$

4. **Attribution Ratio**:
   $$\text{Market Portion} = \min\left(1.0, \frac{|\text{Expected Move}|}{\max(|\Delta_{\text{Actual}}|, 0.001)}\right)$$
   $$\text{Company Portion} = \max(0.0, 1.0 - \text{Market Portion})$$

### 3.2 Classification Matrix

| Company Portion | Tag | Classification Label | Signal Interpretation | Typical Opportunity |
| :--- | :--- | :--- | :--- | :--- |
| **$< 30\%$** | `market` | Market-wide (Temporary Dip) | Stock dropped due to broad macro drag; fundamentals intact | **High Opportunity (Buying Dip)** |
| **$30\% - 65\%$** | `mixed` | Mixed Sector/Company Signal | Combination of sector rotation and earnings re-rating | **Moderate (Monitor closely)** |
| **$> 65\%$** | `company` | Company-specific (Genuine Concern) | Outsized drop not explained by index; high volume spike | **High Risk (Avoid / Investigate)** |

---

## 4. Frontend Architecture (React Native / Expo)

### 4.1 Technology Stack
- **Framework**: React Native 0.81.5 with Expo SDK 54 (`expo: ~54.0.36`)
- **Language**: JavaScript (ES2022 / JSX)
- **State & Storage**: React Hooks (`useState`, `useEffect`, `useCallback`) + `@react-native-async-storage/async-storage`
- **Charts & Visualizations**: `react-native-gifted-charts`, `react-native-svg`
- **Background Automation**: `expo-task-manager`, `expo-background-fetch`
- **Device Features**: `expo-notifications`, `react-native.Vibration`, `@expo/vector-icons`
- **Styling**: Vanilla React Native `StyleSheet` with modular design tokens (`src/theme/theme.js`)

### 4.2 Directory & File Layout
```
dip-radar-app/
├── App.js                               # Root component, tab navigation, global state & modal alerts
├── app.json                             # Expo application configuration & EAS project linkage
├── eas.json                             # Expo Application Services build profiles (preview APK / production AAB)
├── package.json                         # Frontend dependencies & scripts
├── src/
│   ├── components/
│   │   ├── DipCard.js                   # Expandable dip card with attribution bar and metrics table
│   │   ├── FinancialChart.js            # Bar/line financial chart renderer
│   │   ├── IndicatorGauge.js            # Visual semi-circular / horizontal technical gauge
│   │   ├── PriceChart.js                # Interactive candlestick & line chart for 1D to 5Y
│   │   └── SentimentBadge.js            # Dynamic color-coded sentiment chip
│   ├── data/
│   │   ├── allMarketUniverse.js         # Curated list of 480+ US & Indian stocks organized by sector
│   │   └── stocks.js                    # Core data provider, watchlist defaults, API/Embedded switcher
│   ├── screens/
│   │   ├── FeedScreen.js                # Market Scanner dashboard with regional and sector filtering
│   │   ├── SettingsScreen.js            # Threshold slider, Engine mode switch, API keys, email subscription
│   │   ├── StockDetailScreen.js         # In-depth analytics: charts, indicators, news, profile
│   │   └── WatchlistScreen.js           # User-managed watchlist tracker
│   ├── services/
│   │   ├── apiKeys.js                   # In-memory getter/setter for runtime API tokens
│   │   ├── backgroundTaskManager.js     # Background job scheduling & notification dispatcher
│   │   ├── emailService.js              # Client-side HTML email compiler (Resend API & Webhook relay)
│   │   ├── embeddedAnalyzer.js          # Standalone on-device Yahoo Finance price & dip scanner
│   │   ├── marketScanner.js             # High-speed market-wide scanner with caching & cookie/crumb resolution
│   │   ├── newsService.js               # Finnhub company news & sentiment classifier
│   │   ├── stockDataService.js          # Multi-source intelligence (Yahoo v8 charts + Finnhub profile/metrics)
│   │   └── technicalIndicators.js       # Mathematical computation of RSI (Wilder's), SMA, EMA, MACD
│   └── theme/
│       └── theme.js                     # Unified dark palette tokens (backgrounds, accents, borders)
```

### 4.3 Key Mobile Features
1. **Dual Engine Mode**:
   - **Embedded Mode (Default)**: Direct client-to-data-provider communication without needing the Python server running.
   - **Server Mode**: Connects to the FastAPI backend for centralized data aggregation.
2. **Scanner Screen (`FeedScreen.js`)**:
   - Filter by **All Markets**, **US Equities**, or **Indian Equities (`.NS`)**.
   - Filter by **Sector** (Technology, Financials, Healthcare, Consumer, Energy, Auto, etc.).
   - Visual attribution bar representing market percentage vs. company percentage.
3. **Deep Analytics (`StockDetailScreen.js`)**:
   - Timeframes: `1D`, `5D`, `1MO`, `6MO`, `1Y`, `5Y`, `MAX`.
   - Technical Indicators: 14-day Wilder's RSI, 20/50/200 SMA, 12/26 EMA, MACD line & signal.
   - 52-Week High/Low range visual progress bar.
   - Real-time sentiment tagging based on company news.

---

## 5. Backend Architecture (Python FastAPI)

### 5.1 Technology Stack
- **Framework**: FastAPI `>=0.100.0`
- **ASGI Server**: Uvicorn `>=0.22.0`
- **Data & Financial Analytics**: `yfinance >=0.2.28`, `pandas >=2.0.0`
- **Validation**: Pydantic v2 (`BaseModel`)
- **Environment**: `python-dotenv`
- **Package Manager**: `uv` (modern Python package manager) or standard `pip`

### 5.2 Directory & File Layout
```
backend/
├── pyproject.toml         # Python project definition & dependencies for uv
├── requirements.txt       # Standard pip dependency requirements
├── server.py              # FastAPI app instance, CORS, REST routes, in-memory DB
├── dip_analyzer.py        # Quantitative CAPM analysis & yfinance market fetcher
├── emailer.py             # Responsive dark-mode HTML email template generator & SMTP dispatcher
├── README.md              # Backend quickstart guide
└── static/
    └── index.html         # Responsive web dashboard for monitoring & email preview
```

### 5.3 Backend Modules Breakdown
- **`server.py`**:
  - Exposes REST endpoints with open CORS (`allow_origins=["*"]`).
  - Stores subscribers in memory (`SUBSCRIBERS_DB`).
  - Logs sent email alerts in memory (`SENT_EMAILS_LOG`).
  - Serves static assets and the web dashboard at `/dashboard` and `/`.
- **`dip_analyzer.py`**:
  - Contains ticker metadata (`KNOWN_STOCKS`) for US and Indian tickers with pre-calibrated betas.
  - Queries `yfinance.Ticker` for 5-day historical closes to compute actual daily moves and benchmark index moves.
  - Implements deterministic fallback simulation when external financial endpoints are throttled or offline.
- **`emailer.py`**:
  - Generates responsive, email-client-safe inline HTML with custom CSS for dark mode.
  - Includes stock symbol, current price, day's percentage move, attribution bars, expected move, excess return, and news context.
  - Connects to SMTP via `smtplib.SMTP` using TLS (`starttls()`) and authenticates with credentials. Falls back to logging if SMTP is unconfigured.

---

## 6. API Reference & Contract

### 6.1 Backend REST API Endpoints

#### `GET /api/health`
Health check and database diagnostics.
- **Response `200 OK`**:
  ```json
  {
    "status": "healthy",
    "service": "DipRadar Backend API",
    "subscribers_count": 1,
    "emails_sent_count": 0
  }
  ```

#### `GET /api/dips`
Scans and decomposes stock moves across specified tickers or defaults.
- **Query Parameters**:
  - `threshold` *(float, optional, default: 3.0)*: Minimum dip percentage (e.g. `3.0` for $\le -3.0\%$).
  - `tickers` *(string, optional)*: Comma-separated list of symbols (e.g. `INFY.NS,RELIANCE.NS,AAPL`).
- **Response `200 OK`**:
  ```json
  {
    "as_of": "2026-08-15",
    "threshold_pct": 3.0,
    "count": 2,
    "dips": [
      {
        "ticker": "TATAMOTORS.NS",
        "name": "Tata Motors Ltd",
        "sector": "Auto",
        "beta": 1.35,
        "price": 945.50,
        "actual": -4.85,
        "expected": -2.43,
        "excess": -2.42,
        "marketPortion": 0.50,
        "companyPortion": 0.50,
        "cls": "mixed",
        "classification_label": "Mixed Sector/Company Signal",
        "is_temporary": true,
        "risk_level": "Moderate - Watch closely",
        "volumeSpike": 1.8,
        "news": "Combination of sector headwind and company earnings re-rating.",
        "index_symbol": "^NSEI",
        "index_move": -1.8,
        "timestamp": "2026-11-28T11:45:00.000000"
      }
    ]
  }
  ```

#### `POST /api/subscribe`
Registers an email address for automated alerts.
- **Request Body**:
  ```json
  {
    "email": "investor@example.com",
    "threshold": 3.0,
    "mute_market": false,
    "email_enabled": true,
    "push_enabled": true
  }
  ```
- **Response `200 OK`**:
  ```json
  {
    "message": "Successfully registered investor@example.com for DipRadar alerts!",
    "subscriber": { ... }
  }
  ```

#### `POST /api/trigger-alerts`
Triggers an immediate market scan and dispatches email notifications.
- **Request Body**:
  ```json
  {
    "recipient_email": "investor@example.com",
    "threshold": 3.0,
    "watchlist": [ { "ticker": "NVDA" }, { "ticker": "RELIANCE.NS" } ]
  }
  ```
- **Response `200 OK`**:
  ```json
  {
    "status": "triggered",
    "dips_found": 1,
    "recipients_notified": 1,
    "results": [
      {
        "status": "sent",
        "recipient": "investor@example.com",
        "mode": "smtp"
      }
    ]
  }
  ```

#### `GET /api/sent-emails`
Retrieves in-memory logs of dispatched emails with full HTML preview.

#### `GET /api/stocks/search`
Auto-completes and searches tickers from the known universe.
- **Query Parameters**: `query` *(string)*

---

### 6.2 External Third-Party APIs

| Provider | Endpoint | Purpose | Authentication |
| :--- | :--- | :--- | :--- |
| **Yahoo Finance** | `https://query1.finance.yahoo.com/v8/finance/chart/{ticker}` | Real-time prices, 2-year OHLCV, 52W range | None required (custom User-Agent) |
| **Yahoo Screener** | `https://query2.finance.yahoo.com/v1/finance/screener` | Market-wide volume & top dip queries | Cookie + Crumb session token |
| **Finnhub** | `https://finnhub.io/api/v1/stock/profile2` | Industry, company profile, share float | Query param `token={KEY}` |
| **Finnhub** | `https://finnhub.io/api/v1/stock/metric` | 52W high/low, 3-month average volume | Query param `token={KEY}` |
| **Finnhub** | `https://finnhub.io/api/v1/company-news` | 7-day company news headlines | Query param `token={KEY}` |
| **Alpha Vantage** | `https://www.alphavantage.co/query` | Fallback technical indicators (RSI, SMA, EMA) | Query param `apikey={KEY}` |
| **Resend** | `https://api.resend.com/emails` | Direct mobile email alert delivery | Header `Authorization: Bearer {KEY}` |

---

## 7. Environment Variables & Secret Configuration

### 7.1 Backend Environment Variables (`backend/.env`)

Create a `.env` file in the `backend/` directory:

```ini
# --- SMTP Mailer Settings (Required for live email delivery) ---
SMTP_SERVER=smtp.gmail.com
SMTP_PORT=587
SMTP_USER=your_email@gmail.com
SMTP_PASS=your_16_digit_app_password
SMTP_FROM=alerts@dipradar.app

# --- Server Options (Optional) ---
PORT=8000
HOST=0.0.0.0
CURRENT_TIME=2026-11-28
```

> [!NOTE]
> If `SMTP_SERVER` or `SMTP_USER` are omitted, the backend automatically operates in **Local Preview Mode**: alerts are formatted into full HTML and displayed on the Web Dashboard (`/dashboard`) without throwing errors.

---

### 7.2 Frontend API Keys & Configuration

API keys can be supplied directly in the mobile app under the **Settings Screen** or defaulted in `src/services/apiKeys.js`:

```javascript
// src/services/apiKeys.js
let FINNHUB_API_KEY = 'your_finnhub_key_here';          // Free from https://finnhub.io
let ALPHA_VANTAGE_API_KEY = 'your_alphavantage_key';     // Free from https://www.alphavantage.co
```

**Mobile Settings Screen Options**:
- **Finnhub API Key**: Powers real-time news retrieval and company sentiment analysis.
- **Alpha Vantage API Key**: Used as a fallback for calculating technical indicators.
- **Resend API Key**: Enables direct-from-mobile email delivery without requiring a self-hosted backend.
- **Custom Webhook URL**: Directs formatted alert payloads to Zapier, Make, or custom relays.
- **Backend API URL**: Specifies the host of the Python backend (defaults to `http://localhost:8000`).

---

## 8. Complete Setup & Installation Guide

### 8.1 Prerequisites
- **Node.js**: `v18.x` or higher (`node -v`)
- **npm**: `v9.x` or higher (`npm -v`)
- **Python**: `v3.9` to `v3.12` (`python --version`)
- **uv** (Recommended Python manager): `pip install uv`
- **Expo CLI**: Installed via npx (`npx expo`)
- **EAS CLI** (Optional, for building APKs): `npm install -g eas-cli`

---

### 8.2 Backend Setup & Execution

#### Option A: Using `uv` (Recommended)
```bash
# 1. Navigate to the backend directory
cd dip-radar-app/backend

# 2. Run the server directly (uv creates and manages the virtual environment automatically)
uv run python server.py
```
*Or with hot-reloading for development:*
```bash
uv run uvicorn server:app --reload --host 0.0.0.0 --port 8000
```

#### Option B: Using standard Python `venv` + `pip`
```bash
cd dip-radar-app/backend

# Create virtual environment
python -m venv venv

# Activate virtual environment
# On Windows (PowerShell):
.\venv\Scripts\Activate.ps1
# On macOS/Linux:
source venv/bin/activate

# Install dependencies
pip install -r requirements.txt

# Start the server
python server.py
```

The backend will be available at:
- **API Base**: `http://localhost:8000`
- **Interactive OpenAPI Documentation**: `http://localhost:8000/docs`
- **Web Dashboard**: `http://localhost:8000/dashboard`

---

### 8.3 Frontend Setup & Execution

```bash
# 1. From the project root
cd dip-radar-app

# 2. Clean installation of dependencies
npm ci

# 3. Start Expo development server with cache cleared
npx expo start -c
```

#### Running on Devices:
1. **Physical Phone (Expo Go)**:
   - Install **Expo Go** from Google Play Store or Apple App Store.
   - Ensure your phone and development PC are on the **same Wi-Fi network**.
   - Scan the QR code displayed in your terminal using the Expo Go app.
   - *Connecting to local backend from physical phone*: In the app's Settings screen, change the Backend URL from `http://localhost:8000` to your PC's local network IP (e.g., `http://192.168.1.100:8000`).
2. **Android Emulator**:
   - Press `a` in the terminal to launch on a running Android Virtual Device (AVD).
   - In Android Emulator, `http://10.0.2.2:8000` maps to your development PC's `localhost:8000`.

---

### 8.4 Standalone Android APK & Expo Build Link

- **Direct APK Download**: [Download DipRadar Android APK (.apk)](https://expo.dev/artifacts/eas/GJlx327zjmHAaR7H6Wk8lYFLLhHsBDl_pbEn2xBzPoM.apk)
- **Expo EAS Build Page**: [Expo Build #95c28625](https://expo.dev/accounts/deep265/projects/dip-radar/builds/95c28625-9159-424f-a98a-8f24bf87b510)
- **Expo Project Dashboard**: [expo.dev/accounts/deep265/projects/dip-radar](https://expo.dev/accounts/deep265/projects/dip-radar)

#### Compiling a New Standalone Android APK
To trigger a fresh build on Expo's cloud build servers:

```bash
# 1. Authenticate with your free Expo account
eas login

# 2. Link the project
eas build:configure

# 3. Build standalone APK using the preview profile
eas build -p android --profile preview
```

When the cloud build finishes (~10-15 minutes), EAS provides a download URL to install the `.apk` directly onto your Android device.

---

## 9. Troubleshooting & FAQ

### 1. Metro Bundling Error: `Unable to resolve "react-native/unstable-internals-do-not-use"`
- **Cause**: Corrupted `package-lock.json` caused npm to install duplicate, mismatched `expo@58` modules inside `node_modules/expo/node_modules/expo/`.
- **Fix**:
  ```powershell
  git restore package-lock.json
  Remove-Item -Recurse -Force node_modules
  npm ci
  npx expo start -c
  ```

### 2. Physical Phone cannot reach Python Backend
- **Cause**: `localhost` inside a mobile device refers to the phone itself, not your development PC.
- **Fix**: Find your PC's LAN IP (`ipconfig` on Windows, look for IPv4 e.g. `192.168.1.x`). In the mobile app's Settings tab, set the Backend URL to `http://192.168.1.x:8000`. Also ensure Windows Firewall allows inbound connections on port 8000.

### 3. Background Scanner Notifications in Expo Go
- **Notice**: Starting in Expo SDK 53/54, background native notifications are restricted inside the generic Expo Go client. The app contains automatic safe fallbacks to prevent crashes. To test background push notifications with device wake-up, compile a preview build via `eas build -p android --profile preview`.

---

## 10. Disclaimer
DipRadar is an analytical modeling tool intended for educational and personal research purposes. The calculated metrics, signals, and excess returns do not constitute financial or investment advice. Always conduct independent diligence before making trading decisions.
