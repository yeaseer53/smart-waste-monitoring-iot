import { Resend } from "resend";

interface EmailPayload {
  to: string | string[];
  subject: string;
  html: string;
}

interface EmailDetail {
  label: string;
  value: string;
}

interface BrandedEmailOptions {
  preheader: string;
  eyebrow: string;
  title: string;
  summary: string;
  details: EmailDetail[];
  actionLabel: string;
  actionUrl: string;
  footerText: string;
}

const DEFAULT_APP_URL = "https://smart-waste-monitoring-iot.netlify.app";

export function getAppUrl() {
  return (process.env.NEXT_PUBLIC_APP_URL?.trim() || DEFAULT_APP_URL).replace(
    /\/+$/,
    ""
  );
}

function escapeHtml(value: string) {
  return value.replace(/[&<>"']/g, (character) => {
    const entities: Record<string, string> = {
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#39;",
    };
    return entities[character];
  });
}

export function renderBrandedEmail(options: BrandedEmailOptions) {
  const appUrl = getAppUrl();
  const detailRows = options.details
    .map(
      ({ label, value }) => `
        <tr>
          <td style="padding: 11px 12px 11px 0; border-bottom: 1px solid #e8eeeb; color: #64746d; font-size: 13px; vertical-align: top;">${escapeHtml(label)}</td>
          <td style="padding: 11px 0; border-bottom: 1px solid #e8eeeb; color: #14251e; font-size: 13px; font-weight: 600; text-align: right; vertical-align: top;">${escapeHtml(value)}</td>
        </tr>`
    )
    .join("");

  return `<!doctype html>
    <html lang="en">
      <head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"></head>
      <body style="margin: 0; padding: 0; background: #f2f6f4; color: #14251e; font-family: Arial, Helvetica, sans-serif;">
        <div style="display: none; max-height: 0; overflow: hidden; opacity: 0;">${escapeHtml(options.preheader)}</div>
        <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background: #f2f6f4;">
          <tr>
            <td align="center" style="padding: 32px 14px;">
              <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="max-width: 620px; background: #ffffff; border: 1px solid #e1e9e5; border-radius: 12px; overflow: hidden;">
                <tr>
                  <td style="padding: 22px 28px; background: #073b32; color: #ffffff;">
                    <div style="font-size: 18px; font-weight: 700; letter-spacing: 0.2px;">DustbinTracker</div>
                    <div style="margin-top: 4px; color: #c6e4d8; font-size: 12px;">Smart waste monitoring</div>
                  </td>
                </tr>
                <tr>
                  <td style="padding: 30px 28px 12px;">
                    <div style="color: #16835d; font-size: 11px; font-weight: 700; letter-spacing: 1px; text-transform: uppercase;">${escapeHtml(options.eyebrow)}</div>
                    <h1 style="margin: 9px 0 12px; color: #10251c; font-size: 24px; line-height: 1.3;">${escapeHtml(options.title)}</h1>
                    <p style="margin: 0; color: #52635b; font-size: 15px; line-height: 1.65;">${escapeHtml(options.summary)}</p>
                  </td>
                </tr>
                <tr>
                  <td style="padding: 18px 28px 8px;">
                    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">${detailRows}</table>
                  </td>
                </tr>
                <tr>
                  <td align="center" style="padding: 22px 28px 30px;">
                    <table role="presentation" cellpadding="0" cellspacing="0" border="0">
                      <tr>
                        <td align="center" bgcolor="#07845c" style="border-radius: 7px;">
                          <a href="${escapeHtml(options.actionUrl)}" style="display: inline-block; padding: 13px 22px; color: #ffffff; font-size: 14px; font-weight: 700; text-decoration: none;">${escapeHtml(options.actionLabel)}</a>
                        </td>
                      </tr>
                    </table>
                  </td>
                </tr>
                <tr>
                  <td style="padding: 17px 28px; border-top: 1px solid #e8eeeb; background: #f8faf9; color: #728078; font-size: 11px; line-height: 1.6;">
                    ${escapeHtml(options.footerText)}<br>
                    <a href="${escapeHtml(appUrl)}" style="color: #16835d; text-decoration: none;">${escapeHtml(appUrl)}</a>
                  </td>
                </tr>
              </table>
              <div style="padding: 14px 8px 0; color: #87948e; font-size: 11px;">Automated notification from DustbinTracker</div>
            </td>
          </tr>
        </table>
      </body>
    </html>`;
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

  if (!apiKey) {
    return {
      success: false,
      error:
        "RESEND_API_KEY is missing. Set it in .env.local for local runs or in your deployment environment.",
    };
  }

  if (!from) {
    return {
      success: false,
      error:
        "RESEND_FROM_EMAIL is missing. Set it in .env.local for local runs or in your deployment environment.",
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

  const filledAt = new Intl.DateTimeFormat("en-GB", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: "Asia/Dhaka",
  }).format(payload.filledAt);
  const appUrl = getAppUrl();
  const mapLink = `${appUrl}/map?binId=${encodeURIComponent(payload.binId)}`;
  const subject = payload.isReminder
    ? `Action required: ${payload.binId} still needs collection`
    : `Critical fill alert: ${payload.binId} remained above 80%`;

  const result = await sendEmail({
    to: recipients,
    subject,
    html: renderBrandedEmail({
      preheader: payload.isReminder
        ? `Dustbin ${payload.binId} still needs to be emptied.`
        : `Dustbin ${payload.binId} remained above 80% for at least five minutes.`,
      eyebrow: payload.isReminder ? "Collection reminder" : "Critical fill alert",
      title: payload.isReminder
        ? "Collection is still required"
        : "Critical fill level sustained",
      summary: payload.isReminder
        ? "This bin has not been emptied since it reached the critical level. Please arrange collection."
        : "This bin remained at or above the 80% capacity threshold for at least five minutes.",
      details: [
        { label: "Dustbin ID", value: payload.binId },
        { label: "Current fill", value: `${payload.fillLevel}%` },
        { label: "Zone", value: payload.zone },
        { label: "Location", value: payload.locationName },
        { label: "First reached 80%", value: `${filledAt} (Dhaka time)` },
      ],
      actionLabel: "View bin on live map",
      actionUrl: mapLink,
      footerText: "This alert was sent to the assigned administrators and moderators.",
    }),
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

  const appUrl = getAppUrl();
  const mapLink = `${appUrl}/map?binId=${encodeURIComponent(binId)}`;
  const reportedAt = new Intl.DateTimeFormat("en-GB", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: "Asia/Dhaka",
  }).format(new Date());

  if (!recipient) {
    return { success: false, error: "No email recipient is configured." };
  }

  const result = await sendEmail({
    to: recipient,
    subject: `Critical fill alert: ${binId} at ${fillLevel}%`,
    html: renderBrandedEmail({
      preheader: `Dustbin ${binId} has reached ${fillLevel}% capacity.`,
      eyebrow: "Critical fill alert",
      title: "Collection required",
      summary: `Dustbin ${binId} has exceeded the critical capacity threshold. Please arrange collection.`,
      details: [
        { label: "Dustbin ID", value: binId },
        { label: "Fill level", value: `${fillLevel}%` },
        { label: "Zone", value: zone },
        { label: "Location", value: locationName },
        {
          label: "Sensor distance",
          value: distanceCm !== undefined ? `${distanceCm} cm` : "Not available",
        },
        { label: "Reported at", value: `${reportedAt} (Dhaka time)` },
      ],
      actionLabel: "View bin on live map",
      actionUrl: mapLink,
      footerText: "This alert was sent to the assigned area contact.",
    }),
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

  const appUrl = getAppUrl();
  const mapLink = `${appUrl}/map?binId=${encodeURIComponent(dustbinId)}`;
  const reportedAtDhaka = new Intl.DateTimeFormat("en-GB", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: "Asia/Dhaka",
  }).format(reportedAt);

  return sendEmail({
    to: recipient,
    subject: `New citizen report: ${dustbinId}`,
    html: renderBrandedEmail({
      preheader: `A citizen reported an issue at dustbin ${dustbinId}.`,
      eyebrow: "Citizen maintenance report",
      title: "A new issue has been reported",
      summary: "A citizen submitted a maintenance report. Please review the details and coordinate any required action.",
      details: [
        { label: "Dustbin ID", value: dustbinId },
        { label: "Reported issue", value: problemCategory },
        { label: "Reported at", value: `${reportedAtDhaka} (Dhaka time)` },
      ],
      actionLabel: "View bin on live map",
      actionUrl: mapLink,
      footerText: "Please sign in to your dashboard to review and manage reports.",
    }),
  });
}
