import { useState } from "react";
import useToast from "../../../shared/hooks/useToast";
import { authApi } from "../services/authApi";

export default function useRegistration(onRegister) {
  const [step, setStep] = useState(1);
  const [form, setForm] = useState({
    fullname: "",
    email: "",
    password: "",
  });
  const [otp, setOtp] = useState("");
  const [loading, setLoading] = useState(false);
  const toast = useToast(4000);

  const handleChange = (event) =>
    setForm((current) => ({
      ...current,
      [event.target.name]: event.target.value,
    }));
  const handleOtpChange = (event) =>
    setOtp(event.target.value.replace(/\D/g, "").slice(0, 6));

  const sendOtp = async (event) => {
    event.preventDefault();
    if (!form.fullname || !form.email || !form.password)
      return toast.showToast("All fields are required", "error");
    if (form.password.length < 6)
      return toast.showToast(
        "Password must be at least 6 characters long",
        "error",
      );
    setLoading(true);
    try {
      const data = await authApi.register(form);
      if (data.requiresOtp) {
        setStep(2);
        if (data.devOtp) setOtp(data.devOtp);
        toast.showToast(
          data.devOtp
            ? `Development OTP: ${data.devOtp}`
            : "OTP sent to your email",
          "success",
        );
      }
    } catch (error) {
      toast.showToast(error.message, "error");
    } finally {
      setLoading(false);
    }
  };

  const verifyOtp = async (event) => {
    event.preventDefault();
    if (otp.length !== 6)
      return toast.showToast("Please enter a valid 6-digit OTP", "error");
    setLoading(true);
    try {
      const data = await authApi.register({ ...form, otp });
      onRegister(data);
    } catch (error) {
      toast.showToast(error.message, "error");
    } finally {
      setLoading(false);
    }
  };

  return {
    step,
    setStep,
    form,
    otp,
    loading,
    notification: toast.notification,
    showToast: toast.showToast,
    handleChange,
    handleOtpChange,
    sendOtp,
    verifyOtp,
  };
}
