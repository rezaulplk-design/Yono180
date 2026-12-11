import { useState } from 'react';
import { ReelCell, WesternSymbolKind } from '../types/westernSlot';

const IMAGE_MAP: Partial<Record<WesternSymbolKind, { src: string; alt: string }>> = {
  WILD: {
    src: '/assets/western/western_cowgirl_wild_1796921954515.jpg',
    alt: 'Sheriff Cowgirl Wild',
  },
  BANDIT: {
    src: '/assets/western/western_bandit_1796921957583.jpg',
    alt: 'Outlaw Bandit',
  },
  WHISKEY: {
    src: '/assets/western/western_whiskey_1796921957746.jpg',
    alt: 'Whiskey Decanter',
  },
  REVOLVER: {
    src: '/assets/western/western_revolver_1796921958228.jpg',
    alt: 'Silver Revolver',
  },
  SCATTER: {
    src: '/assets/western/western_gold_scatter_1796921959155.jpg',
    alt: 'Gold Bullion Scatter',
  },
  SUPER_SCATTER: {
    src: '/assets/western/western_gold_scatter_1796921959155.jpg',
    alt: 'Super Scatter Gold Bullion',
  },
};

function CardRankSvg({ rank }: { rank: 'A' | 'K' | 'Q' | 'J' }) {
  const palette: Record<'A' | 'K' | 'Q' | 'J', { top: string; bot: string; stroke: string }> = {
    A: { top: '#fde68a', bot: '#ca8a04', stroke: '#451a03' },
    K: { top: '#f87171', bot: '#991b1b', stroke: '#450a0a' },
    Q: { top: '#86efac', bot: '#3f6212', stroke: '#14290a' },
    J: { top: '#bae6fd', bot: '#334155', stroke: '#0f172a' },
  };
  const { top, bot, stroke } = palette[rank];
  const gradId = `rank-grad-${rank}`;

  return (
    <svg viewBox="0 0 80 80" className="w-[82%] h-[82%] drop-shadow-[0_3px_4px_rgba(0,0,0,0.85)]">
      <defs>
        <linearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={top} />
          <stop offset="55%" stopColor={bot} />
          <stop offset="100%" stopColor={top} />
        </linearGradient>
      </defs>
      <text
        x="40"
        y="59"
        textAnchor="middle"
        fontFamily="Cinzel, Georgia, serif"
        fontWeight="900"
        fontSize="58"
        fill={`url(#${gradId})`}
        stroke={stroke}
        strokeWidth="4.5"
        paintOrder="stroke fill"
      >
        {rank}
      </text>
    </svg>
  );
}

function CowboyHatSvg() {
  return (
    <svg viewBox="0 0 100 84" className="w-[88%] h-[88%] drop-shadow-[0_4px_5px_rgba(0,0,0,0.8)]">
      <defs>
        <linearGradient id="hatCrown" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#f472b6" />
          <stop offset="48%" stopColor="#a21caf" />
          <stop offset="100%" stopColor="#581c87" />
        </linearGradient>
        <linearGradient id="hatBrim" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#db2777" />
          <stop offset="100%" stopColor="#4c0519" />
        </linearGradient>
      </defs>
      {/* Back brim shadow */}
      <path d="M8 50 Q50 32 92 50 Q86 67 50 67 Q14 67 8 50 Z" fill="#3b0764" opacity="0.65" />
      {/* Crown */}
      <path
        d="M27 46 L33 17 Q42 12 50 18 Q58 12 67 17 L73 46 Z"
        fill="url(#hatCrown)"
        stroke="#fdf2f8"
        strokeOpacity="0.35"
        strokeWidth="1.5"
      />
      {/* Crease */}
      <path d="M48 18 L50 38" stroke="#4a044e" strokeWidth="3" strokeLinecap="round" opacity="0.65" />
      {/* Hat ribbon */}
      <path d="M28 41 Q50 47 72 41 L73 47 Q50 53 27 47 Z" fill="#451a03" stroke="#fbbf24" strokeWidth="1" />
      {/* Gold star pin */}
      <polygon
        points="50,37 52,42 57,42 53,45 55,50 50,47 45,50 47,45 43,42 48,42"
        fill="#fde047"
        stroke="#92400e"
        strokeWidth="0.8"
      />
      {/* Sweeping front brim */}
      <path
        d="M5 47 Q28 57 50 54 Q72 57 95 47 Q88 64 50 64 Q12 64 5 47 Z"
        fill="url(#hatBrim)"
        stroke="#f9a8d4"
        strokeOpacity="0.45"
        strokeWidth="1.4"
      />
    </svg>
  );
}

interface WesternSymbolTileProps {
  cell: ReelCell;
  compact?: boolean;
  spinning?: boolean;
}

