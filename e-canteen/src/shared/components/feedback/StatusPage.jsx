import { AlertCircle } from "lucide-react";
import { useNavigate } from "react-router-dom";

export default function StatusPage({ code, title, message, tone = "brand" }) {
  const navigate = useNavigate();
  const isError = tone === "error";

  return (
    <div className="min-h-screen bg-surface-50 flex items-center justify-center p-4">
      <div className="bg-white p-8 rounded-3xl shadow-xl text-center max-w-sm w-full animate-scale-in">
        {code ? (
          <p className="text-4xl font-black text-surface-200 mb-2">{code}</p>
        ) : (
          <div className="w-16 h-16 bg-red-50 rounded-2xl flex items-center justify-center mx-auto mb-6">
            <AlertCircle className="w-8 h-8 text-red-500" />
          </div>
        )}
        <h2 className="text-2xl font-bold text-surface-900 mb-2 tracking-tight">
          {title}
        </h2>
        <p className="text-surface-500 mb-8">{message}</p>
        <button
          onClick={() => navigate("/")}
          className={`w-full px-6 py-3.5 rounded-xl font-semibold text-white transition-all duration-200 ${isError ? "bg-surface-900 hover:bg-surface-800" : "bg-brand-500 hover:bg-brand-600"}`}
        >
          Return to Home
        </button>
      </div>
    </div>
  );
}
