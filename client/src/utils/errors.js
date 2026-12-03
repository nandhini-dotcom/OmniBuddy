// Turns any request error into a short message the user can read.
export const getErrorMessage = (
  error,
  fallback = "Something went wrong. Please try again."
) => {
  if (error?.response?.data?.message) return error.response.data.message;
  if (error?.code === "ECONNABORTED") return "The request took too long. Please try again.";
  if (error?.request && !error.response) {
    return "Cannot reach the server. Check your connection and make sure the backend is running.";
  }
  return fallback;
};

// Field-level errors from the server, for example { email: "Enter a valid email address" }
export const getFieldErrors = (error) => error?.response?.data?.errors || {};