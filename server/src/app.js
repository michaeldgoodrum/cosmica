import express from "express";
import cors from "cors";

import usersRouter from "./routes/users.js";
import dailyRouter from "./routes/daily.js";
import messagesRouter from "./routes/messages.js";
import { auth0Enabled } from "./auth.js";

// Builds the Express app without connecting to a database or listening on a
// port — so tests can import it and drive it with supertest, and index.js can
// wire up the DB + listener around it.
export const createApp = () => {
  const app = express();

  app.use(cors());
  // Sized for profile photos, which arrive as base64 data URLs.
  app.use(express.json({ limit: "8mb" }));

  // Health check — used by Docker/orchestrators to verify the service is up.
  app.get("/health", (_req, res) =>
    res.json({ status: "ok", auth: auth0Enabled ? "auth0" : "demo" })
  );

  app.use("/api/users", usersRouter);
  app.use("/api/daily", dailyRouter);
  app.use("/api/messages", messagesRouter);

  // 404 for unknown API routes
  app.use("/api", (_req, res) => {
    res.status(404).json({ error: "Rota não encontrada" });
  });

  // Centralized error handler
  // eslint-disable-next-line no-unused-vars
  app.use((err, _req, res, _next) => {
    // express-oauth2-jwt-bearer errors carry a status (401/403)
    if (err.status === 401 || err.status === 403) {
      return res.status(err.status).json({ error: "Não autenticado" });
    }
    console.error(err);
    res.status(500).json({ error: "Erro interno do servidor" });
  });

  return app;
};
