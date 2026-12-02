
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

export const getErrorStatus = (error) =>
  error?.response?.status ?? error?.status ?? null;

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
