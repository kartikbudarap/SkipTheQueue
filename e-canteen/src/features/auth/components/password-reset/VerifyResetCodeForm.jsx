import { ArrowLeft, Key } from "lucide-react";
import FormSubmitButton from "../FormSubmitButton";

export default function VerifyResetCodeForm({
  otp,
  onChange,
  onSubmit,
  onResend,
  onBack,
  loading,
}) {
  return (
    <div className="space-y-3 mt-6">
      <form onSubmit={onSubmit} className="space-y-5">
        <div>
          <label className="block text-sm font-semibold text-surface-700 mb-2">
            Verification code
          </label>
          <div className="relative">
            <Key className="absolute left-3.5 top-1/2 -translate-y-1/2 text-surface-400 w-4.5 h-4.5" />
            <input
              name="otp"
              type="text"
              inputMode="numeric"
              placeholder="000000"
              maxLength="6"
              value={otp}
              onChange={onChange}
              className="w-full pl-10 pr-4 py-3 text-center text-2xl font-bold tracking-[0.3em] rounded-2xl border border-[#ddd7cd] bg-[#fcfbf8] text-surface-900 focus:border-brand-500 focus:ring-4 focus:ring-brand-100 transition-all duration-200"
              disabled={loading}
              required
            />
          </div>
        </div>
        <FormSubmitButton
          loading={loading}
          disabled={otp.length !== 6}
          loadingLabel="Verifying..."
        >
          Verify code
        </FormSubmitButton>
      </form>
      <button
        type="button"
        onClick={onResend}
        className="w-full py-2.5 text-surface-500 hover:text-surface-700 font-medium transition-colors text-sm"
      >
        Didn't receive code? Resend
      </button>
      <button
        type="button"
        onClick={onBack}
        className="w-full py-2.5 text-surface-500 hover:text-surface-700 font-medium transition-colors text-sm flex items-center justify-center gap-1.5"
      >
        <ArrowLeft className="w-4 h-4" />
        Back to email input
      </button>
    </div>
  );
}
