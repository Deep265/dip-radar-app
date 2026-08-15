// ---------------------------------------------------------------------------
// On-Device HTML Email Alert Dispatcher for DipRadar App
// ---------------------------------------------------------------------------

export function buildDipAlertHtml(recipientEmail, dips, thresholdPct) {
  const dateStr = new Date().toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });

  const dipCards = dips
    .map((d) => {
      const isTemp = d.is_temporary || d.cls === 'market';
      const badgeBg = isTemp ? '#1e2c22' : d.cls === 'company' ? '#3b1a1a' : '#2d2417';
      const badgeFg = isTemp ? '#4cd964' : d.cls === 'company' ? '#ff453a' : '#ff9f0a';
      const badgeLabel = isTemp ? '⚡ TEMPORARY MARKET DIP (BUYING OPPORTUNITY)' : d.cls.toUpperCase();

      const mPct = Math.round((d.marketPortion || 0) * 100);
      const cPct = Math.round((d.companyPortion || 0) * 100);

      return `
      <div style="background-color: #111827; border: 1px solid #26334d; border-radius: 12px; padding: 16px; margin-bottom: 14px; font-family: sans-serif;">
        <div style="display: flex; justify-content: space-between; border-bottom: 1px solid #1f293d; padding-bottom: 10px;">
          <div>
            <span style="font-size: 18px; font-weight: 800; color: #ffffff; font-family: monospace;">${d.ticker}</span>
            <span style="font-size: 12px; color: #9ca3af; margin-left: 6px;">${d.name}</span>
          </div>
          <div style="text-align: right;">
            <div style="font-size: 17px; font-weight: 700; color: #ffffff; font-family: monospace;">₹${d.price}</div>
            <div style="font-size: 13px; font-weight: 700; color: #ef4444; font-family: monospace;">${d.actual}%</div>
          </div>
        </div>

        <div style="margin-top: 10px; display: inline-block; background-color: ${badgeBg}; color: ${badgeFg}; font-size: 10px; font-weight: 800; padding: 4px 8px; border-radius: 14px; text-transform: uppercase;">
          ${badgeLabel}
        </div>

        <div style="margin-top: 10px;">
          <div style="display: flex; height: 6px; border-radius: 3px; overflow: hidden; background-color: #0b0f19;">
            <div style="width: ${mPct}%; background-color: #10b981;"></div>
            <div style="width: ${cPct}%; background-color: #ef4444;"></div>
          </div>
          <div style="display: flex; justify-content: space-between; margin-top: 4px; font-size: 10px; color: #6b7280; font-family: monospace;">
            <span>Market Drag: ${mPct}%</span>
            <span>Company Drag: ${cPct}%</span>
          </div>
        </div>

        <div style="margin-top: 10px; background-color: #090d16; border-radius: 6px; padding: 8px; font-size: 11px; color: #9ca3af;">
          <div>Expected Move (Beta-adj): <strong style="color: #fff;">${d.expected}%</strong></div>
          <div>Excess Return (Idiosyncratic): <strong style="color: #fff;">${d.excess}%</strong></div>
        </div>

        <div style="margin-top: 10px; font-size: 11.5px; color: #d1d5db; background-color: #1f293d; padding: 8px; border-radius: 6px; border-left: 3px solid #f5a623;">
          <strong style="color: #f5a623;">Signal Driver:</strong> ${d.news}
        </div>
      </div>
      `;
    })
    .join('');

  return `
  <!DOCTYPE html>
  <html>
  <body style="background-color: #090d16; padding: 16px; color: #ffffff; font-family: sans-serif;">
    <div style="max-width: 550px; margin: 0 auto; background-color: #111827; border: 1px solid #26334d; border-radius: 14px; padding: 20px;">
      <h2 style="margin: 0; color: #ffffff;">Dip<span style="color: #f5a623;">Radar</span> Alert</h2>
      <p style="font-size: 12px; color: #9ca3af; margin-top: 4px;">Automated Dip Scanner & Excess Return Analysis • ${dateStr}</p>
      
      <p style="font-size: 13px; color: #d1d5db; line-height: 1.5;">
        The DipRadar engine detected <strong>${dips.length} stock(s)</strong> dropping past your <strong>${thresholdPct}%</strong> threshold.
      </p>

      ${dipCards}

      <p style="font-size: 10px; color: #6b7280; text-align: center; margin-top: 20px;">
        Sent directly from your DipRadar Mobile App for address ${recipientEmail}.
      </p>
    </div>
  </body>
  </html>
  `;
}

/**
 * Dispatches dip alert email using client-side Email REST API (Resend / EmailJS / Custom Webhook).
 */
export async function sendEmailAlertDirect({ recipientEmail, dips, thresholdPct, providerConfig }) {
  if (!dips || dips.length === 0) {
    return { status: 'skipped', message: 'No dips past threshold to alert.' };
  }

  const htmlContent = buildDipAlertHtml(recipientEmail, dips, thresholdPct);
  const subject = `⚡ DipRadar Alert: ${dips.length} Stock(s) Dipped Past ${thresholdPct}%`;

  const { apiKey, webhookUrl, provider } = providerConfig || {};

  // 1. Resend API
  if (provider === 'resend' && apiKey) {
    try {
      const res = await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${apiKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          from: 'DipRadar Mobile <alerts@resend.dev>',
          to: [recipientEmail],
          subject: subject,
          html: htmlContent,
        }),
      });
      if (res.ok) {
        return { status: 'sent', provider: 'Resend', recipient: recipientEmail };
      }
    } catch (e) {
      // Fallback
    }
  }

  // 2. Custom Webhook (Make / Zapier / SendGrid Relay)
  if (webhookUrl) {
    try {
      const res = await fetch(webhookUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          recipientEmail,
          subject,
          htmlContent,
          dipsCount: dips.length,
        }),
      });
      if (res.ok) {
        return { status: 'sent', provider: 'Webhook Relay', recipient: recipientEmail };
      }
    } catch (e) {
      // Fallback
    }
  }

  // Fallback: Return simulated on-device email log
  return {
    status: 'simulated',
    message: `Standalone alert ready! Add a free Resend API key or Webhook URL in Settings for direct email inbox delivery.`,
    dipCount: dips.length,
    recipient: recipientEmail,
  };
}
