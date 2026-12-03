// Express 4 does not catch errors in async functions by itself.
// This wrapper sends them to the error handler.
const asyncHandler = (fn) => (req, res, next) =>
  Promise.resolve(fn(req, res, next)).catch(next);

export default asyncHandler;