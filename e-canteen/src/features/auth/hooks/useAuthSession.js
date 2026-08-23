import { useCallback, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  clearSession,
  readSession,
  saveSession,
} from "../../../shared/lib/authStorage";
import { authApi } from "../services/authApi";

export function getDashboardPath(role) {
  return { admin: "/admin", seller: "/seller", user: "/user" }[role] || "/";
}

export default function useAuthSession(showToast) {
  const navigate = useNavigate();
  const [currentUser, setCurrentUser] = useState(null);
  const [authToken, setAuthToken] = useState(null);
  const [pendingVerification, setPendingVerification] = useState(null);
  const [loading, setLoading] = useState(false);
  const [authChecked, setAuthChecked] = useState(false);

  useEffect(() => {
    const { token, user } = readSession();
    setAuthToken(token);
    setCurrentUser(user);
    setAuthChecked(true);
  }, []);

  const completeSession = useCallback(
    (data, message) => {
      if (!data?.token || !data?.user)
        throw new Error("The server returned an invalid session");
      saveSession(data.token, data.user);
      setAuthToken(data.token);
      setCurrentUser(data.user);
      setPendingVerification(null);
      navigate(getDashboardPath(data.user.role));
      showToast(message, "success");
    },
    [navigate, showToast],
  );

  const handleRegister = useCallback(
    (data) => {
      try {
        completeSession(data, "Registration successful!");
      } catch (error) {
        showToast(error.message, "error");
      }
    },
    [completeSession, showToast],
  );

  const handleLogin = useCallback(
    async (credentials) => {
      setLoading(true);
      try {
        const data = await authApi.login(credentials);
        completeSession(data, "Login successful!");
      } catch (error) {
        if (error.details?.requiresVerification) {
          setPendingVerification({
            email: error.details.email || credentials.email,
          });
          navigate("/verify-email");
        } else {
          clearSession();
          setAuthToken(null);
          setCurrentUser(null);
        }
        showToast(error.message, "error");
      } finally {
        setLoading(false);
      }
    },
    [completeSession, navigate, showToast],
  );

  const handleResendVerification = useCallback(async () => {
    if (!pendingVerification?.email) {
      throw new Error("No email is waiting for verification");
    }

    setLoading(true);
    try {
      await authApi.resendVerification(pendingVerification.email);
    } finally {
      setLoading(false);
    }
  }, [pendingVerification]);

  const handleLogout = useCallback(() => {
    clearSession();
    setAuthToken(null);
    setCurrentUser(null);
    navigate("/");
  }, [navigate]);

  const handleVerificationComplete = useCallback(
    (data) => {
      try {
        completeSession(
          data,
          "Email verified successfully! Welcome to your dashboard.",
        );
      } catch (error) {
        showToast(error.message, "error");
      }
    },
    [completeSession, showToast],
  );

  return {
    currentUser,
    authToken,
    pendingVerification,
    loading,
    authChecked,
    handleRegister,
    handleLogin,
    handleResendVerification,
    handleLogout,
    handleVerificationComplete,
  };
}
