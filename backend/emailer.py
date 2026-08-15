import os
import smtplib
import logging
from email.mime.text import MIMEText
from email.mime.multipart import MIMEMultipart
from typing import List, Dict, Any, Optional
import datetime

logger = logging.getLogger("dip_radar")

# In-memory record of sent emails for local developer preview
SENT_EMAILS_LOG: List[Dict[str, Any]] = []

def generate_dip_alert_html(recipient: str, dips: List[Dict[str, Any]], threshold: float) -> str:
    """
    Generates responsive HTML email content for stock dip notifications.
    """
    date_str = datetime.datetime.now().strftime("%B %d, %Y - %H:%M")
    
    cards_html = ""
    for d in dips:
        is_temp = d.get('is_temporary', False)
        badge_bg = "#1e2c22" if is_temp else "#3b1a1a" if d['cls'] == 'company' else "#2d2417"
        badge_fg = "#4cd964" if is_temp else "#ff453a" if d['cls'] == 'company' else "#ff9f0a"
        badge_label = "TEMPORARY MARKET DIP (OPPORTUNITY)" if is_temp else d.get('classification_label', d['cls'].upper())

        m_pct = int(d['marketPortion'] * 100)
        c_pct = int(d['companyPortion'] * 100)

        cards_html += f"""
        <div style="background-color: #121824; border: 1px solid #232d3f; border-radius: 12px; padding: 18px; margin-bottom: 16px; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;">
            <div style="display: flex; justify-content: space-between; align-items: flex-start; border-bottom: 1px solid #1f293d; padding-bottom: 12px;">
                <div>
                    <span style="font-size: 20px; font-weight: 800; color: #ffffff; letter-spacing: 0.5px; font-family: monospace;">{d['ticker']}</span>
                    <span style="font-size: 13px; color: #8a99ad; margin-left: 8px;">{d['name']}</span>
                </div>
                <div style="text-align: right;">
                    <div style="font-size: 18px; font-weight: 700; color: #ffffff; font-family: monospace;">₹{d['price']}</div>
                    <div style="font-size: 14px; font-weight: 700; color: #ff453a; font-family: monospace;">{d['actual']}%</div>
                </div>
            </div>

            <div style="margin-top: 12px; display: inline-block; background-color: {badge_bg}; color: {badge_fg}; font-size: 11px; font-weight: 800; padding: 4px 10px; border-radius: 20px; text-transform: uppercase; letter-spacing: 0.5px;">
                {badge_label}
            </div>

            <!-- Signal Attribution Bar -->
            <div style="margin-top: 14px;">
                <div style="display: flex; height: 8px; border-radius: 4px; overflow: hidden; background-color: #0b0f19;">
                    <div style="width: {m_pct}%; background-color: #5ac8fa;"></div>
                    <div style="width: {c_pct}%; background-color: #ff453a;"></div>
                </div>
                <div style="display: flex; justify-content: space-between; margin-top: 6px; font-size: 11px; color: #7f8c9d; font-family: monospace;">
                    <span>Market Move: {m_pct}%</span>
                    <span>Company Move: {c_pct}%</span>
                </div>
            </div>

            <!-- Metrics Table -->
            <div style="margin-top: 14px; background-color: #0b0f17; border-radius: 8px; padding: 10px 14px; font-size: 12px;">
                <div style="display: flex; justify-content: space-between; padding: 4px 0; border-bottom: 1px solid #182233; color: #a0aec0;">
                    <span>Stock Beta:</span>
                    <strong style="color: #ffffff; font-family: monospace;">{d['beta']}</strong>
                </div>
                <div style="display: flex; justify-content: space-between; padding: 4px 0; border-bottom: 1px solid #182233; color: #a0aec0;">
                    <span>Expected Move (Beta-adj):</span>
                    <strong style="color: #ffffff; font-family: monospace;">{d['expected']}%</strong>
                </div>
                <div style="display: flex; justify-content: space-between; padding: 4px 0; border-bottom: 1px solid #182233; color: #a0aec0;">
                    <span>Excess Return (Idiosyncratic):</span>
                    <strong style="color: #ffffff; font-family: monospace;">{d['excess']}%</strong>
                </div>
                <div style="display: flex; justify-content: space-between; padding: 4px 0; color: #a0aec0;">
                    <span>Volume Spike vs Avg:</span>
                    <strong style="color: #ffffff; font-family: monospace;">{d['volumeSpike']}x</strong>
                </div>
            </div>

            <div style="margin-top: 12px; font-size: 12.5px; color: #cbd5e0; line-height: 1.5; background-color: #1a2333; padding: 10px; border-radius: 8px; border-left: 3px solid #ff9f0a;">
                <strong style="color: #ff9f0a;">Signal Context:</strong> {d['news']}
            </div>
        </div>
        """

    html = f"""
    <!DOCTYPE html>
    <html>
    <head>
        <meta charset="utf-8">
        <title>DipRadar Market Alert</title>
    </head>
    <body style="background-color: #070a0f; margin: 0; padding: 20px; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;">
        <div style="max-width: 600px; margin: 0 auto; background-color: #0d121d; border: 1px solid #1c2638; border-radius: 16px; padding: 24px; color: #ffffff;">
            
            <!-- Header -->
            <div style="border-bottom: 1px solid #1c2638; padding-bottom: 16px; margin-bottom: 20px; display: flex; align-items: center; justify-content: space-between;">
                <div>
                    <h1 style="margin: 0; font-size: 22px; font-weight: 900; letter-spacing: -0.5px; color: #ffffff;">
                        Dip<span style="color: #ff9f0a;">Radar</span> Alert
                    </h1>
                    <p style="margin: 4px 0 0 0; font-size: 12px; color: #7f8c9d;">Stock Dip Classification & Excess Return Analysis</p>
                </div>
                <div style="font-size: 11px; font-weight: 700; color: #ff9f0a; background: rgba(255,159,10,0.15); padding: 6px 12px; border-radius: 20px; font-family: monospace;">
                    {len(dips)} Dip(s) Detected (≥{threshold}%)
                </div>
            </div>

            <p style="font-size: 13.5px; color: #a0aec0; line-height: 1.6; margin-bottom: 20px;">
                The DipRadar decomposition scanner detected price moves exceeding your <strong>{threshold}%</strong> threshold as of <strong>{date_str}</strong>. Below is the Beta-adjusted analysis separating temporary market drags from company specific issues.
            </p>

            {cards_html}

            <!-- Footer Disclaimer -->
            <div style="margin-top: 24px; border-top: 1px solid #1c2638; padding-top: 16px; text-align: center; font-size: 11px; color: #5a687c; line-height: 1.5;">
                DipRadar is an automated analytical tool for informative purposes. This email does not constitute investment advice or buy/sell recommendations.
                <br>
                Subscribed address: <strong>{recipient}</strong>
            </div>

        </div>
    </body>
    </html>
    """
    return html

