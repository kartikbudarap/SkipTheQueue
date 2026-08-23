export default function FormSubmitButton({
  loading,
  disabled = false,
  loadingLabel,
  children,
}) {
  const isDisabled = loading || disabled;
  return (
    <button
      type="submit"
      disabled={isDisabled}
      className={`w-full py-3 rounded-xl font-semibold text-sm transition-all duration-200 shadow-sm hover:shadow-lg flex items-center justify-center gap-2.5 ${isDisabled ? "bg-surface-300 text-surface-500 cursor-not-allowed" : "bg-[#17211b] hover:bg-[#26352c] text-white active:scale-[0.98]"}`}
    >
      {loading ? (
        <>
          <span className="w-4.5 h-4.5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
          {loadingLabel}
        </>
      ) : (
        children
      )}
    </button>
  );
}
