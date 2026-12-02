
const withoutFragment = (raw) => {
  const parsed = new URL(raw);
  parsed.hash = "";
  parsed.search = "";
  return parsed.href;
};

export const createUrlPolicy = ({ appFileUrls = [], devOrigin = null } = {}) => {
  const trustedFiles = new Set(appFileUrls);

  return (rawUrl) => {
    if (!rawUrl) return false;

    let parsed;
    try {
      parsed = new URL(rawUrl);
    } catch {
      return false;
    }

    if (parsed.protocol === "file:") {
      return trustedFiles.has(withoutFragment(rawUrl));
    }

    if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
      return false;
    }

    return Boolean(devOrigin) && parsed.origin === devOrigin;
  };
};
