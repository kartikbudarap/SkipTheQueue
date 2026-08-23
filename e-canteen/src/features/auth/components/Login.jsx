import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { ChefHat, LogIn, ShoppingBag, User } from "lucide-react";
import AuthInlineAlert from "./AuthInlineAlert";
import FormSubmitButton from "./FormSubmitButton";
import PasswordField from "./PasswordField";

const loginRoles = [
  {
    value: "user",
    label: "Student",
    description: "Browse & order food",
    Icon: User,
  },
  {
    value: "seller",
    label: "Seller",
    description: "Manage orders",
    Icon: ShoppingBag,
  },
  {
    value: "admin",
    label: "Admin",
    description: "Full control",
    Icon: ChefHat,
  },
];

export default function Login({ onLogin }) {
  const navigate = useNavigate();
  const [form, setForm] = useState({
    email: "",
    password: "",
    role: "user",
  });
  const [notification, setNotification] = useState(null);
  const [loading, setLoading] = useState(false);

  function updateField(event) {
    const { name, value } = event.target;
    setForm((current) => ({ ...current, [name]: value }));
  }

  async function submitLogin(event) {
    event.preventDefault();

    if (!form.email || !form.password) {
      setNotification({
        message: "Email and password are required",
        type: "error",
      });
      return;
    }

    setLoading(true);
    setNotification(null);

    try {
      await onLogin(form);
    } catch (error) {
      setNotification({
        message: error.message || "Login failed",
        type: "error",
      });
    } finally {
      setLoading(false);
    }
  }

  const selectedRole = loginRoles.find((role) => role.value === form.role);

  return (
    <div className="space-y-6">
      <AuthInlineAlert notification={notification} />

      <div>
        <h1 className="text-3xl font-black tracking-[-0.035em] text-[#17211b]">
          Sign in to your account
        </h1>
        <p className="mt-1.5 text-surface-500">
          Choose your workspace and continue where you left off.
        </p>
      </div>

      <form onSubmit={submitLogin} className="space-y-5">
        <fieldset>
          <legend className="mb-2.5 block text-sm font-semibold text-surface-700">
            Sign in as
          </legend>
          <div className="grid grid-cols-3 gap-2">
            {loginRoles.map((role) => {
              const isSelected = form.role === role.value;
              const RoleIcon = role.Icon;

              return (
                <button
                  key={role.value}
                  type="button"
                  onClick={() =>
                    setForm((current) => ({
                      ...current,
                      role: role.value,
                    }))
                  }
                  disabled={loading}
                  className={`relative rounded-2xl border p-3.5 text-center transition ${
                    isSelected
                      ? "border-[#ee6a3c] bg-[#fff3eb] text-[#9d3717] shadow-sm"
                      : "border-[#e7e2d9] bg-[#faf9f6] text-surface-600 hover:border-[#cfc8bb] hover:bg-white"
                  } disabled:cursor-not-allowed disabled:opacity-50`}
                >
                  <RoleIcon className="mx-auto mb-1.5 h-5 w-5" />
                  <span className="block text-xs font-semibold">
                    {role.label}
                  </span>
                  <span className="mt-0.5 block text-[10px] opacity-70">
                    {role.description}
                  </span>
                </button>
              );
            })}
          </div>
        </fieldset>

        <label className="block">
          <span className="mb-2 block text-sm font-semibold text-surface-700">
            Email address
          </span>
          <input
            name="email"
            type="email"
            placeholder="you@example.com"
            value={form.email}
            onChange={updateField}
            disabled={loading}
            autoComplete="email"
            className="w-full rounded-xl border-2 border-surface-200 bg-white px-4 py-3 text-sm text-surface-900 transition focus:border-brand-500 focus:ring-4 focus:ring-brand-100 disabled:opacity-50"
            required
          />
        </label>

        <div>
          <div className="mb-2 flex items-center justify-between">
            <span className="text-sm font-semibold text-surface-700">
              Password
            </span>
            <button
              type="button"
              onClick={() => navigate("/forgot-password")}
              disabled={loading}
              className="text-xs font-semibold text-brand-500 hover:text-brand-600"
            >
              Forgot password?
            </button>
          </div>
          <PasswordField
            name="password"
            value={form.password}
            onChange={updateField}
            placeholder="Enter your password"
            disabled={loading}
          />
        </div>

        <FormSubmitButton loading={loading} loadingLabel="Signing in...">
          <LogIn className="h-4.5 w-4.5" />
          Sign in as {selectedRole?.label}
        </FormSubmitButton>
      </form>

      <details className="group">
        <summary className="cursor-pointer text-xs font-medium text-surface-400 hover:text-surface-500">
          Demo credentials
        </summary>
        <div className="mt-2 space-y-1 rounded-xl border border-surface-200 bg-surface-50 p-3 text-xs text-surface-600">
          <p>
            <strong>Admin:</strong> admin@food.com / admin123
          </p>
          <p>
            <strong>Seller:</strong> seller@food.com / seller123
          </p>
          <p>
            <strong>User:</strong> user@food.com / user123
          </p>
        </div>
      </details>
    </div>
  );
}
