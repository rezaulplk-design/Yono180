import { GOLD_WILD_SYMBOL, SCATTER_SYMBOL, WILD_SYMBOL } from '../data/natureRooms';

interface TaashCardProps {
  symbol: string;
  isScatter?: boolean;
  isWin?: boolean;
  size?: 'sm' | 'lg';
}

interface ParsedCard {
  rank: string;
  suit: '♠' | '♥' | '♦' | '♣' | 'WILD' | 'GOLD_WILD' | 'BONUS';
  isRed: boolean;
  isAce: boolean;
}

function parseTaashSymbol(symbol: string, isScatter: boolean): ParsedCard {
  if (isScatter || symbol === SCATTER_SYMBOL) {
    return { rank: 'BONUS', suit: 'BONUS', isRed: false, isAce: false };
  }
  if (symbol === GOLD_WILD_SYMBOL) {
    return { rank: 'GOLD', suit: 'GOLD_WILD', isRed: false, isAce: false };
  }
  if (symbol === WILD_SYMBOL || symbol === '🃏') {
    return { rank: 'WILD', suit: 'WILD', isRed: false, isAce: false };
  }
  if (symbol.endsWith('♠')) {
    return { rank: symbol.slice(0, -1), suit: '♠', isRed: false, isAce: symbol.startsWith('A') };
  }
  if (symbol.endsWith('♥')) {
    return { rank: symbol.slice(0, -1), suit: '♥', isRed: true, isAce: false };
  }
  if (symbol.endsWith('♦')) {
    return { rank: symbol.slice(0, -1), suit: '♦', isRed: true, isAce: false };
  }
  if (symbol.endsWith('♣')) {
    return { rank: symbol.slice(0, -1), suit: '♣', isRed: false, isAce: false };
  }
  return { rank: symbol, suit: '♠', isRed: false, isAce: false };
}

function GoldWildIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 36 36" className={className} fill="none" aria-hidden="true">
      {/* Ornate Crown Silhouette */}
      <path
        d="M5.5 24.5L4 12.5L11.5 17.5L18 8.5L24.5 17.5L32 12.5L30.5 24.5H5.5Z"
        fill="#9a670f"
        stroke="#5c3b06"
        strokeWidth="1.4"
        strokeLinejoin="round"
      />
      {/* Inner Gold Highlight Facet */}
      <path
        d="M8 22.5L7 15.2L12.2 18.8L18 11.2L23.8 18.8L29 15.2L28 22.5H8Z"
        fill="#eab308"
        opacity="0.45"
      />
      {/* Crown Tip Jewels */}
      <circle cx="4" cy="11" r="1.8" fill="#fef08a" stroke="#78500b" strokeWidth="1" />
      <circle cx="18" cy="7" r="2.2" fill="#fef08a" stroke="#78500b" strokeWidth="1" />
      <circle cx="32" cy="11" r="1.8" fill="#fef08a" stroke="#78500b" strokeWidth="1" />
      {/* Center Royal Gem */}
      <path
        d="M18 15.5L20.6 18.8L18 22.1L15.4 18.8L18 15.5Z"
        fill="#fef3c7"
        stroke="#78500b"
        strokeWidth="1"
      />
      {/* Crown Base Band */}
      <rect
        x="5.5"
        y="25.5"
        width="25"
        height="3.8"
        rx="1.6"
        fill="#7c510a"
        stroke="#5c3b06"
        strokeWidth="1.1"
      />
      <circle cx="11.5" cy="27.4" r="0.9" fill="#fde68a" />
      <circle cx="18" cy="27.4" r="1" fill="#fef3c7" />
      <circle cx="24.5" cy="27.4" r="0.9" fill="#fde68a" />
    </svg>
  );
}

function WildIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 36 36" className={className} fill="none" aria-hidden="true">
      {/* Outer Medallion Ring */}
      <circle
        cx="18"
        cy="18"
        r="12.5"
        fill="#d1fae5"
        fillOpacity="0.55"
        stroke="#0f5132"
        strokeWidth="1.4"
      />
      {/* Four-Point Emerald Wild Star */}
      <path
        d="M18 4.8L21.3 14.7L31.2 18L21.3 21.3L18 31.2L14.7 21.3L4.8 18L14.7 14.7L18 4.8Z"
        fill="#0f5132"
        stroke="#063922"
        strokeWidth="1.2"
        strokeLinejoin="round"
      />
      {/* Inner Faceted Diamond */}
      <path
        d="M18 12.2L21.8 18L18 23.8L14.2 18L18 12.2Z"
        fill="#34d399"
        stroke="#ecfdf5"
        strokeWidth="1"
      />
      <circle cx="18" cy="18" r="1.6" fill="#ecfdf5" />
    </svg>
  );
}

