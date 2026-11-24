import { useCallback, useEffect, useRef, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { AlertCircle, ArrowLeft, CheckCircle2, Mail } from "lucide-react";
import { useResume } from "../../contex/resumeContext";
import { accountApi } from "../../services/platform";
import { getErrorMessage } from "../../utils/apiError";
import { Button, StatusMessage } from "../../components/common/ui";
import { Spinner } from "../../components/common/feedback";
import { TextInput } from "../../components/common/form";
import AuthCard from "./AuthCard";

const TOKEN_PATTERN = /^[a-f0-9]{32,128}$/i;

/**
 * Landing page of the confirmation link (/confirm-email?token=...). With a token
 * in the URL it confirms immediately (once, even under StrictMode); without one
 * it lets the user paste the confirmation code.
 */
const ConfirmEmailPage = () => {
  const [params] = useSearchParams();
  const { isAuthenticated, getCurrentUser } = useResume();
  const linkToken = params.get("token") || "";
  const [state, setState] = useState(
    linkToken ? { status: "working" } : { status: "idle" },
  );
  const [code, setCode] = useState("");
  const started = useRef(false);

  const confirm = useCallback(
    async (token) => {
      setState({ status: "working" });
      try {
        const { data } = await accountApi.confirmEmailChange(token);
        setState({ status: "done", email: data.user.email });
        if (isAuthenticated) await getCurrentUser();
      } catch (error) {
        setState({
          status: "error",
          message: getErrorMessage(error, "Could not confirm your email"),
        });
      }
    },
    [isAuthenticated, getCurrentUser],
  );

  useEffect(() => {
    if (!linkToken || started.current) return;
    started.current = true;
    Promise.resolve().then(() => confirm(linkToken));
  }, [linkToken, confirm]);

  if (state.status === "done") {
    return (
      <AuthCard
        icon={CheckCircle2}
        iconTone="emerald"
        title="Email confirmed"
        subtitle={`Your account email is now ${state.email}.`}
      >
        <Link
          to={isAuthenticated ? "/profile?tab=email" : "/login"}
          className="inline-flex w-full items-center justify-center rounded-lg bg-brand-600 px-5 py-2.5 text-sm font-semibold text-white shadow-2xs transition hover:bg-brand-700"
        >
          {isAuthenticated ? "Back to your profile" : "Sign in with your new email"}
        </Link>
      </AuthCard>
    );
  }

  return (
    <AuthCard
      icon={state.status === "error" ? AlertCircle : Mail}
      iconTone={state.status === "error" ? "red" : "blue"}
      title="Confirm your new email"
      subtitle="Paste the confirmation code from your inbox to finish updating your email."
    >
      {state.status === "working" && (
        <div className="flex justify-center py-6">
          <Spinner label="Confirming your email..." />
        </div>
      )}

      {state.status === "error" && (
        <StatusMessage tone="error" className="mb-5 text-xs">
          {state.message}. The link may have expired or already been used. Start the
          change again from your profile.
        </StatusMessage>
      )}

      {state.status !== "working" && (
        <form
          noValidate
          className="space-y-4"
          onSubmit={(event) => {
            event.preventDefault();
            if (TOKEN_PATTERN.test(code.trim())) {
              confirm(code.trim());
            } else {
              setState({
                status: "error",
                message: "That confirmation code doesn't look right",
              });
            }
          }}
        >
          <TextInput
            label="Confirmation code"
            value={code}
            onChange={(e) => setCode(e.target.value)}
            placeholder="Paste the code from your email"
            spellCheck={false}
          />
          <Button type="submit" size="lg" className="w-full">
            Confirm email
          </Button>
        </form>
      )}

      <Link
        to={isAuthenticated ? "/profile" : "/login"}
        className="mt-6 inline-flex w-full items-center justify-center gap-1.5 text-xs font-semibold text-slate-600 transition hover:text-slate-900"
      >
        <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
        {isAuthenticated ? "Back to profile" : "Back to sign in"}
      </Link>
    </AuthCard>
  );
};

export default ConfirmEmailPage;
