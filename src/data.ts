import type {
  AwarenessLevel,
  DifficultyLevel,
  QuestSystem,
  TimeOfDayLevel,
  WeatherLevel,
} from './types.ts';

export const SYSTEM_LABELS: Record<QuestSystem, { name: string; short: string; currency: string; currencyUnit: string }> = {
  star_quest: {
    name: 'Grimdark Future: Star Quest',
    short: 'Star Quest (Sci-Fi)',
    currency: 'Kredyty',
    currencyUnit: 'c',
  },
  aof_quest: {
    name: 'Age of Fantasy: Quest',
    short: 'AOF: Quest (Fantasy)',
    currency: 'Złoto',
    currencyUnit: 'g',
  },
};

export const DIFFICULTY_INFO: Record<
  DifficultyLevel,
  { name: string; wavePercent: number; hazardPayMultiplier: number }
> = {
  1: { name: 'Poziom 1 — Początkujący (25%)', wavePercent: 0.25, hazardPayMultiplier: 5 },
  2: { name: 'Poziom 2 — Średni (50%)', wavePercent: 0.5, hazardPayMultiplier: 10 },
  3: { name: 'Poziom 3 — Ekspert (100%)', wavePercent: 1.0, hazardPayMultiplier: 15 },
  4: { name: 'Poziom 4 — Legendarny (200%)', wavePercent: 2.0, hazardPayMultiplier: 20 },
};

export interface ObjectiveTemplate {
  roll: number;
  code: string;
  title: string;
  statTest: 'Str' | 'Dex' | 'Wil';
  tokensTarget: number;
  description: string;
  aiGoalText: string;
}

export const PRIMARY_OBJECTIVES: readonly ObjectiveTemplate[] = [
  {
    roll: 1,
    code: 'P1',
    title: 'Clean Sweep (Czystka)',
    statTest: 'Str',
    tokensTarget: 0,
    description:
      'Gdy zginie ostatni model z 1. fali Posiłków (Reinforcements), upuszcza znacznik celu w 1". Bohater w 1" wykonuje Akcję Skilla + test Str — zdany test usuwa znacznik i kończy cel.',
    aiGoalText: 'Środek stołu',
  },
  {
    roll: 2,
    code: 'P2',
    title: 'Target Defense (Obrona Celu)',
    statTest: 'Str',
    tokensTarget: 6,
    description:
      '1 znacznik w środku losowej ćwiartki lub środku stołu. Bohater w 1" wykonuje Akcję Skilla + test Str (aktywacja). Na końcu każdej rundy, jeśli Bohater jest w 3" bez wrogów w 3", znacznik dostaje +1 token. Cel ukończony przy 6 tokenach.',
    aiGoalText: 'Znacznik celu Target Defense',
  },
  {
    roll: 3,
    code: 'P3',
    title: 'Retrieval (Odzyskanie)',
    statTest: 'Dex',
    tokensTarget: 0,
    description:
      '1 znacznik w 6" od losowego narożnika (jeśli ten sam co Bohaterowie → przenieś na środek). Podniesienie: w 1", Akcja Skilla + test Dex (upuszcza w 1" przy Shaken). Ukończony, gdy niosący zakończy aktywację w 6" od narożnika Bohaterów.',
    aiGoalText: 'Znacznik Retrieval (lub niosący go Bohater)',
  },
  {
    roll: 4,
    code: 'P4',
    title: 'Investigation (Śledztwo)',
    statTest: 'Dex',
    tokensTarget: 0,
    description:
      '2 znaczniki w środkach 2 różnych ćwiartek (lub środku stołu). Bohater w 1" wykonuje Akcję Skilla + test Dex, aby usunąć znacznik. Cel ukończony po usunięciu obu znaczników.',
    aiGoalText: 'Najbliższy znacznik Investigation',
  },
  {
    roll: 5,
    code: 'P5',
    title: 'Area Search (Przeszukanie)',
    statTest: 'Wil',
    tokensTarget: 0,
    description:
      '3 znaczniki w środkach 3 różnych ćwiartek (lub środku stołu). Bohater w 1" wykonuje Akcję Skilla + test Wil, usuwa znacznik i rzuca D6: na 5+ (lub przy ostatnim znaczniku) cel jest ukończony.',
    aiGoalText: 'Najbliższy znacznik Area Search',
  },
  {
    roll: 6,
    code: 'P6',
    title: 'Delivery (Dostawa)',
    statTest: 'Wil',
    tokensTarget: 0,
    description:
      '2 znaczniki dostawy w 6" od 2 różnych narożników (kolizja z Bohaterami → środek) + 1 ładunek w strefie Bohaterów. Podniesienie ładunku: w 1", Akcja Skilla + test Wil (upuszcza przy Shaken). Zakończenie aktywacji z ładunkiem w 3" od punktu dostawy usuwa go. Usuń oba.',
    aiGoalText: 'Znacznik ładunku Delivery (lub niosący go Bohater)',
  },
];