function SuitSvg({
  suit,
  className,
}: {
  suit: ParsedCard['suit'];
  className?: string;
}) {
  if (suit === '♠') {
    return (
      <svg viewBox="0 0 24 24" className={className} fill="currentColor" aria-hidden="true">
        <path d="M12 2C9 6.5 4 10 4 14.5 4 17.5 6.4 19.5 9 19.5c1.1 0 2-.4 2.5-1-.2 1.7-.9 3-2 4h5c-1.1-1-1.8-2.3-2-4 .5.6 1.4 1 2.5 1 2.6 0 5-2 5-5C20 10 15 6.5 12 2z" />
      </svg>
    );
  }
  if (suit === '♥') {
    return (
      <svg viewBox="0 0 24 24" className={className} fill="currentColor" aria-hidden="true">
        <path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z" />
      </svg>
    );
  }
  if (suit === '♦') {
    return (
      <svg viewBox="0 0 24 24" className={className} fill="currentColor" aria-hidden="true">
        <path d="M12 2L4.5 12 12 22l7.5-10L12 2z" />
      </svg>
    );
  }
  if (suit === '♣') {
    return (
      <svg viewBox="0 0 24 24" className={className} fill="currentColor" aria-hidden="true">
        <path d="M12 3a4.2 4.2 0 00-4.2 4.2c0 1.2.5 2.3 1.3 3a4.2 4.2 0 00-5.1 4.1A4.2 4.2 0 008.2 18.5c1.2 0 2.3-.5 3.1-1.3-.2 1.8-.9 3.3-2.1 4.3h5.6c-1.2-1-1.9-2.5-2.1-4.3.8.8 1.9 1.3 3.1 1.3a4.2 4.2 0 004.2-4.2 4.2 4.2 0 00-5.1-4.1c.8-.7 1.3-1.8 1.3-3A4.2 4.2 0 0012 3z" />
      </svg>
    );
  }
  if (suit === 'GOLD_WILD') {
    return <GoldWildIcon className={className} />;
  }
  if (suit === 'WILD') {
    return <WildIcon className={className} />;
  }
  return (
    <svg viewBox="0 0 24 24" className={className} fill="currentColor" aria-hidden="true">
      <path d="M12 2l2.9 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l7.1-1.01L12 2z" />
    </svg>
  );
}

