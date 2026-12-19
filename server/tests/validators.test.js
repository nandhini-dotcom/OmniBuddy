import "./setup.js";
import test from "node:test";
import assert from "node:assert/strict";
import { registerSchema, loginSchema } from "../validators/authValidators.js";
import { createMemorySchema } from "../validators/memoryValidators.js";
import { createReminderSchema } from "../validators/reminderValidators.js";
import { featuresSchema } from "../validators/adminValidators.js";
import { createSupportSchema } from "../validators/supportValidators.js";

test("registration accepts a good account and cleans the email", () => {
  const result = registerSchema.safeParse({ name: " Priya ", email: " A@B.com ", password: "Test1234" });
  assert.equal(result.success, true);
  assert.equal(result.data.email, "a@b.com");
  assert.equal(result.data.name, "Priya");
});

test("registration refuses weak passwords", () => {
  for (const password of ["short1", "abcdefgh", "12345678", "a".repeat(80) + "1"]) {
    assert.equal(registerSchema.safeParse({ name: "Priya", email: "a@b.com", password }).success, false, password);
  }
});

test("nobody can sneak in an admin role", () => {
  const result = registerSchema.safeParse({
    name: "Priya",
    email: "a@b.com",
    password: "Test1234",
    role: "admin",
    isActive: true,
  });
  assert.equal(result.success, true);
  assert.equal("role" in result.data, false);
  assert.equal("isActive" in result.data, false);
});

test("login refuses objects in place of text (database injection attempt)", () => {
  assert.equal(loginSchema.safeParse({ email: { $gt: "" }, password: "x" }).success, false);
  assert.equal(loginSchema.safeParse({ email: "a@b.com", password: { $ne: null } }).success, false);
});

test("memories refuse passwords and long numbers", () => {
  assert.equal(createMemorySchema.safeParse({ content: "I prefer short answers." }).success, true);
  assert.equal(createMemorySchema.safeParse({ content: "my password is abc123" }).success, false);
  assert.equal(createMemorySchema.safeParse({ content: "card 4111 1111 1111 1111" }).success, false);
});

test("reminders must be in the future and use a real timezone", () => {
  const future = new Date(Date.now() + 86400000).toISOString();
  const past = new Date(Date.now() - 1000).toISOString();
  assert.equal(createReminderSchema.safeParse({ title: "Call", remindAt: future, timezone: "Asia/Kolkata" }).success, true);
  assert.equal(createReminderSchema.safeParse({ title: "Call", remindAt: past }).success, false);
  assert.equal(createReminderSchema.safeParse({ title: "Call", remindAt: future, timezone: "Mars/Base" }).success, false);
  assert.equal(createReminderSchema.safeParse({ title: "", remindAt: future }).success, false);
});

test("feature switches ignore unknown names and need at least one real one", () => {
  const result = featuresSchema.safeParse({ documents: false, hacker: true });
  assert.equal(result.success, true);
  assert.deepEqual(result.data, { documents: false });
  assert.equal(featuresSchema.safeParse({}).success, false);
  assert.equal(featuresSchema.safeParse({ documents: "no" }).success, false);
});

test("support requests need a real subject and message", () => {
  assert.equal(createSupportSchema.safeParse({ subject: "Help", message: "Something is wrong with my chat" }).success, true);
  assert.equal(createSupportSchema.safeParse({ subject: "Hi", message: "short" }).success, false);
});