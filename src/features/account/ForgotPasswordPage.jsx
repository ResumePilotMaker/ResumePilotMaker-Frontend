import { useCallback, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowLeft, KeyRound, MailCheck } from "lucide-react";
import { accountApi } from "../../services/platform";
import { useApiAction } from "../../hooks/useApiAction";
import { Button, StatusMessage } from "../../components/common/ui";
import { TextInput } from "../../components/common/form";
import AuthCard from "./AuthCard";

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const ForgotPasswordPage = () => {
  const [email, setEmail] = useState("");
  const [error, setError] = useState("");
  const [sent, setSent] = useState(null);

  const request = useApiAction(
    useCallback((value) => accountApi.forgotPassword(value), []),
    {
      error: "Could not send the reset link",
      onSuccess: (data, value) => setSent({ email: value, devToken: data?.dev_token }),
    },
  );

  const submit = async (event) => {
    event.preventDefault();
    const value = email.trim().toLowerCase();
    if (!EMAIL_PATTERN.test(value)) {
      setError("Enter a valid email address");
      return;
    }
    await request.run(value);
  };

  if (sent) {
    return (
      <AuthCard
        icon={MailCheck}
        iconTone="emerald"
        title="Check your email"
        subtitle={`If an account exists for ${sent.email}, we've sent a link to reset your password.`}
      >
        <StatusMessage tone="info" className="text-xs">
          The link expires in 30 minutes. Check your spam folder if you don&apos;t see it.
        </StatusMessage>

        {sent.devToken && (
          <div className="mt-4 rounded-lg border border-dashed border-brand-300 bg-brand-50/70 p-4 text-xs text-brand-900">
            <p className="font-semibold">Development mode: no mail server is configured.</p>
            <Link
              to={`/reset-password?token=${sent.devToken}`}
              className="mt-1.5 inline-block font-semibold text-brand-700 underline hover:text-brand-800"
            >
              Continue to reset password →
            </Link>
          </div>
        )}

        <div className="mt-6 flex flex-col gap-3 text-center text-xs">
          <Link
            to="/reset-password"
            className="font-semibold text-brand-600 hover:text-brand-700 hover:underline"
          >
            I already have a reset code
          </Link>
          <button
            type="button"
            onClick={() => setSent(null)}
            className="font-medium text-slate-500 transition hover:text-slate-800"
          >
            Use a different email
          </button>
        </div>
      </AuthCard>
    );
  }

  return (
    <AuthCard
      icon={KeyRound}
      iconTone="blue"
      title="Forgot your password?"
      subtitle="Enter your account email and we'll send you a password reset link."
    >
      <form onSubmit={submit} noValidate className="space-y-4">
        <TextInput
          label="Email address"
          type="email"
          required
          autoFocus
          autoComplete="email"
          placeholder="you@example.com"
          value={email}
          onChange={(e) => {
            setEmail(e.target.value);
            setError("");
          }}
          error={error}
        />

        <Button
          type="submit"
          size="lg"
          className="w-full"
          disabled={request.pending}
        >
          {request.pending ? "Sending..." : "Send reset link"}
        </Button>
      </form>

      <Link
        to="/login"
        className="mt-6 inline-flex w-full items-center justify-center gap-1.5 text-xs font-semibold text-slate-600 transition hover:text-slate-900"
      >
        <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
        Back to sign in
      </Link>
    </AuthCard>
  );
};

export default ForgotPasswordPage;
