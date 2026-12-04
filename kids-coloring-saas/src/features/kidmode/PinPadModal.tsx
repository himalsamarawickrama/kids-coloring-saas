import React, { useState } from 'react';
import { Delete, Lock, ShieldCheck, X } from 'lucide-react';

interface PinPadModalProps {
  mode: 'setup' | 'unlock';
  title?: string;
  subtitle?: string;
  onSuccess: (pin: string) => Promise<boolean> | boolean;
  onClose: () => void;
}

export const PinPadModal: React.FC<PinPadModalProps> = ({
  mode,
  title,
  subtitle,
  onSuccess,
  onClose,
}) => {
  const [pin, setPin] = useState('');
  const [confirmPin, setConfirmPin] = useState('');
  const [step, setStep] = useState<'enter' | 'confirm'>('enter');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const activeValue = step === 'enter' ? pin : confirmPin;

  const handleDigit = async (digit: string) => {
    if (busy || activeValue.length >= 4) return;
    setError(null);

    const next = activeValue + digit;
    if (step === 'enter') {
      setPin(next);
    } else {
      setConfirmPin(next);
    }

    if (next.length === 4) {
      if (mode === 'setup' && step === 'enter') {
        setTimeout(() => setStep('confirm'), 150);
        return;
      }

      if (mode === 'setup' && step === 'confirm') {
        if (next !== pin) {
          setError('PINs do not match. Try again.');
          setPin('');
          setConfirmPin('');
          setStep('enter');
          return;
        }
      }

      setBusy(true);
      const valid = await onSuccess(next);
      setBusy(false);

      if (!valid) {
        setError('Incorrect PIN. Ask a grown-up to try again.');
        setPin('');
        setConfirmPin('');
        setStep('enter');
      }
    }
  };

  const handleBackspace = () => {
    if (busy) return;
    setError(null);
    if (step === 'enter') {
      setPin((p) => p.slice(0, -1));
    } else {
      setConfirmPin((p) => p.slice(0, -1));
    }
  };

  const heading =
    title ??
    (mode === 'setup'
      ? step === 'enter'
        ? 'Create Parent PIN'
        : 'Confirm Parent PIN'
      : 'Parent PIN Required');

  const subheading =
    subtitle ??
    (mode === 'setup'
      ? 'Set a 4-digit PIN to lock and unlock Kid Mode.'
      : 'Enter your 4-digit Parent PIN to exit Kid Mode.');

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 p-4 backdrop-blur-sm">
      <div className="w-full max-w-sm rounded-3xl bg-white p-6 text-slate-900 shadow-2xl">
        <div className="flex items-start justify-between">
          <div className="flex items-center gap-2.5">
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-purple-100 text-purple-600">
              {mode === 'setup' ? <ShieldCheck className="h-6 w-6" /> : <Lock className="h-6 w-6" />}
            </div>
            <div>
              <h2 className="text-lg font-extrabold text-slate-900">{heading}</h2>
              <p className="text-xs text-slate-500">{subheading}</p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close PIN dialog"
            className="flex h-11 w-11 items-center justify-center rounded-full bg-slate-100 text-slate-600 hover:bg-slate-200"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="my-6 flex justify-center gap-4">
          {[0, 1, 2, 3].map((idx) => {
            const filled = idx < activeValue.length;
            return (
              <div
                key={idx}
                className={`h-5 w-5 rounded-full border-2 transition-all ${
                  filled
                    ? 'scale-110 border-purple-600 bg-purple-600'
                    : 'border-slate-300 bg-slate-100'
                }`}
              />
            );
          })}
        </div>

        {error && (
          <p className="mb-4 rounded-xl bg-rose-50 px-3 py-2 text-center text-xs font-semibold text-rose-600">
            {error}
          </p>
        )}

        <div className="grid grid-cols-3 gap-3">
          {['1', '2', '3', '4', '5', '6', '7', '8', '9'].map((digit) => (
            <button
              key={digit}
              type="button"
              onClick={() => handleDigit(digit)}
              className="flex h-16 items-center justify-center rounded-2xl bg-slate-100 text-2xl font-extrabold text-slate-800 transition active:scale-95 active:bg-purple-100"
            >
              {digit}
            </button>
          ))}

          <div />

          <button
            type="button"
            onClick={() => handleDigit('0')}
            className="flex h-16 items-center justify-center rounded-2xl bg-slate-100 text-2xl font-extrabold text-slate-800 transition active:scale-95 active:bg-purple-100"
          >
            0
          </button>

          <button
            type="button"
            onClick={handleBackspace}
            aria-label="Delete digit"
            className="flex h-16 items-center justify-center rounded-2xl bg-slate-200 text-slate-700 transition active:scale-95"
          >
            <Delete className="h-6 w-6" />
          </button>
        </div>
      </div>
    </div>
  );
};