import { Resend } from "resend";

interface EmailPayload {
  to: string | string[];
  subject: string;
  html: string;
}

function getResendFailureMessage(error: unknown) {
  if (typeof error !== "object" || error === null) {
    return "Resend email delivery failed. Check the Resend configuration.";
  }

  const details = error as {
    message?: unknown;
    name?: unknown;
    statusCode?: unknown;
  };
  const errorName = typeof details.name === "string" ? details.name : "";
  const errorMessage =
    typeof details.message === "string" ? details.message : "";
  if (
    details.statusCode === 401 ||
    errorName === "invalid_api_key" ||
    errorName === "missing_api_key"
  ) {
    return "Resend rejected the API key. Check RESEND_API_KEY in Netlify and redeploy.";
  }
  if (errorName === "invalid_from_address") {
    return "Resend rejected the sender. Verify your sending domain in Resend and set RESEND_FROM_EMAIL to an address on that verified domain.";
  }
  if (errorName === "restricted_api_key") {
    return "This Resend API key is restricted from sending with the configured sender. Create a sending key with access to the sender's verified domain.";
  }
  if (errorName === "invalid_access") {
    if (/own email|your email|test mode|testing/i.test(errorMessage)) {
      return "Resend test mode only allows delivery to the email address verified on your Resend account. Use that address as the recipient, or verify a sending domain for other recipients.";
    }
    return `Resend denied this send: ${errorMessage || "check the API key and sender permissions."}`;
  }
  if (details.statusCode === 403) {
    return `Resend denied this send: ${errorMessage || "check the API key and sender permissions."}`;
  }
  if (errorMessage) {
    return `Resend email delivery failed: ${errorMessage}`;
  }
  return "Resend email delivery failed. Check the Resend configuration.";
}

export async function sendEmail(payload: EmailPayload) {
  const apiKey = process.env.RESEND_API_KEY?.trim();
  const from = process.env.RESEND_FROM_EMAIL?.trim();

  if (!apiKey || !from) {
    return {
      success: false,
      error: "Set RESEND_API_KEY and RESEND_FROM_EMAIL in Netlify, then redeploy.",
    };
  }

  try {
    const resend = new Resend(apiKey);
    const { data, error } = await resend.emails.send({
      from,
      to: payload.to,
      subject: payload.subject,
      html: payload.html,
    });

    if (error) {
      const message = getResendFailureMessage(error);
      console.error("[Resend] Email delivery failed:", message);
      return { success: false, error: message };
    }

    return { success: true, messageId: data.id };
  } catch (error) {
    const message = getResendFailureMessage(error);
    console.error("[Resend] Email delivery failed:", message);
    return { success: false, error: message };
  }
}

export interface CriticalAlertPayload {
  binId: string;
  fillLevel: number;
  distanceCm?: number;
  zone?: string;
  locationName?: string;
  moderatorEmail?: string;
}

export interface SustainedFillAlertPayload {
  binId: string;
  fillLevel: number;
  zone: string;
  locationName: string;
  recipients: string[];
  filledAt: Date;
  isReminder: boolean;
}

export async function sendSustainedFillAlertEmail(
  payload: SustainedFillAlertPayload
) {
  const recipients = [...new Set(payload.recipients.map((email) => email.trim()))]
    .filter((email) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email));

  if (recipients.length === 0) {
    console.warn(
      `[Resend] No assigned admin or moderator email for dustbin ${payload.binId}.`
    );
    return { success: false, simulated: true, message: "No assigned recipients." };
  }

  const escapeHtml = (value: string) =>
    value.replace(/[&<>"']/g, (character) => {
      const entities: Record<string, string> = {
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;",
      };
      return entities[character];
    });
  const binId = escapeHtml(payload.binId);
  const zone = escapeHtml(payload.zone);
  const locationName = escapeHtml(payload.locationName);
  const filledAt = new Intl.DateTimeFormat("en-GB", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: "Asia/Dhaka",
  }).format(payload.filledAt);
  const appUrl = process.env.NEXT_PUBLIC_APP_URL || "https://dustbintracker.vercel.app";
  const mapLink = `${appUrl}/map?binId=${encodeURIComponent(payload.binId)}`;
  const subject = payload.isReminder
    ? `[REMINDER] Dustbin ${payload.binId} still needs emptying`
    : `[CRITICAL ALERT] Dustbin ${payload.binId} remained above 80% for 5 minutes`;
  const heading = payload.isReminder
    ? "Dustbin still needs emptying"
    : "Dustbin fill alert";
  const alertMessage = payload.isReminder
    ? "This bin has not been emptied since it first reached the critical fill level. Please arrange collection."
    : "This bin remained at or above 80% capacity for at least 5 minutes.";

  const result = await sendEmail({
    to: recipients,
    subject,
    html: `
      <div style="font-family: sans-serif; max-width: 600px; margin: 0 auto; padding: 24px; color: #142217;">
        <h1 style="color: #dc2626;">${heading}</h1>
        <p>Dustbin <strong>${binId}</strong>: ${alertMessage}</p>
        <p><strong>Current fill:</strong> ${payload.fillLevel}%</p>
        <p><strong>Zone:</strong> ${zone}</p>
        <p><strong>Location:</strong> ${locationName}</p>
        <p><strong>First reached 80%:</strong> ${filledAt} (Dhaka time)</p>
        <p><a href="${mapLink}">View this bin on the live map</a></p>
      </div>
    `,
  });
  if (result.success) {
    console.log(`[Resend] Sustained fill alert sent: ${result.messageId}`);
  }
  return result;
}

