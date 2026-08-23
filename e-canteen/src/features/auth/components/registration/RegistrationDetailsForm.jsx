import { UserPlus } from "lucide-react";
import PasswordField from "../PasswordField";
import FormSubmitButton from "../FormSubmitButton";

const inputClass =
  "w-full px-4 py-3 rounded-2xl border border-[#ddd7cd] bg-[#fcfbf8] text-surface-900 placeholder-surface-400 focus:border-brand-500 focus:ring-4 focus:ring-brand-100 transition-all duration-200 text-sm";

export default function RegistrationDetailsForm({
  form,
  onChange,
  onSubmit,
  loading,
}) {
  return (
    <>
      <form onSubmit={onSubmit} className="space-y-4">
        <div>
          <label className="block text-sm font-semibold text-surface-700 mb-2">
            Full name
          </label>
          <input
            name="fullname"
            type="text"
            placeholder="Your full name"
            className={inputClass}
            value={form.fullname}
            onChange={onChange}
            required
            disabled={loading}
          />
        </div>
        <div>
          <label className="block text-sm font-semibold text-surface-700 mb-2">
            Email address
          </label>
          <input
            name="email"
            type="email"
            placeholder="you@example.com"
            className={inputClass}
            value={form.email}
            onChange={onChange}
            required
            disabled={loading}
          />
        </div>
        <PasswordField
          label="Password"
          name="password"
          value={form.password}
          onChange={onChange}
          placeholder="Min. 6 characters"
          disabled={loading}
          hint="Must be at least 6 characters"
        />
        <FormSubmitButton loading={loading} loadingLabel="Sending OTP...">
          <UserPlus className="w-4.5 h-4.5" />
          Create account
        </FormSubmitButton>
      </form>
    </>
  );
}
