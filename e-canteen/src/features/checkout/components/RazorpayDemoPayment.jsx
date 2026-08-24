import { useEffect, useState } from "react";
import {
  AlertCircle,
  CheckCircle2,
  LoaderCircle,
  ShieldCheck,
  Smartphone,
  X,
} from "lucide-react";
import { apiClient, responseData } from "../../../shared/lib/apiClient";
import { getCurrentUser } from "../../../shared/lib/authStorage";

function formatMoney(value) {
  return `₹${Number(value || 0).toLocaleString("en-IN")}`;
}

function loadRazorpayCheckout() {
  return new Promise((resolve) => {
    if (window.Razorpay) {
      resolve(true);
      return;
    }

    const existingScript = document.querySelector(
      'script[src="https://checkout.razorpay.com/v1/checkout.js"]',
    );

    if (existingScript) {
      existingScript.addEventListener("load", () => resolve(true), {
        once: true,
      });
      existingScript.addEventListener("error", () => resolve(false), {
        once: true,
      });
      return;
    }

    const script = document.createElement("script");
    script.src = "https://checkout.razorpay.com/v1/checkout.js";
    script.onload = () => resolve(true);
    script.onerror = () => resolve(false);
    document.body.appendChild(script);
  });
}

export default function RazorpayDemoPayment({
  isOpen,
  onClose,
  amount,
  orderData,
  onSuccess,
}) {
  const [checkoutSession, setCheckoutSession] = useState(null);
  const [processing, setProcessing] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!isOpen || !orderData) return undefined;

    let isCurrentRequest = true;
    setCheckoutSession(null);
    setError("");

    apiClient
      .post("/payment/razorpay/order", { orderData })
      .then((response) => {
        if (isCurrentRequest) setCheckoutSession(response);
      })
      .catch((requestError) => {
        if (isCurrentRequest) setError(requestError.message);
      });

    return () => {
      isCurrentRequest = false;
    };
  }, [isOpen, orderData]);

  async function verifyPayment(paymentDetails) {
    setProcessing(true);
    setError("");

    try {
      const response = await apiClient.post("/payment/razorpay/verify", {
        razorpayOrderId: checkoutSession.paymentOrderId,
        ...paymentDetails,
      });
      onSuccess(responseData(response));
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setProcessing(false);
    }
  }

  async function startPayment() {
    if (!checkoutSession) return;

    if (checkoutSession.demo) {
      await verifyPayment({ demoToken: checkoutSession.demoToken });
      return;
    }

    setProcessing(true);
    const checkoutLoaded = await loadRazorpayCheckout();

    if (!checkoutLoaded) {
      setProcessing(false);
      setError("Razorpay Checkout could not be loaded");
      return;
    }

    const user = getCurrentUser() || {};
    const checkout = new window.Razorpay({
      key: checkoutSession.keyId,
      amount: checkoutSession.amountPaise,
      currency: checkoutSession.currency,
      name: "Campus Canteen",
      description: "Portfolio test payment",
      order_id: checkoutSession.paymentOrderId,
      prefill: {
        name: user.fullname || orderData.customerName,
        email: user.email,
        contact: orderData.customerPhone,
      },
      theme: { color: "#f36f3d" },
      handler: (response) =>
        verifyPayment({
          razorpayPaymentId: response.razorpay_payment_id,
          razorpaySignature: response.razorpay_signature,
        }),
      modal: {
        ondismiss: () => setProcessing(false),
      },
    });

    checkout.on("payment.failed", (response) => {
      setProcessing(false);
      setError(response.error?.description || "Test payment failed");
    });
    checkout.open();
  }

  if (!isOpen) return null;

  const buttonIsBusy = !checkoutSession || processing;
  const paymentModeMessage = checkoutSession?.demo
    ? "Signed local simulation is active. Add Razorpay test keys for hosted checkout."
    : "Razorpay Test Mode is active.";

  return (
    <div
      className="fixed inset-0 z-[100] grid place-items-center overflow-y-auto bg-[#17211b]/65 p-2 backdrop-blur-sm sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="demo-payment-title"
    >
      <div className="my-auto max-h-[calc(100dvh-1rem)] w-full max-w-md overflow-y-auto rounded-2xl border border-white/70 bg-[#fbfaf7] shadow-2xl sm:max-h-[calc(100dvh-2rem)] sm:rounded-[1.75rem]">
        <header className="flex items-center justify-between border-b border-[#e8e2d8] px-4 py-4 sm:px-6 sm:py-5">
          <div>
            <p className="text-[10px] font-black uppercase tracking-[.18em] text-orange-600">
              Recruiter demo
            </p>
            <h2 id="demo-payment-title" className="mt-1 text-xl font-black">
              UPI test checkout
            </h2>
          </div>
          <button
            onClick={onClose}
            className="rounded-xl p-2 text-slate-400 hover:bg-white"
            aria-label="Close payment"
          >
            <X className="h-5 w-5" />
          </button>
        </header>

        <div className="p-4 sm:p-6">
          <div className="rounded-2xl bg-[#17211b] p-5 text-white">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs font-bold text-white/45">
                  Amount payable
                </p>
                <p className="mt-1 text-3xl font-black text-white">
                  {formatMoney(amount)}
                </p>
              </div>
              <span className="grid h-12 w-12 place-items-center rounded-2xl bg-white/10">
                <Smartphone className="h-6 w-6 text-[#ffd998]" />
              </span>
            </div>
          </div>

          <div className="mt-4 rounded-2xl border border-amber-200 bg-amber-50 p-4">
            <div className="flex gap-3">
              <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-amber-600" />
              <div>
                <p className="text-sm font-black text-amber-900">
                  No real money is charged
                </p>
                <p className="mt-1 text-xs leading-5 text-amber-700">
                  {paymentModeMessage}
                </p>
              </div>
            </div>
          </div>

          <div className="mt-4 space-y-3 rounded-2xl border border-[#e5dfd5] bg-white p-4">
            <p className="flex items-center gap-2 text-xs font-bold text-slate-500">
              <ShieldCheck className="h-4 w-4 text-emerald-600" />
              Server-authoritative amount
            </p>
            <p className="flex items-center gap-2 text-xs font-bold text-slate-500">
              <CheckCircle2 className="h-4 w-4 text-emerald-600" />
              Verified before order creation
            </p>
          </div>

          {error && (
            <p className="mt-4 rounded-xl bg-red-50 p-3 text-sm font-bold text-red-700">
              {error}
            </p>
          )}

          <button
            onClick={startPayment}
            disabled={buttonIsBusy}
            className="mt-5 flex w-full items-center justify-center gap-2 rounded-xl bg-[#f36f3d] px-5 py-4 text-sm font-black text-white hover:bg-[#ff8456] disabled:opacity-50"
          >
            {buttonIsBusy ? (
              <>
                <LoaderCircle className="h-4 w-4 animate-spin" /> Preparing demo
              </>
            ) : (
              <>
                <Smartphone className="h-4 w-4" />
                {checkoutSession.demo
                  ? "Simulate successful UPI payment"
                  : "Open Razorpay Test Checkout"}
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
