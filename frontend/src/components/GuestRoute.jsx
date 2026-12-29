import { Navigate, Outlet, useLocation } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { PageLoader } from "./ui/Spinner";

/** Login and register. Signed-in users go on to the page they came for. */
export default function GuestRoute() {
  const { isAuthenticated, loading } = useAuth();
  const { state } = useLocation();

  if (loading) return <PageLoader />;
  if (isAuthenticated) return <Navigate to={state?.from ?? "/dashboard"} replace />;
  return <Outlet />;
}