def send_dip_alert_email(recipient_email: str, dips: List[Dict[str, Any]], threshold: float = 3.0) -> Dict[str, Any]:
    """
    Dispatches an HTML dip alert email to recipient_email.
    If SMTP env vars exist, uses live SMTP; otherwise records to mock logger.
    """
    if not dips:
        return {"status": "skipped", "reason": "No dips to report"}

    html_content = generate_dip_alert_html(recipient_email, dips, threshold)
    subject = f"⚡ DipRadar Alert: {len(dips)} Stock(s) Dipped Past {threshold}% Threshold"

    smtp_server = os.getenv("SMTP_SERVER")
    smtp_port = int(os.getenv("SMTP_PORT", "587"))
    smtp_user = os.getenv("SMTP_USER")
    smtp_pass = os.getenv("SMTP_PASS")
    sender = os.getenv("SMTP_FROM", "alerts@dipradar.app")

    record = {
        "id": len(SENT_EMAILS_LOG) + 1,
        "recipient": recipient_email,
        "subject": subject,
        "dip_count": len(dips),
        "timestamp": datetime.datetime.now().isoformat(),
        "html_preview": html_content[:300] + "...",
        "full_html": html_content,
        "mode": "live_smtp" if smtp_server and smtp_user else "local_preview"
    }
    
    SENT_EMAILS_LOG.insert(0, record)

    if smtp_server and smtp_user and smtp_pass:
        try:
            msg = MIMEMultipart("alternative")
            msg["Subject"] = subject
            msg["From"] = sender
            msg["To"] = recipient_email
            msg.attach(MIMEText(html_content, "html"))

            with smtplib.SMTP(smtp_server, smtp_port) as server:
                server.starttls()
                server.login(smtp_user, smtp_pass)
                server.sendmail(sender, [recipient_email], msg.as_string())
            
            logger.info(f"Successfully sent live email alert to {recipient_email}")
            return {"status": "sent", "recipient": recipient_email, "mode": "smtp"}
        except Exception as e:
            logger.error(f"SMTP send error: {e}")
            return {"status": "error", "error": str(e), "mode": "smtp_fallback_mock"}

    logger.info(f"[Mock Mailer] Dip alert formatted and logged for {recipient_email}")
    return {"status": "sent", "recipient": recipient_email, "mode": "local_preview", "note": "Logged to preview dashboard"}
