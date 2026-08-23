export default function LoadingOverlay({
  visible,
  message = "Please wait...",
}) {
  if (!visible) return null;

  return (
    <div
      className="fixed inset-0 bg-surface-900/40 backdrop-blur-sm flex items-center justify-center z-[100] animate-fade-in"
      role="status"
    >
      <div className="bg-white p-6 rounded-2xl shadow-2xl flex items-center gap-4 animate-scale-in">
        <div className="w-8 h-8 border-4 border-brand-100 border-t-brand-500 rounded-full animate-spin" />
        <p className="text-surface-900 font-semibold">{message}</p>
      </div>
    </div>
  );
}
