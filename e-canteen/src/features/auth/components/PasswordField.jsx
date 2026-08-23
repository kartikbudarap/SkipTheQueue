import { useState } from "react";
import { Eye, EyeOff } from "lucide-react";

export default function PasswordField({
  label,
  name,
  value,
  onChange,
  placeholder,
  disabled,
  hint,
}) {
  const [visible, setVisible] = useState(false);
  return (
    <div>
      {label && (
        <label className="mb-2 block text-sm font-semibold text-surface-700">
          {label}
        </label>
      )}
      <div className="relative">
        <input
          name={name}
          type={visible ? "text" : "password"}
          placeholder={placeholder}
          className="w-full px-4 py-3 pr-12 rounded-2xl border border-[#ddd7cd] bg-[#fcfbf8] text-surface-900 placeholder-surface-400 focus:border-brand-500 focus:ring-4 focus:ring-brand-100 transition-all duration-200 text-sm"
          value={value}
          onChange={onChange}
          required
          minLength={6}
          disabled={disabled}
        />
        <button
          type="button"
          onClick={() => setVisible((current) => !current)}
          className="absolute right-3.5 top-1/2 -translate-y-1/2 text-surface-400 hover:text-surface-600 transition-colors p-1"
          tabIndex={-1}
          aria-label={visible ? "Hide password" : "Show password"}
        >
          {visible ? (
            <EyeOff className="w-4.5 h-4.5" />
          ) : (
            <Eye className="w-4.5 h-4.5" />
          )}
        </button>
      </div>
      {hint && <p className="text-xs text-surface-400 mt-1.5">{hint}</p>}
    </div>
  );
}
