import { SCATTER_SYMBOL } from '../data/natureRooms';

interface WonderfulSymbolTileProps {
  symbol: string;
  isScatter?: boolean;
  isWin?: boolean;
  size?: 'sm' | 'lg';
}

interface TileMeta {
  label: string;
  bgClass: string;
  borderClass: string;
  labelColor: string;
}

const SYMBOL_META: Record<string, TileMeta> = {
  // Power of The Kraken II
  KRAKEN: {
    label: 'KRAKEN',
    bgClass: 'from-[#16314a] via-[#0e2236] to-[#081523]',
    borderClass: 'border-amber-300/50',
    labelColor: 'text-amber-200',
  },
  TRIDENT: {
    label: 'TRIDENT',
    bgClass: 'from-[#14354a] via-[#0d2638] to-[#081826]',
    borderClass: 'border-sky-300/40',
    labelColor: 'text-sky-200',
  },
  CHEST: {
    label: 'TREASURE',
    bgClass: 'from-[#282d3e] via-[#1a2030] to-[#101522]',
    borderClass: 'border-amber-300/45',
    labelColor: 'text-amber-200',
  },
  ANCHOR: {
    label: 'ANCHOR',
    bgClass: 'from-[#132f3f] via-[#0c212e] to-[#07151f]',
    borderClass: 'border-cyan-300/35',
    labelColor: 'text-cyan-200',
  },
  PEARL: {
    label: 'PEARL',
    bgClass: 'from-[#173645] via-[#0f2633] to-[#091924]',
    borderClass: 'border-teal-200/40',
    labelColor: 'text-teal-100',
  },

  // Jungle Delight
  PINEAPPLE: {
    label: 'KING FRUIT',
    bgClass: 'from-[#1f3b24] via-[#132918] to-[#0b1b0f]',
    borderClass: 'border-amber-300/45',
    labelColor: 'text-amber-200',
  },
  WATERMELON: {
    label: 'MELON',
    bgClass: 'from-[#173826] via-[#0f281b] to-[#091a11]',
    borderClass: 'border-rose-300/40',
    labelColor: 'text-rose-200',
  },
  HIBISCUS: {
    label: 'HIBISCUS',
    bgClass: 'from-[#1b3629] via-[#11261c] to-[#0a1811]',
    borderClass: 'border-pink-300/40',
    labelColor: 'text-pink-200',
  },
  COCONUT: {
    label: 'COCONUT',
    bgClass: 'from-[#193524] via-[#102519] to-[#09170f]',
    borderClass: 'border-emerald-300/38',
    labelColor: 'text-emerald-100',
  },
  MANGO: {
    label: 'MANGO',
    bgClass: 'from-[#213821] via-[#152715] to-[#0c180c]',
    borderClass: 'border-amber-200/40',
    labelColor: 'text-amber-100',
  },

  // Wild Ape II
  GOLDEN_APE: {
    label: 'WILD APE',
    bgClass: 'from-[#332a14] via-[#221c0d] to-[#141007]',
    borderClass: 'border-amber-300/60',
    labelColor: 'text-amber-200',
  },
  JUNGLE_MASK: {
    label: 'TOTEM',
    bgClass: 'from-[#1e3322] via-[#132316] to-[#0b160d]',
    borderClass: 'border-emerald-300/45',
    labelColor: 'text-emerald-200',
  },
  PANTHER: {
    label: 'PANTHER',
    bgClass: 'from-[#252438] via-[#181828] to-[#0f101b]',
    borderClass: 'border-amber-200/40',
    labelColor: 'text-amber-100',
  },
  BANANA: {
    label: 'BANANA',
    bgClass: 'from-[#25331a] via-[#182311] to-[#0e160a]',
    borderClass: 'border-yellow-300/40',
    labelColor: 'text-yellow-200',
  },
  TEMPLE_DRUM: {
    label: 'DRUM',
    bgClass: 'from-[#2d2518] via-[#1e180f] to-[#120e09]',
    borderClass: 'border-orange-300/40',
    labelColor: 'text-orange-200',
  },
};

export const WONDERFUL_SYMBOL_KEYS = new Set(Object.keys(SYMBOL_META));

