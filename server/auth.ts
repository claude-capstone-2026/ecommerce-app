import { betterAuth } from "better-auth";
import { fromNodeHeaders } from "better-auth/node";
import type { NextFunction, Request, Response } from "express";
import { pool } from "./db/pool.js";

// Render sets RENDER_EXTERNAL_URL automatically for web services (e.g.
// "https://my-app.onrender.com") — fall back to it so a fresh deploy works
// without having to manually copy the URL into env vars first.
const baseURL = process.env.BETTER_AUTH_URL || process.env.RENDER_EXTERNAL_URL;

// In dev, the browser talks to the Vite dev server (localhost:5173), which proxies
// /api/* to this Express server (localhost:3001) — the browser's Origin header stays
// 5173, so it must be explicitly trusted even though baseURL points at the API port.
// In production (Render), frontend + API are served from the same origin, so no
// extra trusted origin is needed beyond baseURL itself — but RENDER_EXTERNAL_URL
// is included below too, in case BETTER_AUTH_URL is later pointed at a custom domain.
const trustedOrigins = (process.env.BETTER_AUTH_TRUSTED_ORIGINS ?? "http://localhost:5173")
  .split(",")
  .map((origin) => origin.trim())
  .filter(Boolean);
if (process.env.RENDER_EXTERNAL_URL && !trustedOrigins.includes(process.env.RENDER_EXTERNAL_URL)) {
  trustedOrigins.push(process.env.RENDER_EXTERNAL_URL);
}

export const auth = betterAuth({
  database: pool,
  secret: process.env.BETTER_AUTH_SECRET,
  baseURL,
  trustedOrigins,
  emailAndPassword: {
    enabled: true,
    minPasswordLength: 8,
  },
});

declare global {
  namespace Express {
    interface Request {
      user?: { id: string; email: string; name: string };
    }
  }
}

export async function requireAuth(req: Request, res: Response, next: NextFunction) {
  const session = await auth.api.getSession({ headers: fromNodeHeaders(req.headers) });
  if (!session) {
    res.status(401).json({ error: "Sign in required" });
    return;
  }
  req.user = session.user;
  next();
}
