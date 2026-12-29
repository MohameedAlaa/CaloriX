import { Navigate, Outlet, useLocation } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import Notice from "./ui/Notice";
import { PageLoader } from "./ui/Spinner";

/** Signed-in pages. Remembers the page so that login can return to it. */
export default function ProtectedRoute() {
  const { isAuthenticated, loading, error, retry } = useAuth();
  const location = useLocation();

  if (loading) return <PageLoader />;
  if (isAuthenticated) return <Outlet />;
  if (error) {
    return (
      <div className="mx-auto max-w-xl px-4 py-20">
        <Notice onRetry={retry}>{error}</Notice>
      </div>
    );
  }
  return <Navigate to="/login" state={{ from: location.pathname }} replace />;
}
