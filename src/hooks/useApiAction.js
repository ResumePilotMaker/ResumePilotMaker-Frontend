import { useCallback, useRef, useState } from "react";
import { toast } from "react-hot-toast";
import { getErrorMessage, getFieldErrors } from "../utils/apiError";

/**
 * Runs a mutating API call with a pending flag, toasts and field errors.
 *
 *   const save = useApiAction((body) => adminApi.createJob(body), {
 *     success: "Job created", onSuccess: () => reload(),
 *   });
 *   const { ok } = await save.run(body);
 *
 * Never throws: callers branch on `ok`. Double submits are ignored while a
 * call is in flight.
 */
export const useApiAction = (action, { success, error: errorFallback, onSuccess, silentError } = {}) => {
  const [pending, setPending] = useState(false);
  const [fieldErrors, setFieldErrors] = useState({});
  const inFlight = useRef(false);

  const run = useCallback(
    async (...args) => {
      if (inFlight.current) return { ok: false, skipped: true };
      inFlight.current = true;
      setPending(true);
      setFieldErrors({});
      try {
        const response = await action(...args);
        const data = response?.data;
        const message = typeof success === "function" ? success(data) : success;
        if (message) toast.success(message);
        await onSuccess?.(data, ...args);
        return { ok: true, data };
      } catch (error) {
        const message = getErrorMessage(error, errorFallback || "Request failed");
        setFieldErrors(getFieldErrors(error));
        if (!silentError) toast.error(message);
        return { ok: false, error, message };
      } finally {
        inFlight.current = false;
        setPending(false);
      }
    },
    [action, success, errorFallback, onSuccess, silentError],
  );

  return { run, pending, fieldErrors, setFieldErrors };
};
