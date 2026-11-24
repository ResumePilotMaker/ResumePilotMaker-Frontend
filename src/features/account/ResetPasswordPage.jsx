import { useCallback, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { KeyRound } from "lucide-react";
import { useResume } from "../../contex/resumeContext";
import { accountApi } from "../../services/platform";
import { useApiAction } from "../../hooks/useApiAction";
import { Button, StatusMessage } from "../../components/common/ui";
import { PasswordInput, TextInput } from "../../components/common/form";
import AuthCard from "./AuthCard";
import { PASSWORD_MIN } from "./SecurityForm";

const TOKEN_PATTERN = /^[a-f0-9]{32,128}$/i;

const ResetPasswordPage = () => {
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const { isAuthenticated, clearSession } = useResume();
  const linkToken = params.get("token") || "";
  const [form, setForm] = useState({ token: linkToken, password: "", confirm: "" });
  const [errors, setErrors] = useState({});

  const reset = useApiAction(
    useCallback((body) => accountApi.resetPassword(body), []),
    {
      success: "Password reset. Sign in with your new password.",
      error: "Could not reset your password",
      onSuccess: () => {
        // The reset revoked every session, including this one if signed in.
        if (isAuthenticated) clearSession();
        navigate("/login", { replace: true });
      },
    },
  );

  const set = (key) => (event) => {
    setForm((prev) => ({ ...prev, [key]: event.target.value }));
    setErrors((prev) => ({ ...prev, [key]: undefined }));
  };

  const submit = async (event) => {
    event.preventDefault();
    const found = {};
    const token = form.token.trim();
    if (!TOKEN_PATTERN.test(token)) {
      found.token = "Paste the reset code from your email";
    }
    if (form.password.length < PASSWORD_MIN) {
      found.password = `Use at least ${PASSWORD_MIN} characters`;
    }
    if (form.confirm !== form.password) {
      found.confirm = "Passwords do not match";
    }
    setErrors(found);
    if (Object.keys(found).length) return;

    const result = await reset.run({ token, new_password: form.password });
    if (!result.ok && /token/i.test(result.message || "")) {
      setErrors({
        token: "This link is invalid, expired, or already used. Request a new one.",
      });
    }
  };

  return (
    <AuthCard
      icon={KeyRound}
      iconTone="blue"
      title="Set a new password"
      subtitle="Choose a strong password you don't use anywhere else."
    >
      <form onSubmit={submit} noValidate className="space-y-4">
        {!linkToken && (
          <TextInput
            label="Reset code"
            required
            value={form.token}
            onChange={set("token")}
            error={errors.token}
            placeholder="Paste the code from your email"
            autoComplete="one-time-code"
            spellCheck={false}
          />
        )}

        {linkToken && errors.token && (
          <StatusMessage tone="error" className="text-xs">
            {errors.token}
          </StatusMessage>
        )}

        <PasswordInput
          label="New password"
          required
          showStrength
          strengthHint={`At least ${PASSWORD_MIN} characters`}
          autoFocus={Boolean(linkToken)}
          value={form.password}
          onChange={set("password")}
          error={errors.password || reset.fieldErrors.new_password}
          autoComplete="new-password"
        />

        <PasswordInput
          label="Confirm new password"
          required
          value={form.confirm}
          onChange={set("confirm")}
          error={errors.confirm}
          autoComplete="new-password"
        />

        <Button
          type="submit"
          size="lg"
          className="mt-1 w-full"
          disabled={reset.pending}
        >
          {reset.pending ? "Resetting..." : "Reset password"}
        </Button>
      </form>

      <p className="mt-6 text-center text-xs text-slate-500">
        Link expired?{" "}
        <Link
          to="/forgot-password"
          className="font-semibold text-brand-600 transition hover:text-brand-700 hover:underline"
        >
          Request a new one
        </Link>
      </p>
    </AuthCard>
  );
};

export default ResetPasswordPage;
