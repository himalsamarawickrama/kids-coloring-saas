import React, { useState } from 'react';
import { GoogleLogin, GoogleOAuthProvider } from '@react-oauth/google';
import { useNavigate } from 'react-router-dom';
import { Lock, ShieldCheck, UserCheck } from 'lucide-react';
import { useAppStore } from '../context/AppContext';
import { PinPadModal } from '../features/kidmode/PinPadModal';
import { hasParentPin, saveParentPin } from '../features/kidmode/pinStorage';
import { ChildPersonalizationCard } from '../features/personalization/ChildPersonalizationCard';

const GOOGLE_CLIENT_ID = import.meta.env.VITE_GOOGLE_CLIENT_ID || '';

export const AccountPage: React.FC = () => {
  const { user, backendConnected, loginParent, loginWithGoogle, logout } = useAppStore();
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [isRegister, setIsRegister] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [showPinModal, setShowPinModal] = useState(false);
  const [pinConfigured, setPinConfigured] = useState(() => hasParentPin());

  const continuePendingCheckout = () => {
    const plan = sessionStorage.getItem('colorjoy_pending_checkout_plan');
    if (plan !== 'monthly' && plan !== 'yearly') return;
    sessionStorage.removeItem('colorjoy_pending_checkout_plan');
    navigate(`/pricing?checkout=${plan}`, { replace: true });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setLoading(true);
    try {
      await loginParent(email.trim(), password, isRegister);
      continuePendingCheckout();
    } catch (err: unknown) {
      setErrorMsg(err instanceof Error ? err.message : 'Authentication failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="mx-auto max-w-lg px-4 py-12">
      {!user ? (
        <div className="rounded-[2rem] bg-white p-8 shadow-sm">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-purple-100 text-purple-600">
                <UserCheck className="h-6 w-6" />
              </div>
              <div>
                <h1 className="text-2xl font-black text-slate-900">
                  {isRegister ? 'Create Parent Account' : 'Parent Sign In'}
                </h1>
                <p className="text-xs text-slate-500">
                  Only grown-ups need an account. Kids never enter emails or passwords.
                </p>
              </div>
            </div>

            <span
              className={`rounded-full px-2.5 py-1 text-[11px] font-extrabold ${
                backendConnected
                  ? 'bg-emerald-100 text-emerald-800'
                  : 'bg-amber-100 text-amber-800'
              }`}
            >
              {backendConnected ? 'API Live' : 'API Offline'}
            </span>
          </div>

          {errorMsg && (
            <div className="mt-4 rounded-xl bg-rose-50 p-3 text-xs font-bold text-rose-700">
              {errorMsg}
            </div>
          )}

          {GOOGLE_CLIENT_ID && GOOGLE_CLIENT_ID !== 'YOUR_GOOGLE_CLIENT_ID' && (
            <div className="mt-6 flex flex-col items-center">
              <GoogleOAuthProvider clientId={GOOGLE_CLIENT_ID}>
                <GoogleLogin
                  onSuccess={async (cred) => {
                    if (!cred.credential) return;
                    setErrorMsg(null);
                    try {
                      await loginWithGoogle(cred.credential);
                      continuePendingCheckout();
                    } catch (err: unknown) {
                      setErrorMsg(err instanceof Error ? err.message : 'Google sign-in failed');
                    }
                  }}
                  onError={() => setErrorMsg('Google sign-in popup failed')}
                  shape="pill"
                  size="large"
                  width="320"
                />
              </GoogleOAuthProvider>
              <div className="my-4 flex w-full items-center gap-3 text-xs font-bold text-slate-400">
                <div className="h-px flex-1 bg-slate-200" />
                <span>OR WITH EMAIL</span>
                <div className="h-px flex-1 bg-slate-200" />
              </div>
            </div>
          )}

          <form onSubmit={handleSubmit} className="mt-4 space-y-4">
            <div>
              <label className="block text-xs font-extrabold text-slate-700">Parent Email</label>
              <input
                type="email"
                required
                placeholder="parent@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="mt-1 h-12 w-full rounded-2xl border border-slate-200 px-4 text-sm outline-none focus:border-purple-500"
              />
            </div>

            <div>
              <label className="block text-xs font-extrabold text-slate-700">
                Password (min 8 chars)
              </label>
              <input
                type="password"
                required
                minLength={8}
                placeholder="â€¢â€¢â€¢â€¢â€¢â€¢â€¢â€¢"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="mt-1 h-12 w-full rounded-2xl border border-slate-200 px-4 text-sm outline-none focus:border-purple-500"
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="h-13 w-full rounded-2xl bg-purple-600 text-sm font-extrabold text-white shadow transition hover:bg-purple-700 disabled:opacity-50"
            >
              {loading ? 'Please wait...' : isRegister ? 'Create Account' : 'Sign In'}
            </button>
          </form>

          <button
            type="button"
            onClick={() => {
              setIsRegister(!isRegister);
              setErrorMsg(null);
            }}
            className="mt-4 w-full text-center text-xs font-bold text-purple-600 hover:underline"
          >
            {isRegister
              ? 'Already have a parent account? Sign In'
              : 'Need a parent account? Create one'}
          </button>
        </div>
      ) : (
        <div className="rounded-[2rem] bg-white p-8 shadow-sm">
          <h1 className="text-2xl font-black text-slate-900">Parent Settings</h1>
          <p className="mt-1 text-sm text-slate-600">
            Signed in as <strong>{user.email}</strong> ({user.role})
          </p>

          <div className="mt-6 rounded-2xl bg-purple-50 p-5">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <Lock className="h-6 w-6 text-purple-600" />
                <div>
                  <h2 className="text-sm font-extrabold text-slate-900">Kid Mode Parent PIN</h2>
                  <p className="text-xs text-slate-600">
                    {pinConfigured
                      ? '4-digit PIN is active. Required to exit Kid Mode.'
                      : 'Not set yet. Create a 4-digit PIN to lock Kid Mode.'}
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setShowPinModal(true)}
                className="rounded-xl bg-purple-600 px-4 py-2.5 text-xs font-extrabold text-white hover:bg-purple-700"
              >
                {pinConfigured ? 'Change PIN' : 'Set PIN'}
              </button>
            </div>
          </div>

          <ChildPersonalizationCard />

          <div className="mt-6 flex items-center gap-2 text-xs font-bold text-emerald-700">
            <ShieldCheck className="h-4 w-4" />
            <span>COPPA & GDPR-K Protected: Zero child personal data stored.</span>
          </div>

          <button
            type="button"
            onClick={() => logout()}
            className="mt-6 w-full rounded-2xl border border-slate-200 py-3 text-xs font-extrabold text-slate-600 hover:bg-slate-50"
          >
            Sign Out
          </button>
        </div>
      )}

      {showPinModal && (
        <PinPadModal
          mode="setup"
          onSuccess={async (pin) => {
            await saveParentPin(pin);
            setPinConfigured(true);
            setShowPinModal(false);
            return true;
          }}
          onClose={() => setShowPinModal(false)}
        />
      )}
    </div>
  );
};
