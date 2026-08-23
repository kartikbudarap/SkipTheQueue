import { Fragment } from "react";
import { CheckCircle } from "lucide-react";

export default function AuthStepProgress({ steps, currentStep }) {
  return (
    <div className="flex items-center justify-between px-2">
      {steps.map((label, index) => {
        const number = index + 1;
        const complete = currentStep > number;
        const active = currentStep === number;
        return (
          <Fragment key={label}>
            <div className="flex flex-col items-center gap-1.5">
              <div
                className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold transition-all ${complete ? "bg-brand-500 text-white" : active ? "bg-brand-50 border-2 border-brand-500 text-brand-600" : "bg-surface-100 text-surface-400"}`}
              >
                {complete ? <CheckCircle className="w-4 h-4" /> : number}
              </div>
              <span
                className={`text-[10px] font-semibold uppercase tracking-wider ${currentStep >= number ? "text-brand-600" : "text-surface-400"}`}
              >
                {label}
              </span>
            </div>
            {number < steps.length && (
              <div
                className={`flex-1 h-0.5 mx-3 rounded-full transition-all ${complete ? "bg-brand-500" : "bg-surface-200"}`}
              />
            )}
          </Fragment>
        );
      })}
    </div>
  );
}
