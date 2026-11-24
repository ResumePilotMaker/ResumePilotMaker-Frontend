import { useCallback, useState } from "react";
import { CheckCircle2, Loader2, MailCheck, Send } from "lucide-react";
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

  const request = useApiAction(
    useCallback((body) => accountApi.requestEmailChange(body), []),
    {
      success: "Confirmation email sent",
      error: "Could not start the email change",
      onSuccess: (data) => {
        setPending({
          email: data.pending_email,
          expiresAt: data.expires_at,
          devToken: data.dev_token,
        });
        setForm({ email: "", password: "" });
      },
    },
  );

  const confirmNow = useApiAction(
    useCallback((token) => accountApi.confirmEmailChange(token), []),
    {
      success: (data) => `Email changed to ${data.user.email}`,
      error: "Could not confirm the email change",
      onSuccess: async () => {
        setPending(null);
        await getCurrentUser();
      },
    },
  );

  const set = (key) => (event) => {
    setForm((prev) => ({ ...prev, [key]: event.target.value }));
    setErrors((prev) => ({ ...prev, [key]: undefined }));
  };

  const submit = async (event) => {
    event.preventDefault();
    const email = form.email.trim().toLowerCase();
    const found = {};
    if (!EMAIL_PATTERN.test(email)) found.email = "Enter a valid email address";
    else if (email === user?.email)
      found.email = "This is already your email address";
    if (!form.password)
      found.password = "Enter your password to confirm it's you";
    setErrors(found);
    if (Object.keys(found).length) return;

    const result = await request.run({
      new_email: email,
      password: form.password,
    });
    if (!result.ok) {
      if (/password/i.test(result.message || ""))
        setErrors({ password: result.message });
      else if (/email/i.test(result.message || ""))
        setErrors({ email: result.message });
    }
  };

  return (
    <div>
      <SectionTitle
        title="Email Address"
        description="We send a verification link to your new address. Your sign-in email updates only after you confirm it."
      />

      <div className="mb-6 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50/80 px-4 py-3.5">
        <div className="flex min-w-0 items-center gap-3">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-emerald-50 text-emerald-600">
            <CheckCircle2 className="h-4.5 w-4.5" aria-hidden="true" />
          </span>
          <div className="min-w-0">
            <p className="text-xs font-medium text-slate-500">
              Current sign-in email
            </p>
            <p className="truncate text-sm font-bold text-slate-900">
              {user?.email}
            </p>
          </div>
        </div>
        <span className="shrink-0 rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-700">
          Verified
        </span>
      </div>

      {pending && (
        <div className="mb-6 rounded-xl border border-brand-200 bg-brand-50/70 p-4 sm:p-5">
          <div className="flex items-start gap-3">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-brand-100 text-brand-700">
              <MailCheck className="h-4.5 w-4.5" aria-hidden="true" />
            </span>
            <div className="min-w-0 text-sm text-brand-950">
              <p className="font-bold">Check {pending.email}</p>
              <p className="mt-1 text-xs leading-relaxed text-brand-800 sm:text-sm">
                Open the verification link we sent to finish changing your email.
                It expires{" "}
                {pending.expiresAt
                  ? new Date(pending.expiresAt).toLocaleString()
                  : "soon"}
                .
              </p>
              {pending.devToken && (
                <div className="mt-3.5 rounded-xl border border-dashed border-brand-300 bg-white/80 p-3">
                  <p className="text-xs text-brand-700">
                    Development mode: no mail server configured, so you can
                    confirm directly below.
                  </p>
                  <Button
                    type="button"
                    size="sm"
                    className="mt-2.5"
                    onClick={() => confirmNow.run(pending.devToken)}
                    disabled={confirmNow.pending}
                  >
                    {confirmNow.pending ? "Confirming..." : "Confirm email now"}
                  </Button>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      <form onSubmit={submit} noValidate className="grid max-w-lg gap-5">
        <TextInput
          label="New email address"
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
        {request.pending && (
          <StatusMessage tone="info">Sending verification link...</StatusMessage>
        )}
        <div className="flex justify-end border-t border-slate-100 pt-5">
          <Button type="submit" disabled={request.pending}>
            {request.pending ? (
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
            ) : (
              <Send className="h-4 w-4" aria-hidden="true" />
            )}
            {request.pending ? "Sending..." : "Send confirmation link"}
          </Button>
        </div>
      </form>
    </div>
  );
};

export default EmailForm;
