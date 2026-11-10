import { useCallback, useState } from "react";
import { Link } from "react-router-dom";
import { FaArrowLeft, FaEnvelopeOpenText, FaUnlockAlt } from "react-icons/fa";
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

  const request = useApiAction(useCallback((value) => accountApi.forgotPassword(value), []), {
    error: "Could not send the reset link",
    onSuccess: (data, value) => setSent({ email: value, devToken: data?.dev_token }),
  });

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
      <AuthCard icon={FaEnvelopeOpenText} title="Check your email" subtitle={`If an account exists for ${sent.email}, we've sent a link to reset your password.`}>
        <StatusMessage tone="info">The link expires in 30 minutes. Check your spam folder if you don't see it.</StatusMessage>
        {sent.devToken && (
          <div className="mt-4 rounded-xl border border-dashed border-blue-300 bg-blue-50/60 p-4 text-sm text-blue-800">
            Development mode: no mail server is configured.
            <Link
              to={`/reset-password?token=${sent.devToken}`}
              className="mt-2 block font-semibold text-blue-700 underline"
            >
              Continue to reset password
            </Link>
          </div>
        )}
        <div className="mt-6 flex flex-col gap-3 text-center text-sm">
          <Link to="/reset-password" className="font-semibold text-blue-600 hover:underline">
            I have a reset code
          </Link>
          <button type="button" onClick={() => setSent(null)} className="text-slate-500 hover:text-slate-700">
            Use a different email
          </button>
        </div>
      </AuthCard>
    );
  }

  return (
    <AuthCard icon={FaUnlockAlt} title="Forgot your password?" subtitle="Enter your account email and we'll send you a reset link.">
      <form onSubmit={submit} noValidate className="space-y-5">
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
        <Button type="submit" className="w-full py-3" disabled={request.pending}>
          {request.pending ? "Sending…" : "Send reset link"}
        </Button>
      </form>
      <Link to="/login" className="mt-6 flex items-center justify-center gap-2 text-sm font-medium text-slate-600 hover:text-slate-900">
        <FaArrowLeft className="text-xs" /> Back to sign in
      </Link>
    </AuthCard>
  );
};

export default ForgotPasswordPage;
