import { Mail } from "lucide-react";
import FormSubmitButton from "../FormSubmitButton";

export default function RequestResetForm({
  email,
  onChange,
  onSubmit,
  loading,
}) {
  return (
    <form onSubmit={onSubmit} className="space-y-4 mt-6">
      <div>
        <label className="block text-sm font-semibold text-surface-700 mb-2">
          Email address
        </label>
        <div className="relative">
          <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 text-surface-400 w-4.5 h-4.5" />
          <input
            name="email"
            type="email"
            placeholder="you@example.com"
            className="w-full pl-10 pr-4 py-3 rounded-2xl border border-[#ddd7cd] bg-[#fcfbf8] text-surface-900 placeholder-surface-400 focus:border-brand-500 focus:ring-4 focus:ring-brand-100 transition-all duration-200 text-sm"
            value={email}
            onChange={onChange}
            required
            disabled={loading}
          />
        </div>
      </div>
      <FormSubmitButton loading={loading} loadingLabel="Sending code...">
        Send verification code
      </FormSubmitButton>
    </form>
  );
}
