import "./App.css";
import { Suspense, lazy } from "react";
import {
  BrowserRouter,
  HashRouter,
  Routes,
  Route,
  Navigate,
  Outlet,
  useLocation,
} from "react-router-dom";
import HotToast from "./components/common/HotToast";
import Navbar from "./components/Navbar";
import AppShell from "./components/layout/AppShell";
import Home from "./components/Home";
import Login from "./components/Login";
import Register from "./components/Register";
import Templates from "./components/Templates";
import Editor from "./components/Editor";
import MyResumes from "./components/MyResumes";
import NotFound from "./components/common/NotFound";
import PrintResume from "./components/PrintResume";
import { ResumeProvider } from "./contex/ResumeContex";
import { useResume } from "./contex/resumeContext";
import Footer from "./components/Footer";
import Dashboard from "./components/Dashboard";
import CareerAssistant from "./components/CareerAssistant";
import RequireAuth from "./components/routing/RequireAuth";
import { Spinner } from "./components/common/feedback";
import { PERMISSIONS } from "./utils/roles";

const AccountPage = lazy(() => import("./features/account/AccountPage"));
const ForgotPasswordPage = lazy(() => import("./features/account/ForgotPasswordPage"));
const ResetPasswordPage = lazy(() => import("./features/account/ResetPasswordPage"));
const ConfirmEmailPage = lazy(() => import("./features/account/ConfirmEmailPage"));
const AdminLayout = lazy(() => import("./features/admin/AdminLayout"));
const AdminOverview = lazy(() => import("./features/admin/AdminOverview"));
const TemplatesAdmin = lazy(() => import("./features/admin/TemplatesAdmin"));
const DomainsAdmin = lazy(() => import("./features/admin/DomainsAdmin"));
const JobsAdmin = lazy(() => import("./features/admin/JobsAdmin"));
const UsersAdmin = lazy(() => import("./features/admin/UsersAdmin"));

const PageFallback = () => (
  <div className="flex min-h-[50vh] items-center justify-center">
    <Spinner label="Loading…" />
  </div>
);

const WORKSPACE_PREFIXES = [
  "/dashboard",
  "/my-resumes",
  "/templates",
  "/career-assistant",
  "/editor",
  "/profile",
  "/admin",
];

const Router = window.location.protocol === "file:" ? HashRouter : BrowserRouter;

const LayoutFrame = () => {
  const { isAuthenticated } = useResume();
  const { pathname } = useLocation();
  const useWorkspaceShell =
    isAuthenticated &&
    WORKSPACE_PREFIXES.some(
      (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`),
    );

  if (useWorkspaceShell) {
    return (
      <>
        <HotToast />
        <AppShell>
          <Suspense fallback={<PageFallback />}>
            <Outlet />
          </Suspense>
        </AppShell>
      </>
    );
  }

  return (
    <div className="flex min-h-screen flex-col bg-slate-50">
      <Navbar />
      <HotToast />
      <div className="flex-1">
        <Suspense fallback={<PageFallback />}>
          <Outlet />
        </Suspense>
      </div>
      <Footer />
    </div>
  );
};

const MainLayout = () => (
  <ResumeProvider>
    <LayoutFrame />
  </ResumeProvider>
);

function App() {
  return (
    <Router>
      <Routes>
        <Route path="/print/:id" element={<PrintResume />} />
        <Route element={<MainLayout />}>
          <Route path="/" element={<Home />} />
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />
          <Route path="/templates" element={<Templates />} />
          <Route path="/dashboard" element={<Dashboard />} />
          <Route path="/career-assistant" element={<CareerAssistant />} />
          <Route path="/editor" element={<Navigate to="/editor/new" replace />} />
          <Route path="/editor/:id" element={<Editor />} />
          <Route path="/my-resumes" element={<MyResumes />} />

          <Route path="/forgot-password" element={<ForgotPasswordPage />} />
          <Route path="/reset-password" element={<ResetPasswordPage />} />
          <Route path="/confirm-email" element={<ConfirmEmailPage />} />

          <Route element={<RequireAuth />}>
            <Route path="/profile" element={<AccountPage />} />
          </Route>

          <Route
            path="/admin"
            element={
              <RequireAuth permission={PERMISSIONS.ADMIN_CONSOLE}>
                <AdminLayout />
              </RequireAuth>
            }
          >
            <Route index element={<AdminOverview />} />
            <Route path="templates" element={<TemplatesAdmin />} />
            <Route path="domains" element={<DomainsAdmin />} />
            <Route path="jobs" element={<JobsAdmin />} />
            <Route
              path="users"
              element={
                <RequireAuth permission={PERMISSIONS.MANAGE_USERS}>
                  <UsersAdmin />
                </RequireAuth>
              }
            />
          </Route>
          <Route path="/not-found" element={<NotFound />} />
          <Route path="/*" element={<Navigate to="/not-found" replace />} />
        </Route>
      </Routes>
    </Router>
  );
}

export default App;
