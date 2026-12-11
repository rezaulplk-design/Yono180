import { NatureRoom } from '../types/arcade';

export const SCATTER_SYMBOL = '🌟';
export const WILD_SYMBOL = 'WILD';
export const GOLD_WILD_SYMBOL = 'GOLD_WILD';

export const SUPER_ACE_DECK = [
  'A♠',
  'K♥',
  'Q♦',
  'J♣',
  '10♠',
  '9♥',
  '8♦',
  '7♣',
  '6♠',
  '5♥',
  '4♦',
] as const;

export const SUPER_ACE_POINTS: Record<string, number> = {
  A: 10,
  K: 8,
  Q: 6,
  J: 4,
  '10': 2,
  '9': 1,
  '8': 0.01,
  '7': 0.005,
  '6': 0.004,
  '5': 0.002,
  '4': 0.001,
};

export const NATURE_ROOMS: NatureRoom[] = [
  // Lobby 1: JILI (4 Signature Custom-Symbol Games)
  { id: 31, lobby: 'JILI', modelVariant: 'royal-taash', tileShape: 'classic', code: '01 · JILI', name: 'Super Ace', series: 'JILI Signature', cost: 20, maxMultiplier: 50, symbols: ['A♠', 'K♥', 'WILD', 'GOLD_WILD', 'Q♦'], accentColor: '#fbbf24' },
  { id: 1, lobby: 'JILI', modelVariant: 'abyssal-kraken', tileShape: 'bevel', code: '02 · JILI', name: 'Power of The Kraken II', series: 'JILI Signature', cost: 20, maxMultiplier: 28, symbols: ['KRAKEN', 'TRIDENT', 'CHEST', 'ANCHOR', 'PEARL'], accentColor: '#38bdf8' },
  { id: 2, lobby: 'JILI', modelVariant: 'tropical-jungle', tileShape: 'cushion', code: '03 · JILI', name: 'Jungle Delight', series: 'JILI Signature', cost: 20, maxMultiplier: 24, symbols: ['PINEAPPLE', 'WATERMELON', 'HIBISCUS', 'COCONUT', 'MANGO'], accentColor: '#34d399' },
  { id: 3, lobby: 'JILI', modelVariant: 'aztec-ape', tileShape: 'arch', code: '04 · JILI', name: 'Wild Ape II', series: 'JILI Signature', cost: 25, maxMultiplier: 32, symbols: ['GOLDEN_APE', 'JUNGLE_MASK', 'PANTHER', 'BANANA', 'TEMPLE_DRUM'], accentColor: '#fbbf24' },

  // Lobby 2: PG Games (27 Games including Wild Bounty 3600)
  { id: 32, lobby: 'PG', modelVariant: 'desert-oasis', tileShape: 'classic', code: 'PG #01', name: 'Wild Bounty 3600', series: '3600 Ways Western', cost: 20, maxMultiplier: 1024, symbols: ['WILD', 'BANDIT', 'WHISKEY', 'REVOLVER', 'SUPER_SCATTER'], accentColor: '#f59e0b' },
  { id: 4, lobby: 'PG', modelVariant: 'bamboo-grove', tileShape: 'cushion', code: 'PG #02', name: 'Lotus Lagoon 4×4', series: 'Sacred Grove Series', cost: 25, maxMultiplier: 14, symbols: ['🪷', '🐸', '🦢', '💧', '🪴'], accentColor: '#2dd4bf' },
  { id: 5, lobby: 'PG', modelVariant: 'bamboo-grove', tileShape: 'arch', code: 'PG #03', name: 'Ancient Banyan 4×4', series: 'Sacred Grove Series', cost: 30, maxMultiplier: 15, symbols: ['🌳', '🦉', '🍄', '🌰', '🕯️'], accentColor: '#10b981' },

  { id: 6, lobby: 'PG', modelVariant: 'alpine-frost', tileShape: 'bevel', code: 'PG #03', name: 'Alpine Mist Peak 4×4', series: 'Alpine Mist Series', cost: 30, maxMultiplier: 15, symbols: ['🏔️', '🦅', '🌲', '❄️', '🦌'], accentColor: '#38bdf8' },
  { id: 7, lobby: 'PG', modelVariant: 'alpine-frost', tileShape: 'classic', code: 'PG #04', name: 'Glacier Creek 4×4', series: 'Alpine Mist Series', cost: 35, maxMultiplier: 16, symbols: ['🧊', '🐺', '🌨️', '💎', '🪵'], accentColor: '#38bdf8' },
  { id: 8, lobby: 'PG', modelVariant: 'alpine-frost', tileShape: 'arch', code: 'PG #05', name: 'Pinecrest Lodge 4×4', series: 'Alpine Mist Series', cost: 35, maxMultiplier: 16, symbols: ['🌲', '🐻', '🔥', '🍯', '🍂'], accentColor: '#f59e0b' },
  { id: 9, lobby: 'PG', modelVariant: 'alpine-frost', tileShape: 'cushion', code: 'PG #06', name: 'Edelweiss Meadow 4×4', series: 'Alpine Mist Series', cost: 40, maxMultiplier: 18, symbols: ['🌼', '🐐', '⛰️', '🐝', '🥛'], accentColor: '#fbbf24' },
  { id: 10, lobby: 'PG', modelVariant: 'alpine-frost', tileShape: 'bevel', code: 'PG #07', name: 'Aurora Ridge 4×4', series: 'Alpine Mist Series', cost: 40, maxMultiplier: 18, symbols: ['🌌', '🦊', '🌠', '❄️', '🌲'], accentColor: '#34d399' },

  { id: 11, lobby: 'PG', modelVariant: 'coral-lagoon', tileShape: 'cushion', code: 'PG #08', name: 'Coral Atoll 4×4', series: 'Coral Reef Series', cost: 25, maxMultiplier: 14, symbols: ['🪸', '🐠', '🐢', '🐚', '🌊'], accentColor: '#2dd4bf' },
  { id: 12, lobby: 'PG', modelVariant: 'coral-lagoon', tileShape: 'bevel', code: 'PG #09', name: 'Pearl Trench 4×4', series: 'Coral Reef Series', cost: 45, maxMultiplier: 20, symbols: ['🦪', '🐙', '🦈', '🔱', '🫧'], accentColor: '#38bdf8' },
  { id: 13, lobby: 'PG', modelVariant: 'coral-lagoon', tileShape: 'classic', code: 'PG #10', name: 'Kelp Forest 4×4', series: 'Coral Reef Series', cost: 30, maxMultiplier: 15, symbols: ['🌿', '🦭', '🐡', '🦀', '⚓'], accentColor: '#10b981' },
  { id: 14, lobby: 'PG', modelVariant: 'coral-lagoon', tileShape: 'arch', code: 'PG #11', name: 'Manta Drift 4×4', series: 'Coral Reef Series', cost: 50, maxMultiplier: 22, symbols: ['🐋', '🐬', '🌊', '🐚', '🧭'], accentColor: '#06b6d4' },
  { id: 15, lobby: 'PG', modelVariant: 'coral-lagoon', tileShape: 'cushion', code: 'PG #12', name: 'Tidepool Cove 4×4', series: 'Coral Reef Series', cost: 20, maxMultiplier: 12, symbols: ['🦀', '🦞', '⭐', '🪨', '💧'], accentColor: '#fb923c' },

  { id: 16, lobby: 'PG', modelVariant: 'redwood-cedar', tileShape: 'classic', code: 'PG #13', name: 'Redwood Titans 4×4', series: 'Redwood Canopy Series', cost: 50, maxMultiplier: 22, symbols: ['🌲', '🦌', '🍄', '🪵', '🪶'], accentColor: '#10b981' },
  { id: 17, lobby: 'PG', modelVariant: 'redwood-cedar', tileShape: 'cushion', code: 'PG #14', name: 'Fern Hollow 4×4', series: 'Redwood Canopy Series', cost: 30, maxMultiplier: 15, symbols: ['🌿', '🦔', '🌰', '🐞', '🍃'], accentColor: '#4ade80' },
  { id: 18, lobby: 'PG', modelVariant: 'redwood-cedar', tileShape: 'bevel', code: 'PG #15', name: 'Misty Waterfall 4×4', series: 'Redwood Canopy Series', cost: 45, maxMultiplier: 20, symbols: ['💧', '🌈', '🪨', '🐟', '🌿'], accentColor: '#38bdf8' },
  { id: 19, lobby: 'PG', modelVariant: 'redwood-cedar', tileShape: 'arch', code: 'PG #16', name: 'Firefly Glade 4×4', series: 'Redwood Canopy Series', cost: 60, maxMultiplier: 24, symbols: ['✨', '🌙', '🦉', '🍄', '🌸'], accentColor: '#fbbf24' },
  { id: 20, lobby: 'PG', modelVariant: 'redwood-cedar', tileShape: 'classic', code: 'PG #17', name: 'Timberline Trail 4×4', series: 'Redwood Canopy Series', cost: 40, maxMultiplier: 18, symbols: ['🥾', '🐿️', '🌲', '🧭', '🍎'], accentColor: '#f59e0b' },

  { id: 21, lobby: 'PG', modelVariant: 'desert-oasis', tileShape: 'arch', code: 'PG #18', name: 'Amber Oasis 4×4', series: 'Desert Oasis Series', cost: 50, maxMultiplier: 22, symbols: ['🌴', '🐪', '🌵', '☀️', '🏺'], accentColor: '#fbbf24' },
  { id: 22, lobby: 'PG', modelVariant: 'desert-oasis', tileShape: 'bevel', code: 'PG #19', name: 'Saffron Dunes 4×4', series: 'Desert Oasis Series', cost: 60, maxMultiplier: 25, symbols: ['🏜️', '🦂', '🐍', '💎', '🌅'], accentColor: '#f59e0b' },
  { id: 23, lobby: 'PG', modelVariant: 'desert-oasis', tileShape: 'classic', code: 'PG #20', name: 'Canyon Mirage 4×4', series: 'Desert Oasis Series', cost: 70, maxMultiplier: 28, symbols: ['🪨', '🦅', '🌵', '🔥', '🪶'], accentColor: '#fb923c' },
  { id: 24, lobby: 'PG', modelVariant: 'desert-oasis', tileShape: 'cushion', code: 'PG #21', name: 'Sunburst Mesa 4×4', series: 'Desert Oasis Series', cost: 55, maxMultiplier: 22, symbols: ['☀️', '🦎', '🌻', '🏺', '🏜️'], accentColor: '#facc15' },
  { id: 25, lobby: 'PG', modelVariant: 'desert-oasis', tileShape: 'arch', code: 'PG #22', name: 'Starlit Wadi 4×4', series: 'Desert Oasis Series', cost: 75, maxMultiplier: 30, symbols: ['🌙', '🌴', '🦊', '✨', '⛺'], accentColor: '#fbbf24' },

  { id: 26, lobby: 'PG', modelVariant: 'biolume-cavern', tileShape: 'cushion', code: 'PG #23', name: 'Biolume Cavern 4×4', series: 'Biolume Cavern Series', cost: 80, maxMultiplier: 32, symbols: ['🍄', '💎', '🦇', '🫧', '🔮'], accentColor: '#34d399' },
  { id: 27, lobby: 'PG', modelVariant: 'biolume-cavern', tileShape: 'bevel', code: 'PG #24', name: 'Crystal Grotto 4×4', series: 'Biolume Cavern Series', cost: 85, maxMultiplier: 34, symbols: ['💎', '🪨', '🕯️', '🪙', '✨'], accentColor: '#38bdf8' },
  { id: 28, lobby: 'PG', modelVariant: 'biolume-cavern', tileShape: 'arch', code: 'PG #25', name: 'Jade Waterfall 4×4', series: 'Biolume Cavern Series', cost: 90, maxMultiplier: 36, symbols: ['🐉', '💧', '🪷', '🎋', '🪙'], accentColor: '#10b981' },
  { id: 29, lobby: 'PG', modelVariant: 'biolume-cavern', tileShape: 'classic', code: 'PG #26', name: 'Orchid Conservatory 4×4', series: 'Biolume Cavern Series', cost: 95, maxMultiplier: 38, symbols: ['🌺', '🦋', '🌸', '🕊️', '🍯'], accentColor: '#f472b6' },
];