export const SECONDARY_OBJECTIVES: readonly ObjectiveTemplate[] = [
  {
    roll: 1,
    code: 'S1',
    title: 'Interrogate (Przesłuchanie)',
    statTest: 'Wil',
    tokensTarget: 0,
    description:
      'Gdy zginie ostatni model z kolejnej fali Posiłków, upuszcza znacznik w 1". Bohater w 1" wykonuje Akcję Skilla + test Wil, aby usunąć znacznik i ukończyć cel.',
    aiGoalText: 'Środek stołu',
  },
  {
    roll: 2,
    code: 'S2',
    title: 'Safeguard (Zabezpieczenie)',
    statTest: 'Dex',
    tokensTarget: 3,
    description:
      '1 znacznik na środku stołu. Aktywacja: w 1", Akcja Skilla + test Dex. Na końcu rundy (+1 token jeśli Bohater w 3" bez wrogów). Ukończony przy 3 tokenach.',
    aiGoalText: 'Środek stołu (znacznik Safeguard)',
  },
  {
    roll: 3,
    code: 'S3',
    title: 'Capture (Przejęcie)',
    statTest: 'Str',
    tokensTarget: 0,
    description:
      '1 znacznik na środku stołu. Podniesienie: w 1", Akcja Skilla + test Str (upuszcza przy Shaken). Ukończony, gdy niosący zakończy aktywację w 6" od dowolnego narożnika.',
    aiGoalText: 'Znacznik Capture (lub niosący go Bohater)',
  },
  {
    roll: 4,
    code: 'S4',
    title: 'Sabotage (Sabotaż)',
    statTest: 'Wil',
    tokensTarget: 0,
    description:
      '1 znacznik w 6" od narożnika najdalszego od losowego Bohatera. Bohater w 1" wykonuje Akcję Skilla + test Wil, aby usunąć znacznik i ukończyć cel.',
    aiGoalText: 'Znacznik Sabotage (narożnik najdalszy od wybranego Bohatera)',
  },
  {
    roll: 5,
    code: 'S5',
    title: 'Scavenge (Szaber)',
    statTest: 'Dex',
    tokensTarget: 0,
    description:
      '2 znaczniki w 6" od 2 narożników najbliższych losowemu Bohaterowi. W 1": Akcja Skilla + test Dex, usuń znacznik i rzuć D6 — na 4+ (lub przy ostatnim znaczniku) cel ukończony.',
    aiGoalText: 'Najbliższy znacznik Scavenge',
  },
  {
    roll: 6,
    code: 'S6',
    title: 'Escort (Eskorta)',
    statTest: 'Str',
    tokensTarget: 0,
    description:
      '1 znacznik celu w 3" od losowego Bohatera + 1 punkt ewakuacji w 6" od najdalszego narożnika od tego Bohatera. Podniesienie: w 1", Akcja Skilla + test Str (upuszcza przy Shaken). Ukończony po zakończeniu aktywacji w 3" od punktu ewakuacji.',
    aiGoalText: 'Znacznik Escort (lub niosący go Bohater)',
  },
];

