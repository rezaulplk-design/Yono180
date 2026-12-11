import { useEffect, useRef, useState } from 'react';

interface LoginGateProps {
  onLogin: (email: string, mobile: string) => void;
  onOpenAdmin: () => void;
}

const EMAIL_REGEX = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;

export function LoginGate({ onLogin, onOpenAdmin }: LoginGateProps) {
  const [email, setEmail] = useState('');
  const [mobile, setMobile] = useState('');
  const [emailError, setEmailError] = useState('');
  const [mobileError, setMobileError] = useState('');
  const logoTapCountRef = useRef(0);
  const logoTapTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (logoTapTimerRef.current) window.clearTimeout(logoTapTimerRef.current);
    };
  }, []);

  const handleLogoTap = () => {
    logoTapCountRef.current += 1;
    if (logoTapTimerRef.current) window.clearTimeout(logoTapTimerRef.current);

    if (logoTapCountRef.current >= 3) {
      logoTapCountRef.current = 0;
      onOpenAdmin();
      return;
    }

    logoTapTimerRef.current = window.setTimeout(() => {
      logoTapCountRef.current = 0;
    }, 1600);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanEmail = email.trim();
    const cleanMobile = mobile.replace(/\D/g, '');

    let valid = true;

    if (!cleanEmail) {
      setEmailError('Email ID is mandatory.');
      valid = false;
    } else if (!EMAIL_REGEX.test(cleanEmail)) {
      setEmailError('Enter a valid Email ID (e.g. player@example.com).');
      valid = false;
    } else {
      setEmailError('');
    }

    if (!cleanMobile) {
      setMobileError('Mobile number is mandatory.');
      valid = false;
    } else if (cleanMobile.length !== 10) {
      setMobileError('Enter a valid 10-digit mobile number.');
      valid = false;
    } else {
      setMobileError('');
    }

    if (!valid) return;
    onLogin(cleanEmail, cleanMobile);
  };

  return (
    <div className="min-h-screen flex flex-col items-center justify-center px-4 py-10">
      <div className="glass-panel rounded-3xl max-w-md w-full p-7 sm:p-8 border border-emerald-500/20">
        {/* Clean Brand Identity (3-Click Yono180 Logo opens Admin Login) */}
        <button
          type="button"
          onClick={handleLogoTap}
          className="w-full text-left flex items-center gap-3.5 pb-5 border-b border-emerald-500/15 select-none cursor-default focus:outline-none"
        >
          <div
            className="w-11 h-11 rounded-xl bg-gradient-to-br from-emerald-500/25 to-amber-500/20 border border-amber-400/40 flex items-center justify-center shrink-0"
            aria-hidden="true"
          >
            <svg viewBox="0 0 32 32" className="w-6 h-6">
              <path
                d="M16 3L27 9.5v13L16 29 5 22.5v-13L16 3z"
                fill="none"
                stroke="#fbbf24"
                strokeWidth="1.8"
              />
              <path
                d="M11 11l5 7 5-7M16 18v6"
                fill="none"
                stroke="#34d399"
                strokeWidth="2.2"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </div>
          <div>
            <h1 className="font-display text-2xl font-bold tracking-wider text-white">
              Yono180
            </h1>
            <p className="text-xs text-emerald-200/65 mt-0.5">
              Private Slot Lounge
            </p>
          </div>
        </button>

        <div className="mt-6">
          <h2 className="font-display text-lg font-bold text-white">Player Sign In</h2>
          <p className="text-xs text-emerald-200/70 mt-1 leading-relaxed">
            Enter your Email ID and 10-digit Mobile Number to access your Account ID and Wallet.
          </p>
        </div>

        <form onSubmit={handleSubmit} noValidate className="mt-5 space-y-4">
          <div>
            <label
              htmlFor="loginEmailInput"
              className="block text-xs font-semibold text-emerald-200/90 mb-1.5"
            >
              Email ID <span className="text-rose-400">*</span>
            </label>
            <input
              id="loginEmailInput"
              type="email"
              value={email}
              onChange={(e) => {
                setEmail(e.target.value);
                if (emailError) setEmailError('');
              }}
              placeholder="player@example.com"
              autoComplete="email"
              required
              className={`w-full bg-slate-950/90 border rounded-xl px-3.5 py-3 text-sm text-white placeholder-emerald-400/30 focus:outline-none ${
                emailError
                  ? 'border-rose-400 focus:border-rose-400'
                  : 'border-emerald-500/25 focus:border-emerald-400'
              }`}
            />
            {emailError && (
              <p className="text-xs font-medium text-rose-300 mt-1.5">{emailError}</p>
            )}
          </div>

          <div>
            <label
              htmlFor="loginMobileInput"
              className="block text-xs font-semibold text-emerald-200/90 mb-1.5"
            >
              Mobile Number (10 Digits) <span className="text-rose-400">*</span>
            </label>
            <div className="relative flex items-center">
              <span className="absolute left-3.5 text-xs font-mono-tabular font-semibold text-emerald-300/70 pointer-events-none">
                +91
              </span>
              <input
                id="loginMobileInput"
                type="tel"
                inputMode="numeric"
                maxLength={10}
                value={mobile}
                onChange={(e) => {
                  const digitsOnly = e.target.value.replace(/\D/g, '').slice(0, 10);
                  setMobile(digitsOnly);
                  if (mobileError) setMobileError('');
                }}
                placeholder="9876543210"
                autoComplete="tel-national"
                required
                className={`w-full bg-slate-950/90 border rounded-xl pl-12 pr-3.5 py-3 text-sm font-mono-tabular text-white placeholder-emerald-400/30 focus:outline-none ${
                  mobileError
                    ? 'border-rose-400 focus:border-rose-400'
                    : 'border-emerald-500/25 focus:border-emerald-400'
                }`}
              />
            </div>
            {mobileError && (
              <p className="text-xs font-medium text-rose-300 mt-1.5">{mobileError}</p>
            )}
          </div>

          <button
            type="submit"
            className="btn-spin w-full py-3.5 rounded-xl text-white font-bold text-sm tracking-wide cursor-pointer mt-2"
          >
            Enter Lounge
          </button>
        </form>
      </div>
    </div>
  );
}
