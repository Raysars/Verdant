"use strict";

const UserState = require("../models/UserState");

function validUserId(userId) {
  return typeof userId === "string" && userId.trim().length > 0 && userId.length <= 128;
}

async function getState(req, res) {
  const userId = req.query.userId;
  if (!validUserId(userId)) {
    return res.status(400).json({ error: "Informe um userId válido." });
  }

  try {
    const saved = await UserState.findOne({ userId }).lean();
    return res.json({
      state: saved ? saved.state : null,
      updatedAt: saved ? saved.updatedAt : null
    });
  } catch {
    return res.status(503).json({ error: "Não foi possível carregar o estado." });
  }
}

async function putState(req, res) {
  const { userId, state, updatedAt } = req.body || {};
  const receivedDate = typeof updatedAt === "string" ? new Date(updatedAt) : null;

  if (!validUserId(userId)) {
    return res.status(400).json({ error: "Informe um userId válido." });
  }
  if (!state || typeof state !== "object" || Array.isArray(state)) {
    return res.status(400).json({ error: "state precisa ser um objeto JSON." });
  }
  if (!receivedDate || !Number.isFinite(receivedDate.getTime())) {
    return res.status(400).json({ error: "Informe um updatedAt válido." });
  }

  try {
    const saved = await UserState.findOneAndUpdate(
      { userId },
      [{
        $set: {
          userId: { $ifNull: ["$userId", { $literal: userId }] },
          state: {
            $cond: [
              { $lte: [{ $ifNull: ["$updatedAt", new Date(0)] }, receivedDate] },
              { $literal: state },
              "$state"
            ]
          },
          updatedAt: {
            $cond: [
              { $lte: [{ $ifNull: ["$updatedAt", new Date(0)] }, receivedDate] },
              receivedDate,
              "$updatedAt"
            ]
          }
        }
      }],
      { new: true, upsert: true }
    ).lean();

    return res.json({ state: saved.state, updatedAt: saved.updatedAt });
  } catch (error) {
    if (error && error.code === 11000) {
      try {
        const latest = await UserState.findOne({ userId }).lean();
        if (latest) return res.json({ state: latest.state, updatedAt: latest.updatedAt });
      } catch {
        return res.status(503).json({ error: "Não foi possível salvar o estado." });
      }
    }
    return res.status(503).json({ error: "Não foi possível salvar o estado." });
  }
}

module.exports = { getState, putState };
