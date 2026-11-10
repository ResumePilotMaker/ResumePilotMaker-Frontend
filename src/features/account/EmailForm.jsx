import { useCallback, useState } from "react";
import { FaCheckCircle, FaEnvelopeOpenText, FaPaperPlane } from "react-icons/fa";
import { useResume } from "../../contex/resumeContext";
import { accountApi } from "../../services/platform";
import { useApiAction } from "../../hooks/useApiAction";
import { Button, StatusMessage } from "../../components/common/ui";
import { PasswordInput, TextInput } from "../../components/common/form";
import SectionTitle from "./SectionTitle";

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/**
 * Two-step email change: request (password + new address) -> the API mails a
 * confirmation link to the new address -> /confirm-email finishes it.
 */
const EmailForm = ({ autoFocus }) => {
  const { user, getCurrentUser } = useResume();
  const [form, setForm] = useState({ email: "", password: "" });
  const [errors, setErrors] = useState({});
  const [pending, setPending] = useState(null);

  const request = useApiAction(useCallback((body) => accountApi.requestEmailChange(body), []), {
    success: "Confirmation email sent",
    error: "Could not start the email change",
    onSuccess: (data) => {
      setPending({ email: data.pending_email, expiresAt: data.expires_at, devToken: data.dev_token });
      setForm({ email: "", password: "" });
    },
  });

  const confirmNow = useApiAction(useCallback((token) => accountApi.confirmEmailChange(token), []), {
    success: (data) => `Email changed to ${data.user.email}`,
    error: "Could not confirm the email change",
    onSuccess: async () => {
      setPending(null);
      await getCurrentUser();
    },
  });

  const set = (key) => (event) => {
    setForm((prev) => ({ ...prev, [key]: event.target.value }));
    setErrors((prev) => ({ ...prev, [key]: undefined }));
  };

  const submit = async (event) => {
    event.preventDefault();
    const email = form.email.trim().toLowerCase();
    const found = {};
    if (!EMAIL_PATTERN.test(email)) found.email = "Enter a valid email address";
    else if (email === user?.email) found.email = "This is already your email";
    if (!form.password) found.password = "Enter your password to confirm it's you";
    setErrors(found);
    if (Object.keys(found).length) return;
    const result = await request.run({ new_email: email, password: form.password });
    if (!result.ok) {
      if (/password/i.test(result.message || "")) setErrors({ password: result.message });
      else if (/email/i.test(result.message || "")) setErrors({ email: result.message });
    }
  };

  return (
    <div>
      <SectionTitle
        title="Email address"
        description="We'll send a confirmation link to the new address. Your email only changes after you click it."
      />

      <div className="mb-6 flex items-center gap-3 rounded-xl border border-slate-200 bg-slate-50 px-4 py-3">
        <FaCheckCircle className="text-emerald-500" />
        <div className="text-sm">
          <p className="text-slate-500">Current email</p>
          <p className="font-semibold text-slate-800">{user?.email}</p>
        </div>
      </div>

      {pending && (
        <div className="mb-6 rounded-2xl border border-blue-200 bg-blue-50 p-5">
          <div className="flex gap-3">
            <FaEnvelopeOpenText className="mt-0.5 text-xl text-blue-600" />
            <div className="text-sm text-blue-900">
              <p className="font-semibold">Check {pending.email}</p>
              <p className="mt-1 text-blue-800">
                Open the link we sent to confirm the change. It expires{" "}
                {pending.expiresAt ? new Date(pending.expiresAt).toLocaleString() : "soon"}.
              </p>
              {pending.devToken && (
                <div className="mt-4 rounded-xl border border-dashed border-blue-300 bg-white/70 p-3">
                  <p className="text-xs text-blue-700">
                    Development mode: no mail server is configured, so the confirmation link is available here.
                  </p>
                  <Button className="mt-2" onClick={() => confirmNow.run(pending.devToken)} disabled={confirmNow.pending}>
                    {confirmNow.pending ? "Confirming…" : "Confirm email now"}
                  </Button>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      <form onSubmit={submit} noValidate className="grid max-w-lg gap-5">
        <TextInput
          label="New email"
          type="email"
          required
          value={form.email}
          onChange={set("email")}
          error={errors.email || request.fieldErrors.new_email}
          autoComplete="email"
          autoFocus={autoFocus}
          placeholder="you@newdomain.com"
        />
        <PasswordInput
          label="Current password"
          required
          value={form.password}
          onChange={set("password")}
          error={errors.password}
          autoComplete="current-password"
        />
        {request.pending && <StatusMessage tone="info">Sending confirmation…</StatusMessage>}
        <div className="flex justify-end border-t border-slate-100 pt-5">
          <Button type="submit" disabled={request.pending}>
            <FaPaperPlane /> {request.pending ? "Sending…" : "Send confirmation link"}
          </Button>
        </div>
      </form>
    </div>
  );
};

export default EmailForm;
