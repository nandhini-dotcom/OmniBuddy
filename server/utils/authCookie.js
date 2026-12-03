import jwt from "jsonwebtoken";
import env from "../config/env.js";

const signToken = (userId) =>
  jwt.sign({}, env.jwtSecret, {
    subject: String(userId),
    expiresIn: `${env.jwtExpiresDays}d`,
    algorithm: "HS256",
  });

const baseCookieOptions = () => ({
  httpOnly: true, // JavaScript in the browser cannot read this cookie
  secure: env.isProduction, // HTTPS only in production
  sameSite: "lax", // blocks the cookie on cross-site POST requests
  path: "/",
});

export const setAuthCookie = (res, userId) => {
  res.cookie(env.cookieName, signToken(userId), {
    ...baseCookieOptions(),
    maxAge: env.jwtExpiresDays * 24 * 60 * 60 * 1000,
  });
};

export const clearAuthCookie = (res) => {
  res.clearCookie(env.cookieName, baseCookieOptions());
};