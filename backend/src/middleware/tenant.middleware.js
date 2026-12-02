/**
 * Tenant Context Resolver Middleware
 * Resolves tenant context and verifies authenticated users against the
 * tenant database. Authenticated tenant access fails closed.
 */
import { getTenantConnection, getUserModel } from "../config/db.js";
import { verifyToken } from "../services/auth.service.js";
import { sendError } from "../utils/response.util.js";

export async function resolveTenant(req, res, next) {
  if (!req.user && req.headers.authorization?.startsWith("Bearer ")) {
    try {
      const token = req.headers.authorization.split(" ")[1];
      req.user = verifyToken(token);
    } catch {
      // Authentication middleware handles invalid bearer tokens.
    }
  }

  const explicitOrgId =
    req.params.organizationId ||
    req.body?.organizationId ||
    req.headers["x-organization-id"] ||
    req.headers["x-tenant-id"];

  if (
    explicitOrgId &&
    req.user?.organizationId &&
    explicitOrgId.trim() !== req.user.organizationId
  ) {
    return sendError(
      res,
      "Cross-tenant access violation: Requested organization does not match authenticated token claim.",
      403,
      null,
      "TENANT_ACCESS_DENIED"
    );
  }

  const organizationId = req.user?.organizationId || explicitOrgId;

  if (
    !organizationId ||
    typeof organizationId !== "string" ||
    !organizationId.trim()
  ) {
    return sendError(
      res,
      "Organization ID is required to resolve tenant context.",
      400,
      null,
      "MISSING_TENANT_ID"
    );
  }

  const cleanOrgId = organizationId.trim();

  if (req.user?.userId && !req.user.organizationId) {
    return sendError(
      res,
      "Authenticated token is missing its organization claim.",
      401,
      null,
      "INVALID_TENANT_CLAIMS"
    );
  }

  const uri = process.env.MONGODB_URI;
  if (!uri || uri.includes("<username>") || uri.includes("placeholder")) {
    return sendError(
      res,
      "Database connection is not configured.",
      503,
      null,
      "DATABASE_UNAVAILABLE"
    );
  }

  try {
    const tenantDb = await getTenantConnection(cleanOrgId);
    req.tenantDb = tenantDb;
    req.organizationId = cleanOrgId;

    // Login and other unauthenticated tenant-resolution flows have no userId.
    // Every authenticated tenant user must be verified against the database.
    if (req.user?.userId) {
      let freshUser;

      try {
        const User = getUserModel(tenantDb);
        freshUser = await User.findById(req.user.userId)
          .select("role isActive organizationId")
          .lean();
      } catch (error) {
        console.error("[Tenant Security] User verification failed:", error.message);
        return sendError(
          res,
          "Unable to verify your account. Please retry shortly.",
          503,
          null,
          "USER_VERIFICATION_FAILED"
        );
      }

      if (!freshUser) {
        return sendError(
          res,
          "User account was not found. Please sign in again.",
          401,
          null,
          "USER_NOT_FOUND"
        );
      }

      if (freshUser.organizationId !== cleanOrgId) {
        return sendError(
          res,
          "User does not belong to the requested organization.",
          403,
          null,
          "TENANT_ACCESS_DENIED"
        );
      }

      if (freshUser.isActive !== true) {
        return sendError(
          res,
          "User account is deactivated. Access revoked.",
          401,
          null,
          "ACCOUNT_DEACTIVATED"
        );
      }

      // Use the current database role, not a potentially stale JWT role.
      req.user.role = freshUser.role;
    }

    return next();
  } catch (error) {
    const statusCode = error.statusCode || 500;
    return sendError(
      res,
      error.message || "Unable to resolve tenant connection.",
      statusCode,
      null,
      statusCode === 404 ? "TENANT_NOT_FOUND" : "TENANT_CONNECTION_ERROR"
    );
  }
}