/**
 * Sends critical fill-level alert (>= 80%) to responsible area moderator
 */
export async function sendCriticalAlertEmail(payload: CriticalAlertPayload) {
  const {
    binId,
    fillLevel,
    distanceCm,
    zone = "Dhanmondi",
    locationName = "Sector Zone Bin",
    moderatorEmail,
  } = payload;

  // Prioritize the bin's assigned moderator email, then fallback to configured default
  const validAssignedEmail =
    moderatorEmail && !moderatorEmail.includes("dustbintracker.org")
      ? moderatorEmail
      : null;
  const recipient =
    validAssignedEmail ||
    process.env.DEFAULT_MODERATOR_EMAIL ||
    "yeaseer53@gmail.com";

  const appUrl = process.env.NEXT_PUBLIC_APP_URL || "https://dustbintracker.vercel.app";
  const mapLink = `${appUrl}/map?binId=${encodeURIComponent(binId)}`;

  const htmlContent = `
    <!DOCTYPE html>
    <html>
      <head>
        <meta charset="utf-8">
        <style>
          body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; background-color: #f7faf8; margin: 0; padding: 20px; color: #142217; }
          .container { max-width: 600px; margin: 0 auto; background: #ffffff; border-radius: 20px; overflow: hidden; border: 1px solid #e2e8f0; box-shadow: 0 4px 12px rgba(0,0,0,0.05); }
          .header { background: #dc2626; color: #ffffff; padding: 24px; text-align: center; }
          .content { padding: 32px 24px; }
          .badge { display: inline-block; background: #fee2e2; color: #dc2626; font-size: 12px; font-weight: bold; padding: 4px 12px; rounded-full; border-radius: 999px; text-transform: uppercase; margin-bottom: 12px; }
          .stat-box { background: #fef2f2; border: 1px solid #fecaca; border-radius: 16px; padding: 20px; text-align: center; margin: 20px 0; }
          .stat-number { font-size: 42px; font-weight: 900; color: #dc2626; line-height: 1; }
          .info-table { width: 100%; border-collapse: collapse; margin: 20px 0; font-size: 14px; }
          .info-table td { padding: 10px 0; border-bottom: 1px solid #f1f5f9; }
          .info-label { color: #64748b; font-weight: 600; width: 40%; }
          .info-value { color: #0f172a; font-weight: bold; }
          .btn { display: inline-block; background: #059669; color: #ffffff !important; font-weight: bold; text-decoration: none; padding: 14px 28px; border-radius: 12px; text-align: center; margin-top: 10px; }
          .footer { background: #f8fafc; border-top: 1px solid #f1f5f9; padding: 16px; text-align: center; font-size: 12px; color: #94a3b8; }
        </style>
      </head>
      <body>
        <div class="container">
          <div class="header">
            <h1 style="margin: 0; font-size: 22px;">🚨 Critical Waste Fill Alert</h1>
            <p style="margin: 6px 0 0; font-size: 14px; opacity: 0.9;">DustbinTracker Smart IoT Monitoring</p>
          </div>
          <div class="content">
            <div style="text-align: center;">
              <span class="badge">Immediate Collection Required</span>
            </div>
            
            <div class="stat-box">
              <div class="stat-number">${fillLevel}%</div>
              <div style="font-size: 13px; color: #991b1b; font-weight: 600; margin-top: 6px;">Threshold Exceeded (≥ 80%)</div>
            </div>

            <p style="font-size: 15px; line-height: 1.5; color: #334155;">
              Dustbin <strong style="font-family: monospace; color: #0f172a;">${binId}</strong> in zone <strong>${zone}</strong> has crossed the critical waste capacity threshold. A collection crew should be dispatched immediately to prevent overflow and street littering.
            </p>

            <table class="info-table">
              <tr>
                <td class="info-label">Dustbin ID:</td>
                <td class="info-value" style="font-family: monospace;">${binId}</td>
              </tr>
              <tr>
                <td class="info-label">Zone / Area:</td>
                <td class="info-value">${zone} (${locationName})</td>
              </tr>
              <tr>
                <td class="info-label">Current Distance:</td>
                <td class="info-value">${distanceCm !== undefined ? `${distanceCm} cm` : "N/A"}</td>
              </tr>
              <tr>
                <td class="info-label">Reported At:</td>
                <td class="info-value">${new Date().toLocaleTimeString()} • ${new Date().toLocaleDateString()}</td>
              </tr>
            </table>

            <div style="text-align: center; margin-top: 24px;">
              <a href="${mapLink}" class="btn">View Bin on Live Map →</a>
            </div>
          </div>
          <div class="footer">
            © ${new Date().getFullYear()} DustbinTracker System. Automated alert sent via Resend.
          </div>
        </div>
      </body>
    </html>
  `;

  if (!recipient) {
    return { success: false, error: "No email recipient is configured." };
  }

  const result = await sendEmail({
    to: recipient,
    subject: `🚨 [CRITICAL ALERT] Dustbin ${binId} is ${fillLevel}% Full (${zone})`,
    html: htmlContent,
  });
  if (result.success) {
    console.log(`[Resend] Critical alert sent successfully: ${result.messageId}`);
  }
  return result;
}

