import { useMemo, useState } from 'react';
import { CabinetModelVariant, GameLobby, NatureRoom, TileShape } from '../types/arcade';
import { WesternSymbolKind } from '../types/westernSlot';
import { TaashCard } from './TaashCard';
import { WesternSymbolTile } from './WesternSymbols';
import { WonderfulSymbolTile } from './WonderfulSymbolTile';

interface RoomsDirectoryProps {
  rooms: NatureRoom[];
  selectedRoomId: number;
  disabled: boolean;
  onSelectRoom: (roomId: number) => void;
}

const CARD_SURFACE_BY_MODEL: Record<CabinetModelVariant, string> = {
  'royal-taash': 'bg-[#102b1f]/92 border-amber-300/42 hover:border-amber-200/70',
  'abyssal-kraken': 'bg-[#0d2538]/92 border-sky-300/38 hover:border-sky-200/65',
  'tropical-jungle': 'bg-[#0f2b1c]/92 border-emerald-300/38 hover:border-emerald-200/65',
  'aztec-ape': 'bg-[#221c0d]/92 border-amber-300/42 hover:border-amber-200/70',
  'bamboo-grove': 'bg-[#0c2419]/88 border-emerald-300/26 hover:border-emerald-200/50',
  'alpine-frost': 'bg-[#0e1f2d]/88 border-sky-300/26 hover:border-sky-200/50',
  'coral-lagoon': 'bg-[#0b252a]/88 border-teal-300/26 hover:border-teal-200/50',
  'redwood-cedar': 'bg-[#1d1811]/88 border-amber-300/26 hover:border-amber-200/50',
  'desert-oasis': 'bg-[#23190f]/88 border-orange-300/26 hover:border-orange-200/50',
  'biolume-cavern': 'bg-[#16152c]/88 border-violet-300/26 hover:border-violet-200/50',
};

const PREVIEW_SHAPE_CLASS: Record<TileShape, string> = {
  classic: 'rounded-lg',
  cushion: 'rounded-xl',
  bevel: 'rounded-tl-md rounded-tr-xl rounded-br-md rounded-bl-xl',
  arch: 'rounded-t-xl rounded-b-md',
};