function SymbolArtSvg({ symbol, className }: { symbol: string; className?: string }) {
  switch (symbol) {
    case 'KRAKEN':
      return (
        <svg viewBox="0 0 40 40" className={className} fill="none" aria-hidden="true">
          {/* Crowned Abyssal Kraken */}
          <path d="M14 9l3-4 3 3 3-3 3 4H14z" fill="#fbbf24" stroke="#78350f" strokeWidth="1" />
          <path
            d="M20 9c-5.5 0-9.5 4-9.5 9.2 0 3.1 1.6 5.4 3.5 6.8l-1.8 6.5c-.3 1.1.8 2 1.8 1.4l2.7-1.9 1.6 3.5c.5 1 1.9 1 2.4 0l1.6-3.5 2.7 1.9c1 .6 2.1-.3 1.8-1.4L26 25c1.9-1.4 3.5-3.7 3.5-6.8C29.5 13 25.5 9 20 9z"
            fill="#0284c7"
            stroke="#bae6fd"
            strokeWidth="1.3"
            strokeLinejoin="round"
          />
          <path
            d="M8.5 26c-2 2-1.8 5.2.8 6.2 1.8.7 3.4-.5 4-2.2M31.5 26c2 2 1.8 5.2-.8 6.2-1.8.7-3.4-.5-4-2.2"
            stroke="#38bdf8"
            strokeWidth="2.2"
            strokeLinecap="round"
          />
          <circle cx="16.5" cy="18.2" r="2" fill="#fde047" />
          <circle cx="23.5" cy="18.2" r="2" fill="#fde047" />
          <circle cx="16.7" cy="18.2" r="0.8" fill="#0f172a" />
          <circle cx="23.3" cy="18.2" r="0.8" fill="#0f172a" />
        </svg>
      );

    case 'TRIDENT':
      return (
        <svg viewBox="0 0 40 40" className={className} fill="none" aria-hidden="true">
          <path
            d="M20 5v29M11 10v7.5c0 3.2 4 5.5 9 5.5s9-2.3 9-5.5V10"
            stroke="#fbbf24"
            strokeWidth="2.6"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path d="M20 4l-2.6 4.8h5.2L20 4z" fill="#fef08a" stroke="#b45309" strokeWidth="1" />
          <path d="M11 7.5l-2.3 4.2h4.6L11 7.5z" fill="#fde047" stroke="#b45309" strokeWidth="1" />
          <path d="M29 7.5l-2.3 4.2h4.6L29 7.5z" fill="#fde047" stroke="#b45309" strokeWidth="1" />
          <circle cx="20" cy="23" r="2.2" fill="#38bdf8" stroke="#fef3c7" strokeWidth="1" />
        </svg>
      );

    case 'CHEST':
      return (
        <svg viewBox="0 0 40 40" className={className} fill="none" aria-hidden="true">
          <path
            d="M7 16c0-4 5.8-7 13-7s13 3 13 7v2H7v-2z"
            fill="#b45309"
            stroke="#fde68a"
            strokeWidth="1.3"
          />
          <rect
            x="7"
            y="18"
            width="26"
            height="14"
            rx="2.5"
            fill="#78350f"
            stroke="#fbbf24"
            strokeWidth="1.4"
          />
          <path d="M13 10v22M27 10v22" stroke="#f59e0b" strokeWidth="2.2" />
          <rect x="17.5" y="16.5" width="5" height="6" rx="1.2" fill="#fde047" stroke="#78350f" strokeWidth="1" />
          <circle cx="15" cy="16" r="2" fill="#38bdf8" />
          <circle cx="25" cy="16" r="2" fill="#fde047" />
        </svg>
      );

    case 'ANCHOR':
      return (
        <svg viewBox="0 0 40 40" className={className} fill="none" aria-hidden="true">
          <circle cx="20" cy="9" r="3" stroke="#fcd34d" strokeWidth="2.2" />
          <path d="M20 12v21M13 16h14" stroke="#93c5fd" strokeWidth="2.5" strokeLinecap="round" />
          <path
            d="M9.5 23.5C9.5 29.5 14.2 33 20 33s10.5-3.5 10.5-9.5"
            stroke="#38bdf8"
            strokeWidth="2.6"
            strokeLinecap="round"
          />
          <path d="M8 25l2-3.5 2.8 2.5M32 25l-2-3.5-2.8 2.5" stroke="#fcd34d" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      );

    case 'PEARL':
      return (
        <svg viewBox="0 0 40 40" className={className} fill="none" aria-hidden="true">
          <path
            d="M6.5 21C6.5 13 12.5 8 20 8s13.5 5 13.5 13c-3.5 2.2-8.5 3.5-13.5 3.5S10 23.2 6.5 21z"
            fill="#0e7490"
            stroke="#a5f3fc"
            strokeWidth="1.3"
          />
          <path d="M20 8v13M13 9.5l4.5 11.5M27 9.5l-4.5 11.5" stroke="#67e8f9" strokeWidth="1" opacity="0.6" />
          <path
            d="M9 26.5c3 4 19 4 22 0l-3.5-2.5c-4.2 1.8-10.8 1.8-15 0L9 26.5z"
            fill="#155e75"
            stroke="#a5f3fc"
            strokeWidth="1.2"
          />
          <circle cx="20" cy="21" r="5" fill="#fef3c7" stroke="#f59e0b" strokeWidth="1.2" />
          <circle cx="18.3" cy="19.3" r="1.4" fill="#ffffff" />
        </svg>
      );

    case 'PINEAPPLE':
      return (
        <svg viewBox="0 0 40 40" className={className} fill="none" aria-hidden="true">
          <path
            d="M20 5l-3 7-5-3 3 6H25l3-6-5 3-3-7z"
            fill="#22c55e"
            stroke="#bbf7d0"
            strokeWidth="1.1"
            strokeLinejoin="round"
          />
          <rect
            x="12"
            y="14"
            width="16"
            height="20"
            rx="7.5"
            fill="#f59e0b"
            stroke="#fef08a"
            strokeWidth="1.3"
          />
          <path d="M14 20l12 8M14 28l12-8M20 15v18" stroke="#b45309" strokeWidth="1.2" opacity="0.7" />
        </svg>
      );

    case 'WATERMELON':
      return (
        <svg viewBox="0 0 40 40" className={className} fill="none" aria-hidden="true">
          <path
            d="M6.5 15c0 9.5 6 16.5 13.5 16.5S33.5 24.5 33.5 15H6.5z"
            fill="#16a34a"
            stroke="#bbf7d0"
            strokeWidth="1.3"
            strokeLinejoin="round"
          />
          <path
            d="M9.2 15.5c0 7.2 4.8 12.6 10.8 12.6s10.8-5.4 10.8-12.6H9.2z"
            fill="#ef4444"
          />
          <circle cx="15" cy="19.5" r="1.1" fill="#1e293b" />
          <circle cx="20" cy="22.5" r="1.1" fill="#1e293b" />
          <circle cx="25" cy="19.5" r="1.1" fill="#1e293b" />
          <circle cx="20" cy="18" r="1" fill="#1e293b" />
        </svg>
      );

    case 'HIBISCUS':
      return (
        <svg viewBox="0 0 40 40" className={className} fill="none" aria-hidden="true">
          <circle cx="20" cy="11.5" r="6" fill="#ec4899" stroke="#fbcfe8" strokeWidth="1.1" />
          <circle cx="12" cy="18" r="6" fill="#f43f5e" stroke="#fbcfe8" strokeWidth="1.1" />
          <circle cx="28" cy="18" r="6" fill="#f43f5e" stroke="#fbcfe8" strokeWidth="1.1" />
          <circle cx="15" cy="27.5" r="6" fill="#db2777" stroke="#fbcfe8" strokeWidth="1.1" />
          <circle cx="25" cy="27.5" r="6" fill="#db2777" stroke="#fbcfe8" strokeWidth="1.1" />
          <circle cx="20" cy="20" r="4.2" fill="#fde047" stroke="#b45309" strokeWidth="1" />
          <path d="M20 20l6-7" stroke="#fef08a" strokeWidth="1.6" strokeLinecap="round" />
          <circle cx="26.5" cy="12.5" r="1.4" fill="#fef08a" />
        </svg>
      );

    case 'COCONUT':
      return (
        <svg viewBox="0 0 40 40" className={className} fill="none" aria-hidden="true">
          <path d="M24 16l5-9" stroke="#4ade80" strokeWidth="2.4" strokeLinecap="round" />
          <path
            d="M9.5 17c0 8.5 4.7 15.5 10.5 15.5S30.5 25.5 30.5 17H9.5z"
            fill="#78350f"
            stroke="#fde68a"
            strokeWidth="1.3"
          />
          <ellipse cx="20" cy="17" rx="10.5" ry="4" fill="#fef3c7" stroke="#92400e" strokeWidth="1.2" />
          <ellipse cx="20" cy="17" rx="6.8" ry="2.2" fill="#e0f2fe" />
        </svg>
      );

    case 'MANGO':
      return (
        <svg viewBox="0 0 40 40" className={className} fill="none" aria-hidden="true">
          <path
            d="M22 9c2.5-3 6.5-3 8 0-2 2-5.2 2.2-8 0z"
            fill="#22c55e"
            stroke="#bbf7d0"
            strokeWidth="1"
          />
          <path
            d="M23 11c5 1 8.5 5.8 7.5 12-.8 5.2-5.2 10.5-11 10.5-4.5 0-8.5-3.2-8.5-7.8 0-6.2 6.2-15.9 12-14.7z"
            fill="#f59e0b"
            stroke="#fef08a"
            strokeWidth="1.3"
          />
          <path d="M16 20c1.2-3 4-5.2 6.5-5.5" stroke="#fef9c3" strokeWidth="1.6" strokeLinecap="round" opacity="0.7" />
        </svg>
      );

    case 'GOLDEN_APE':
      return (
        <svg viewBox="0 0 40 40" className={className} fill="none" aria-hidden="true">
          {/* Royal Golden Crown */}
          <path d="M13.5 10.5l2.5-4.5 4 3 4-3 2.5 4.5h-13z" fill="#fde047" stroke="#78350f" strokeWidth="1.1" />
          {/* Ears */}
          <circle cx="9.5" cy="20" r="3.5" fill="#b45309" stroke="#fde68a" strokeWidth="1.2" />
          <circle cx="30.5" cy="20" r="3.5" fill="#b45309" stroke="#fde68a" strokeWidth="1.2" />
          {/* Golden Ape Head */}
          <ellipse cx="20" cy="21" rx="10" ry="11" fill="#92400e" stroke="#fbbf24" strokeWidth="1.5" />
          {/* Brow & Muzzle */}
          <ellipse cx="20" cy="24.5" rx="6.8" ry="5.5" fill="#f59e0b" stroke="#78350f" strokeWidth="1" />
          <circle cx="16" cy="18.5" r="2" fill="#fef08a" />
          <circle cx="24" cy="18.5" r="2" fill="#fef08a" />
          <circle cx="16" cy="18.5" r="0.9" fill="#0f172a" />
          <circle cx="24" cy="18.5" r="0.9" fill="#0f172a" />
          <path d="M18 24h1.4M20.6 24H22M17 27c1.8 1.2 4.2 1.2 6 0" stroke="#451a03" strokeWidth="1.4" strokeLinecap="round" />
        </svg>
      );

    case 'JUNGLE_MASK':
      return (
        <svg viewBox="0 0 40 40" className={className} fill="none" aria-hidden="true">
          <path
            d="M11 8h18l2 9-2 15H11L9 17l2-9z"
            fill="#0f766e"
            stroke="#5eead4"
            strokeWidth="1.4"
            strokeLinejoin="round"
          />
          <path d="M12 12h16M13 28h14" stroke="#fbbf24" strokeWidth="1.8" strokeLinecap="round" />
          <path d="M13 17.5l4 1.5-4 1.5v-3zM27 17.5l-4 1.5 4 1.5v-3z" fill="#fde047" />
          <rect x="15.5" y="23" width="9" height="3.2" rx="1" fill="#fde68a" />
        </svg>
      );

    case 'PANTHER':
      return (
        <svg viewBox="0 0 40 40" className={className} fill="none" aria-hidden="true">
          <path d="M11 14L9 7l6 4M29 14l2-7-6 4" fill="#312e81" stroke="#fde68a" strokeWidth="1.2" strokeLinejoin="round" />
          <ellipse cx="20" cy="21" rx="10" ry="9.5" fill="#1e1b4b" stroke="#fbbf24" strokeWidth="1.4" />
          <path d="M14 18.5l4 1.5-3.5 1.5zM26 18.5l-4 1.5 3.5 1.5z" fill="#34d399" />
          <path d="M17.5 24.5h5l-2.5 2.5-2.5-2.5z" fill="#f472b6" />
          <path d="M16 28.5c2 1.2 6 1.2 8 0" stroke="#fde68a" strokeWidth="1.3" strokeLinecap="round" />
        </svg>
      );

    case 'BANANA':
      return (
        <svg viewBox="0 0 40 40" className={className} fill="none" aria-hidden="true">
          <path
            d="M11 26c6.5 4 16 1 19-9.5.4-1.5 1-4.5 1-4.5l-2.8-1s-1.2 3-3 5.4c-3.5 4.8-9.2 6.8-14.2 5.6-1.5-.4-2.5 2.5 0 4z"
            fill="#facc15"
            stroke="#fef9c3"
            strokeWidth="1.2"
            strokeLinejoin="round"
          />
          <path
            d="M8.5 21.5c5.5 3.5 13.5 1 16.5-8.5.3-1 .8-3 .8-3l-2.5-.8s-1 2.4-2.5 4.4c-3 4-7.8 5.6-12 4.6-1.4-.3-2 2.2-.3 3.3z"
            fill="#eab308"
            stroke="#fef08a"
            strokeWidth="1.1"
          />
        </svg>
      );

    case 'TEMPLE_DRUM':
      return (
        <svg viewBox="0 0 40 40" className={className} fill="none" aria-hidden="true">
          <path
            d="M10 15h20l-2.5 16h-15L10 15z"
            fill="#9a3412"
            stroke="#fdba74"
            strokeWidth="1.3"
            strokeLinejoin="round"
          />
          <ellipse cx="20" cy="15" rx="10" ry="3.8" fill="#fef3c7" stroke="#f59e0b" strokeWidth="1.3" />
          <path d="M12.5 18l4 11M20 18.8V31M27.5 18l-4 11" stroke="#fbbf24" strokeWidth="1.4" />
        </svg>
      );

    default:
      return (
        <svg viewBox="0 0 40 40" className={className} fill="none" aria-hidden="true">
          <path
            d="M20 5l4 8.5 9.2 1.3-6.6 6.5 1.6 9.2L20 26l-8.2 4.5 1.6-9.2-6.6-6.5 9.2-1.3L20 5z"
            fill="#fbbf24"
            stroke="#fef3c7"
            strokeWidth="1.3"
          />
        </svg>
      );
  }
}

