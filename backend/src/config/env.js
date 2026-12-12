import dotenv from "dotenv";
import path from "node:path";
import fs from "node:fs";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));

// Load environment variables from backend/.env if present
dotenv.config({ path: path.resolve(__dirname, "../../.env") });

const NODE_ENV = process.env.NODE_ENV || "development";
const PORT = parseInt(process.env.PORT, 10) || 4000;
const PLATFORM_DB_NAME = process.env.PLATFORM_DB_NAME || "platform_db";
const JWT_EXPIRES_IN = process.env.JWT_EXPIRES_IN || "1d";
const normalizePem = (value) => value ? value.replace(/\\n/g, "\n") : null;

let JWT_PRIVATE_KEY = normalizePem(process.env.JWT_PRIVATE_KEY);
let JWT_PUBLIC_KEY = normalizePem(process.env.JWT_PUBLIC_KEY);
const PLATFORM_ADMIN_SECRET = process.env.PLATFORM_ADMIN_SECRET || null;

// Load persistent local development keys from the Git-ignored secrets directory.
if (NODE_ENV === "development") {
  const secretsDir = path.resolve(__dirname, "../../secrets");

  if (!JWT_PRIVATE_KEY) {
    const privatePath = path.join(secretsDir, "jwt-private.pem");
    if (fs.existsSync(privatePath)) {
      JWT_PRIVATE_KEY = fs.readFileSync(privatePath, "utf8");
    }
  }

  if (!JWT_PUBLIC_KEY) {
    const publicPath = path.join(secretsDir, "jwt-public.pem");
    if (fs.existsSync(publicPath)) {
      JWT_PUBLIC_KEY = fs.readFileSync(publicPath, "utf8");
    }
  }
}

if (Boolean(JWT_PRIVATE_KEY) !== Boolean(JWT_PUBLIC_KEY)) {
  throw new Error("Both JWT_PRIVATE_KEY and JWT_PUBLIC_KEY must be configured together.");
}

if (NODE_ENV === "production" && (!JWT_PRIVATE_KEY || !JWT_PUBLIC_KEY)) {
  throw new Error("Production requires persistent JWT_PRIVATE_KEY and JWT_PUBLIC_KEY configuration.");
}

const REDIS_URL = process.env.REDIS_URL || null;
const FRONTEND_URL = process.env.FRONTEND_URL || "http://localhost:5173";
const RESEND_API_KEY = process.env.RESEND_API_KEY || null;
const RESEND_FROM_EMAIL =
  process.env.RESEND_FROM_EMAIL || "onboarding@resend.dev";

// Ensure a safe fallback for test mode so importing DB modules doesn't fail on missing URI
if (!process.env.MONGODB_URI && (NODE_ENV === "test" || !process.env.NODE_ENV)) {
  process.env.MONGODB_URI = "mongodb://127.0.0.1:27017/ledgerguard_test_placeholder";
}

export const env = {
  PORT,
  NODE_ENV,
  MONGODB_URI: process.env.MONGODB_URI,
  PLATFORM_DB_NAME,
  JWT_EXPIRES_IN,
  JWT_PRIVATE_KEY,
  JWT_PUBLIC_KEY,
  PLATFORM_ADMIN_SECRET,
  REDIS_URL,
  FRONTEND_URL,
  RESEND_API_KEY,
  RESEND_FROM_EMAIL,
  isProduction: NODE_ENV === "production",
  isTest: NODE_ENV === "test"
};
