/**
 * One place that turns any failed call (axios on the web, IPC on desktop) into
 * text a person can act on, plus per-field messages for forms.
 */

/** Human readable message for a failed request. */
export const getErrorMessage = (error, fallback = "Something went wrong") => {
  if (error?.response) {
    const data = error.response.data;
    return (typeof data?.message === "string" && data.message) || fallback;
  }
  if (error?.request) {
    return "Cannot reach the server. Make sure the backend is running.";
  }
  return error?.message || fallback;
};

/** HTTP status of a failed request, when known (web: axios, desktop: IPC). */
export const getErrorStatus = (error) =>
  error?.response?.status ?? error?.status ?? null;

/**
 * express-validator details -> { fieldPath: message }. Only the first message
 * per field is kept, which is what an inline form error shows.
 */
export const getFieldErrors = (error) => {
  const list = error?.response?.data?.errors;
  if (!Array.isArray(list)) return {};
  const fields = {};
  for (const item of list) {
    const path = item?.path;
    if (path && !fields[path]) fields[path] = item.msg;
  }
  return fields;
};