export function RoomsDirectory({
  rooms,
  selectedRoomId,
  disabled,
  onSelectRoom,
}: RoomsDirectoryProps) {
  const [activeLobby, setActiveLobby] = useState<GameLobby>('JILI');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedSeries, setSelectedSeries] = useState<string>('All');

  const jiliCount = useMemo(() => rooms.filter((r) => r.lobby === 'JILI').length, [rooms]);
  const pgCount = useMemo(() => rooms.filter((r) => r.lobby === 'PG').length, [rooms]);

  const lobbyRooms = useMemo(
    () => rooms.filter((r) => r.lobby === activeLobby),
    [rooms, activeLobby]
  );

  const seriesList = useMemo(() => {
    const unique = Array.from(new Set(lobbyRooms.map((r) => r.series)));
    return ['All', ...unique];
  }, [lobbyRooms]);

  const filteredRooms = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return lobbyRooms.filter((room) => {
      const matchesSeries = selectedSeries === 'All' || room.series === selectedSeries;
      const matchesQuery =
        !q ||
        room.name.toLowerCase().includes(q) ||
        room.series.toLowerCase().includes(q) ||
        room.code.toLowerCase().includes(q) ||
        room.lobby.toLowerCase().includes(q);
      return matchesSeries && matchesQuery;
    });
  }, [lobbyRooms, searchQuery, selectedSeries]);

  const handleSelectLobby = (lobby: GameLobby) => {
    setActiveLobby(lobby);
    setSelectedSeries('All');
    setSearchQuery('');
  };

  return (
    <section className="glass-panel rounded-3xl p-3.5 sm:p-6 flex flex-col">
      {/* Two Lobbies Switcher: Side-by-Side on Mobile & Desktop */}
      <div className="grid grid-cols-2 gap-2 sm:gap-3 mb-4 sm:mb-5">
        <button
          type="button"
          onClick={() => handleSelectLobby('JILI')}
          className={`flex items-center justify-between gap-2 sm:gap-3 px-3 py-2.5 sm:px-4 sm:py-3 rounded-2xl border-[1.5px] text-left transition-all cursor-pointer min-h-[54px] focus-visible:outline-2 focus-visible:outline-amber-300 ${
            activeLobby === 'JILI'
              ? 'bg-gradient-to-r from-amber-500/18 via-[#112c20] to-[#0b2117] border-amber-300/70 shadow-lg shadow-amber-950/25'
              : 'bg-[#081b13]/85 border-emerald-300/20 hover:border-amber-300/45 hover:bg-[#0c2419]'
          }`}
        >
          <div className="flex items-center gap-2 sm:gap-3 min-w-0">
            <div
              className={`w-8 h-8 sm:w-10 sm:h-10 rounded-xl border flex items-center justify-center shrink-0 ${
                activeLobby === 'JILI'
                  ? 'bg-amber-400/20 border-amber-300/60 text-amber-300'
                  : 'bg-[#0d251b] border-emerald-300/22 text-emerald-200/75'
              }`}
            >
              <svg viewBox="0 0 24 24" className="w-4 h-4 sm:w-5 sm:h-5" fill="none" stroke="currentColor" strokeWidth="1.8">
                <path d="M4 17l2-9 4 3.5L12 5l2 6.5L18 8l2 9H4z" strokeLinejoin="round" />
                <path d="M5 19.5h14" strokeLinecap="round" />
              </svg>
            </div>
            <div className="min-w-0">
              <div className="text-[10px] sm:text-[11px] font-mono-tabular font-semibold text-amber-300/85 leading-tight">
                Lobby 1
              </div>
              <div className="font-display text-sm sm:text-lg font-bold text-white tracking-wide truncate">
                JILI
              </div>
            </div>
          </div>
          <span
            className={`px-2 py-0.5 sm:px-2.5 sm:py-1 rounded-lg border text-[10px] sm:text-xs font-mono-tabular font-bold shrink-0 ${
              activeLobby === 'JILI'
                ? 'bg-amber-300 text-slate-950 border-amber-200'
                : 'bg-[#0d251b] text-emerald-200/80 border-emerald-300/22'
            }`}
          >
            {jiliCount}
          </span>
        </button>

        <button
          type="button"
          onClick={() => handleSelectLobby('PG')}
          className={`flex items-center justify-between gap-2 sm:gap-3 px-3 py-2.5 sm:px-4 sm:py-3 rounded-2xl border-[1.5px] text-left transition-all cursor-pointer min-h-[54px] focus-visible:outline-2 focus-visible:outline-emerald-300 ${
            activeLobby === 'PG'
              ? 'bg-gradient-to-r from-emerald-500/18 via-[#102c22] to-[#0b2117] border-emerald-300/70 shadow-lg shadow-emerald-950/25'
              : 'bg-[#081b13]/85 border-emerald-300/20 hover:border-emerald-300/45 hover:bg-[#0c2419]'
          }`}
        >
          <div className="flex items-center gap-2 sm:gap-3 min-w-0">
            <div
              className={`w-8 h-8 sm:w-10 sm:h-10 rounded-xl border flex items-center justify-center shrink-0 ${
                activeLobby === 'PG'
                  ? 'bg-emerald-400/20 border-emerald-300/60 text-emerald-300'
                  : 'bg-[#0d251b] border-emerald-300/22 text-emerald-200/75'
              }`}
            >
              <svg viewBox="0 0 24 24" className="w-4 h-4 sm:w-5 sm:h-5" fill="none" stroke="currentColor" strokeWidth="1.8">
                <path d="M12 3l8 6-8 12L4 9l8-6z" strokeLinejoin="round" />
                <path d="M4 9h16M12 3v18" strokeLinecap="round" />
              </svg>
            </div>
            <div className="min-w-0">
              <div className="text-[10px] sm:text-[11px] font-mono-tabular font-semibold text-emerald-300/85 leading-tight">
                Lobby 2
              </div>
              <div className="font-display text-sm sm:text-lg font-bold text-white tracking-wide truncate">
                PG
              </div>
            </div>
          </div>
          <span
            className={`px-2 py-0.5 sm:px-2.5 sm:py-1 rounded-lg border text-[10px] sm:text-xs font-mono-tabular font-bold shrink-0 ${
              activeLobby === 'PG'
                ? 'bg-emerald-400 text-slate-950 border-emerald-200'
                : 'bg-[#0d251b] text-emerald-200/80 border-emerald-300/22'
            }`}
          >
            {pgCount}
          </span>
        </button>
      </div>

      {/* Lobby Header & Search */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 mb-3.5">
        <div>
          <h2 className="font-display text-base sm:text-xl font-bold text-white">
            {activeLobby === 'JILI' ? '1 · JILI Lobby' : '2 · PG Lobby'}
          </h2>
          <p className="text-[11px] sm:text-xs text-emerald-200/65 mt-0.5">
            Select any game to open and play
          </p>
        </div>
        <input
          type="text"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder={`Search ${activeLobby} games...`}
          aria-label={`Search ${activeLobby} games`}
          className="bg-[#081b13]/90 border border-emerald-300/25 rounded-xl px-3.5 py-2 text-xs text-emerald-50 placeholder-emerald-300/40 focus:outline-none focus:border-emerald-300 w-full sm:w-56"
        />
      </div>

      {/* Series Filter Tabs (Shown when Lobby has multiple series) */}
      {seriesList.length > 2 && (
        <div className="flex items-center gap-1.5 overflow-x-auto pb-2.5 mb-3 border-b border-emerald-300/15">
          {seriesList.map((series) => {
            const shortLabel = series === 'All' ? `All ${activeLobby}` : series.replace(' Series', '');
            const isActive = selectedSeries === series;
            return (
              <button
                key={series}
                type="button"
                onClick={() => setSelectedSeries(series)}
                className={`px-3 py-1.5 rounded-lg border text-xs font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                  isActive
                    ? 'bg-emerald-400 text-slate-950 border-emerald-200 font-semibold'
                    : 'bg-[#081b13]/80 text-emerald-200/80 hover:text-white border-emerald-300/20'
                }`}
              >
                {shortLabel}
              </button>
            );
          })}
        </div>
      )}

      {/* Full-Width Games Grid (1-Click Pop-up Open) */}
      <div
        className={`grid grid-cols-1 sm:grid-cols-2 gap-2.5 sm:gap-3 ${
          activeLobby === 'JILI'
            ? 'lg:grid-cols-4'
            : 'md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5'
        }`}
      >
        {filteredRooms.length === 0 ? (
          <div className="col-span-full py-12 text-center text-xs text-emerald-300/65">
            No {activeLobby} games match &ldquo;{searchQuery}&rdquo;.
          </div>
        ) : (
          filteredRooms.map((room) => {
            const isSelected = room.id === selectedRoomId;
            const isSuperAce = room.id === 31;
            const isWestern3600 = room.id === 32;
            const isWonderfulJili = room.id === 1 || room.id === 2 || room.id === 3;
            const modelSurface = CARD_SURFACE_BY_MODEL[room.modelVariant];
            const tilePreviewShape = PREVIEW_SHAPE_CLASS[room.tileShape];
            return (
              <button
                key={room.id}
                type="button"
                disabled={disabled}
                onClick={() => onSelectRoom(room.id)}
                className={`group text-left p-3.5 sm:p-4 rounded-2xl border-[1.5px] transition-all cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed focus-visible:outline-2 focus-visible:outline-emerald-400 hover:-translate-y-0.5 ${
                  isSelected
                    ? `${modelSurface} ring-2 ring-emerald-300/45 shadow-lg`
                    : modelSurface
                }`}
              >
                <div className="flex items-center justify-between gap-2 text-[11px]">
                  <span className="font-mono-tabular font-semibold text-amber-300/90">
                    {room.code}
                  </span>
                  <span className="text-[11px] font-semibold text-emerald-200/85 group-hover:text-amber-300 transition-colors">
                    Play &rarr;
                  </span>
                </div>

                <div className="my-2.5 sm:my-3 py-2 px-2 rounded-xl bg-[#071810]/80 border border-emerald-300/20 flex items-center justify-center gap-1.5 text-lg min-h-[62px] sm:min-h-[68px]">
                  {isSuperAce
                    ? room.symbols.map((sym, idx) => (
                        <TaashCard key={idx} symbol={sym} size="sm" />
                      ))
                    : isWestern3600
                    ? room.symbols.map((sym, idx) => (
                        <div key={idx} className="w-8 h-9 shrink-0">
                          <WesternSymbolTile
                            compact
                            cell={{
                              uid: `pg-prev-${idx}`,
                              kind: sym as WesternSymbolKind,
                              goldFramed: idx === 1 || idx === 2,
                            }}
                          />
                        </div>
                      ))
                    : isWonderfulJili
                    ? room.symbols.map((sym, idx) => (
                        <WonderfulSymbolTile key={idx} symbol={sym} size="sm" />
                      ))
                    : room.symbols.map((sym, idx) => (
                        <span
                          key={idx}
                          className={`w-8 h-9 ${tilePreviewShape} bg-[#0d251b]/90 border border-emerald-300/24 flex items-center justify-center leading-none`}
                        >
                          {sym}
                        </span>
                      ))}
                </div>

                <div className="font-semibold text-sm text-white truncate">{room.name}</div>
                <div className="text-[11px] text-emerald-200/60 mt-0.5 truncate">
                  {room.series}
                </div>
              </button>
            );
          })
        )}
      </div>
    </section>
  );
}
