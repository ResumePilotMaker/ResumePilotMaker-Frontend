import { useCallback, useState } from "react";
import { Link } from "react-router-dom";
import { KeyRound, Loader2 } from "lucide-react";
import { accountApi, applyReissuedToken } from "../../services/platform";
import { useApiAction } from "../../hooks/useApiAction";
import { Button, StatusMessage } from "../../components/common/ui";
import { PasswordInput } from "../../components/common/form";
import SectionTitle from "./SectionTitle";

export const PASSWORD_MIN = 6;
const EMPTY = { current: "", next: "", confirm: "" };

const validate = ({ current, next, confirm }) => {
  const errors = {};
  if (!current) errors.current = "Enter your current password";
  if (next.length < PASSWORD_MIN)
    errors.next = `Use at least ${PASSWORD_MIN} characters`;
  else if (next.length > 128) errors.next = "Use 128 characters or fewer";
  else if (next === current)
    errors.next = "New password must be different from the current one";
  if (confirm !== next) errors.confirm = "Passwords do not match";
  return errors;
};

const SecurityForm = ({ autoFocus }) => {
  const [form, setForm] = useState(EMPTY);
  const [errors, setErrors] = useState({});
  const [changedAt, setChangedAt] = useState(null);

  const change = useApiAction(
    useCallback((body) => accountApi.changePassword(body), []),
    {
      success: "Password changed",
      error: "Could not change your password",
      onSuccess: (data) => {
        // The API revoked every older token and issued this one.
        applyReissuedToken(data?.token);
        setForm(EMPTY);
        setChangedAt(new Date());
      },
    },
  );

  const set = (key) => (event) => {
    const nextValue = event.target.value;
    setForm((prev) => ({ ...prev, [key]: nextValue }));
    setErrors((prev) => ({
      ...prev,
      [key]: undefined,
      ...(key === "next" ? { confirm: undefined } : {}),
    }));
  };

  const submit = async (event) => {
    event.preventDefault();
    const found = validate(form);
    setErrors(found);
    if (Object.keys(found).length) return;
    const result = await change.run({
      current_password: form.current,
      new_password: form.next,
    });
    if (!result.ok && /current password/i.test(result.message || "")) {
      setErrors({ current: result.message });
    }
  };

  return (
    <form onSubmit={submit} noValidate>
      <SectionTitle
        title="Password & Security"
        description="Changing your password signs you out on other devices while keeping this session active."
      />

      {changedAt && (
        <StatusMessage tone="success" className="mb-6">
          Password updated at {changedAt.toLocaleTimeString()}. Other sessions
          have been signed out.
        </StatusMessage>
      )}

      <div className="grid max-w-lg gap-5">
        <PasswordInput
          label="Current password"
          required
          value={form.current}
          onChange={set("current")}
          error={errors.current}
          autoComplete="current-password"
          autoFocus={autoFocus}
        />
        <PasswordInput
          label="New password"
          required
          showStrength
          value={form.next}
          onChange={set("next")}
          error={errors.next || change.fieldErrors.new_password}
          autoComplete="new-password"
          hint={`At least ${PASSWORD_MIN} characters. Longer with mixed characters is stronger.`}
        />
        <PasswordInput
          label="Confirm new password"
          required
          value={form.confirm}
          onChange={set("confirm")}
          error={errors.confirm}
          autoComplete="new-password"
        />
      </div>

      <div className="mt-8 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-5">
        <Link
          to="/forgot-password"
          className="text-xs font-semibold text-brand-600 transition hover:text-brand-700 hover:underline sm:text-sm"
        >
          Forgot your current password?
        </Link>
        <Button type="submit" disabled={change.pending}>
          {change.pending ? (
            <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
          ) : (
            <KeyRound className="h-4 w-4" aria-hidden="true" />
          )}
          {change.pending ? "Updating..." : "Update password"}
        </Button>
      </div>
    </form>
  );
};

export default SecurityForm;
