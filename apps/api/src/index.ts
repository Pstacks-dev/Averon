import { createApp } from "./app";

// Vercel detects the default-exported Hono application and routes requests to it.
const app = createApp();
export default app;
