import api from "./client";

export const authAPI = {
  signIn: (email, password) => api.post("/auth/signin", { email, password }).then((r) => r.data),
  signUp: (full_name, email, password) =>
    api.post("/auth/signup", { full_name, email, password }).then((r) => r.data),
  verifyOtp: (email, code) => api.post("/auth/verify-otp", { email, code }).then((r) => r.data),
  resetPassword: (email) => api.post("/auth/reset-password", { email }).then((r) => r.data),
  setNewPassword: (email, code, new_password) =>
    api.post("/auth/set-new-password", { email, code, new_password }).then((r) => r.data),
  changePassword: (current_password, new_password) =>
    api.put("/auth/change-password", { current_password, new_password }).then((r) => r.data),
};
