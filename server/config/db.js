import mongoose from "mongoose";
import env from "./env.js";

export const isDbConnected = () => mongoose.connection.readyState === 1;

export const connectDB = async () => {
  mongoose.set("strictQuery", true);

  mongoose.connection.on("disconnected", () => {
    console.warn("[db] MongoDB disconnected.");
  });
  mongoose.connection.on("reconnected", () => {
    console.log("[db] MongoDB reconnected.");
  });

  await mongoose.connect(env.mongoUri, { serverSelectionTimeoutMS: 8000 });

  // Print only host and database name, never the username or password.
  console.log(
    `[db] MongoDB connected: ${mongoose.connection.host} / ${mongoose.connection.name}`
  );
};