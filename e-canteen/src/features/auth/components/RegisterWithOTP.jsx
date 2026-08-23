import AuthInlineAlert from "./AuthInlineAlert";
import AuthStepProgress from "./AuthStepProgress";
import RegistrationDetailsForm from "./registration/RegistrationDetailsForm";
import RegistrationOtpForm from "./registration/RegistrationOtpForm";
import useRegistration from "../hooks/useRegistration";

export default function RegisterWithOTP({ onRegister }) {
  const registration = useRegistration(onRegister);
  const isDetailsStep = registration.step === 1;

  return (
    <div className="space-y-6">
      <AuthInlineAlert notification={registration.notification} />
      <div>
        <h1 className="text-3xl font-black text-[#17211b] tracking-[-0.035em]">
          {isDetailsStep ? "Create your account" : "Verify your email"}
        </h1>
        <p className="text-surface-500 mt-1.5">
          {isDetailsStep
            ? "Start ordering from campus canteens"
            : `Enter the code sent to ${registration.form.email}`}
        </p>
      </div>
      <AuthStepProgress
        steps={["Details", "Verify"]}
        currentStep={registration.step}
      />
      {isDetailsStep ? (
        <RegistrationDetailsForm
          form={registration.form}
          onChange={registration.handleChange}
          onSubmit={registration.sendOtp}
          loading={registration.loading}
        />
      ) : (
        <RegistrationOtpForm
          email={registration.form.email}
          otp={registration.otp}
          onOtpChange={registration.handleOtpChange}
          onSubmit={registration.verifyOtp}
          onBack={() => registration.setStep(1)}
          loading={registration.loading}
        />
      )}
    </div>
  );
}
