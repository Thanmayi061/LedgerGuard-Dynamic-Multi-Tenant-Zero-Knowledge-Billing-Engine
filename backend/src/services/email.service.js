
import { Resend } from "resend";
import { env } from "../config/env.js";

let resendClient;

function getResendClient() {
  if (!env.RESEND_API_KEY) {
    throw new Error("Resend API key is not configured.");
  }

  if (!resendClient) {
    resendClient = new Resend(env.RESEND_API_KEY);
  }

  return resendClient;
}

function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, character => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;"
  })[character]);
}

export async function sendPasswordResetEmail(to, resetUrl) {
  const resend = getResendClient();

  // Only allow reset links from our configured frontend.
  const safeUrl = new URL(resetUrl);
  const frontend = new URL(env.FRONTEND_URL);

  if (
    safeUrl.origin !== frontend.origin ||
    safeUrl.protocol !== "https:" && frontend.protocol === "https:"
  ) {
    throw new Error("Invalid password reset URL.");
  }

  const safeResetUrl = escapeHtml(safeUrl.toString());

  const { data, error } = await resend.emails.send({
    from: env.RESEND_FROM_EMAIL,
    to: [to],
    subject: "Reset your LedgerGuard password",
    html: `
      <div style="font-family:Arial,sans-serif;max-width:560px;margin:auto;padding:24px">
        <h2>Reset your LedgerGuard password</h2>
        <p>We received a request to reset your password.</p>
        <p>
          <a href="${safeResetUrl}"
             style="display:inline-block;padding:12px 20px;background:#6652dc;color:white;text-decoration:none;border-radius:8px">
            Reset password
          </a>
        </p>
        <p>This link is valid for 15 minutes and can only be used once.</p>
        <p>If you did not request this, you can ignore this email.</p>
      </div>
    `
  });

  if (error) {
    throw new Error(`Unable to send password reset email: ${error.message}`);
  }

  return data;
}
