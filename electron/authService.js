
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const asTrimmed = (value) => (typeof value === "string" ? value.trim() : "");

const requireEmail = (email) => {
  const normalized = asTrimmed(email).toLowerCase();
  if (!EMAIL_PATTERN.test(normalized)) {
    throw new Error("Valid email is required");
  }
  return normalized;
};

const requirePassword = (password) => {
  if (typeof password !== "string" || password.length === 0) {
    throw new Error("Password is required");
  }
  if (password.length > 200) {
    throw new Error("Password is too long");
  }
  return password;
};

export const validateLoginPayload = (payload) => {
  if (!payload || typeof payload !== "object") {
    throw new Error("Login details are required");
  }
  return {
    email: requireEmail(payload.email),
    password: requirePassword(payload.password),
  };
};

export const validateRegisterPayload = (payload) => {
  if (!payload || typeof payload !== "object") {
    throw new Error("Registration details are required");
  }
  const name = asTrimmed(payload.name);
  if (!name) {
    throw new Error("Name is required");
  }
  if (name.length > 100) {
    throw new Error("Name is too long");
  }
  const password = requirePassword(payload.password);
  if (password.length < 6) {
    throw new Error("Password must be at least 6 characters long");
  }
  return { name, email: requireEmail(payload.email), password };
};

export const createAuthService = ({ apiOrigin, requestJson, store }) => {
  const postJson = (path, body) =>
    requestJson(`${apiOrigin}${path}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });

  const persistSession = async (data, fallbackMessage) => {
    if (!data?.token) {
      throw new Error("The server did not return a session token");
    }
    const { persisted } = await store.save(data.token);
    return {
      user: data.user ?? null,
      message: data.message ?? fallbackMessage,
      persisted,
    };
  };

  return {
    async login(payload) {
      const { email, password } = validateLoginPayload(payload);
      const data = await postJson("/api/auth/login", { email, password });
      return persistSession(data, "Logged in");
    },

    async register(payload) {
      const details = validateRegisterPayload(payload);
      const data = await postJson("/api/auth/register", details);
      return persistSession(data, "Registered");
    },

    async getSession() {
      const token = await store.load();
      if (!token) return { user: null };

      try {
        const data = await requestJson(`${apiOrigin}/api/auth/me`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        return { user: data?.user ?? null };
      } catch (error) {
        if (error?.status === 401) {
          await store.clear();
          return { user: null };
        }
        throw error;
      }
    },

    async logout() {
      await store.clear();
      return { success: true, message: "Logged out" };
    },
  };
};
