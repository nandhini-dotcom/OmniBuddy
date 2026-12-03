// After login, go back to the page the user wanted. Only /dashboard pages are allowed.
export const getRedirectPath = (location) => {
  const from = location?.state?.from?.pathname;
  return typeof from === "string" && from.startsWith("/dashboard") ? from : "/dashboard";
};