export const AWARENESS_INFO: Record<AwarenessLevel, { label: string; desc: string }> = {
  full_assault: {
    label: 'Full Assault (Pełny Szturm)',
    desc: 'Na końcu każdej rundy rzut D6: na 1–2 Alertness +1.',
  },
  alarmed: {
    label: 'Alarmed (Zaalarmowani)',
    desc: 'Na końcu każdej rundy rzut D6: na 1 Alertness +1.',
  },
  vigilant: {
    label: 'Vigilant (Czujni)',
    desc: 'Brak dodatkowego efektu.',
  },
};

export const TIME_OF_DAY_INFO: Record<
  TimeOfDayLevel,
  { label: string; desc: string; next: TimeOfDayLevel }
> = {
  dusk: {
    label: 'Dusk (Zmierzch)',
    desc: 'Brak efektu. Przechodzi w Night po Posiłkach.',
    next: 'night',
  },
  night: {
    label: 'Night (Noc)',
    desc: '-1 do trafienia w strzelaniu i LoS ograniczony do 12". Przechodzi w Dawn po Posiłkach.',
    next: 'dawn',
  },
  dawn: {
    label: 'Dawn (Świt)',
    desc: '-1 do trafienia w strzelaniu. Przechodzi w Day po Posiłkach.',
    next: 'day',
  },
  day: {
    label: 'Day (Dzień)',
    desc: 'Brak efektu.',
    next: 'day',
  },
};

export const WEATHER_INFO: Record<
  WeatherLevel,
  { label: string; desc: string; next: WeatherLevel }
> = {
  worsening: {
    label: 'Worsening (Pogarszająca się)',
    desc: 'Brak efektu. Przechodzi w Bad po Posiłkach.',
    next: 'bad',
  },
  bad: {
    label: 'Bad (Zła pogoda)',
    desc: '-1 do trafienia w walce wręcz i ruch skrócony o połowę. Przechodzi w Improving po Posiłkach.',
    next: 'improving',
  },
  improving: {
    label: 'Improving (Poprawiająca się)',
    desc: '-1 do trafienia w walce wręcz. Przechodzi w Good po Posiłkach.',
    next: 'good',
  },
  good: {
    label: 'Good (Dobra pogoda)',
    desc: 'Brak efektu.',
    next: 'good',
  },
};

export interface TreasureTableEntry {
  pouchName: string;
  pouchItems: [string, string, string]; // 1-3, 4-5, 6
  bagName: string;
  bagItems: [string, string, string];
  boxName: string;
  boxItems: [string, string, string];
  stashName: string;
  stashAmounts: [string, string, string];
}

export const TREASURE_TABLES: Record<QuestSystem, TreasureTableEntry> = {
  star_quest: {
    pouchName: 'Injector Pouch',
    pouchItems: ['Courage Injector', 'Frenzy Injector', 'Power Injector'],
    bagName: 'Grenade Bag',
    bagItems: ['Noise Grenade', 'Grease Grenade', 'Stun Grenade'],
    boxName: 'Kit Box',
    boxItems: ['Curing Kit', 'Teleport Kit', 'Med Kit'],
    stashName: 'Credits Stash',
    stashAmounts: ['5c', '10c', '15c'],
  },
  aof_quest: {
    pouchName: 'Elixir Pouch',
    pouchItems: ['Heroic Elixir', 'Conquest Elixir', 'Power Elixir'],
    bagName: 'Bomb Bag',
    bagItems: ['Noise Bomb', 'Grease Bomb', 'Stunning Bomb'],
    boxName: 'Potion Box',
    boxItems: ['Curing Potion', 'Teleport Potion', 'Health Potion'],
    stashName: 'Gold Stash',
    stashAmounts: ['5g', '10g', '15g'],
  },
};

export interface RandomEventDefinition {
  code: string;
  titleSq: string;
  titleAof: string;
  effectSq: string;
  effectAof?: string;
  targetsHero?: boolean;
  targetsQuarter?: boolean;
  modifierTag?: 'def-1' | 'hit-1' | 'range-6' | 'morale-1';
}

