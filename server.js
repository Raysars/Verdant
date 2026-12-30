"use strict";

require("dotenv").config();

const app = require("./src/app");
const { connectDatabase } = require("./src/config/db");

const PORT = Number(process.env.PORT || 3000);

async function startServer() {
  await connectDatabase();

  return app.listen(PORT, () => {
    console.log(`Verdant API disponível em http://localhost:${PORT}`);
  });
}

if (require.main === module) {
  startServer().catch(error => {
    console.error(error.message);
    process.exitCode = 1;
  });
}

module.exports = { app, startServer };
