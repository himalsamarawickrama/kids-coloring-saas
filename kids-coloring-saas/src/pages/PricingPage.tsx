import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { initializePaddle, type Paddle } from '@paddle/paddle-js';
import { CheckCircle2, CreditCard, ShieldCheck } from 'lucide-react';
import { colorJoyApi } from '../api/client';
import { useAppStore } from '../context/AppContext';

const PADDLE_TOKEN = import.meta.env.VITE_PADDLE_CLIENT_TOKEN || '';

export const PricingPage: React.FC = () => {
  const { user, backendConnected, subscribePlan, cancelSubscription } = useAppStore();
  const navigate = useNavigate();
  const [paddle, setPaddle] = useState<Paddle | undefined>();
  const [loadingPlan, setLoadingPlan] = useState<'MONTHLY' | 'YEARLY' | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    if (PADDLE_TOKEN && PADDLE_TOKEN !== 'YOUR_PADDLE_CLIENT_TOKEN') {
      initializePaddle({
        environment: PADDLE_TOKEN.startsWith('live_') ? 'production' : 'sandbox',
        token: PADDLE_TOKEN,
      }).then((instance) => {
        if (instance) setPaddle(instance);
      });
    }
  }, []);

  const handleSelectPlan = async (plan: 'MONTHLY' | 'YEARLY') => {
    setErrorMsg(null);

    if (!user) {
      navigate('/account');
      return;
    }

    if (!backendConnected) {
      await subscribePlan(plan);
      navigate('/library');
      return;
    }

    setLoadingPlan(plan);
    try {
      const cfg = await colorJoyApi.createCheckout(plan);
      if (cfg.mode === 'demo' || !paddle) {
        // Fallback when Paddle Sandbox/Live keys are still placeholders
        await subscribePlan(plan);
        navigate('/library');
      } else {
        paddle.Checkout.open({
          items: [{ priceId: cfg.priceId, quantity: 1 }],
          customer: { email: cfg.customerEmail },
          customData: cfg.customData,
          settings: {
            displayMode: 'overlay',
            theme: 'light',
            successUrl: cfg.successUrl,
          },
        });
      }
    } catch (err: unknown) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to open Paddle checkout');
    } finally {
      setLoadingPlan(null);
    }
  };

  const handleManageBilling = async () => {
    try {
      const { url } = await colorJoyApi.createBillingPortal();
      if (url.startsWith('http') && !url.includes('localhost:5173/pricing')) {
        window.location.href = url;
        return;
      }
    } catch {
      // Fallback for local simulated subscription
    }
    await cancelSubscription();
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

      {user?.subscriptionStatus === 'ACTIVE' && (
        <div className="mt-8 flex flex-wrap items-center justify-between gap-4 rounded-3xl border border-emerald-200 bg-emerald-50 p-6">
          <div>
            <p className="text-sm font-extrabold text-emerald-900">
              Active Membership ({user.plan === 'YEARLY' ? '$39.99/year' : '$5.99/month'})
            </p>
            <p className="text-xs text-emerald-700">
              All coloring books and printable PDFs are unlocked for your family.
            </p>
          </div>
          <button
            type="button"
            onClick={handleManageBilling}
            className="flex items-center gap-1.5 rounded-2xl bg-white px-4 py-2.5 text-xs font-extrabold text-slate-800 shadow-xs hover:bg-slate-50"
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
              <span className="text-5xl font-black text-slate-900">$5.99</span>
              <span className="text-sm font-bold text-slate-500">/ month</span>
            </div>
            <p className="mt-2 text-xs text-slate-500">Billed monthly via Paddle. Cancel anytime.</p>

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
            onClick={() => handleSelectPlan('MONTHLY')}
            className="mt-8 h-14 w-full rounded-2xl bg-sky-500 text-base font-extrabold text-white shadow transition hover:bg-sky-600 disabled:opacity-50"
          >
            {loadingPlan === 'MONTHLY' ? 'Opening Checkout...' : 'Start Monthly ($5.99/mo)'}
          </button>
        </div>

        {/* Yearly */}
        <div className="relative flex flex-col justify-between rounded-[2rem] border-2 border-purple-500 bg-white p-8 shadow-md">
          <span className="absolute -top-3.5 right-6 rounded-full bg-amber-300 px-4 py-1 text-xs font-black text-slate-900 shadow-xs">
            BEST VALUE • SAVE 44%
          </span>
          <div>
            <h2 className="text-lg font-extrabold text-purple-600">Yearly Family Plan</h2>
            <div className="mt-3 flex items-baseline gap-1">
              <span className="text-5xl font-black text-slate-900">$39.99</span>
              <span className="text-sm font-bold text-slate-500">/ year</span>
            </div>
            <p className="mt-2 text-xs font-bold text-purple-600">
              Works out to just $3.33/month.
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
                <CheckCircle2 className="h-5 w-5 text-purple-600" /> 14-day no-questions-asked refund
              </li>
            </ul>
          </div>

          <button
            type="button"
            disabled={loadingPlan !== null}
            onClick={() => handleSelectPlan('YEARLY')}
            className="mt-8 h-14 w-full rounded-2xl bg-purple-600 text-base font-extrabold text-white shadow-lg transition hover:bg-purple-700 disabled:opacity-50"
          >
            {loadingPlan === 'YEARLY' ? 'Opening Checkout...' : 'Start Yearly ($39.99/yr)'}
          </button>
        </div>
      </div>
    </div>
  );
};