import type { Request, Response } from "firebase-functions/v1";
import { adminAuth } from "./admin-app";

const DEFAULT_ALLOWED_ORIGINS = [
  "https://teamup.sqyping.fr",
  "https://teamup-staging--sqyping-teamup-dev.us-east4.hosted.app",
];

function allowedOrigins(): Set<string> {
  const origins = new Set(DEFAULT_ALLOWED_ORIGINS);
  const extra = process.env.APP_URL || process.env.FUNCTIONS_ALLOWED_ORIGIN;
  if (extra) {
    origins.add(extra.replace(/\/$/, ""));
  }
  if (process.env.FUNCTIONS_EMULATOR === "true") {
    origins.add("http://localhost:3000");
    origins.add("http://127.0.0.1:3000");
  }
  return origins;
}

export function applyHttpCors(req: Request, res: Response): void {
  const origin = typeof req.headers.origin === "string" ? req.headers.origin : "";
  if (origin && allowedOrigins().has(origin)) {
    res.set("Access-Control-Allow-Origin", origin);
    res.set("Vary", "Origin");
  }
  res.set("Access-Control-Allow-Methods", "GET, POST, OPTIONS");
  res.set("Access-Control-Allow-Headers", "Content-Type, Authorization");
}

export async function verifyBearerIdToken(authorization: string | undefined) {
  if (!authorization || !authorization.startsWith("Bearer ")) {
    return null;
  }
  const decoded = await adminAuth().verifyIdToken(authorization.split(" ")[1], true);
  if (!decoded.email_verified) {
    return null;
  }
  return decoded;
}
