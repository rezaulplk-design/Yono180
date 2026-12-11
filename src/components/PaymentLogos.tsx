import { PaymentGateway } from '../types/arcade';

interface GatewayLogoProps {
  gateway: PaymentGateway;
  size?: 'sm' | 'md';
}

export function GatewayLogo({ gateway, size = 'md' }: GatewayLogoProps) {
  const boxClass = size === 'sm' ? 'w-7 h-7 rounded-lg' : 'w-10 h-10 rounded-xl';

  if (gateway === 'Paytm') {
    return (
      <div
        className={`${boxClass} bg-white flex items-center justify-center shrink-0 shadow-sm border border-sky-200 overflow-hidden`}
        aria-hidden="true"
      >
        <svg viewBox="0 0 40 40" className="w-full h-full p-1">
          <rect width="40" height="40" rx="8" fill="#ffffff" />
          <path d="M5 18h6.5c2.4 0 4 1.3 4 3.4 0 2.1-1.6 3.5-4 3.5H8.3v3.6H5V18zm3.3 4.4h2.8c.9 0 1.4-.4 1.4-1.1s-.5-1.1-1.4-1.1H8.3v2.2z" fill="#002970" />
          <path d="M16.4 20.5h3.1v4.4c0 .8.4 1.2 1.1 1.2.7 0 1.2-.5 1.2-1.4v-4.2h3.1v7.9h-3v-1c-.6.8-1.5 1.2-2.6 1.2-1.9 0-2.9-1.2-2.9-3.2v-4.9z" fill="#00BAF2" />
          <circle cx="31.5" cy="14" r="3" fill="#00BAF2" />
          <rect x="27" y="19" width="9" height="9.5" rx="2" fill="#002970" />
          <path d="M29.5 23.8l1.6 1.6 3-3.2" stroke="#00BAF2" strokeWidth="1.8" fill="none" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </div>
    );
  }

  if (gateway === 'PhonePe') {
    return (
      <div
        className={`${boxClass} bg-[#5F259F] flex items-center justify-center shrink-0 shadow-sm border border-purple-400/40`}
        aria-hidden="true"
      >
        <svg viewBox="0 0 40 40" className="w-full h-full p-1.5">
          <circle cx="20" cy="20" r="17" fill="#5F259F" />
          <path
            d="M14 14h12v2.4h-3.6v2.1c2.4.5 3.9 2.2 3.9 4.7 0 3.1-2.4 5.2-5.7 5.2-2.6 0-4.7-1.4-5.5-3.6l2.4-1c.5 1.3 1.6 2.1 3.1 2.1 1.8 0 3-1 3-2.6 0-1.6-1.2-2.5-3.3-2.5H17v-2.2h3v-2.2h-6V14z"
            fill="#ffffff"
          />
        </svg>
      </div>
    );
  }

  if (gateway === 'Google Pay') {
    return (
      <div
        className={`${boxClass} bg-white flex items-center justify-center shrink-0 shadow-sm border border-slate-200`}
        aria-hidden="true"
      >
        <svg viewBox="0 0 40 40" className="w-full h-full p-1.5">
          <path
            d="M32.6 20.3c0-.9-.1-1.8-.2-2.6H20v5h7.1c-.3 1.6-1.2 3-2.6 3.9v3.2h4.2c2.5-2.3 3.9-5.6 3.9-9.5z"
            fill="#4285F4"
          />
          <path
            d="M20 33c3.5 0 6.5-1.2 8.7-3.2l-4.2-3.2c-1.2.8-2.7 1.3-4.5 1.3-3.5 0-6.4-2.3-7.4-5.5H8.3v3.3C10.5 30.1 14.9 33 20 33z"
            fill="#34A853"
          />
          <path
            d="M12.6 22.4c-.3-.8-.4-1.6-.4-2.4s.2-1.7.4-2.4v-3.3H8.3C7.5 16 7 17.9 7 20s.5 4 1.3 5.7l4.3-3.3z"
            fill="#FBBC05"
          />
          <path
            d="M20 12.1c1.9 0 3.7.7 5 1.9l3.7-3.7C26.5 8.2 23.5 7 20 7 14.9 7 10.5 9.9 8.3 14.3l4.3 3.3c1-3.2 3.9-5.5 7.4-5.5z"
            fill="#EA4335"
          />
        </svg>
      </div>
    );
  }

  return (
    <div
      className={`${boxClass} bg-emerald-500/20 border border-emerald-400/40 flex items-center justify-center shrink-0 text-sm`}
      aria-hidden="true"
    >
      🏦
    </div>
  );
}
