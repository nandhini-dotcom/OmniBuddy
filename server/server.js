import env from "./config/env.js"; // must stay first: loads and checks .env
import mongoose from "mongoose";
import "./models/index.js"; // registers every model so collections and indexes get created
import app from "./app.js";
import { connectDB } from "./config/db.js";
import { checkProduction } from "./config/productionChecks.js";
import { startTelegram, stopTelegram } from "./integrations/telegram/telegramRunner.js";

const startServer = async () => {
    // In production, refuse to start with an unsafe or incomplete setup
  if (env.isProduction) {
    const { errors, warnings } = checkProduction();
    warnings.forEach((item) => console.warn(`[production] Warning: ${item}`));
    if (errors.length > 0) {
      errors.forEach((item) => console.error(`[production] PROBLEM: ${item}`));
      console.error("\nFix the problems above (see README.md), then start again.\n");
      process.exit(1);
    }
  }
  try {
    await connectDB();
  } catch (error) {
    console.error("\n[db] Could not connect to MongoDB:", error.message);
    console.error(
      "    Check MONGODB_URI in server/.env, that MongoDB is running (local),\n" +
        "    or that your IP is allowed and the password is correct (Atlas).\n"
    );
    process.exit(1);
  }

  const server = app.listen(env.port, () => {
    console.log("=====================================");
    console.log(" OmniBuddy AI Server is running");
    console.log(` Environment : ${env.nodeEnv}`);
    console.log(` URL         : http://localhost:${env.port}`);
    console.log(` Health check: http://localhost:${env.port}/api/health`);
    console.log("=====================================");
  });

  server.on("error", (error) => {
    if (error.code === "EADDRINUSE") {
      console.error(
        `Port ${env.port} is already in use. Close the other program or change PORT in server/.env`
      );
    } else {
      console.error("Server failed to start:", error.message);
    }
    process.exit(1);
  });
    // Starts the Telegram connector. It does nothing unless it is set up in server/.env
  startTelegram().catch((error) => console.error(`[telegram] Could not start: ${error.message}`));
  const shutdown = (signal) => {
    console.log(`\n${signal} received. Shutting down...`);
    stopTelegram();
    server.close(async () => {
      await mongoose.connection.close();
      process.exit(0);
    });
  };

  process.on("SIGINT", () => shutdown("SIGINT"));
  process.on("SIGTERM", () => shutdown("SIGTERM"));
};

process.on("unhandledRejection", (reason) => {
  console.error("Unhandled promise rejection:", reason);
});

startServer();