export const RANDOM_EVENTS: readonly RandomEventDefinition[] = [
  { code: '11', titleSq: 'Lightning Strike', titleAof: 'Lightning Strike', effectSq: 'Jeden losowy Bohater staje się Unconscious.', targetsHero: true },
  { code: '12', titleSq: 'Stuck in the Mud', titleAof: 'Stuck in the Mud', effectSq: 'Jeden losowy Bohater otrzymuje status Impaired.', targetsHero: true },
  { code: '13', titleSq: 'Debilitating Static', titleAof: 'Debilitating Curse', effectSq: 'Jeden losowy Bohater ma -1 do testów Str do następnego zdarzenia.', targetsHero: true },
  { code: '14', titleSq: 'Falling Debris', titleAof: 'Falling Debris', effectSq: 'Jeden losowy Bohater otrzymuje D3 ran.', targetsHero: true },
  { code: '15', titleSq: 'Razor Vines', titleAof: 'Razor Vines', effectSq: 'Jeden losowy Bohater otrzymuje status Crippled.', targetsHero: true },
  { code: '16', titleSq: 'Shifting Illusion', titleAof: 'Shifting Illusion', effectSq: 'Jeden losowy Bohater ma -1 do testów Wil do następnego zdarzenia.', targetsHero: true },

  { code: '21', titleSq: 'Explosive Trap', titleAof: 'Magic Trap', effectSq: 'Jeden losowy Bohater otrzymuje D3 trafień (hits).', targetsHero: true },
  { code: '22', titleSq: 'Alien Shriek', titleAof: 'Eldritch Shriek', effectSq: 'Jeden losowy Bohater traci D3 Power.', targetsHero: true },
  { code: '23', titleSq: 'Anomalous Gale', titleAof: 'Hexed Gale', effectSq: 'Jeden losowy Bohater otrzymuje status Afflicted.', targetsHero: true },
  { code: '24', titleSq: 'Swarm Attack', titleAof: 'Swarm Attack', effectSq: 'Jeden losowy Bohater staje się Shaken.', targetsHero: true },
  { code: '25', titleSq: 'Sticky Foliage', titleAof: 'Sticky Foliage', effectSq: 'Jeden losowy Bohater ma -1 do testów Dex do następnego zdarzenia.', targetsHero: true },
  { code: '26', titleSq: 'Venomous Moss', titleAof: 'Venomous Moss', effectSq: 'Jeden losowy Bohater otrzymuje status Diseased.', targetsHero: true },

  { code: '31', titleSq: 'Crumbling Earth', titleAof: 'Crumbling Earth', effectSq: 'Jedna losowa ćwiartka stołu liczy się jako Dangerous Terrain do następnego zdarzenia.', targetsQuarter: true },
  { code: '32', titleSq: 'Solar Flare', titleAof: 'Melting Curse', effectSq: 'Wszyscy Bohaterowie i wrogowie mają -1 do rzutów Defense do następnego zdarzenia.', modifierTag: 'def-1' },
  { code: '33', titleSq: 'Dazing Spores', titleAof: 'Dazing Spores', effectSq: 'Wszyscy Bohaterowie i wrogowie mają -1 do trafienia (to hit) do następnego zdarzenia.', modifierTag: 'hit-1' },
  { code: '34', titleSq: 'Heavy Rain', titleAof: 'Heavy Rain', effectSq: 'Jedna losowa ćwiartka stołu liczy się jako Difficult Terrain do następnego zdarzenia.', targetsQuarter: true },
  { code: '35', titleSq: 'Thick Clouds', titleAof: 'Thick Clouds', effectSq: 'Wszyscy Bohaterowie i wrogowie mają -6" zasięgu strzelania do następnego zdarzenia.', modifierTag: 'range-6' },
  { code: '36', titleSq: 'Terrifying Quakes', titleAof: 'Terrifying Quakes', effectSq: 'Wszyscy Bohaterowie i wrogowie mają -1 do testów Morale do następnego zdarzenia.', modifierTag: 'morale-1' },

  { code: '41', titleSq: 'Psychic Pool', titleAof: 'Magical Pool', effectSq: 'Jeden losowy Bohater ma +1 do testów Morale do następnego zdarzenia.', targetsHero: true },
  { code: '42', titleSq: 'Robot Guide', titleAof: 'Animal Guide', effectSq: 'Jeden losowy Bohater ma +1 do testów Dex do następnego zdarzenia.', targetsHero: true },
  { code: '43', titleSq: 'Treasure Holopad', titleAof: 'Treasure Map', effectSq: 'Umieść D3 dodatkowych Search Tokens w 6" od środków różnych ćwiartek stołu.' },
  { code: '44', titleSq: 'Spotter Drone', titleAof: 'Spotter Bird', effectSq: 'Jeden losowy Bohater ma +6" zasięgu strzelania do następnego zdarzenia.', targetsHero: true },
  { code: '45', titleSq: 'Refreshment Kit', titleAof: 'Refreshing Grubs', effectSq: 'Jeden losowy Bohater odzyskuje D3 Power.', targetsHero: true },
  { code: '46', titleSq: 'Sinkhole', titleAof: 'Sinkhole', effectSq: 'Jedna losowa jednostka wroga staje się Shaken (Tough 9+ bierze D3 ran).' },

  { code: '51', titleSq: 'Psychic Fog', titleAof: 'Mystic Fog', effectSq: 'Jeden losowy Bohater ma +1 do testów Wil do następnego zdarzenia.', targetsHero: true },
  { code: '52', titleSq: 'Haste Stims', titleAof: 'Haste Berries', effectSq: 'Jeden losowy Bohater rusza się +2" na Advance i +4" na Rush/Charge do następnego zdarzenia.', targetsHero: true },
  { code: '53', titleSq: 'Invigorating Fumes', titleAof: 'Weapon Enchantment', effectSq: 'Jeden losowy Bohater ma +1 do trafienia w walce wręcz do następnego zdarzenia.', targetsHero: true },
  { code: '54', titleSq: 'Support Robot', titleAof: 'Supporting Spirit', effectSq: 'Jeden losowy Bohater ma +1 do testów Str do następnego zdarzenia.', targetsHero: true },
  { code: '55', titleSq: 'Enhancing Force-Field', titleAof: 'Enchanted Winds', effectSq: 'Jeden losowy Bohater ma +1 do trafienia w strzelaniu do następnego zdarzenia.', targetsHero: true },
  { code: '56', titleSq: 'Shield-Projector Drone', titleAof: 'Guardian Spirit', effectSq: 'Jeden losowy Bohater ma +1 do rzutów Defense do następnego zdarzenia.', targetsHero: true },

  { code: '61', titleSq: 'Injector Pouch', titleAof: 'Elixir Pouch', effectSq: 'Jeden losowy Bohater otrzymuje 1x Power Injector.', effectAof: 'Jeden losowy Bohater otrzymuje 1x Power Elixir.', targetsHero: true },
  { code: '62', titleSq: 'Prophetic Vision', titleAof: 'Prophetic Vision', effectSq: 'Odkryj zawartość D3 losowych nieodkrytych Search Tokens na stole.' },
  { code: '63', titleSq: 'Grenade Bag', titleAof: 'Bomb Bag', effectSq: 'Jeden losowy Bohater otrzymuje 1x Stun Grenade.', effectAof: 'Jeden losowy Bohater otrzymuje 1x Stunning Bomb.', targetsHero: true },
  { code: '64', titleSq: 'Credits Stash', titleAof: 'Gold Stash', effectSq: 'Jeden losowy Bohater otrzymuje 15c.', effectAof: 'Jeden losowy Bohater otrzymuje 15g.', targetsHero: true },
  { code: '65', titleSq: 'Kit Box', titleAof: 'Potion Box', effectSq: 'Jeden losowy Bohater otrzymuje 1x Med Kit.', effectAof: 'Jeden losowy Bohater otrzymuje 1x Health Potion.', targetsHero: true },
  { code: '66', titleSq: 'Godly Blessing', titleAof: 'Godly Sunrays', effectSq: 'Jeden losowy Bohater otrzymuje D3 XP.', targetsHero: true },
];
