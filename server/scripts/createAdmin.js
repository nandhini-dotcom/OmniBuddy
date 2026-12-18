import readline from "readline";
import bcrypt from "bcryptjs";
import mongoose from "mongoose";
import env from "../config/env.js";
import { connectDB } from "../config/db.js";
import User from "../models/User.js";

/*
  Creates an administrator, or turns an existing account into one.
  Run it ON THE SERVER, from the server folder:

      node scripts/createAdmin.js              create or promote
      node scripts/createAdmin.js --demote     take the admin role away

  The password is typed hidden, so it is never saved in a file or in PowerShell history.
*/

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const rl = readline.createInterface({ input: process.stdin, output: process.stdout });

// While "muted", typed characters are not shown (used for passwords)
rl.stdoutMuted = false;
rl._writeToOutput = function writeToOutput(text) {
  if (!this.stdoutMuted) process.stdout.write(text);
};

const ask = (question) => new Promise((resolve) => rl.question(question, resolve));

const askHidden = (question) =>
  new Promise((resolve) => {
    process.stdout.write(question);
    rl.stdoutMuted = true;
    rl.question("", (answer) => {
      rl.stdoutMuted = false;
      process.stdout.write("\n");
      resolve(answer);
    });
  });

const finish = async (code) => {
  rl.close();
  await mongoose.connection.close().catch(() => {});
  process.exit(code);
};

const run = async () => {
  const demote = process.argv.includes("--demote");

  await connectDB();

  const email = (process.env.ADMIN_EMAIL || (await ask("Account email: "))).trim().toLowerCase();
  if (!EMAIL_PATTERN.test(email)) {
    console.error("That is not a valid email address.");
    return finish(1);
  }

  const existing = await User.findOne({ email });

  // ----- Take the admin role away -----
  if (demote) {
    if (!existing || existing.role !== "admin") {
      console.error("That account is not an administrator.");
      return finish(1);
    }
    const admins = await User.countDocuments({ role: "admin" });
    if (admins <= 1) {
      console.error("This is the last administrator. Create another one first.");
      return finish(1);
    }
    existing.role = "user";
    await existing.save();
    console.log(`Done. ${email} is now a normal user.`);
    return finish(0);
  }

  // ----- Turn an existing account into an admin (its password is NOT changed) -----
  if (existing) {
    if (existing.role === "admin") {
      console.log("That account is already an administrator.");
      return finish(0);
    }
    console.log(`Found the account "${existing.name}" (${existing.email}).`);
    const answer = (await ask("Make this account an administrator? Type yes to confirm: "))
      .trim()
      .toLowerCase();
    if (answer !== "yes") {
      console.log("Cancelled. Nothing was changed.");
      return finish(0);
    }
    existing.role = "admin";
    await existing.save();
    console.log("Done. Open the website, refresh the page, and an Admin button will appear.");
    return finish(0);
  }

  // ----- Create a brand new administrator -----
  console.log("No account with that email exists yet. A new administrator will be created.");

  const name = (await ask("Full name: ")).trim();
  if (name.length < 2 || name.length > 60) {
    console.error("The name must be between 2 and 60 characters.");
    return finish(1);
  }

  const password = await askHidden("Password (at least 12 characters, with a letter and a number): ");
  if (
    password.length < 12 ||
    password.length > 72 ||
    !/[A-Za-z]/.test(password) ||
    !/\d/.test(password)
  ) {
    console.error("The password must be 12 to 72 characters with at least one letter and one number.");
    return finish(1);
  }

  const again = await askHidden("Type the password again: ");
  if (again !== password) {
    console.error("The two passwords do not match.");
    return finish(1);
  }

  const passwordHash = await bcrypt.hash(password, env.bcryptRounds);
  await User.create({ name, email, passwordHash, role: "admin" });

  console.log(`Done. The administrator ${email} was created. You can log in on the website now.`);
  return finish(0);
};

run().catch(async (error) => {
  console.error("Failed:", error.message);
  await finish(1);
});