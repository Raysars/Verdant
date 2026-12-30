"use strict";

const mongoose = require("mongoose");

const userStateSchema = new mongoose.Schema({
  userId: { type: String, required: true, unique: true, index: true },
  state: { type: mongoose.Schema.Types.Mixed, required: true },
  updatedAt: { type: Date, required: true }
}, { versionKey: false });

module.exports = mongoose.model("UserState", userStateSchema);
