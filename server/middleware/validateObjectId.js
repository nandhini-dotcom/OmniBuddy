import AppError from "../utils/AppError.js";

// A real MongoDB ID is exactly 24 hex characters.
const OBJECT_ID_PATTERN = /^[a-f\d]{24}$/i;

// Usage: router.get("/:id", validateObjectId(), handler)
const validateObjectId =
  (paramName = "id") =>
  (req, res, next) => {
    if (!OBJECT_ID_PATTERN.test(req.params[paramName] || "")) {
      return next(new AppError("Not found.", 404));
    }
    return next();
  };

export default validateObjectId;