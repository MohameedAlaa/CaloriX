import api from "./api";

const authService = {
  register: async (data) => (await api.post("/auth/register", data)).data,
  login: async (data) => (await api.post("/auth/login", data)).data,
  changePassword: async (data) => (await api.post("/auth/password", data)).data,
  deleteAccount: (data) => api.post("/auth/delete-account", data),
  // Which ways to sign in the server is set up for
  getConfig: async () => (await api.get("/auth/config")).data,
  google: async (credential) => (await api.post("/auth/google", { credential })).data,
  // purpose: "login" or "reset"
  requestCode: async (email, purpose) => (await api.post("/auth/code", { email, purpose })).data,
  resendCode: async (challenge_id) => (await api.post("/auth/code/resend", { challenge_id })).data,
  verifyCode: async (data) => (await api.post("/auth/code/verify", data)).data,
  getMe: async () => (await api.get("/auth/me")).data,
};

export default authService;
