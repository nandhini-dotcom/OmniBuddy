import os from "os";
import mongoose from "mongoose";
import env from "../config/env.js";

const toMb = (bytes) => Math.round(bytes / 1024 / 1024);

export const getSystemHealth = async () => {
  let database = { status: "disconnected", pingMs: null };

  if (mongoose.connection.readyState === 1) {
    const started = Date.now();
    try {
      await mongoose.connection.db.admin().ping();
      database = { status: "connected", pingMs: Date.now() - started };
    } catch {
      database = { status: "error", pingMs: null };
    }
  }

  const memory = process.memoryUsage();

  return {
    server: {
      status: "running",
      environment: env.nodeEnv,
      nodeVersion: process.version,
      system: `${os.platform()} ${os.arch()}`,
      uptimeSeconds: Math.round(process.uptime()),
      startedAt: new Date(Date.now() - process.uptime() * 1000).toISOString(),
    },
    database,
    memory: {
      processMb: toMb(memory.rss),
      heapUsedMb: toMb(memory.heapUsed),
      heapTotalMb: toMb(memory.heapTotal),
      systemFreeMb: toMb(os.freemem()),
      systemTotalMb: toMb(os.totalmem()),
    },
    checkedAt: new Date().toISOString(),
  };
};