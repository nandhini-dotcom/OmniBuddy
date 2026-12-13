import nodemailer from "nodemailer";
import env from "../config/env.js";

const RESET_MINUTES = 30;

let transporter = null;

const getTransporter = () => {
  if (!transporter) {
    transporter = nodemailer.createTransport({
      host: env.email.host,
      port: env.email.port,
      secure: env.email.secure,
      auth: { user: env.email.user, pass: env.email.pass },
      connectionTimeout: 10000,
      greetingTimeout: 10000,
      socketTimeout: 20000,
    });
  }
  return transporter;
};

const escapeHtml = (text) =>
  String(text)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");

const buildResetEmail = (resetUrl) => {
  const url = escapeHtml(resetUrl);

  const text = [
    "Reset your OmniBuddy password",
    "",
    `We received a request to reset your password. Open this link within ${RESET_MINUTES} minutes:`,
    resetUrl,
    "",
    "If you did not ask for this, you can ignore this email. Your password will not change.",
    "",
    "OmniBuddy AI",
  ].join("\n");

  const html = `<!doctype html>
<html>
  <body style="margin:0;padding:24px;background:#f6f7fb;font-family:Arial,Helvetica,sans-serif;color:#0f1226;">
    <table role="presentation" width="100%" cellspacing="0" cellpadding="0">
      <tr>
        <td align="center">
          <table role="presentation" width="480" cellspacing="0" cellpadding="0" style="max-width:480px;background:#ffffff;border-radius:16px;padding:32px;">
            <tr>
              <td>
                <h1 style="margin:0 0 12px;font-size:22px;">Reset your password</h1>
                <p style="margin:0 0 20px;font-size:15px;line-height:1.6;color:#5b6178;">
                  We received a request to reset your OmniBuddy password. This link works for
                  ${RESET_MINUTES} minutes.
                </p>
                <p style="margin:0 0 24px;">
                  <a href="${url}" style="display:inline-block;background:#5457e6;color:#ffffff;text-decoration:none;font-weight:bold;padding:12px 24px;border-radius:10px;">
                    Reset password
                  </a>
                </p>
                <p style="margin:0 0 8px;font-size:13px;line-height:1.6;color:#5b6178;">
                  If the button does not work, copy this link into your browser:
                </p>
                <p style="margin:0 0 20px;font-size:13px;word-break:break-all;color:#5457e6;">${url}</p>
                <p style="margin:0;font-size:13px;line-height:1.6;color:#5b6178;">
                  If you did not ask for this, you can ignore this email. Your password will not change.
                </p>
              </td>
            </tr>
          </table>
        </td>
      </tr>
    </table>
  </body>
</html>`;

  return { subject: "Reset your OmniBuddy password", text, html };
};

/**
 * Sends the password reset email.
 * - SMTP configured: sends a real email.
 * - Not configured, development: prints the link in the terminal (clearly labelled).
 * - Not configured, production: refuses. We never pretend an email was sent.
 */
export const sendPasswordResetEmail = async ({ to, resetUrl }) => {
  if (env.email.enabled) {
    const { subject, text, html } = buildResetEmail(resetUrl);
    await getTransporter().sendMail({ from: env.email.from, to, subject, text, html });
    console.log("[email] Password reset email sent.");
    return;
  }

  if (!env.isProduction) {
    console.log("\n==============  DEVELOPMENT MODE: NO EMAIL WAS SENT  ==============");
    console.log(` Password reset requested for: ${to}`);
    console.log(` Open this link in your browser within ${RESET_MINUTES} minutes:`);
    console.log(` ${resetUrl}`);
    console.log(" (Fill in the SMTP_* lines in server/.env to send real emails.)");
    console.log("====================================================================\n");
    return;
  }

  throw new Error(
    "Email delivery is not configured. Set SMTP_HOST, SMTP_USER and SMTP_PASS in the environment."
  );
};

// Used by scripts/testEmail.js to check the connection and send a test message.
export const verifyEmailConnection = async () => {
  await getTransporter().verify();
};

export const sendTestEmail = async (to) => {
  await getTransporter().sendMail({
    from: env.email.from,
    to,
    subject: "OmniBuddy test email",
    text: "If you can read this, OmniBuddy email sending works.",
    html: "<p>If you can read this, <strong>OmniBuddy email sending works</strong>.</p>",
  });
};