import { Navigate, Outlet, useLocation } from "react-router-dom";
import { useResume } from "../../contex/resumeContext";
import { can } from "../../utils/roles";
import { AccessDenied, Spinner } from "../common/feedback";

/**
 * Route guard. Waits for the session bootstrap, sends signed-out visitors to
 * /login (remembering where they were going) and, with `permission`, shows
 * "Access denied" to signed-in users whose role lacks it.
 *
 * UI guards are a convenience; the API enforces the same rules.
 */
const RequireAuth = ({ permission, children }) => {
  const { authchecked, isAuthenticated, user } = useResume();
  const location = useLocation();

  if (!authchecked) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <Spinner label="Checking your session…" />
      </div>
    );
  }
  if (!isAuthenticated) {
    return <Navigate to="/login" replace state={{ from: `${location.pathname}${location.search}` }} />;
  }
  if (permission && !can(user, permission)) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-16">
        <AccessDenied />
      </div>
    );
  }
  return children ?? <Outlet />;
};

export default RequireAuth;
