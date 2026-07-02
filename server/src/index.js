import "dotenv/config";

import { createApp } from "./app.js";
import { connectDB } from "./db.js";
import { auth0Enabled } from "./auth.js";

const app = createApp();
const PORT = process.env.PORT || 3000;

const start = async () => {
  try {
    await connectDB();
    if (!auth0Enabled) {
      console.warn(
        "⚠️  Auth0 not configured (AUTH0_DOMAIN / AUTH0_AUDIENCE) — running in demo-auth mode. Do not use in production."
      );
    }
    app.listen(PORT, () => {
      console.log(`🚀 API listening on http://localhost:${PORT}`);
    });
  } catch (err) {
    console.error("❌ Failed to start server:", err);
    process.exit(1);
  }
};

start();
