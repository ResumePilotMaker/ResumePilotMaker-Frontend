import { useEffect, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { ArrowRight, X } from "lucide-react";
import { useResume } from "../contex/resumeContext";
import AuthCard from "../features/account/AuthCard";
import { PasswordInput, TextInput } from "./common/form";
import { Button, StatusMessage } from "./common/ui";

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const describeDestination = (path) => {
  if (!path || path === "/dashboard" || path === "/") return null;
  if (path.startsWith("/editor")) return "Resume Editor";
  if (path.startsWith("/career-assistant")) return "Resume Analyzer";
  if (path.startsWith("/my-resumes")) return "My Resumes";
  if (path.startsWith("/templates")) return "Templates";
  if (path.startsWith("/profile")) return "Profile & Settings";
  if (path.startsWith("/admin")) return "Admin Console";
  return null;
};

const Login = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { isAuthenticated, login, loading } = useResume();

  // Templates, Home, and Editor push `state.from` before redirecting here so
  // the user returns straight to the page or template they chose.
  const from = location.state?.from || "/dashboard";
  const destinationLabel = describeDestination(from);

  const [formData, setFormData] = useState({ email: "", password: "" });
  const [errors, setErrors] = useState({});
  const [touched, setTouched] = useState({});
  const [serverError, setServerError] = useState("");
  const [showContextHint, setShowContextHint] = useState(Boolean(destinationLabel));

  useEffect(() => {
    if (isAuthenticated) {
      navigate(from, { replace: true });
    }
  }, [isAuthenticated, navigate, from]);

  const validateField = (name, value) => {
    if (name === "email") {
      if (!value.trim()) return "Email is required";
      if (!EMAIL_PATTERN.test(value.trim())) return "Enter a valid email address";
    }
    if (name === "password" && !value) return "Password is required";
    return "";
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
    setServerError("");
    if (touched[name]) {
      setErrors((prev) => ({ ...prev, [name]: validateField(name, value) }));
    }
  };

  const handleBlur = (e) => {
    const { name, value } = e.target;
    setTouched((prev) => ({ ...prev, [name]: true }));
    setErrors((prev) => ({ ...prev, [name]: validateField(name, value) }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setServerError("");

    const newErrors = {
      email: validateField("email", formData.email),
      password: validateField("password", formData.password),
    };
    setErrors(newErrors);
    setTouched({ email: true, password: true });
    if (newErrors.email || newErrors.password) return;

    // login() surfaces the error toast; this drives the inline accessible alert.
    const user = await login(formData.email.trim(), formData.password);
    if (user) {
      navigate(from, { replace: true });
    } else {
      setServerError("Invalid email or password. Please check your credentials and try again.");
    }
  };

  return (
    <AuthCard
      title="Welcome back"
      subtitle="Sign in to your ResumePilot workspace."
    >
      {destinationLabel && showContextHint && (
        <div className="mb-5 flex items-center justify-between gap-2 rounded-lg border border-brand-200 bg-brand-50/80 px-3.5 py-2.5 text-xs text-brand-800">
          <span>
            Sign in to continue to <strong>{destinationLabel}</strong>
          </span>
          <button
            type="button"
            onClick={() => setShowContextHint(false)}
            aria-label="Dismiss message"
            className="rounded p-0.5 text-brand-500 transition hover:bg-brand-100 hover:text-brand-700"
          >
            <X className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </div>
      )}

      {serverError && (
        <StatusMessage tone="error" className="mb-5 text-xs">
          {serverError}
        </StatusMessage>
      )}

      <form onSubmit={handleSubmit} noValidate className="space-y-4">
        <TextInput
          label="Email address"
          type="email"
          name="email"
          value={formData.email}
          onChange={handleChange}
          onBlur={handleBlur}
          placeholder="you@example.com"
          autoComplete="email"
          autoFocus
          error={touched.email ? errors.email : ""}
        />

        <PasswordInput
          label="Password"
          labelRight={
            <Link
              to="/forgot-password"
              className="text-xs font-semibold text-brand-600 transition hover:text-brand-700 hover:underline"
            >
              Forgot password?
            </Link>
          }
          name="password"
          value={formData.password}
          onChange={handleChange}
          onBlur={handleBlur}
          placeholder="Enter your password"
          autoComplete="current-password"
          error={touched.password ? errors.password : ""}
        />

        <Button
          type="submit"
          size="lg"
          disabled={loading}
          className="mt-1 w-full"
        >
          {loading ? "Signing in..." : "Sign in"}
          {!loading && <ArrowRight className="h-4 w-4" aria-hidden="true" />}
        </Button>
      </form>

      <p className="mt-6 text-center text-xs text-slate-500">
        New to ResumePilot?{" "}
        <Link
          to="/register"
          state={location.state}
          className="font-semibold text-brand-600 transition hover:text-brand-700 hover:underline"
        >
          Create a free account
        </Link>
      </p>
    </AuthCard>
  );
};

export default Login;
