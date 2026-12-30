"use strict";

const express = require("express");
const cors = require("cors");
const mongoose = require("mongoose");
const stateRoutes = require("./routes/stateRoutes");

const app = express();
const defaultOrigins = [
  "https://raysars.github.io",
  "http://localhost:5500",
  "http://127.0.0.1:5500",
  "http://localhost:3000",
  "http://127.0.0.1:3000"
];
const allowedOrigins = (process.env.ALLOWED_ORIGIN || defaultOrigins.join(","))
  .split(",")
  .map(origin => origin.trim())
  .filter(Boolean);

app.use(cors({
  origin(origin, callback) {
    if (!origin || allowedOrigins.includes(origin)) return callback(null, true);
    return callback(new Error("Origem não permitida pelo CORS."));
  },
  methods: ["GET", "PUT", "OPTIONS"],
  allowedHeaders: ["Content-Type"]
}));
app.use(express.json({ limit: "10mb" }));

function healthCheck(req, res) {
  const connected = mongoose.connection.readyState === 1;
  res.status(connected ? 200 : 503).json({
    ok: connected,
    db: connected ? "connected" : "disconnected"
  });
}

app.get("/health", healthCheck);
app.get("/api/health", healthCheck);

app.use("/api/state", stateRoutes);

app.use((error, req, res, next) => {
  if (error instanceof SyntaxError && error.status === 400 && "body" in error) {
    return res.status(400).json({ error: "O corpo da requisição não contém JSON válido." });
  }
  if (error.message === "Origem não permitida pelo CORS.") {
    return res.status(403).json({ error: error.message });
  }
  console.error("Erro inesperado na API.");
  return res.status(500).json({ error: "Erro interno do servidor." });
});

module.exports = app;
