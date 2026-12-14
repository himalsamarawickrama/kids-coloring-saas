import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { CheckCircle2, CreditCard, Lock, ShieldCheck, X } from 'lucide-react';
import { colorJoyApi } from '../api/client';
import { useAppStore } from '../context/AppContext';
import { initializePaddleV2, type PaddleV2 } from '../integrations/paddle';

const PADDLE_TOKEN = import.meta.env.VITE_PADDLE_CLIENT_TOKEN || '';
const PADDLE_PRICE_IDS = {
  MONTHLY: import.meta.env.VITE_PADDLE_MONTHLY_PRICE_ID || 'pri_01m90pdv110sym4ehpf4r0j80c',
  YEARLY: import.meta.env.VITE_PADDLE_YEARLY_PRICE_ID || 'pri_01m90pg9q1ke3q472nzxy9qbcy',
};

export const PricingPage: React.FC = () => {
  const { user, refreshUserProfile } = useAppStore();
  const navigate = useNavigate();
  const [paddle, setPaddle] = useState<PaddleV2 | null>(null);
  const [loadingPlan, setLoadingPlan] = useState<'MONTHLY' | 'YEARLY' | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [selectedPlan, setSelectedPlan] = useState<'MONTHLY' | 'YEARLY' | null>(() => {
    const checkout = new URLSearchParams(window.location.search).get('checkout');
    if (checkout === 'monthly') return 'MONTHLY';
    if (checkout === 'yearly') return 'YEARLY';
    return null;
  });
  const [mathAnswer, setMathAnswer] = useState('');
  const [gateError, setGateError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    initializePaddleV2(PADDLE_TOKEN, async (event) => {
      if (event.name !== 'checkout.completed' || !active) return;

      for (let attempt = 0; attempt < 5; attempt += 1) {
        try {
          const profile = await refreshUserProfile();
          if (profile.subscriptionStatus === 'ACTIVE' || profile.subscriptionStatus === 'TRIALING') {
            if (active) setErrorMsg(null);
            return;
          }
        } catch {
          if (attempt === 4 && active) {
            setErrorMsg('Payment completed, but subscription confirmation is still processing. Please refresh shortly.');
            return;
          }
        }

        if (attempt < 4) {
          await new Promise((resolve) => window.setTimeout(resolve, 1500));
        }
      }

      if (active) {
        setErrorMsg('Payment completed, but subscription confirmation is still processing. Please refresh shortly.');
      }
    })
      .then((instance) => {
        if (active) setPaddle(instance);
      })
      .catch((error: unknown) => {
        if (active) {
          setErrorMsg(error instanceof Error ? error.message : 'Unable to initialize Paddle checkout.');
        }
      });

    return () => {
      active = false;
    };
  }, [refreshUserProfile]);

  const openPlanGate = (plan: 'MONTHLY' | 'YEARLY') => {
    setSelectedPlan(plan);
    setMathAnswer('');
    setGateError(null);
  };

  const closePlanGate = () => {
    if (loadingPlan) return;
    setSelectedPlan(null);
    setMathAnswer('');
    setGateError(null);
  };

  const handleCheckout = async (plan: 'MONTHLY' | 'YEARLY') => {
    setErrorMsg(null);
    if (!user) {
      setErrorMsg('Please sign in as a parent before opening checkout.');
      return;
    }
    if (!paddle) {
      setErrorMsg('Paddle checkout is not ready yet. Please try again in a moment.');
      return;
    }

    setLoadingPlan(plan);
    try {
      paddle.Checkout.open({
        items: [{ priceId: PADDLE_PRICE_IDS[plan], quantity: 1 }],
        customer: { email: user.email },
        customData: { userId: String(user.id) },
      });
    } catch (err: unknown) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to open Paddle checkout');
    } finally {
      setLoadingPlan(null);
    }
  };

  const handleContinue = async () => {
    if (!selectedPlan) return;
    if (mathAnswer.trim() !== '12') {
      setGateError('Please answer the grown-up check to continue.');
      return;
    }
    if (!user) {
      sessionStorage.setItem(
        'colorjoy_pending_checkout_plan',
        selectedPlan === 'MONTHLY' ? 'monthly' : 'yearly',
      );
      setSelectedPlan(null);
      navigate('/account');
      return;
    }

    setGateError(null);
    const planToCheckout = selectedPlan;
    setSelectedPlan(null);
    navigate('/pricing', { replace: true });
    await handleCheckout(planToCheckout);
  };

  const handleManageBilling = async () => {
    try {
      const { url } = await colorJoyApi.createBillingPortal();
      const portalUrl = new URL(url, window.location.origin);
      if (portalUrl.protocol !== 'https:' || portalUrl.origin === window.location.origin) {
        throw new Error('The Paddle billing portal is not available for this subscription yet.');
      }
      window.location.assign(portalUrl.href);
    } catch (err: unknown) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to open the Paddle billing portal.');
    }
  };

  return (
    <div className="mx-auto max-w-4xl px-4 py-12">
      <div className="text-center">
        <div className="mb-3 inline-flex items-center gap-2 rounded-full bg-emerald-100 px-4 py-1.5 text-xs font-extrabold text-emerald-800">
          <ShieldCheck className="h-4 w-4" />
          <span>No Dark Patterns • Cancel Anytime in 2 Clicks</span>
        </div>
        <h1 className="text-3xl font-black text-slate-900 md:text-5xl">
          Simple, Transparent Plans
        </h1>
        <p className="mt-3 text-base text-slate-600">
          Unlock the entire library of interactive coloring books and printable PDF packs.
        </p>
      </div>

      {errorMsg && (
        <div className="mt-6 rounded-2xl border border-rose-200 bg-rose-50 p-4 text-center text-sm font-bold text-rose-700">
          {errorMsg}
        </div>
      )}

      {(user?.subscriptionStatus === 'ACTIVE' || user?.subscriptionStatus === 'TRIALING') && (
        <div className="mt-8 flex flex-wrap items-center justify-between gap-4 rounded-3xl border border-emerald-200 bg-emerald-50 p-6">
          <div>
            <p className="text-sm font-extrabold text-emerald-900">
              Active Membership ({user.plan === 'YEARLY' ? '$29.99/year' : '$4.99/month'})
            </p>
            <p className="text-xs text-emerald-700">
              All coloring books and printable PDFs are unlocked for your family.
            </p>
          </div>
          <button
            type="button"
            onClick={handleManageBilling}
            className="flex h-12 items-center gap-1.5 rounded-2xl bg-white px-4 text-xs font-extrabold text-slate-800 shadow-xs hover:bg-slate-50"
          >
            <CreditCard className="h-4 w-4 text-purple-600" />
            <span>Manage / Cancel Subscription</span>
          </button>
        </div>
      )}

      <div className="mt-10 grid gap-8 md:grid-cols-2">
        {/* Monthly */}
        <div className="flex flex-col justify-between rounded-[2rem] bg-white p-8 shadow-sm">
          <div>
            <h2 className="text-lg font-extrabold text-slate-500">Monthly Plan</h2>
            <div className="mt-3 flex items-baseline gap-1">
              <span className="text-5xl font-black text-slate-900">$4.99</span>
              <span className="text-sm font-bold text-slate-500">/ month</span>
            </div>
            <p className="mt-2 text-xs text-slate-500">Billed monthly. Cancel anytime in 2 clicks.</p>

            <ul className="mt-6 space-y-3 text-sm text-slate-700">
              <li className="flex items-center gap-2.5">
                <CheckCircle2 className="h-5 w-5 text-emerald-500" /> Full access to all coloring books
              </li>
              <li className="flex items-center gap-2.5">
                <CheckCircle2 className="h-5 w-5 text-emerald-500" /> Unlimited printable PDF downloads
              </li>
              <li className="flex items-center gap-2.5">
                <CheckCircle2 className="h-5 w-5 text-emerald-500" /> PIN-locked Kid Mode on any device
              </li>
              <li className="flex items-center gap-2.5">
                <CheckCircle2 className="h-5 w-5 text-emerald-500" /> Zero ads & zero child tracking
              </li>
            </ul>
          </div>

          <button
            type="button"
            disabled={loadingPlan !== null}
            onClick={() => openPlanGate('MONTHLY')}
            className="mt-8 h-14 w-full rounded-2xl bg-sky-500 text-base font-extrabold text-white shadow transition hover:bg-sky-600 disabled:opacity-50"
          >
            {loadingPlan === 'MONTHLY' ? 'Opening Checkout...' : 'Start Monthly ($4.99/mo)'}
          </button>
        </div>

        {/* Yearly */}
        <div className="relative flex flex-col justify-between rounded-[2rem] border-2 border-purple-500 bg-white p-8 shadow-md">
          <span className="absolute -top-3.5 right-6 rounded-full bg-amber-300 px-4 py-1 text-xs font-black text-slate-900 shadow-xs">
            BEST VALUE • FOUNDING PARENT
          </span>
          <div>
            <h2 className="text-lg font-extrabold text-purple-600">Yearly Founding Parent</h2>
            <div className="mt-3 flex items-baseline gap-1">
              <span className="text-5xl font-black text-slate-900">$29.99</span>
              <span className="text-sm font-bold text-slate-500">/ year</span>
            </div>
            <p className="mt-2 text-xs font-bold text-purple-600">
              $2.49/month • Save 50% — 7-Day Free Trial
            </p>

            <ul className="mt-6 space-y-3 text-sm text-slate-700">
              <li className="flex items-center gap-2.5">
                <CheckCircle2 className="h-5 w-5 text-purple-600" /> Everything in the Monthly Plan
              </li>
              <li className="flex items-center gap-2.5">
                <CheckCircle2 className="h-5 w-5 text-purple-600" /> Weekly new illustrations & seasonal packs
              </li>
              <li className="flex items-center gap-2.5">
                <CheckCircle2 className="h-5 w-5 text-purple-600" /> Save artworks across tablet & phone
              </li>
              <li className="flex items-center gap-2.5">
                <CheckCircle2 className="h-5 w-5 text-purple-600" /> Founding Parent price locked in
              </li>
            </ul>
          </div>

          <button
            type="button"
            disabled={loadingPlan !== null}
            onClick={() => openPlanGate('YEARLY')}
            className="mt-8 h-14 w-full rounded-2xl bg-purple-600 text-base font-extrabold text-white shadow-lg transition hover:bg-purple-700 disabled:opacity-50"
          >
            {loadingPlan === 'YEARLY' ? 'Opening Checkout...' : 'Start Founding Year ($29.99/yr)'}
          </button>
        </div>
      </div>

      <section className="mt-12 rounded-[2rem] bg-white p-6 shadow-sm md:p-8">
        <h2 className="text-xl font-black text-slate-900">Parent questions</h2>
        <div className="mt-4 grid gap-3 md:grid-cols-3">
          <details className="rounded-2xl bg-slate-50 px-4">
            <summary className="flex min-h-12 cursor-pointer items-center text-sm font-extrabold text-slate-800">
              Cancel anytime in 2 clicks
            </summary>
            <p className="pb-4 text-xs leading-relaxed text-slate-600">
              Use Manage / Cancel Subscription from this page. Cancellation is designed to be clear and quick.
            </p>
          </details>
          <details className="rounded-2xl bg-slate-50 px-4">
            <summary className="flex min-h-12 cursor-pointer items-center text-sm font-extrabold text-slate-800">
              COPPA kid-safe
            </summary>
            <p className="pb-4 text-xs leading-relaxed text-slate-600">
              Kids use PIN-protected modes without entering personal information. Zero child tracking and no ads.
            </p>
          </details>
          <details className="rounded-2xl bg-slate-50 px-4">
            <summary className="flex min-h-12 cursor-pointer items-center text-sm font-extrabold text-slate-800">
              Works on all devices
            </summary>
            <p className="pb-4 text-xs leading-relaxed text-slate-600">
              Use Color Joy on modern phones, tablets, laptops, and desktop browsers for the whole family.
            </p>
          </details>
        </div>
      </section>

      {selectedPlan && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 p-4 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-labelledby="parent-check-title"
        >
          <div className="w-full max-w-md rounded-[2rem] bg-white p-6 shadow-2xl md:p-8">
            <div className="flex items-start justify-between gap-4">
              <div className="flex items-center gap-3">
                <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-purple-100 text-purple-700">
                  <Lock className="h-6 w-6" />
                </div>
                <div>
                  <h2 id="parent-check-title" className="text-xl font-black text-slate-900">
                    Grown-up check
                  </h2>
                  <p className="mt-1 text-xs text-slate-500">
                    Please confirm before continuing to payment.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={closePlanGate}
                aria-label="Close checkout dialog"
                className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-slate-100 text-slate-600 hover:bg-slate-200"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="mt-6 rounded-2xl bg-purple-50 p-5">
              <p className="text-xs font-extrabold uppercase tracking-wider text-purple-700">
                Simple parent check
              </p>
              <label htmlFor="grown-up-answer" className="mt-2 block text-2xl font-black text-slate-900">
                7 + 5 = ?
              </label>
              <input
                id="grown-up-answer"
                type="number"
                inputMode="numeric"
                value={mathAnswer}
                onChange={(event) => {
                  setMathAnswer(event.target.value);
                  setGateError(null);
                }}
                onKeyDown={(event) => {
                  if (event.key === 'Enter') void handleContinue();
                }}
                autoFocus
                className="mt-4 h-14 w-full rounded-2xl border border-purple-200 bg-white px-4 text-lg font-bold text-slate-900 outline-none focus:border-purple-500"
              />
            </div>

            {gateError && (
              <p className="mt-4 rounded-xl bg-rose-50 p-3 text-sm font-bold text-rose-700">
                {gateError}
              </p>
            )}

            <div className="mt-6 flex gap-3">
              <button
                type="button"
                onClick={closePlanGate}
                disabled={loadingPlan !== null}
                className="h-12 flex-1 rounded-2xl border border-slate-200 text-sm font-extrabold text-slate-700 hover:bg-slate-50 disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => void handleContinue()}
                disabled={loadingPlan !== null}
                className="h-12 flex-[1.4] rounded-2xl bg-purple-600 text-sm font-extrabold text-white hover:bg-purple-700 disabled:opacity-50"
              >
                {loadingPlan ? 'Opening Checkout...' : 'Continue to Checkout'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};