import env from "../config/env.js";
import { sendTestEmail, verifyEmailConnection } from "../services/emailService.js";

// Usage (from the server folder):  node scripts/testEmail.js you@example.com
const to = process.argv[2] || env.email.user;

const run = async () => {
  if (!env.email.enabled) {
    console.error(
      "Email is not configured. Fill in SMTP_HOST, SMTP_USER and SMTP_PASS in server/.env first."
    );
    process.exit(1);
  }

  console.log(`Checking connection to ${env.email.host}:${env.email.port} ...`);
  await verifyEmailConnection();
  console.log("Connection and login OK.");

  console.log(`Sending a test email to ${to} ...`);
  await sendTestEmail(to);
  console.log("Test email sent. Check the inbox (and the spam folder).");
};

run().catch((error) => {
  console.error("\nEmail test FAILED:", error.message);
  process.exit(1);
});