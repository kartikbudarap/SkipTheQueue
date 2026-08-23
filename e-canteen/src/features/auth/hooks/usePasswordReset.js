import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import useToast from "../../../shared/hooks/useToast";
import { authApi } from "../services/authApi";

const initialForm = {
  email: "",
  otp: "",
  newPassword: "",
  confirmPassword: "",
};

export default function usePasswordReset() {
  const navigate = useNavigate();
  const redirectTimer = useRef(null);
  const [step, setStep] = useState(1);
  const [form, setForm] = useState(initialForm);
  const [resetToken, setResetToken] = useState("");
  const [loading, setLoading] = useState(false);
  const toast = useToast(4000);

  useEffect(
    () => () => {
      if (redirectTimer.current) window.clearTimeout(redirectTimer.current);
    },
    [],
  );

  const handleChange = (event) => {
    const value =
      event.target.name === "otp"
        ? event.target.value.replace(/\D/g, "").slice(0, 6)
        : event.target.value;
    setForm((current) => ({ ...current, [event.target.name]: value }));
  };

  const runRequest = async (request, onSuccess) => {
    setLoading(true);
    try {
      const data = await request();
      onSuccess(data);
    } catch (error) {
      toast.showToast(error.message, "error");
    } finally {
      setLoading(false);
    }
  };

  const sendOtp = (event) => {
    event.preventDefault();
    if (!form.email) return toast.showToast("Email is required", "error");
    return runRequest(
      () => authApi.forgotPassword(form.email),
      (data) => {
        if (data.devOtp)
          setForm((current) => ({ ...current, otp: data.devOtp }));
        setStep(2);
        toast.showToast(
          data.devOtp
            ? `Development OTP: ${data.devOtp}`
            : "OTP sent to your email",
          "success",
        );
      },
    );
  };

  const verifyOtp = (event) => {
    event.preventDefault();
    if (form.otp.length !== 6)
      return toast.showToast("Please enter a valid 6-digit OTP", "error");
    return runRequest(
      () => authApi.verifyResetOtp(form.email, form.otp),
      (data) => {
        setResetToken(data.resetToken);
        setStep(3);
        toast.showToast("OTP verified successfully", "success");
      },
    );
  };

  const resetPassword = (event) => {
    event.preventDefault();
    if (!form.newPassword || !form.confirmPassword)
      return toast.showToast("All fields are required", "error");
    if (form.newPassword.length < 6)
      return toast.showToast(
        "Password must be at least 6 characters long",
        "error",
      );
    if (form.newPassword !== form.confirmPassword)
      return toast.showToast("Passwords do not match", "error");
    return runRequest(
      () =>
        authApi.resetPassword({
          email: form.email,
          otp: form.otp,
          resetToken,
          newPassword: form.newPassword,
        }),
      () => {
        toast.showToast(
          "Password reset successfully! Please login with your new password",
          "success",
        );
        redirectTimer.current = window.setTimeout(
          () => navigate("/login"),
          2000,
        );
      },
    );
  };

  const resendOtp = () =>
    runRequest(
      () => authApi.resendResetOtp(form.email),
      (data) => {
        if (data.devOtp)
          setForm((current) => ({ ...current, otp: data.devOtp }));
        toast.showToast(
          data.devOtp
            ? `Development OTP: ${data.devOtp}`
            : "OTP resent to your email",
          "success",
        );
      },
    );

  return {
    step,
    setStep,
    form,
    loading,
    notification: toast.notification,
    handleChange,
    sendOtp,
    verifyOtp,
    resetPassword,
    resendOtp,
  };
}
