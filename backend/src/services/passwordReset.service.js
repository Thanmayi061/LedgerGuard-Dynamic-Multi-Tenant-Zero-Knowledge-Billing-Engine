import crypto from "node:crypto";
import { getUserModel } from "../config/db.js";
import { env } from "../config/env.js";
import { hashPassword } from "./auth.service.js";
import { sendPasswordResetEmail } from "./email.service.js";

const RESET_TOKEN_EXPIRY_MS = 15 * 60 * 1000;

function hashResetToken(token) {
  return crypto.createHash("sha256").update(token).digest("hex");
}

export async function requestPasswordReset(tenantDb, organizationId, email) {
  const User = getUserModel(tenantDb);
  const normalizedEmail = String(email).trim().toLowerCase();

  const user = await User.findOne({
    email: normalizedEmail,
    organizationId,
    isActive: true
  });

  // Always return the same public response for unknown accounts.
  if (!user) return;

  const resetToken = crypto.randomBytes(32).toString("hex");
  const tokenHash = hashResetToken(resetToken);
  const expiresAt = new Date(Date.now() + RESET_TOKEN_EXPIRY_MS);

  user.passwordResetTokenHash = tokenHash;
  user.passwordResetExpiresAt = expiresAt;
  await user.save();

  const resetUrl = new URL("/reset-password", env.FRONTEND_URL);
  resetUrl.searchParams.set("token", resetToken);
  resetUrl.searchParams.set("organizationId", organizationId);

  try {
    await sendPasswordResetEmail(user.email, resetUrl.toString());
  } catch (error) {
    await User.updateOne(
      { _id: user._id, passwordResetTokenHash: tokenHash },
      {
        $unset: {
          passwordResetTokenHash: 1,
          passwordResetExpiresAt: 1
        }
      }
    );

    // Do not expose email delivery failures through the public response.
    console.error("[PasswordReset] Email delivery failed.");
  }
}

export async function confirmPasswordReset(
  tenantDb,
  organizationId,
  token,
  newPassword
) {
  const User = getUserModel(tenantDb);
  const tokenHash = hashResetToken(token);

  const tokenQuery = {
    organizationId,
    isActive: true,
    passwordResetTokenHash: tokenHash,
    passwordResetExpiresAt: { $gt: new Date() }
  };

  // Check token before spending time hashing the new password.
  const matchingUser = await User.findOne(tokenQuery).select("_id");
  if (!matchingUser) return false;

  const passwordHash = await hashPassword(newPassword);

  // Atomic update makes the token single-use, even for concurrent requests.
  const updatedUser = await User.findOneAndUpdate(
    tokenQuery,
    {
      $set: { passwordHash },
      $unset: {
        passwordResetTokenHash: 1,
        passwordResetExpiresAt: 1
      }
    },
    { new: true }
  );

  return Boolean(updatedUser);
}
