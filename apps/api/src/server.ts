import { createApp } from "./app";

const port = Number(process.env.PORT ?? 3001);
const app = createApp();
console.log(`Averon API listening on http://localhost:${port}`);
Bun.serve({ port, fetch: app.fetch });
