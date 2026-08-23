export default function AuthInlineAlert({ notification }) {
  if (!notification) return null;
  const success = notification.type === "success";
  return (
    <div
      className={`px-4 py-3 rounded-xl text-sm font-medium flex items-center gap-2 animate-fade-in-down border ${success ? "bg-emerald-50 border-emerald-200 text-emerald-700" : "bg-red-50 border-red-200 text-red-700"}`}
    >
      <span
        className={`w-5 h-5 rounded-full flex items-center justify-center flex-shrink-0 text-xs font-bold ${success ? "bg-emerald-100" : "bg-red-100"}`}
      >
        {success ? "✓" : "!"}
      </span>
      {notification.message}
    </div>
  );
}
