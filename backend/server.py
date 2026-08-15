import os
import logging
from typing import List, Optional, Dict, Any
from fastapi import FastAPI, HTTPException, Query, BackgroundTasks
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from fastapi.responses import HTMLResponse, JSONResponse
from pydantic import BaseModel

from dip_analyzer import scan_watchlist_dips, analyze_ticker, KNOWN_STOCKS
from emailer import send_dip_alert_email, SENT_EMAILS_LOG

# Set up logging
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger("dip_radar_server")

app = FastAPI(
    title="DipRadar Backend API",
    description="Decomposition model & email alert system for stock market dips.",
    version="1.0.0"
)

# CORS Configuration for React Native and Web access
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# In-memory storage for active email subscribers
SUBSCRIBERS_DB: Dict[str, Dict[str, Any]] = {
    "user@example.com": {
        "email": "user@example.com",
        "threshold": 3.0,
        "mute_market": False,
        "email_enabled": True,
        "push_enabled": True,
        "registered_at": "2026-08-15T12:00:00"
    }
}

DEFAULT_WATCHLIST = [
    {'ticker': 'RELIANCE.NS'},
    {'ticker': 'INFY.NS'},
    {'ticker': 'HDFCBANK.NS'},
    {'ticker': 'TATAMOTORS.NS'},
    {'ticker': 'ZOMATO.NS'},
    {'ticker': 'ASIANPAINT.NS'},
    {'ticker': 'AAPL'},
    {'ticker': 'NVDA'},
    {'ticker': 'TSLA'}
]

class SubscribeRequest(BaseModel):
    email: str
    threshold: float = 3.0
    mute_market: bool = False
    email_enabled: bool = True
    push_enabled: bool = True

class TriggerAlertRequest(BaseModel):
    recipient_email: Optional[str] = None
    threshold: float = 3.0
    watchlist: Optional[List[Dict[str, Any]]] = None


@app.get("/api/health")
def health_check():
    return {
        "status": "healthy",
        "service": "DipRadar Backend API",
        "subscribers_count": len(SUBSCRIBERS_DB),
        "emails_sent_count": len(SENT_EMAILS_LOG)
    }

@app.get("/api/dips")
def get_dips(
    threshold: float = Query(3.0, description="Dip percentage threshold e.g. 3.0 for -3%"),
    tickers: Optional[str] = Query(None, description="Comma separated tickers e.g. INFY.NS,RELIANCE.NS,AAPL")
):
    """
    Returns classified stock dips for a watchlist.
    """
    if tickers:
        watchlist = [{'ticker': t.strip()} for t in tickers.split(',') if t.strip()]
    else:
        watchlist = DEFAULT_WATCHLIST

    dips = scan_watchlist_dips(watchlist, threshold_pct=threshold)
    return {
        "as_of": os.getenv("CURRENT_TIME", "2026-08-15"),
        "threshold_pct": threshold,
        "count": len(dips),
        "dips": dips
    }

@app.post("/api/subscribe")
def subscribe_user(req: SubscribeRequest):
    """
    Registers or updates a user email address for market dip alerts.
    """
    SUBSCRIBERS_DB[req.email] = {
        "email": req.email,
        "threshold": req.threshold,
        "mute_market": req.mute_market,
        "email_enabled": req.email_enabled,
        "push_enabled": req.push_enabled,
    }
    logger.info(f"Subscribed user: {req.email} (threshold: {req.threshold}%)")
    return {
        "message": f"Successfully registered {req.email} for DipRadar alerts!",
        "subscriber": SUBSCRIBERS_DB[req.email]
    }

@app.get("/api/subscribers")
def get_subscribers():
    """
    Lists active registered email subscribers.
    """
    return list(SUBSCRIBERS_DB.values())

@app.post("/api/trigger-alerts")
def trigger_alerts(req: TriggerAlertRequest, background_tasks: BackgroundTasks):
    """
    Scans market dips and sends HTML email alerts to registered subscribers.
    """
    threshold = req.threshold
    watchlist = req.watchlist if req.watchlist else DEFAULT_WATCHLIST
    dips = scan_watchlist_dips(watchlist, threshold_pct=threshold)

    recipients = []
    if req.recipient_email:
        recipients = [req.recipient_email]
    else:
        recipients = [sub["email"] for sub in SUBSCRIBERS_DB.values() if sub.get("email_enabled", True)]

    dispatch_results = []
    for email in recipients:
        sub_info = SUBSCRIBERS_DB.get(email, {})
        # Filter out market-wide dips if user opted to mute market dips
        filtered_dips = dips
        if sub_info.get("mute_market", False):
            filtered_dips = [d for d in dips if d['cls'] != 'market']

        res = send_dip_alert_email(email, filtered_dips, threshold=threshold)
        dispatch_results.append(res)

    return {
        "status": "triggered",
        "dips_found": len(dips),
        "recipients_notified": len(recipients),
        "results": dispatch_results
    }

@app.get("/api/sent-emails")
def get_sent_emails():
    """
    Returns in-memory preview log of sent emails for local web dashboard.
    """
    return SENT_EMAILS_LOG

@app.get("/api/stocks/search")
def search_stocks(query: str = Query("", description="Ticker or company name")):
    """
    Search available tickers.
    """
    q = query.strip().upper()
    matches = []
    for ticker, meta in KNOWN_STOCKS.items():
        if q in ticker or q in meta['name'].upper() or q in meta['sector'].upper():
            matches.append({'ticker': ticker, **meta})
    return matches

# Serve web preview dashboard
static_dir = os.path.join(os.path.dirname(__file__), "static")
if os.path.exists(static_dir):
    app.mount("/dashboard", StaticFiles(directory=static_dir, html=True), name="static")
    
    @app.get("/", response_class=HTMLResponse)
    def root():
        index_file = os.path.join(static_dir, "index.html")
        if os.path.exists(index_file):
            with open(index_file, "r", encoding="utf-8") as f:
                return f.read()
        return "<h1>DipRadar API is Running</h1><p>Visit /docs for OpenAPI specs.</p>"

if __name__ == "__main__":
    import uvicorn
    uvicorn.run("server:app", host="0.0.0.0", port=8000, reload=True)
