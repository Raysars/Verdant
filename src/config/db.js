"use strict";

const mongoose = require("mongoose");

async function connectDatabase(uri = process.env.MONGODB_URI) {
  if (!uri) {
    throw new Error("MONGODB_URI não está definida. Configure a variável no arquivo .env.");
  }

  try {
    await mongoose.connect(uri);
  } catch {
    throw new Error("Não foi possível conectar ao MongoDB. Verifique MONGODB_URI, a rede e o acesso do Atlas.");
  }
}

module.exports = { connectDatabase };
