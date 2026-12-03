import AppError from "../utils/AppError.js";

// Usage:
//   validate(schema)           checks req.body
//   validate(schema, "query")  checks req.query
const validate =
  (schema, source = "body") =>
  (req, res, next) => {
    const result = schema.safeParse(req[source]);

    if (!result.success) {
      const fieldErrors = {};
      for (const issue of result.error.issues) {
        const field = String(issue.path[0] ?? "form");
        if (!fieldErrors[field]) fieldErrors[field] = issue.message;
      }
      return next(new AppError("Please correct the highlighted fields.", 400, fieldErrors));
    }

    req[source] = result.data; // cleaned data, unknown fields removed
    return next();
  };

export default validate;