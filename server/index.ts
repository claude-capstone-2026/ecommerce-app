import "dotenv/config";
import express, { type ErrorRequestHandler } from "express";
import cookieParser from "cookie-parser";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { existsSync } from "node:fs";
import { toNodeHandler } from "better-auth/node";
import { auth } from "./auth.js";
import { sessionMiddleware } from "./session.js";
import { HttpError } from "./db/pool.js";
import { productsRouter } from "./routes/products.js";
import { cartRouter } from "./routes/cart.js";
import { checkoutRouter } from "./routes/checkout.js";
import { ordersRouter } from "./routes/orders.js";
import { receiptsRouter } from "./routes/receipts.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PORT = Number(process.env.PORT ?? 3001);

const app = express();

// Better Auth's Node handler must see the raw, unparsed request body, so it is
// mounted before express.json().
app.all("/api/auth/*splat", toNodeHandler(auth));

app.use(express.json());
app.use(cookieParser());
app.use(sessionMiddleware);

// Lightweight liveness check for Render's health checks — no DB dependency,
// so a transient Neon blip doesn't get the whole service marked unhealthy.
app.get("/healthz", (_req, res) => res.status(200).send("ok"));

app.use("/api/products", productsRouter);
app.use("/api/cart", cartRouter);
app.use("/api/checkout", checkoutRouter);
app.use("/api/orders", ordersRouter);
app.use("/api/receipts", receiptsRouter);

// In production, the built frontend (vite build -> dist/client) is served
// directly by this same Express server, so the whole app is one process.
const clientDist = path.join(__dirname, "..", "dist", "client");
if (existsSync(clientDist)) {
  app.use(express.static(clientDist));
  app.get(/^(?!\/api).*/, (_req, res) => {
    res.sendFile(path.join(clientDist, "index.html"));
  });
}

const errorHandler: ErrorRequestHandler = (err, _req, res, _next) => {
  if (err instanceof HttpError) {
    res.status(err.status).json({ error: err.message });
    return;
  }
  console.error(err);
  res.status(500).json({ error: "Internal server error" });
};
app.use(errorHandler);

app.listen(PORT, () => {
  console.log(`API server listening on http://localhost:${PORT}`);
  if (!existsSync(clientDist)) {
    console.log("No dist/client build found — run `npm run dev` for the Vite frontend, or `npm run build` first.");
  }
});
