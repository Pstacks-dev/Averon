import { describe, expect, test } from "bun:test";
import { createApp } from "./app";

describe("Averon API", () => {
  test("health endpoint reports service health", async () => {
    const response = await createApp({}).request("/health");
    expect(response.status).toBe(200);
    expect((await response.json()).status).toBe("ok");
    expect(response.headers.get("X-Request-Id")).toBeTruthy();
  });

  test("readiness fails closed when Supabase is not configured", async () => {
    const response = await createApp({}).request("/ready");
    expect(response.status).toBe(503);
  });

  test("rejects missing bearer tokens", async () => {
    const response = await createApp({ supabaseUrl: "https://example.supabase.co", supabaseKey: "test" }).request("/api/v1/me");
    expect(response.status).toBe(401);
  });

  test("rejects malformed bearer headers", async () => {
    const response = await createApp({ supabaseUrl: "https://example.supabase.co", supabaseKey: "test" }).request("/api/v1/me", {
      headers: { Authorization: "Basic invalid" },
    });
    expect(response.status).toBe(401);
  });

  test("does not grant CORS access to an unknown origin", async () => {
    const response = await createApp({ webOrigins: "https://averon.example" }).request("/health", {
      headers: { Origin: "https://attacker.example" },
    });
    expect(response.headers.get("Access-Control-Allow-Origin")).toBeNull();
  });

  test("allows configured frontend origins", async () => {
    const response = await createApp({ webOrigins: "https://averon.example" }).request("/health", {
      headers: { Origin: "https://averon.example" },
    });
    expect(response.headers.get("Access-Control-Allow-Origin")).toBe("https://averon.example");
  });
});
