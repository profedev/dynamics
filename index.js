import { createApp } from "./src/app.js";

// Vercel detecta este export como una aplicación Express y la publica
// como una única Vercel Function. La misma app también se usa localmente.
const app = createApp();

export default app;
