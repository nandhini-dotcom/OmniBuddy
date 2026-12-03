import env from "../config/env.js";

/**
 * DEVELOPMENT MODE: no real email is sent. The reset link is printed in this terminal.
 * PRODUCTION: refuses to run until a real email provider is added here.
 * (We never pretend an email was sent.)
 */
export const sendPasswordResetEmail = async ({ to, resetUrl }) => {
  if (!env.isProduction) {
    console.log("\n==============  DEVELOPMENT MODE: NO EMAIL WAS SENT  ==============");
    console.log(` Password reset requested for: ${to}`);
    console.log(" Open this link in your browser within 30 minutes:");
    console.log(` ${resetUrl}`);
    console.log("====================================================================\n");
    return;
  }

  throw new Error(
    "Email delivery is not configured. Add an email provider in services/emailService.js before using password reset in production."
  );
};