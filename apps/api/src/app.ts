import { Hono } from "hono";
import { cors } from "hono/cors";
import { createClient } from "@supabase/supabase-js";

type AppConfig = {
  supabaseUrl?: string;
  supabaseKey?: string;
  webOrigins?: string;
};

type Variables = { requestId: string; authUser: { id: string; email: string | null } };

export function createApp(config: AppConfig = {
  supabaseUrl: process.env.SUPABASE_URL,
  supabaseKey: process.env.SUPABASE_PUBLISHABLE_KEY ?? process.env.SUPABASE_ANON_KEY,
  webOrigins: process.env.WEB_ORIGIN ?? "http://localhost:5173",
}) {
  const app = new Hono<{ Variables: Variables }>();
  const allowedOrigins = new Set((config.webOrigins ?? "").split(",").map((value) => value.trim()).filter(Boolean));

  app.use("*", async (c, next) => {
    const requestId = crypto.randomUUID();
    c.set("requestId", requestId);
    c.header("X-Request-Id", requestId);
    await next();
  });

  app.use("*", cors({
    origin: (origin) => allowedOrigins.has(origin) ? origin : "",
    allowHeaders: ["Content-Type", "Authorization", "X-Organization-Id"],
    allowMethods: ["GET", "POST", "PATCH", "DELETE", "OPTIONS"],
    maxAge: 600,
  }));

  app.onError((error, c) => {
    console.error("Averon API request failed", { requestId: c.get("requestId"), error });
    return c.json({ error: "Internal server error", requestId: c.get("requestId") }, 500);
  });

  app.get("/health", (c) => c.json({
    status: "ok",
    service: "averon-api",
    runtime: "bun",
    timestamp: new Date().toISOString(),
    requestId: c.get("requestId"),
  }));

  app.get("/ready", (c) => {
    const configured = Boolean(config.supabaseUrl && config.supabaseKey);
    return c.json({ status: configured ? "ready" : "not_configured" }, configured ? 200 : 503);
  });

  const api = new Hono<{ Variables: Variables }>();
  api.get("/", (c) => c.json({
    name: "Averon API",
    version: "1.1.0",
    modules: ["customers", "appointments", "quotations", "payments", "inventory", "jobs", "approvals", "retention"],
  }));

  api.get("/me", async (c) => {
    const authorization = c.req.header("Authorization");
    const token = authorization?.match(/^Bearer\s+([^\s]+)$/i)?.[1];
    if (!token || token.length > 8192) return c.json({ error: "A valid bearer token is required" }, 401);
    if (!config.supabaseUrl || !config.supabaseKey) return c.json({ error: "Authentication service is not configured" }, 503);

    const authClient = createClient(config.supabaseUrl, config.supabaseKey, {
      auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
      global: { headers: { "X-Client-Info": "averon-api/1.1.0" } },
    });
    const { data, error } = await authClient.auth.getUser(token);
    if (error || !data.user) return c.json({ error: "Invalid or expired access token" }, 401);
    c.set("authUser", { id: data.user.id, email: data.user.email ?? null });
    return c.json({ user: c.get("authUser") });
  });

  app.route("/api/v1", api);
  return app;
}

const app = createApp();
export default app;