export function WonderfulSymbolTile({
  symbol,
  isScatter = false,
  isWin = false,
  size = 'lg',
}: WonderfulSymbolTileProps) {
  const isBonus = isScatter || symbol === SCATTER_SYMBOL;
  const meta = isBonus
    ? {
        label: 'FREE 6',
        bgClass: 'from-[#422b09] via-[#2b1c06] to-[#1a1103]',
        borderClass: 'border-amber-300/75',
        labelColor: 'text-amber-200',
      }
    : SYMBOL_META[symbol] ?? {
        label: symbol,
        bgClass: 'from-[#133124] to-[#0b2017]',
        borderClass: 'border-emerald-300/30',
        labelColor: 'text-emerald-100',
      };

  if (size === 'sm') {
    return (
      <div
        className={`w-9 h-9 rounded-lg border-[1.5px] bg-gradient-to-br flex items-center justify-center shadow-sm select-none ${meta.bgClass} ${meta.borderClass}`}
      >
        <SymbolArtSvg symbol={isBonus ? 'BONUS' : symbol} className="w-6 h-6" />
      </div>
    );
  }

  return (
    <div
      className={`wonderful-tile w-full h-full rounded-[0.65rem] border-[1.5px] bg-gradient-to-br p-1 flex flex-col items-center justify-center relative select-none overflow-hidden transition-transform duration-200 ${
        meta.bgClass
      } ${meta.borderClass} ${
        isWin ? 'ring-2 ring-emerald-300/80 shadow-[0_0_14px_rgba(52,211,153,0.35)]' : ''
      }`}
    >
      <div className="absolute inset-[2.5px] rounded-[0.45rem] border border-white/10 pointer-events-none" />
      <SymbolArtSvg
        symbol={isBonus ? 'BONUS' : symbol}
        className="relative z-10 w-7 h-7 sm:w-9 sm:h-9 drop-shadow-[0_3px_5px_rgba(0,0,0,0.45)]"
      />
      <span
        className={`relative z-10 text-[6px] sm:text-[7.5px] font-extrabold tracking-wider uppercase leading-none mt-0.5 ${meta.labelColor}`}
      >
        {meta.label}
      </span>
    </div>
  );
}
