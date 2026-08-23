import FormSubmitButton from "../FormSubmitButton";
import PasswordField from "../PasswordField";

export default function NewPasswordForm({ form, onChange, onSubmit, loading }) {
  return (
    <form onSubmit={onSubmit} className="space-y-4 mt-6">
      <PasswordField
        label="New password"
        name="newPassword"
        value={form.newPassword}
        onChange={onChange}
        placeholder="Min. 6 characters"
        disabled={loading}
      />
      <PasswordField
        label="Confirm password"
        name="confirmPassword"
        value={form.confirmPassword}
        onChange={onChange}
        placeholder="Confirm your new password"
        disabled={loading}
      />
      <FormSubmitButton loading={loading} loadingLabel="Updating password...">
        Reset password
      </FormSubmitButton>
    </form>
  );
}
