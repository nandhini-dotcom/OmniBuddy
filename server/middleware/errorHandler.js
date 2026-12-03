import env from "../config/env.js";

// Turns different kinds of errors into one safe, simple shape.
const normalizeError = (err) => {
  if (err.isOperational) {
    return { statusCode: err.statusCode, message: err.message, details: err.details };
  }
  if (err.type === "entity.parse.failed") {
    return { statusCode: 400, message: "The request contains invalid JSON." };
  }
  if (err.type === "entity.too.large") {
    return { statusCode: 413, message: "The request is too large." };
  }
  if (err.name === "ValidationError" && err.errors) {
    const details = {};
    for (const [field, issue] of Object.entries(err.errors)) {
      details[field] = issue.message;
    }
    return { statusCode: 400, message: "Please correct the highlighted fields.", details };
  }
  if (err.name === "CastError") {
    return { statusCode: 400, message: "One of the values you sent is not valid." };
  }
  if (err.code === 11000) {
    return { statusCode: 409, message: "That value is already in use." };
  }
  if (err.name === "JsonWebTokenError" || err.name === "TokenExpiredError") {
    return { statusCode: 401, message: "Please log in again." };
  }
  return {
    statusCode: err.statusCode || err.status || 500,
    message: err.message,
    details: null,
  };
};

// Express recognises an error handler by its 4 parameters. Keep all 4.
// eslint-disable-next-line no-unused-vars
const errorHandler = (err, req, res, next) => {
  const { statusCode, message, details } = normalizeError(err);

  if (statusCode >= 500) {
    if (env.isProduction) console.error(`[ERROR] ${err.message}`);
    else console.error(err);
  }

  // Never send stack traces or internal details to the user.
  const body = {
    success: false,
    message: statusCode >= 500 ? "Something went wrong on the server." : message,
  };
  if (details && statusCode < 500) body.errors = details;

  res.status(statusCode).json(body);
};

export default errorHandler;