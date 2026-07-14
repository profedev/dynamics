import { createApp } from "./app.js";

const port = Number(process.env.PORT ?? 3000);
const app = createApp();

app.listen(port, "0.0.0.0", () => {
  console.log(`Dynamics F&O Mock API disponible en http://localhost:${port}`);
  console.log(`Service root: http://localhost:${port}/data`);
});
