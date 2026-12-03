import { Navigate, Outlet, useLocation } from "react-router-dom";
import useAuth from "../hooks/useAuth.js";
import FullPageLoader from "../components/common/FullPageLoader.jsx";
import { getRedirectPath } from "../utils/redirect.js";

// For login and register pages. Logged-in users are sent to the dashboard instead.
export default function GuestRoute() {
  const { user, loading } = useAuth();
  const location = useLocation();

  if (loading) return <FullPageLoader />;

  if (user) {
    return <Navigate to={getRedirectPath(location)} replace />;
  }

  return <Outlet />;
}