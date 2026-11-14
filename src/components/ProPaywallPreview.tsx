"use client";

import React, { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import type { DealComparisonResult } from "@/types/domain";

interface ProPaywallPreviewProps {
  comparison: DealComparisonResult;
}

interface SelectedPlan {
  id: "monthly" | "annual" | "once";
  title: string;
  priceLabel: string;
  dueTodayUSD: string;
  billingNote: string;
}

type PaymentMethodId = "card" | "apple_google" | "stripe_paypal" | "kaspi";

const PLANS: Record<SelectedPlan["id"], SelectedPlan> = {
  monthly: {
    id: "monthly",
    title: "tekser ai Monthly (For trying it)",
    priceLabel: "$24/mo",
    dueTodayUSD: "$14.99",
    billingNote: "First 4 weeks $14.99 · then $24/mo · cancel anytime",
  },
  annual: {
    id: "annual",
    title: "tekser ai Annual Pro (Best value)",
    priceLabel: "$199/yr",
    dueTodayUSD: "$199.00",
    billingNote: "$16.58/mo billed annually · 11× ROI for a freelancer",
  },
  once: {
    id: "once",
    title: "tekser ai Single Offer Pass",
    priceLabel: "$49 once",
    dueTodayUSD: "$49.00",
    billingNote:
      "30 days full access · 83× ROI on a $136K offer · no auto-renew",
  },
};

const RETENTION_DRIVERS = [
  {
    title: "Deal Ledger",
    desc: "New SOW every 3–8 weeks",
  },
  {
    title: "Scope-creep meter",
    desc: '"2 of 2 rounds used: bill +$450"',
  },
  {
    title: "Invoice countdown",
    desc: "Net-30/60 due dates, late fees",
  },
  {
    title: "Weekly pay radar",
    desc: '"You are $X below market"',
  },
] as const;

export function ProPaywallPreview({ comparison }: ProPaywallPreviewProps) {
  const [mounted, setMounted] = useState(false);
  const [checkoutPlan, setCheckoutPlan] = useState<SelectedPlan | null>(null);
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethodId>("card");
  const [payerEmail, setPayerEmail] = useState("alex.morgan@techmail.io");
  const [cardNumber, setCardNumber] = useState("4242 •••• •••• 4242");
  const [cardExpiry, setCardExpiry] = useState("09 / 28");
  const [cardCvc, setCardCvc] = useState("842");
  const [isProcessing, setIsProcessing] = useState(false);
  const [paymentSuccess, setPaymentSuccess] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  // Lock background scroll & support Escape key when modal is open
  useEffect(() => {
    if (!checkoutPlan) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setCheckoutPlan(null);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [checkoutPlan]);

  const recovered = Math.max(0, comparison.totalRecoveredUSD);
  const annualProRoi = recovered > 0 ? (recovered / 199).toFixed(1) : "11.0";

  const handleOpenCheckout = (planId: SelectedPlan["id"]) => {
    setCheckoutPlan(PLANS[planId]);
    setIsProcessing(false);
    setPaymentSuccess(false);
  };

  const handleSubmitPayment = (e: React.FormEvent) => {
    e.preventDefault();
    setIsProcessing(true);
    setTimeout(() => {
      setIsProcessing(false);
      setPaymentSuccess(true);
    }, 450);
  };

  const checkoutModal =
    mounted && checkoutPlan
      ? createPortal(
          <div
            role="dialog"
            aria-modal="true"
            aria-label="tekser ai Checkout"
            onClick={() => setCheckoutPlan(null)}
            className="fixed inset-0 z-[9999] flex items-center justify-center bg-[#111014]/65 p-4 backdrop-blur-sm"
          >
            <div
              onClick={(e) => e.stopPropagation()}
              style={{ boxShadow: "0 24px 64px -16px rgba(17,16,20,.32)" }}
              className="relative max-h-[92vh] w-full max-w-lg overflow-y-auto rounded-[24px] border border-[#E3E2E8] bg-white p-6 text-[#111014] sm:p-8"
            >
              {/* Modal Header */}
              <div className="flex items-start justify-between gap-4 border-b border-[#E3E2E8] pb-4">
                <div>
                  <span className="inline-flex items-center gap-1.5 text-[12px] font-bold tracking-[0.06em] text-[#6E56FF] uppercase">
                    <span>✓</span>
                    <span>SECURE TEKSER AI CHECKOUT</span>
                  </span>
                  <h4 className="mt-1 text-[20px] font-extrabold text-[#111014]">
                    {checkoutPlan.title}
                  </h4>
                  <p className="mt-0.5 text-[13px] text-[#6B6A73]">
                    {checkoutPlan.billingNote}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => setCheckoutPlan(null)}
                  className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-[10px] border border-[#E3E2E8] bg-[#F6F6F8] text-[15px] font-bold text-[#55545C] transition-colors hover:bg-[#EEEEF2] hover:text-[#111014]"
                  aria-label="Close checkout"
                >
                  ✕
                </button>
              </div>

              {/* Plan Switcher Tabs inside Checkout */}
              <div className="mt-4 grid grid-cols-3 gap-1.5 rounded-[12px] bg-[#F6F6F8] p-1">
                {(["monthly", "annual", "once"] as const).map((pid) => (
                  <button
                    key={pid}
                    type="button"
                    onClick={() => {
                      setCheckoutPlan(PLANS[pid]);
                      setPaymentSuccess(false);
                    }}
                    className={`rounded-[8px] py-2 text-[13px] font-bold transition-colors ${
                      checkoutPlan.id === pid
                        ? "bg-[#111014] text-white shadow-xs"
                        : "text-[#55545C] hover:text-[#111014]"
                    }`}
                  >
                    {PLANS[pid].priceLabel}
                  </button>
                ))}
              </div>

              {/* Payment Method Selector */}
              <div className="mt-5">
                <p className="text-[13px] font-bold text-[#111014]">
                  Choose payment method
                </p>
                <div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-4">
                  {[
                    { id: "card", label: "Bank Card" },
                    { id: "apple_google", label: "Apple / GPay" },
                    { id: "stripe_paypal", label: "Stripe / PayPal" },
                    { id: "kaspi", label: "Kaspi QR" },
                  ].map((m) => (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => {
                        setPaymentMethod(m.id as PaymentMethodId);
                        setPaymentSuccess(false);
                      }}
                      className={`rounded-[10px] border px-3 py-2.5 text-[12px] font-bold transition-colors ${
                        paymentMethod === m.id
                          ? "border-[#6E56FF] bg-[#F4F2FF] text-[#4A33D9]"
                          : "border-[#E3E2E8] bg-white text-[#55545C] hover:bg-[#F6F6F8]"
                      }`}
                    >
                      {m.label}
                    </button>
                  ))}
                </div>
              </div>

              {paymentSuccess ? (
                <div className="mt-6 rounded-[18px] border border-[#067647]/30 bg-[#ECFDF3] p-6 text-center">
                  <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-[#067647] text-[20px] font-bold text-white">
                    ✓
                  </div>
                  <p className="mt-3 text-[18px] font-extrabold text-[#067647]">
                    Payment confirmed ({checkoutPlan.dueTodayUSD})
                  </p>
                  <p className="mt-1.5 text-[13px] leading-[20px] text-[#55545C]">
                    Receipt sent to <strong>{payerEmail}</strong>. Your{" "}
                    <strong>{checkoutPlan.title}</strong> plan is active with
                    unlimited redlines, Deal Ledger tracking, and statutory
                    demand templates unlocked.
                  </p>
                  <button
                    type="button"
                    onClick={() => setCheckoutPlan(null)}
                    className="mt-5 inline-flex h-11 items-center justify-center rounded-[12px] bg-[#067647] px-6 text-[14px] font-bold text-white transition-opacity hover:opacity-95"
                  >
                    Continue to tekser ai Pro →
                  </button>
                </div>
              ) : (
                <form onSubmit={handleSubmitPayment} className="mt-5 space-y-4">
                  <div>
                    <label
                      htmlFor="checkout-email"
                      className="block text-[13px] font-semibold text-[#111014]"
                    >
                      Account &amp; receipt email
                    </label>
                    <input
                      id="checkout-email"
                      type="email"
                      required
                      value={payerEmail}
                      onChange={(e) => setPayerEmail(e.target.value)}
                      placeholder="you@domain.com"
                      className="mt-1 h-11 w-full rounded-[10px] border border-[#CFCED6] bg-white px-3.5 text-[14px] text-[#111014] focus:border-[#6E56FF] focus:outline-none"
                    />
                  </div>

                  {paymentMethod === "card" && (
                    <div className="space-y-3 rounded-[14px] border border-[#E3E2E8] bg-[#FBFBFC] p-4">
                      <div className="flex items-center justify-between">
                        <label
                          htmlFor="checkout-card-num"
                          className="text-[13px] font-semibold text-[#111014]"
                        >
                          Card details (Visa · Mastercard · Amex)
                        </label>
                        <button
                          type="button"
                          onClick={() => {
                            setCardNumber("4242 •••• •••• 4242");
                            setCardExpiry("09 / 28");
                            setCardCvc("842");
                          }}
                          className="text-[12px] font-semibold text-[#6E56FF] hover:underline"
                        >
                          Autofill Demo Card
                        </button>
                      </div>

                      <input
                        id="checkout-card-num"
                        type="text"
                        required
                        value={cardNumber}
                        onChange={(e) => setCardNumber(e.target.value)}
                        placeholder="4242 •••• •••• 4242"
                        className="tabular-nums h-11 w-full rounded-[10px] border border-[#CFCED6] bg-white px-3.5 text-[14px] text-[#111014] focus:border-[#6E56FF] focus:outline-none"
                      />

                      <div className="grid grid-cols-2 gap-3">
                        <input
                          type="text"
                          required
                          value={cardExpiry}
                          onChange={(e) => setCardExpiry(e.target.value)}
                          placeholder="MM / YY"
                          aria-label="Expiration date"
                          className="tabular-nums h-11 w-full rounded-[10px] border border-[#CFCED6] bg-white px-3.5 text-[14px] text-[#111014] focus:border-[#6E56FF] focus:outline-none"
                        />
                        <input
                          type="text"
                          required
                          value={cardCvc}
                          onChange={(e) => setCardCvc(e.target.value)}
                          placeholder="CVC"
                          aria-label="Security code"
                          className="tabular-nums h-11 w-full rounded-[10px] border border-[#CFCED6] bg-white px-3.5 text-[14px] text-[#111014] focus:border-[#6E56FF] focus:outline-none"
                        />
                      </div>
                    </div>
                  )}

                  {paymentMethod === "apple_google" && (
                    <div className="rounded-[14px] border border-[#E3E2E8] bg-[#F6F6F8] p-5 text-center">
                      <p className="text-[14px] font-bold text-[#111014]">
                        Apple Pay &amp; Google Pay Express
                      </p>
                      <p className="mt-1 text-[13px] text-[#6B6A73]">
                        Click the button below to confirm{" "}
                        <strong>{checkoutPlan.dueTodayUSD}</strong> instantly
                        with Touch ID / Face ID.
                      </p>
                    </div>
                  )}

                  {paymentMethod === "stripe_paypal" && (
                    <div className="rounded-[14px] border border-[#E3E2E8] bg-[#F6F6F8] p-5 text-center">
                      <p className="text-[14px] font-bold text-[#111014]">
                        Stripe Link &amp; PayPal One-Touch
                      </p>
                      <p className="mt-1 text-[13px] text-[#6B6A73]">
                        Protected by 256-bit TLS encryption. Instant{" "}
                        <strong>{checkoutPlan.dueTodayUSD}</strong> activation.
                      </p>
                    </div>
                  )}

                  {paymentMethod === "kaspi" && (
                    <div className="flex flex-col items-center rounded-[14px] border border-[#E3E2E8] bg-[#F6F6F8] p-5 text-center">
                      <div className="flex h-28 w-28 items-center justify-center rounded-[14px] border border-[#CFCED6] bg-white p-3">
                        <svg
                          viewBox="0 0 100 100"
                          className="h-full w-full text-[#111014]"
                          aria-hidden="true"
                        >
                          <rect x="8" y="8" width="28" height="28" fill="currentColor" />
                          <rect x="14" y="14" width="16" height="16" fill="#fff" />
                          <rect x="18" y="18" width="8" height="8" fill="#6E56FF" />
                          <rect x="64" y="8" width="28" height="28" fill="currentColor" />
                          <rect x="70" y="14" width="16" height="16" fill="#fff" />
                          <rect x="74" y="18" width="8" height="8" fill="currentColor" />
                          <rect x="8" y="64" width="28" height="28" fill="currentColor" />
                          <rect x="14" y="70" width="16" height="16" fill="#fff" />
                          <rect x="18" y="74" width="8" height="8" fill="currentColor" />
                          <rect x="44" y="12" width="10" height="10" fill="currentColor" />
                          <rect x="44" y="28" width="10" height="22" fill="#6E56FF" />
                          <rect x="44" y="58" width="18" height="10" fill="currentColor" />
                          <rect x="68" y="44" width="20" height="12" fill="currentColor" />
                          <rect x="68" y="64" width="12" height="24" fill="#6E56FF" />
                          <rect x="44" y="76" width="14" height="14" fill="currentColor" />
                        </svg>
                      </div>
                      <p className="mt-3 text-[14px] font-bold text-[#111014]">
                        Scan with Kaspi.kz SuperApp ({checkoutPlan.dueTodayUSD})
                      </p>
                      <p className="mt-0.5 text-[12px] text-[#6B6A73]">
                        Or click below to confirm instant Kaspi Gold payment
                      </p>
                    </div>
                  )}

                  <div className="flex items-center justify-between border-t border-[#E3E2E8] pt-4">
                    <div>
                      <span className="text-[12px] font-medium text-[#6B6A73]">
                        Total due today
                      </span>
                      <p className="tabular-nums text-[22px] font-extrabold text-[#111014]">
                        {checkoutPlan.dueTodayUSD}
                      </p>
                    </div>

                    <button
                      type="submit"
                      disabled={isProcessing}
                      className="inline-flex h-12 items-center gap-2 rounded-[14px] bg-[#6E56FF] px-6 text-[15px] font-bold text-white transition-colors hover:bg-[#5A41F0] disabled:opacity-60"
                    >
                      <span>
                        {isProcessing
                          ? "Confirming..."
                          : `Pay ${checkoutPlan.dueTodayUSD} now →`}
                      </span>
                    </button>
                  </div>
                </form>
              )}
            </div>
          </div>,
          document.body
        )
      : null;

  return (
    <section
      aria-label="Business Model & Pricing"
      className="rounded-[28px] border border-[#E3E2E8] bg-white p-6 sm:p-10"
    >
      {/* Non-Blocking Jury Evaluation Banner */}
      <div className="mb-8 flex flex-wrap items-center justify-between gap-3 rounded-[14px] border border-[#D3CBFF] bg-[#F4F2FF] px-4 py-3.5">
        <div className="flex items-center gap-3">
          <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-[10px] bg-white text-[#6E56FF]">
            <svg
              className="h-4 w-4"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <rect width="18" height="11" x="3" y="11" rx="2" ry="2" />
              <path d="M7 11V7a5 5 0 0 1 9.9-1" />
            </svg>
          </span>
          <p className="text-[14px] leading-[22px] font-medium text-[#111014]">
            <strong className="font-bold text-[#4A33D9]">
              Jury evaluation mode active:
            </strong>{" "}
            All <strong>tekser ai</strong> Pro &amp; Annual features are 100%
            unlocked with zero login for Business Cup 2.0 testing.
          </p>
        </div>

        <span className="tabular-nums inline-flex h-7 shrink-0 items-center rounded-full bg-[#ECFDF3] px-3 text-[13px] font-semibold text-[#067647]">
          ✓ {annualProRoi}× Live Deal ROI
        </span>
      </div>

      {/* Header matching Slide 07 */}
      <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
        <div>
          <span className="text-[13px] font-semibold tracking-[0.06em] text-[#55545C] uppercase">
            BUSINESS MODEL · WHAT WE SELL
          </span>
          <h3 className="mt-2 text-[30px] leading-[36px] font-extrabold tracking-[-0.03em] text-[#111014] sm:text-[40px] sm:leading-[46px]">
            <span className="text-[#6E56FF]">$199 a year</span> protects ~$2,200
            of income
          </h3>
        </div>

        {recovered > 0 && (
          <p className="tabular-nums text-[14px] leading-[22px] font-medium text-[#6B6A73]">
            On your active deal,{" "}
            <strong className="text-[#111014]">tekser ai</strong> recovers{" "}
            <strong className="text-[#067647]">
              +$
              {recovered.toLocaleString("en-US", {
                minimumFractionDigits: 2,
                maximumFractionDigits: 2,
              })}
            </strong>
          </p>
        )}
      </div>

      {/* 3 Pricing Cards matching Slide 07 */}
      <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
        {/* Card 1: $24/mo — For trying it */}
        <div className="flex flex-col justify-between rounded-[20px] border border-[#E3E2E8] bg-white p-6 transition-all hover:border-[#CFCED6]">
          <div>
            <span className="inline-flex h-7 items-center rounded-full bg-[#E9E5FF] px-3 text-[13px] font-semibold text-[#4A33D9]">
              For trying it
            </span>

            <p className="tabular-nums mt-4 text-[38px] leading-[44px] font-extrabold tracking-[-0.03em] text-[#111014]">
              $24<span className="text-[24px] font-bold">/mo</span>
            </p>
            <p className="mt-1.5 text-[14px] font-medium text-[#6B6A73]">
              First 4 weeks $14.99 · cancel anytime
            </p>

            <ul className="mt-5 space-y-2.5 border-t border-[#E3E2E8] pt-4 text-[14px] leading-[22px] font-medium text-[#55545C]">
              <li className="flex items-center gap-2">
                <span className="font-bold text-[#067647]">✓</span>
                <span>Unlimited contract &amp; SOW scans</span>
              </li>
              <li className="flex items-center gap-2">
                <span className="font-bold text-[#067647]">✓</span>
                <span>Ready-to-send redlines &amp; counter-offers</span>
              </li>
              <li className="flex items-center gap-2">
                <span className="font-bold text-[#067647]">✓</span>
                <span>Up to 10 active deals in Deal Ledger</span>
              </li>
            </ul>
          </div>

          <button
            type="button"
            onClick={() => handleOpenCheckout("monthly")}
            className="mt-6 inline-flex h-12 w-full items-center justify-center gap-2 rounded-[14px] border border-[#CFCED6] bg-white px-4 text-[15px] font-semibold text-[#111014] transition-colors hover:bg-[#F6F6F8]"
          >
            <span>Start $14.99 trial</span>
            <span>→</span>
          </button>
        </div>

        {/* Card 2: $199/yr — Best value · 40% of payers */}
        <div className="relative flex flex-col justify-between rounded-[20px] border-[2px] border-[#6E56FF] bg-white p-6 shadow-sm">
          <div>
            <span className="inline-flex h-7 items-center rounded-full bg-[#6E56FF] px-3.5 text-[13px] font-semibold text-white">
              Best value · 40% of payers
            </span>

            <p className="tabular-nums mt-4 text-[38px] leading-[44px] font-extrabold tracking-[-0.03em] text-[#6E56FF]">
              $199<span className="text-[24px] font-bold">/yr</span>
            </p>
            <p className="mt-1.5 text-[14px] font-medium text-[#6B6A73]">
              $16.58/mo · 11× ROI for a freelancer
            </p>

            <ul className="mt-5 space-y-2.5 border-t border-[#E3E2E8] pt-4 text-[14px] leading-[22px] font-medium text-[#111014]">
              <li className="flex items-center gap-2">
                <span className="font-bold text-[#6E56FF]">✓</span>
                <span>Unlimited deals in Scope &amp; Deposit Ledger</span>
              </li>
              <li className="flex items-center gap-2">
                <span className="font-bold text-[#6E56FF]">✓</span>
                <span>Scope-creep meter &amp; invoice countdown alerts</span>
              </li>
              <li className="flex items-center gap-2">
                <span className="font-bold text-[#6E56FF]">✓</span>
                <span>W-2 vs. 1099 Multi-State Tax Parity Engine</span>
              </li>
            </ul>
          </div>

          <button
            type="button"
            onClick={() => handleOpenCheckout("annual")}
            className="mt-6 inline-flex h-12 w-full items-center justify-center gap-2 rounded-[14px] bg-[#6E56FF] px-4 text-[15px] font-semibold text-white transition-colors hover:bg-[#5A41F0]"
          >
            <span>Get Annual Pro — $199/yr</span>
            <span>→</span>
          </button>
        </div>

        {/* Card 3: $49 once — For one job offer */}
        <div className="flex flex-col justify-between rounded-[20px] border border-[#E3E2E8] bg-white p-6 transition-all hover:border-[#CFCED6]">
          <div>
            <span className="inline-flex h-7 items-center rounded-full bg-[#E9E5FF] px-3 text-[13px] font-semibold text-[#4A33D9]">
              For one job offer
            </span>

            <p className="tabular-nums mt-4 text-[38px] leading-[44px] font-extrabold tracking-[-0.03em] text-[#111014]">
              $49 <span className="text-[24px] font-bold">once</span>
            </p>
            <p className="mt-1.5 text-[14px] font-medium text-[#6B6A73]">
              30 days · 83× ROI on a $136K offer
            </p>

            <ul className="mt-5 space-y-2.5 border-t border-[#E3E2E8] pt-4 text-[14px] leading-[22px] font-medium text-[#55545C]">
              <li className="flex items-center gap-2">
                <span className="font-bold text-[#067647]">✓</span>
                <span>Full offer audit + clawback &amp; RSU cliff check</span>
              </li>
              <li className="flex items-center gap-2">
                <span className="font-bold text-[#067647]">✓</span>
                <span>Custom salary &amp; equity negotiation script</span>
              </li>
              <li className="flex items-center gap-2">
                <span className="font-bold text-[#067647]">✓</span>
                <span>One-time payment · zero recurring charges</span>
              </li>
            </ul>
          </div>

          <button
            type="button"
            onClick={() => handleOpenCheckout("once")}
            className="mt-6 inline-flex h-12 w-full items-center justify-center gap-2 rounded-[14px] bg-[#111014] px-4 text-[15px] font-semibold text-white transition-colors hover:bg-[#2A2930]"
          >
            <span>Buy 30-Day Pass — $49</span>
            <span>→</span>
          </button>
        </div>
      </div>

      {/* Accepted Payment Methods Strip */}
      <div className="mt-6 flex flex-wrap items-center justify-between gap-3 rounded-[14px] border border-[#E3E2E8] bg-[#FBFBFC] px-4 py-3">
        <span className="text-[12px] font-semibold tracking-[0.04em] text-[#55545C] uppercase">
          INSTANT CHECKOUT &amp; ACCEPTED PAYMENT METHODS
        </span>
        <div className="flex flex-wrap items-center gap-2 text-[12px] font-semibold text-[#111014]">
          <button
            type="button"
            onClick={() => {
              setPaymentMethod("card");
              handleOpenCheckout("annual");
            }}
            className="rounded-[8px] border border-[#E3E2E8] bg-white px-2.5 py-1 hover:border-[#6E56FF]"
          >
            Visa / Mastercard / Amex
          </button>
          <button
            type="button"
            onClick={() => {
              setPaymentMethod("apple_google");
              handleOpenCheckout("annual");
            }}
            className="rounded-[8px] border border-[#E3E2E8] bg-white px-2.5 py-1 hover:border-[#6E56FF]"
          >
            Apple Pay · Google Pay
          </button>
          <button
            type="button"
            onClick={() => {
              setPaymentMethod("stripe_paypal");
              handleOpenCheckout("annual");
            }}
            className="rounded-[8px] border border-[#E3E2E8] bg-white px-2.5 py-1 hover:border-[#6E56FF]"
          >
            Stripe · PayPal
          </button>
          <button
            type="button"
            onClick={() => {
              setPaymentMethod("kaspi");
              handleOpenCheckout("annual");
            }}
            className="rounded-[8px] border border-[#E3E2E8] bg-white px-2.5 py-1 hover:border-[#6E56FF]"
          >
            Kaspi QR / Kaspi Gold
          </button>
        </div>
      </div>

      {/* WHY THEY COME BACK TOMORROW */}
      <div className="mt-10">
        <p className="text-[13px] font-semibold tracking-[0.06em] text-[#55545C] uppercase">
          WHY THEY COME BACK TOMORROW
        </p>

        <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
          {RETENTION_DRIVERS.map((item) => (
            <div key={item.title} className="rounded-[16px] bg-[#F6F6F8] p-5">
              <h4 className="text-[16px] leading-[22px] font-bold text-[#111014]">
                {item.title}
              </h4>
              <p className="mt-2 text-[14px] leading-[20px] font-normal text-[#6B6A73]">
                {item.desc}
              </p>
            </div>
          ))}

          <div className="rounded-[16px] bg-[#F4F2FF] p-5">
            <p className="tabular-nums text-[32px] leading-[36px] font-extrabold text-[#6E56FF]">
              62%
            </p>
            <p className="mt-2 text-[14px] leading-[20px] font-medium text-[#55545C]">
              first-rebill survival target
            </p>
          </div>
        </div>

        <p className="mt-6 text-[13px] leading-[20px] text-[#6B6A73]">
          Free scan shows the dollar leak; fixes, ledger and alerts are Pro.
          Anchors: Rocket Lawyer $34.99/mo or $149–$349/yr; Bonsai $25/mo;
          Levels.fyi negotiation $650+.
        </p>
      </div>

      {checkoutModal}
    </section>
  );
}