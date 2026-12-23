import { createApp } from "./app.js";
import { getEnv } from "./config/env.js";

const { port } = getEnv();
const app = createApp();

app.listen(port, "127.0.0.1", () => {
  console.log(`Tradefolio backend listening on http://127.0.0.1:${port}`);
});
