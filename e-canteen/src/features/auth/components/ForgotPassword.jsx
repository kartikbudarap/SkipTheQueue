import AuthInlineAlert from "./AuthInlineAlert";
import AuthStepProgress from "./AuthStepProgress";
import NewPasswordForm from "./password-reset/NewPasswordForm";
import RequestResetForm from "./password-reset/RequestResetForm";
import VerifyResetCodeForm from "./password-reset/VerifyResetCodeForm";
import usePasswordReset from "../hooks/usePasswordReset";

const copy = {
  1: [
    "Reset your password",
    "Enter your email to receive a verification code.",
  ],
  2: ["Verify your identity", "Enter the 6-digit code sent to your email."],
  3: ["Create new password", "Choose a strong, secure password."],
};

export default function ForgotPassword() {
  const reset = usePasswordReset();
  const [title, description] = copy[reset.step];

  return (
    <div className="space-y-6">
      <AuthInlineAlert notification={reset.notification} />
      <div>
        <h1 className="text-3xl font-black text-[#17211b] tracking-[-0.035em]">
          {title}
        </h1>
        <p className="text-surface-500 mt-1.5">
          {reset.step === 2
            ? `Enter the 6-digit code sent to ${reset.form.email}`
            : description}
        </p>
      </div>
      <AuthStepProgress
        steps={["Email", "Verify", "Reset"]}
        currentStep={reset.step}
      />
      {reset.step === 1 && (
        <RequestResetForm
          email={reset.form.email}
          onChange={reset.handleChange}
          onSubmit={reset.sendOtp}
          loading={reset.loading}
        />
      )}
      {reset.step === 2 && (
        <VerifyResetCodeForm
          otp={reset.form.otp}
          onChange={reset.handleChange}
          onSubmit={reset.verifyOtp}
          onResend={reset.resendOtp}
          onBack={() => reset.setStep(1)}
          loading={reset.loading}
        />
      )}
      {reset.step === 3 && (
        <NewPasswordForm
          form={reset.form}
          onChange={reset.handleChange}
          onSubmit={reset.resetPassword}
          loading={reset.loading}
        />
      )}
    </div>
  );
}
