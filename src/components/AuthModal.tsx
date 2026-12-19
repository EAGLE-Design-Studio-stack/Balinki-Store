import React, { useState } from 'react';
import { ArrowRight, ShieldCheck, Smartphone, X } from 'lucide-react';
import { BRAND_LOGO_URL } from '../data/seedData';

interface AuthModalProps {
  open: boolean;
  onClose: () => void;
  onVerifyOtpSuccess: (phone: string, fullName: string) => void;
  onGoogleSignIn: () => Promise<void>;
}

export const AuthModal: React.FC<AuthModalProps> = ({
  open,
  onClose,
  onVerifyOtpSuccess,
  onGoogleSignIn,
}) => {
  const [step, setStep] = useState<'phone' | 'otp'>('phone');
  const [phone, setPhone] = useState('');
  const [fullName, setFullName] = useState('');
  const [generatedOtp, setGeneratedOtp] = useState('');
  const [otpInput, setOtpInput] = useState('');
  const [error, setError] = useState('');
  const [loadingGoogle, setLoadingGoogle] = useState(false);

  if (!open) return null;

  const resetAndClose = () => {
    setStep('phone');
    setOtpInput('');
    setError('');
    onClose();
  };

  const handleSendOtp = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    const digits = phone.replace(/\D/g, '');
    if (digits.length !== 10) {
      setError('Enter a valid 10-digit Indian mobile number.');
      return;
    }
    const code = String(1000 + Math.floor(Math.random() * 9000));
    setGeneratedOtp(code);
    setOtpInput('');
    setStep('otp');
  };

  const handleVerifyOtp = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (otpInput.trim() !== generatedOtp) {
      setError('Incorrect OTP. Please enter the 4-digit verification code shown above.');
      return;
    }
    onVerifyOtpSuccess(phone.replace(/\D/g, ''), fullName.trim() || 'Valued Customer');
    resetAndClose();
  };

  const handleGoogle = async () => {
    setError('');
    setLoadingGoogle(true);
    try {
      await onGoogleSignIn();
      resetAndClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Google sign-in failed. Try Phone OTP instead.');
    } finally {
      setLoadingGoogle(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-zinc-950/50 backdrop-blur-[2px]">
      <div
        className="w-full max-w-md bg-white rounded-2xl border border-zinc-200 shadow-xl overflow-hidden"
        role="dialog"
        aria-modal="true"
        aria-labelledby="auth-modal-title"
      >
        <div className="flex items-center justify-between px-6 py-4 border-b border-orange-100">
          <div className="flex items-center gap-3">
            <img src={BRAND_LOGO_URL} alt="Balinki" className="h-9 w-auto object-contain" />
            <div>
              <h2 id="auth-modal-title" className="font-display text-base font-bold text-[#0B2A6B]">
                {step === 'phone' ? 'Login to Balinki' : 'Verify Mobile OTP'}
              </h2>
              <p className="text-[11px] text-zinc-500">
                Fast checkout &amp; live tracking
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={resetAndClose}
            className="w-8 h-8 rounded-lg flex items-center justify-center text-zinc-500 hover:bg-orange-50"
            aria-label="Close login modal"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-6 space-y-5">
          {step === 'phone' ? (
            <form onSubmit={handleSendOtp} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-zinc-700 mb-1.5">
                  Full Name (optional)
                </label>
                <input
                  type="text"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="e.g., Priya Sharma"
                  className="w-full h-11 px-3.5 rounded-xl border border-zinc-300 text-sm focus:outline-none focus:border-emerald-600"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-zinc-700 mb-1.5">
                  10-Digit Mobile Number
                </label>
                <div className="flex items-center h-11 rounded-xl border border-zinc-300 focus-within:border-emerald-600 overflow-hidden bg-white">
                  <span className="px-3 text-sm font-mono font-semibold text-zinc-600 border-r border-zinc-200 bg-zinc-50 h-full flex items-center">
                    +91
                  </span>
                  <input
                    type="tel"
                    required
                    maxLength={10}
                    value={phone}
                    onChange={(e) => setPhone(e.target.value.replace(/\D/g, '').slice(0, 10))}
                    placeholder="98765 43210"
                    className="flex-1 h-full px-3 text-sm font-mono tracking-wide focus:outline-none"
                  />
                </div>
              </div>

              {error && (
                <p className="text-xs text-red-700 bg-red-50 border border-red-200 rounded-lg px-3 py-2">
                  {error}
                </p>
              )}

              <button
                type="submit"
                className="w-full h-11 rounded-xl bg-[#F97316] text-white text-sm font-bold flex items-center justify-center gap-2 hover:bg-[#EA580C] transition-colors"
              >
                <Smartphone className="w-4 h-4" />
                <span>Send OTP</span>
              </button>
            </form>
          ) : (
            <form onSubmit={handleVerifyOtp} className="space-y-4">
              <div className="rounded-xl bg-emerald-50 border border-emerald-200 p-3.5 text-xs text-emerald-900">
                <div className="flex items-center gap-1.5 font-semibold mb-1">
                  <ShieldCheck className="w-4 h-4 text-emerald-700" />
                  Simulated OTP Sent to +91 {phone}
                </div>
                <p className="text-emerald-800">
                  Use verification code{' '}
                  <span className="font-mono font-bold text-sm tracking-widest bg-white px-2 py-0.5 rounded border border-emerald-200">
                    {generatedOtp}
                  </span>
                </p>
              </div>

              <div>
                <label className="block text-xs font-semibold text-zinc-700 mb-1.5">
                  Enter 4-Digit OTP
                </label>
                <input
                  type="text"
                  required
                  maxLength={4}
                  value={otpInput}
                  onChange={(e) => setOtpInput(e.target.value.replace(/\D/g, '').slice(0, 4))}
                  placeholder="• • • •"
                  className="w-full h-12 px-4 rounded-xl border border-zinc-300 text-center font-mono text-xl tracking-[0.5em] focus:outline-none focus:border-emerald-600"
                />
              </div>

              {error && (
                <p className="text-xs text-red-700 bg-red-50 border border-red-200 rounded-lg px-3 py-2">
                  {error}
                </p>
              )}

              <button
                type="submit"
                className="w-full h-11 rounded-xl bg-[#F97316] text-white text-sm font-bold flex items-center justify-center gap-2 hover:bg-[#EA580C] transition-colors"
              >
                <span>Verify &amp; Login</span>
                <ArrowRight className="w-4 h-4" />
              </button>

              <button
                type="button"
                onClick={() => {
                  setStep('phone');
                  setError('');
                }}
                className="w-full text-xs font-medium text-zinc-500 hover:text-zinc-900"
              >
                Change mobile number
              </button>
            </form>
          )}

          <div className="relative">
            <div className="absolute inset-0 flex items-center">
              <div className="w-full border-t border-zinc-200" />
            </div>
            <div className="relative flex justify-center text-[11px]">
              <span className="bg-white px-3 text-zinc-400 font-medium">or cloud sync account</span>
            </div>
          </div>

          <button
            type="button"
            onClick={handleGoogle}
            disabled={loadingGoogle}
            className="w-full h-11 rounded-xl border border-zinc-300 bg-white text-zinc-800 text-sm font-semibold hover:bg-zinc-50 disabled:opacity-60 transition-colors"
          >
            {loadingGoogle ? 'Connecting...' : 'Continue with Google'}
          </button>
        </div>
      </div>
    </div>
  );
};