export function WesternSymbolTile({
  cell,
  compact = false,
  spinning = false,
}: WesternSymbolTileProps) {
  const [imgFailed, setImgFailed] = useState(false);
  const imgMeta = IMAGE_MAP[cell.kind];

  const isWild = cell.kind === 'WILD';
  const isScatter = cell.kind === 'SCATTER';
  const isSuperScatter = cell.kind === 'SUPER_SCATTER';

  return (
    <div
      className={`relative w-full h-full flex items-center justify-center select-none transition-transform duration-200 ${
        cell.isWinning ? 'z-20 scale-[1.06]' : 'z-10'
      } ${cell.isTransforming ? 'western-transform-wild z-30' : ''} ${
        cell.isEntering ? 'western-cell-drop' : ''
      } ${spinning ? 'western-symbol-blur' : ''}`}
    >
      {/* Golden Frame on Middle Reels (turns to WILD after winning cascade) */}
      {cell.goldFramed && (
        <div
          className="absolute inset-0.5 rounded-lg border-[2.5px] border-amber-300 bg-gradient-to-b from-amber-300/20 via-amber-500/10 to-amber-700/25 shadow-[0_0_12px_rgba(251,191,36,0.55),inset_0_0_8px_rgba(253,224,71,0.4)] pointer-events-none z-20"
          aria-hidden="true"
        >
          <span className="absolute -top-1 -left-1 w-2 h-2 rounded-sm bg-amber-300 border border-amber-900 rotate-45" />
          <span className="absolute -top-1 -right-1 w-2 h-2 rounded-sm bg-amber-300 border border-amber-900 rotate-45" />
          <span className="absolute -bottom-1 -left-1 w-2 h-2 rounded-sm bg-amber-300 border border-amber-900 rotate-45" />
          <span className="absolute -bottom-1 -right-1 w-2 h-2 rounded-sm bg-amber-300 border border-amber-900 rotate-45" />
        </div>
      )}

      {/* Winning Cascade Halo */}
      {cell.isWinning && (
        <div
          className="absolute inset-0 rounded-lg bg-amber-400/25 border-2 border-yellow-300 shadow-[0_0_18px_rgba(250,204,21,0.8)] animate-pulse pointer-events-none z-30"
          aria-hidden="true"
        />
      )}

      {/* Super Scatter 6-Point Sheriff Star Backing */}
      {isSuperScatter && (
        <svg
          viewBox="0 0 100 100"
          className="absolute inset-0 w-full h-full scale-110 pointer-events-none z-0 drop-shadow-[0_0_10px_rgba(245,158,11,0.85)]"
          aria-hidden="true"
        >
          <polygon
            points="50,3 61,27 88,22 74,47 93,68 66,70 59,96 42,74 16,83 28,57 7,39 34,34"
            fill="#f59e0b"
            stroke="#fef08a"
            strokeWidth="3"
          />
        </svg>
      )}

      {/* Symbol Core Artwork */}
      <div
        className={`relative z-10 w-[86%] h-[86%] flex items-center justify-center overflow-hidden rounded-lg ${
          imgMeta && !imgFailed ? 'border border-amber-900/50 bg-[#1a0d06]/70 shadow-inner' : ''
        }`}
      >
        {imgMeta && !imgFailed ? (
          <img
            src={imgMeta.src}
            alt={imgMeta.alt}
            referrerPolicy="no-referrer"
            onError={() => setImgFailed(true)}
            className="w-full h-full object-cover"
          />
        ) : cell.kind === 'HAT' ? (
          <CowboyHatSvg />
        ) : cell.kind === 'A' || cell.kind === 'K' || cell.kind === 'Q' || cell.kind === 'J' ? (
          <CardRankSvg rank={cell.kind} />
        ) : (
          <div className="w-full h-full flex items-center justify-center bg-amber-950/80 text-amber-200 font-display font-bold text-xs">
            {cell.kind}
          </div>
        )}
      </div>

      {/* Special Symbol Ribbons (WILD / SCATTER / SUPER SCATTER) */}
      {isWild && (
        <div
          className={`absolute bottom-0 left-1/2 -translate-x-1/2 z-30 px-1.5 py-[1px] rounded bg-gradient-to-b from-yellow-300 via-amber-400 to-amber-700 border border-amber-950 shadow-[0_2px_6px_rgba(0,0,0,0.85)] ${
            compact ? 'text-[7.5px]' : 'text-[8.5px] sm:text-[10px]'
          } font-display font-extrabold tracking-wider text-amber-950 leading-none whitespace-nowrap max-w-[96%] truncate`}
        >
          WILD
        </div>
      )}

      {isScatter && (
        <div
          className={`absolute bottom-0 left-1/2 -translate-x-1/2 z-30 px-1 py-[1px] rounded bg-gradient-to-b from-amber-300 via-amber-500 to-orange-800 border border-amber-950 shadow-[0_2px_6px_rgba(0,0,0,0.85)] ${
            compact ? 'text-[6.5px]' : 'text-[7.5px] sm:text-[9px]'
          } font-display font-extrabold tracking-wide text-white leading-none whitespace-nowrap max-w-[98%] truncate`}
        >
          SCATTER
        </div>
      )}

      {isSuperScatter && (
        <div
          className={`absolute bottom-0 left-1/2 -translate-x-1/2 z-30 px-1 py-[1px] rounded bg-gradient-to-b from-red-500 via-amber-500 to-yellow-500 border border-yellow-200 shadow-[0_2px_8px_rgba(245,158,11,0.9)] ${
            compact ? 'text-[5.5px]' : 'text-[6px] sm:text-[7.5px]'
          } font-display font-extrabold tracking-tighter text-white leading-none whitespace-nowrap text-center max-w-[98%] truncate`}
        >
          SUPER SCATTER
        </div>
      )}
    </div>
  );
}