export interface CitizenReportPayload {
  dustbinId: string;
  problemCategory: string;
  reportedAt?: Date;
  moderatorEmail?: string;
}

/**
 * Sends notification when a citizen submits a public QR scan report
 */
export async function sendCitizenReportAlertEmail(payload: CitizenReportPayload) {
  const {
    dustbinId,
    problemCategory,
    reportedAt = new Date(),
    moderatorEmail,
  } = payload;

  // Prioritize the bin's assigned moderator email, then fallback to configured default
  const validAssignedEmail =
    moderatorEmail && !moderatorEmail.includes("dustbintracker.org")
      ? moderatorEmail
      : null;
  const recipient =
    validAssignedEmail ||
    process.env.DEFAULT_MODERATOR_EMAIL ||
    "yeaseer53@gmail.com";

  const htmlContent = `
    <div style="font-family: sans-serif; padding: 20px; background: #f7faf8;">
      <div style="max-width: 550px; margin: 0 auto; background: white; border-radius: 16px; border: 1px solid #e2e8f0; padding: 24px;">
        <h2 style="color: #059669; margin-top: 0;">📋 New Citizen Dustbin Report</h2>
        <p style="color: #475569; font-size: 14px;">A citizen has scanned the QR code and submitted a report:</p>
        <div style="background: #f0fdf4; border: 1px solid #bbf7d0; border-radius: 12px; padding: 16px; margin: 16px 0;">
          <p style="margin: 4px 0;"><strong>Dustbin ID:</strong> <span style="font-family: monospace;">${dustbinId}</span></p>
          <p style="margin: 4px 0;"><strong>Issue Reported:</strong> <span style="color: #dc2626; font-weight: bold;">${problemCategory}</span></p>
          <p style="margin: 4px 0;"><strong>Timestamp:</strong> ${new Date(reportedAt).toLocaleString()}</p>
        </div>
        <p style="font-size: 12px; color: #94a3b8;">Please verify the situation on your assigned zone dashboard.</p>
      </div>
    </div>
  `;

  return sendEmail({
    to: recipient,
    subject: `📋 [Citizen Report] Issue at Dustbin ${dustbinId}: ${problemCategory}`,
    html: htmlContent,
  });
}
