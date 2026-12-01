import { useEffect, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { ArrowRight } from "lucide-react";
import { useResume } from "../contex/resumeContext";
import AuthCard from "../features/account/AuthCard";
import { PasswordInput, TextInput } from "./common/form";
import { Button, StatusMessage } from "./common/ui";

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const Register = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { isAuthenticated, register, loading } = useResume();

  const from = location.state?.from || "/dashboard";

  const [formData, setFormData] = useState({
    name: "",
    email: "",
    password: "",
    confirmPassword: "",
  });
  const [errors, setErrors] = useState({});
  const [touched, setTouched] = useState({});
  const [serverError, setServerError] = useState("");

  useEffect(() => {
    if (isAuthenticated) {
      navigate(from, { replace: true });
    }
  }, [isAuthenticated, navigate, from]);

  const validateField = (name, value, nextData = formData) => {
    switch (name) {
      case "name":
        if (!value.trim()) return "Full name is required";
        if (value.trim().length < 2) return "Name must be at least 2 characters";
        return "";
      case "email":
        if (!value.trim()) return "Email is required";
        if (!EMAIL_PATTERN.test(value.trim())) return "Enter a valid email address";
        return "";
      case "password":
        if (!value) return "Password is required";
        if (value.length < 6) return "Password must be at least 6 characters";
        return "";
      case "confirmPassword":
        if (!value) return "Please confirm your password";
        if (value !== nextData.password) return "Passwords do not match";
        return "";
      default:
        return "";
    }
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    const nextData = { ...formData, [name]: value };
    setFormData(nextData);
    setServerError("");

    setErrors((prev) => {
      const nextErrors = { ...prev };
      if (touched[name]) {
        nextErrors[name] = validateField(name, value, nextData);
      }
      // Keep confirmPassword in sync whenever password is edited.
      if (name === "password" && touched.confirmPassword) {
        nextErrors.confirmPassword = validateField(
          "confirmPassword",
          nextData.confirmPassword,
          nextData,
        );
      }
      return nextErrors;
    });
  };

  const handleBlur = (e) => {
    const { name, value } = e.target;
    setTouched((prev) => ({ ...prev, [name]: true }));
    setErrors((prev) => ({ ...prev, [name]: validateField(name, value) }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setServerError("");

    const fields = ["name", "email", "password", "confirmPassword"];
    const nextErrors = {};
    for (const field of fields) {
      const error = validateField(field, formData[field]);
      if (error) nextErrors[field] = error;
    }

    setErrors(nextErrors);
    setTouched({
      name: true,
      email: true,
      password: true,
      confirmPassword: true,
    });
    if (Object.keys(nextErrors).length > 0) return;

    // ResumeContext.register() handles success/error toasts once; we only drive
    // inline field & banner feedback here to prevent duplicate notifications.
    const result = await register(
      formData.name.trim(),
      formData.email.trim(),
      formData.password,
    );

    if (result?.success) {
      navigate(from, { replace: true });
      return;
    }

    setServerError(result?.message || "Registration failed. Please try again.");

    if (Array.isArray(result?.errors)) {
      const fieldErrors = {};
      for (const err of result.errors) {
        const fieldName = err?.path || err?.param;
        if (fieldName && err?.msg) {
          fieldErrors[fieldName] = err.msg;
        }
      }
      if (Object.keys(fieldErrors).length > 0) {
        setErrors((prev) => ({ ...prev, ...fieldErrors }));
      }
    }
  };

  return (
    <AuthCard
      title="Create your account"
      subtitle="Start building A4 resumes and analyzing your resume fit."
    >
      {serverError && (
        <StatusMessage tone="error" className="mb-5 text-xs">
          {serverError}
        </StatusMessage>
      )}

      <form onSubmit={handleSubmit} noValidate className="space-y-4">
        <TextInput
          label="Full name"
          type="text"
          name="name"
          value={formData.name}
          onChange={handleChange}
          onBlur={handleBlur}
          placeholder="Your full name"
          autoComplete="name"
          autoFocus
          error={touched.name ? errors.name : ""}
        />

        <TextInput
          label="Email address"
          type="email"
          name="email"
          value={formData.email}
          onChange={handleChange}
          onBlur={handleBlur}
          placeholder="you@example.com"
          autoComplete="email"
          error={touched.email ? errors.email : ""}
        />

        <PasswordInput
          label="Password"
          name="password"
          value={formData.password}
          onChange={handleChange}
          onBlur={handleBlur}
          placeholder="At least 6 characters"
          autoComplete="new-password"
          showStrength
          strengthHint="Minimum 6 characters"
          error={touched.password ? errors.password : ""}
        />

        <PasswordInput
          label="Confirm password"
          name="confirmPassword"
          value={formData.confirmPassword}
          onChange={handleChange}
          onBlur={handleBlur}
          placeholder="Re-enter your password"
          autoComplete="new-password"
          error={touched.confirmPassword ? errors.confirmPassword : ""}
        />

        <Button
          type="submit"
          size="lg"
          disabled={loading}
          className="mt-1 w-full"
        >
          {loading ? "Creating account..." : "Create free account"}
          {!loading && <ArrowRight className="h-4 w-4" aria-hidden="true" />}
        </Button>
      </form>

      <p className="mt-6 text-center text-xs text-slate-500">
        Already have an account?{" "}
        <Link
          to="/login"
          state={location.state}
          className="font-semibold text-brand-600 transition hover:text-brand-700 hover:underline"
        >
          Sign in
        </Link>
      </p>
    </AuthCard>
  );
};

export default Register;
