import { useEffect, useState } from "react";
import { Key, Mail } from "lucide-react";
import useToast from "../../../shared/hooks/useToast";
import AuthInlineAlert from "./AuthInlineAlert";
import FormSubmitButton from "./FormSubmitButton";
import { authApi } from "../services/authApi";

const RESEND_WAIT_SECONDS = 60;

export default function VerifyEmail({
  userEmail,
  onVerificationComplete,
  onResendEmail,
}) {
  const [otp, setOtp] = useState("");
  const [loading, setLoading] = useState(false);
  const [countdown, setCountdown] = useState(0);
  const toast = useToast(4_000);

  useEffect(() => {
    if (countdown <= 0) return undefined;

    const timer = window.setInterval(() => {
      setCountdown((seconds) => Math.max(seconds - 1, 0));
    }, 1_000);

    return () => window.clearInterval(timer);
  }, [countdown]);

  function updateOtp(event) {
    setOtp(event.target.value.replace(/\D/g, "").slice(0, 6));
  }

  async function verifyEmail(event) {
    event.preventDefault();

    if (!userEmail) {
      toast.showToast(
        "Start registration or login again to verify your email.",
        "error",
      );
      return;
    }

    if (otp.length !== 6) {
      toast.showToast("Please enter a valid 6-digit OTP", "error");
      return;
    }

    setLoading(true);
    try {
      const data = await authApi.verifyEmail(userEmail, otp);
      onVerificationComplete(data);
    } catch (error) {
      toast.showToast(error.message, "error");
    } finally {
      setLoading(false);
    }
  }

  async function resendVerification() {
    if (countdown > 0) return;

    setLoading(true);
    try {
      await onResendEmail();
      setCountdown(RESEND_WAIT_SECONDS);
      setOtp("");
      toast.showToast("New OTP sent to your email!");
    } catch (error) {
      toast.showToast(error.message, "error");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="space-y-6">
      <AuthInlineAlert notification={toast.notification} />

      <div>
        <h1 className="text-3xl font-black tracking-[-0.035em] text-[#17211b]">
          Verify your email
        </h1>
        <p className="mt-1.5 text-surface-500">
          We sent a code to{" "}
          <span className="font-semibold text-surface-900">
            {userEmail || "your email"}
          </span>
        </p>
      </div>

      <div className="flex gap-3 rounded-xl border border-brand-100 bg-brand-50/50 p-4">
        <Mail className="mt-0.5 h-5 w-5 shrink-0 text-brand-500" />
        <div className="text-sm text-brand-900">
          <p className="mb-1 font-semibold">Check your inbox</p>
          <p className="text-brand-700">
            Enter the six-digit code below. It expires in 10 minutes.
          </p>
        </div>
      </div>

      <form onSubmit={verifyEmail} className="space-y-5">
        <label className="block">
          <span className="mb-2 block text-sm font-semibold text-surface-700">
            Verification code
          </span>
          <span className="relative block">
            <Key className="absolute left-3.5 top-1/2 h-4.5 w-4.5 -translate-y-1/2 text-surface-400" />
            <input
              type="text"
              inputMode="numeric"
              autoComplete="one-time-code"
              placeholder="000000"
              maxLength="6"
              value={otp}
              onChange={updateOtp}
              disabled={loading}
              className="w-full rounded-2xl border border-[#ddd7cd] bg-[#fcfbf8] py-3 pl-10 pr-4 text-center text-2xl font-bold tracking-[0.3em] focus:border-brand-500 focus:ring-4 focus:ring-brand-100"
              required
            />
          </span>
        </label>

        <div className="space-y-3">
          <FormSubmitButton
            loading={loading}
            disabled={otp.length !== 6}
            loadingLabel="Verifying..."
          >
            Verify email
          </FormSubmitButton>

          <button
            type="button"
            onClick={resendVerification}
            disabled={loading || countdown > 0}
            className="w-full py-2.5 text-sm font-medium text-surface-500 hover:text-surface-700 disabled:opacity-50"
          >
            {countdown > 0
              ? `Resend code in ${countdown}s`
              : "Didn't receive a code? Resend"}
          </button>
        </div>
      </form>
    </div>
  );
}