export function TaashCard({
  symbol,
  isScatter = false,
  isWin = false,
  size = 'lg',
}: TaashCardProps) {
  const card = parseTaashSymbol(symbol, isScatter);
  const isGoldWild = card.suit === 'GOLD_WILD';
  const isRegularWild = card.suit === 'WILD';
  const isBonus = card.suit === 'BONUS';

  if (size === 'sm') {
    const smSurface = isGoldWild
      ? 'bg-gradient-to-b from-[#f6e8c4] to-[#e5ca87] border-[#c49a42]/80 text-[#68470e]'
      : isRegularWild
      ? 'bg-gradient-to-b from-[#e5f2eb] to-[#cce3d6] border-[#64a085]/75 text-[#0f4d36]'
      : card.isRed
      ? 'bg-gradient-to-b from-[#f3eee4] to-[#e6dfd0] border-[#c7beab] text-[#a32626]'
      : 'bg-gradient-to-b from-[#f3eee4] to-[#e6dfd0] border-[#c7beab] text-[#1e293b]';

    return (
      <div
        className={`w-9 h-12 rounded-lg border-[1.5px] flex flex-col items-center justify-center shadow-sm select-none ${smSurface}`}
      >
        <span className="text-[9px] font-bold leading-none">
          {isGoldWild ? 'GW' : isRegularWild ? 'W' : card.rank}
        </span>
        <SuitSvg
          suit={card.suit}
          className={isGoldWild || isRegularWild ? 'w-4 h-4 mt-0.5' : 'w-3.5 h-3.5 mt-0.5 opacity-90'}
        />
      </div>
    );
  }

  const inkColor = isGoldWild
    ? 'text-[#5b3d0c]'
    : isRegularWild
    ? 'text-[#0e4430]'
    : isBonus
    ? 'text-[#6c480f]'
    : card.isRed
    ? 'text-[#a32626]'
    : 'text-[#1e293b]';

  const cardSurface = isGoldWild
    ? 'bg-gradient-to-br from-[#f6e8c4] via-[#ebd297] to-[#dcba6c] border-[#c49a42]/85'
    : isRegularWild
    ? 'bg-gradient-to-br from-[#e7f4ed] via-[#d5eae0] to-[#c2ded0] border-[#6aa68c]/80'
    : isBonus
    ? 'bg-gradient-to-br from-[#f5e7c2] via-[#ebd69e] to-[#dec077] border-[#c8a04b]/80'
    : card.isAce
    ? 'bg-gradient-to-br from-[#f4efe5] via-[#ede5d6] to-[#e2d8c3] border-[#cbb176]/80'
    : 'bg-gradient-to-br from-[#f2ede3] via-[#eae3d6] to-[#dfd7c6] border-[#c5bcab]/85';

  const highlightRing = isScatter
    ? 'ring-2 ring-amber-300/80 shadow-[0_0_14px_rgba(234,179,8,0.34)]'
    : isWin
    ? 'ring-2 ring-emerald-300/85 shadow-[0_0_14px_rgba(52,211,153,0.34)] -translate-y-0.5'
    : 'shadow-[0_4px_10px_rgba(0,0,0,0.28)]';

  const cornerText = isGoldWild
    ? 'GW'
    : isRegularWild
    ? 'W'
    : isBonus
    ? '★'
    : card.rank;

  return (
    <div
      className={`taash-card-inner w-full h-full rounded-[0.62rem] border-[1.5px] p-1 sm:p-1.5 flex flex-col justify-between relative select-none overflow-hidden transition-transform duration-200 ${cardSurface} ${highlightRing} ${inkColor}`}
    >
      {/* Inner Card Frame Border */}
      <div
        className={`absolute inset-[3px] rounded-[0.42rem] pointer-events-none border ${
          isGoldWild || isBonus
            ? 'border-[#8a651e]/24'
            : isRegularWild
            ? 'border-[#166549]/22'
            : card.isAce
            ? 'border-[#a78336]/25'
            : 'border-slate-800/12'
        }`}
      />

      {/* Top-Left Corner Pip */}
      <div className="relative z-10 flex flex-col items-center self-start leading-none">
        <span className="text-[8px] sm:text-[10px] font-extrabold tracking-tight">
          {cornerText}
        </span>
        <SuitSvg
          suit={card.suit}
          className={
            isGoldWild || isRegularWild
              ? 'w-2 h-2 sm:w-3 sm:h-3 mt-0.5'
              : 'w-2 h-2 sm:w-2.5 sm:h-2.5 mt-0.5 opacity-90'
          }
        />
      </div>

      {/* Center Emblem */}
      <div className="relative z-10 flex flex-col items-center justify-center my-auto text-center">
        {isBonus ? (
          <>
            <SuitSvg suit="BONUS" className="w-4 h-4 sm:w-6 sm:h-6 text-[#7c5613] opacity-90" />
            <span className="text-[6px] sm:text-[8px] font-extrabold tracking-wider uppercase mt-0.5">
              FREE 6
            </span>
          </>
        ) : isGoldWild ? (
          <>
            <GoldWildIcon className="w-5 h-5 sm:w-7 sm:h-7" />
            <span className="text-[5.5px] sm:text-[7.5px] font-black tracking-wide uppercase leading-tight mt-0.5">
              GOLD WILD
            </span>
          </>
        ) : isRegularWild ? (
          <>
            <WildIcon className="w-5 h-5 sm:w-7 sm:h-7" />
            <span className="text-[6.5px] sm:text-[8px] font-black tracking-widest uppercase mt-0.5">
              WILD
            </span>
          </>
        ) : card.isAce ? (
          <SuitSvg suit={card.suit} className="w-5 h-5 sm:w-7 sm:h-7 opacity-95" />
        ) : (
          <div className="flex flex-col items-center justify-center">
            <span className="font-display text-xs sm:text-base font-bold leading-none">
              {card.rank}
            </span>
            <SuitSvg suit={card.suit} className="w-3 h-3 sm:w-4 sm:h-4 mt-0.5 opacity-85" />
          </div>
        )}
      </div>

      {/* Bottom-Right Inverted Corner Pip */}
      <div className="relative z-10 flex flex-col items-center self-end leading-none rotate-180">
        <span className="text-[8px] sm:text-[10px] font-extrabold tracking-tight">
          {cornerText}
        </span>
        <SuitSvg
          suit={card.suit}
          className={
            isGoldWild || isRegularWild
              ? 'w-2 h-2 sm:w-3 sm:h-3 mt-0.5'
              : 'w-2 h-2 sm:w-2.5 sm:h-2.5 mt-0.5 opacity-90'
          }
        />
      </div>
    </div>
  );
}
