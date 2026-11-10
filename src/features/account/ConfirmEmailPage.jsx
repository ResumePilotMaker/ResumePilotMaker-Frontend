import { useCallback, useEffect, useRef, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { FaCheckCircle, FaEnvelope, FaTimesCircle } from "react-icons/fa";
import { useResume } from "../../contex/resumeContext";
import { accountApi } from "../../services/platform";
import { getErrorMessage } from "../../utils/apiError";
import { Button } from "../../components/common/ui";
import { Spinner } from "../../components/common/feedback";
import { TextInput } from "../../components/common/form";
import AuthCard from "./AuthCard";

const TOKEN_PATTERN = /^[a-f0-9]{32,128}$/i;

/**
 * Landing page of the confirmation link (/confirm-email?token=…). With a token
 * in the URL it confirms immediately (once, even under StrictMode); without one
 * it lets the user paste the code.
 */
const ConfirmEmailPage = () => {
  const [params] = useSearchParams();
  const { isAuthenticated, getCurrentUser } = useResume();
  const linkToken = params.get("token") || "";
  const [state, setState] = useState(linkToken ? { status: "working" } : { status: "idle" });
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
        setState({ status: "error", message: getErrorMessage(error, "Could not confirm your email") });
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
      <AuthCard icon={FaCheckCircle} title="Email confirmed" subtitle={`Your account email is now ${state.email}.`}>
        <Link
          to={isAuthenticated ? "/profile?tab=email" : "/login"}
          className="block rounded-xl bg-blue-600 px-4 py-3 text-center font-semibold text-white hover:bg-blue-700"
        >
          {isAuthenticated ? "Back to your profile" : "Sign in with your new email"}
        </Link>
      </AuthCard>
    );
  }

  return (
    <AuthCard icon={state.status === "error" ? FaTimesCircle : FaEnvelope} title="Confirm your new email">
      {state.status === "working" && (
        <div className="flex justify-center py-6">
          <Spinner label="Confirming your email…" />
        </div>
      )}
      {state.status === "error" && (
        <p role="alert" className="mb-5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {state.message}. The link may have expired or already been used. Start the change again from your profile.
        </p>
      )}
      {state.status !== "working" && (
        <form
          noValidate
          className="space-y-5"
          onSubmit={(event) => {
            event.preventDefault();
            if (TOKEN_PATTERN.test(code.trim())) confirm(code.trim());
            else setState({ status: "error", message: "That code doesn't look right" });
          }}
        >
          <TextInput
            label="Confirmation code"
            value={code}
            onChange={(e) => setCode(e.target.value)}
            placeholder="Paste the code from the email"
            spellCheck={false}
          />
          <Button type="submit" className="w-full py-3">
            Confirm email
          </Button>
        </form>
      )}
    </AuthCard>
  );
};

export default ConfirmEmailPage;
