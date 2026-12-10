export type QuestSystem = 'star_quest' | 'aof_quest';

export type AppPhase = 'setup' | 'mission_prep' | 'play';

export type DifficultyLevel = 1 | 2 | 3 | 4;

export type StatusCondition = 'afflicted' | 'crippled' | 'diseased' | 'impaired';

export type TableQuarter = 1 | 2 | 3 | 4;
export type TableCorner = 1 | 2 | 3 | 4;

export type BoardLocation =
  | { kind: 'quarter'; index: TableQuarter }
  | { kind: 'corner'; index: TableCorner }
  | { kind: 'center' }
  | { kind: 'pick_quarter' }
  | { kind: 'pick_corner' };

export interface ConsumableItem {
  id: string;
  name: string;
  count: number;
}

export interface Hero {
  id: string;
  name: string;
  heroClass: string;
  faction: string;
  level: number;
  points: number;
  xp: number;
  credits: number;
  quality: string;
  defense: string;
  maxTough: number;
  currentWounds: number;
  maxPower: number;
  currentPower: number;
  str: string;
  dex: string;
  wil: string;
  rules: string;
  weapons: string;
  consumables: ConsumableItem[];
  skills: string[];
  activated: boolean;
  shaken: boolean;
  unconscious: boolean;
  conditions: StatusCondition[];
}

export interface EnemyTemplate {
  id: string;
  name: string;
  modelCount: number;
  quality: string;
  defense: string;
  points: number;
  rules: string;
  weapons: string;
  toughValue: number;
  hasAmbush: boolean;
  casterLevel: number | null;
}

export type EnemyActivity = 'ready' | 'active' | 'activated';

export interface ActiveEnemy {
  instanceId: string;
  templateId: string;
  name: string;
  modelCount: number;
  quality: string;
  defense: string;
  points: number;
  rules: string;
  weapons: string;
  toughValue: number;
  currentWounds: number;
  casterLevel: number | null;
  waveNumber: number;
  spawnRound: number;
  movedManually: boolean;
  isBossWave: boolean;
  spawnLocation: BoardLocation;
  ambushRoundsLeft: number; // 0 = on table, >0 = waiting in Ambush reserve
  activity: EnemyActivity;
  shaken: boolean;
  usedLimitedWeapons: string[];
}

export interface ObjectiveMarkerItem {
  id: string;
  label: string;
  location: BoardLocation;
  done: boolean;
}

export interface MissionObjectiveState {
  roll: number;
  code: string;
  title: string;
  statTest: 'Str' | 'Dex' | 'Wil';
  description: string;
  aiGoalText: string;
  completed: boolean;
  tokensCurrent: number;
  tokensTarget: number; // 0 if not token-based (6 for Target Defense, 3 for Safeguard)
  markers: ObjectiveMarkerItem[];
  targetHeroName?: string;
}

export interface SearchToken {
  id: string;
  group: 'quarter' | 'corner';
  location: BoardLocation;
  revealed: boolean;
  collected: boolean;
  resultText: string | null;
  rewardKind?: 'hazard' | 'item' | 'currency' | 'trove';
  rewardItemName?: string;
  rewardCurrencyAmount?: number;
  assignedHeroName?: string;
}

export type AwarenessLevel = 'full_assault' | 'alarmed' | 'vigilant';
export type TimeOfDayLevel = 'dusk' | 'night' | 'dawn' | 'day';
export type WeatherLevel = 'worsening' | 'bad' | 'improving' | 'good';

export interface OptionalChallengesConfig {
  bossFightsEnabled: boolean;
  awarenessEnabled: boolean;
  timeOfDayEnabled: boolean;
  weatherEnabled: boolean;
  randomEventsEnabled: boolean;
}

export interface ActiveChallengesState {
  awareness: AwarenessLevel;
  timeOfDay: TimeOfDayLevel;
  weather: WeatherLevel;
  bossFightTriggered: boolean;
  bossWaveCleared: boolean;
  currentEvent: ActiveRandomEvent | null;
}

export interface ActiveRandomEvent {
  code: string;
  title: string;
  effect: string;
  targetHeroName?: string;
  targetQuarter?: TableQuarter;
  modifierTag?: 'def-1' | 'hit-1' | 'range-6' | 'morale-1' | 'none';
}

export interface AiActivationBriefing {
  enemyId: string;
  advanceInches: number;
  rushInches: number;
  chargeInches: number;
  isImmobile: boolean;
  isShaken: boolean;
  cannotBeShakenTough9: boolean;
  preferredStyle: 'shoot' | 'melee' | 'balanced';
  styleReason: string;
  steps: string[];
  aiGoal: string;
  activeModifiers: string[];
  specialReminders: string[];
  casterLevel: number | null;
}

export interface SavedHeroPreset {
  id: string;
  name: string;
  system: QuestSystem;
  rawText: string;
  updatedAt: number;
}

export interface SavedCollectionPreset {
  id: string;
  name: string;
  system: QuestSystem;
  rawText: string;
  updatedAt: number;
}

export interface StoryAct {
  act: 1 | 2 | 3;
  title: string;
  location: string;
  paragraphs: string[];
  quote: string;
  source: 'offline' | 'custom';
}

export interface MissionStory {
  operationName: string;
  location: string;
  act1: StoryAct | null;
  act2: StoryAct | null;
  act3: StoryAct | null;
}

export interface GameState {
  system: QuestSystem;
  phase: AppPhase;
  difficulty: DifficultyLevel;
  heroes: Hero[];
  collectionTitle: string;
  collection: EnemyTemplate[];
  challengesConfig: OptionalChallengesConfig;
  challenges: ActiveChallengesState;
  heroCorner: BoardLocation;
  primary: MissionObjectiveState | null;
  secondary: MissionObjectiveState | null;
  primaryCompletedThisRound: boolean;
  searchTokens: SearchToken[];
  round: number;
  alertness: number;
  waveCount: number;
  enemies: ActiveEnemy[];
  activeEnemyId: string | null;
  lastCasterRoll: { enemyId: string; spellNum: number } | null;
  story: MissionStory;
  log: string[];
}

export type Rng = () => number;
