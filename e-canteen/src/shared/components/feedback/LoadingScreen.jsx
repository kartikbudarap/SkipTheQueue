export default function LoadingScreen({ message = "Loading..." }) {
  return (
    <div
      className="min-h-screen bg-surface-50 flex items-center justify-center"
      role="status"
    >
      <div className="bg-white p-8 rounded-2xl shadow-lg flex items-center gap-4">
        <div className="w-8 h-8 border-4 border-brand-100 border-t-brand-500 rounded-full animate-spin" />
        <p className="text-surface-700 font-medium">{message}</p>
      </div>
    </div>
  );
}
