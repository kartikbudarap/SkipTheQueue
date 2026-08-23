import { apiClient } from "../../../shared/lib/apiClient";

export const authApi = {
  register: (form) => apiClient.post("/auth/register", form),
  login: (credentials) => apiClient.post("/auth/login", credentials),
  resendVerification: (email) =>
    apiClient.post("/auth/resend-verification", { email }),
  verifyEmail: (email, otp) =>
    apiClient.post("/auth/verify-email", { email, otp }),
  forgotPassword: (email) => apiClient.post("/auth/forgot-password", { email }),
  verifyResetOtp: (email, otp) =>
    apiClient.post("/auth/verify-otp", { email, otp }),
  resetPassword: (form) => apiClient.post("/auth/reset-password", form),
  resendResetOtp: (email) => apiClient.post("/auth/resend-otp", { email }),
};
