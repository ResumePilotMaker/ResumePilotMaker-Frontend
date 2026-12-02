import { useCallback, useEffect, useState } from "react";
import { getErrorMessage } from "../utils/apiError";

export const useApiQuery = (fetcher, select = (data) => data, { enabled = true } = {}) => {
  const [version, setVersion] = useState(0);
  const [result, setResult] = useState({ fetcher: null, version: -1, data: undefined, error: null });

  useEffect(() => {
    if (!enabled) return undefined;
    let active = true;
    Promise.resolve()
      .then(() => fetcher())
      .then(
        (response) => {
          if (active) setResult({ fetcher, version, data: response?.data, error: null });
        },
        (error) => {
          if (active) {
            setResult((previous) => ({ fetcher, version, data: previous.data, error }));
          }
        },
      );
    return () => {
      active = false;
    };
  }, [fetcher, version, enabled]);

  const reload = useCallback(() => setVersion((value) => value + 1), []);

  const settled = result.fetcher === fetcher && result.version === version;
  return {
    data: result.data === undefined ? undefined : select(result.data),
    raw: result.data,
    error: settled ? result.error : null,
    errorMessage: settled && result.error ? getErrorMessage(result.error, "Failed to load data") : "",
    loading: enabled && !settled,
    reload,
  };
};
