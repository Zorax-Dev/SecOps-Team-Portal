import express from "express";
import http from "node:http";
import path from "node:path";
import fs from "node:fs";
import cookieParser from "cookie-parser";
import helmet from "helmet";
import cors from "cors";
import rateLimit from "express-rate-limit";
import { pinoHttp } from "pino-http";
import pino from "pino";

import { env, isAllowedOrigin } from "./env.js";
import { authenticate } from "./auth/middleware.js";
import { setupSocketIO } from "./realtime/socket.js";

import { authRouter } from "./routes/auth.js";
import { findingsRouter } from "./routes/findings.js";
import { chatRouter } from "./routes/chat.js";
import { ownerRouter } from "./routes/owner.js";
import { profileRouter } from "./routes/profile.js";
import { notificationsRouter } from "./routes/notifications.js";
import { announcementsRouter } from "./routes/announcements.js";
import { testLoginRouter } from "./routes/test-login.js";

const logger = pino({
  level: env.NODE_ENV === "production" ? "info" : "debug",
  transport:
    env.NODE_ENV !== "production"
      ? {
          target: "pino-pretty",
          options: { colorize: true },
        }
      : undefined,
});

const app = express();
const server = http.createServer(app);

app.set("trust proxy", 1);

// HTTP Logging
app.use(
  pinoHttp({
    logger,
    autoLogging: {
      ignore: (req) => req.url?.startsWith("/images/") || req.url === "/health",
    },
  })
);

// Security Headers (AGENTS.md §7)
const isHttpsOrigin = new URL(env.DISCORD_REDIRECT_URI).protocol === "https:";
app.use(
  helmet({
    contentSecurityPolicy: {
      directives: {
        defaultSrc: ["'self'"],
        scriptSrc: ["'self'", "'unsafe-inline'"], // unsafe-inline permitted for bundler/vite scripts
        styleSrc: ["'self'", "'unsafe-inline'"],
        imgSrc: ["'self'", "data:", "blob:", "https://cdn.discordapp.com", "https://lh3.googleusercontent.com"],
        connectSrc: ["'self'", "ws:", "wss:"],
        workerSrc: ["'self'", "blob:"],
        frameAncestors: ["'none'"],
        objectSrc: ["'none'"],
        upgradeInsecureRequests: isHttpsOrigin ? [] : null,
      },
    },
    hsts: isHttpsOrigin,
    crossOriginOpenerPolicy: { policy: "same-origin" },
    referrerPolicy: { policy: "strict-origin-when-cross-origin" },
  })
);

// CORS (strictly allowlisted origins only)
app.use(
  cors({
    origin: (origin, callback) => {
      if (isAllowedOrigin(origin)) {
        return callback(null, true);
      }
      return callback(new Error("CORS origin not allowed"));
    },
    credentials: true,
  })
);

// CSRF Origin/Referer protection for state-changing API requests
app.use("/api", (req, res, next) => {
  if (req.method === "GET" || req.method === "HEAD" || req.method === "OPTIONS") {
    return next();
  }
  const origin = req.get("origin");
  if (origin && !isAllowedOrigin(origin)) {
    return res.status(403).json({ error: "Invalid request origin" });
  }
  if (!origin && env.NODE_ENV === "production") {
    const referer = req.get("referer");
    if (referer) {
      try {
        if (!isAllowedOrigin(new URL(referer).origin)) {
          return res.status(403).json({ error: "Invalid request referer" });
        }
      } catch {
        return res.status(403).json({ error: "Invalid request referer" });
      }
    }
  }
  next();
});

app.use(express.json({ limit: "2mb" }));
app.use(express.urlencoded({ extended: true, limit: "2mb" }));
app.use(cookieParser(env.SESSION_SECRET));

// Global Rate Limiting
const globalLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 300,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: "Too many requests. Please try again later." },
});
app.use("/api", globalLimiter);

// Auth session lookup middleware
app.use(authenticate);

// Health check endpoint (AGENTS.md §3)
app.get("/health", (_req, res) => {
  res.json({ status: "healthy", timestamp: new Date().toISOString() });
});

// Mount API routes
app.use("/api/auth", authRouter);
app.use("/api/findings", findingsRouter);
app.use("/api/chat", chatRouter);
app.use("/api/owner", ownerRouter);
app.use("/api/users", profileRouter);
app.use("/api/notifications", notificationsRouter);
app.use("/api/announcements", announcementsRouter);

// Test-only login route (strictly unreachable in production, AGENTS.md §8)
if (env.NODE_ENV !== "production" && env.AUTH_TEST_MODE) {
  app.use("/__test", testLoginRouter);
}

// Serve uploaded and static public assets
const publicPath = path.resolve(process.cwd(), "public");
app.use(express.static(publicPath));

// Serve client in production or when dist exists
const distPath = path.resolve(process.cwd(), "dist");
if (fs.existsSync(distPath)) {
  app.use(express.static(distPath));
  app.use((req, res, next) => {
    if (req.method === "GET" && !req.path.startsWith("/api") && !req.path.startsWith("/__test")) {
      return res.sendFile(path.join(distPath, "index.html"));
    }
    next();
  });
} else {
  // If dist is not yet built, serve helpful dev notice on web root
  app.get("/", (_req, res) => {
    res.send(
      `<!DOCTYPE html><html><body style="background:#000;color:#fff;font-family:sans-serif;padding:2rem;">
        <h1>Obsidian Atelier Portal Backend Online</h1>
        <p>Port: ${env.PORT} | Build client with <code>pnpm build:client</code></p>
        <p><a style="color:#aaa" href="/health">Health check</a></p>
      </body></html>`
    );
  });
}

// Setup Socket.IO
setupSocketIO(server);

// Start HTTP server
const PORT = env.PORT || 3000;
if (process.env.NODE_ENV !== "test") {
  server.listen(PORT, () => {
    logger.info(`Obsidian Atelier Server running on http://localhost:${PORT} in ${env.NODE_ENV} mode`);
  });
}

export { app, server };
