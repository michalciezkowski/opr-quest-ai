import {
  AWARENESS_INFO,
  DIFFICULTY_INFO,
  PRIMARY_OBJECTIVES,
  RANDOM_EVENTS,
  SECONDARY_OBJECTIVES,
  TIME_OF_DAY_INFO,
  TREASURE_TABLES,
  WEATHER_INFO,
} from './data.ts';
import { splitTopLevelCommaList } from './glossary.ts';
import { nextId } from './parser.ts';
import {
  createEmptyStory,
  generateAct1Offline,
  generateAct2Offline,
  generateAct3Offline,
} from './story.ts';
import type {
  ActiveEnemy,
  ActiveRandomEvent,
  AiActivationBriefing,
  AwarenessLevel,
  BoardLocation,
  DifficultyLevel,
  EnemyTemplate,
  GameState,
  Hero,
  MissionObjectiveState,
  ObjectiveMarkerItem,
  QuestSystem,
  Rng,
  SearchToken,
  StatusCondition,
  TableCorner,
  TableQuarter,
  TimeOfDayLevel,
  WeatherLevel,
} from './types.ts';

export function rollDie(sides: number, rng: Rng = Math.random): number {
  const raw = rng();
  const clamped = Number.isFinite(raw) ? Math.min(Math.max(raw, 0), 0.999999999) : 0;
  return Math.floor(clamped * sides) + 1;
}

export function rollD3(rng: Rng = Math.random): number {
  return Math.ceil(rollDie(6, rng) / 2);
}

export function pickRandom<T>(items: readonly T[], rng: Rng = Math.random): T {
  return items[rollDie(items.length, rng) - 1];
}

export function createInitialGameState(system: QuestSystem = 'star_quest'): GameState {
  return {
    system,
    phase: 'setup',
    difficulty: 2,
    heroes: [],
    collectionTitle: '',
    collection: [],
    challengesConfig: {
      bossFightsEnabled: true,
      awarenessEnabled: false,
      timeOfDayEnabled: false,
      weatherEnabled: false,
      randomEventsEnabled: true,
    },
    challenges: {
      awareness: 'vigilant',
      timeOfDay: 'day',
      weather: 'good',
      bossFightTriggered: false,
      bossWaveCleared: false,
      currentEvent: null,
    },
    heroCorner: { kind: 'corner', index: 1 },
    primary: null,
    secondary: null,
    primaryCompletedThisRound: false,
    searchTokens: [],
    round: 1,
    alertness: 0,
    waveCount: 0,
    enemies: [],
    activeEnemyId: null,
    lastCasterRoll: null,
    story: createEmptyStory(),
    log: [],
  };
}

export function getPartyTotalPoints(heroes: Hero[]): number {
  return heroes.reduce((sum, h) => sum + h.points, 0);
}

export function getWaveBudget(
  heroes: Hero[],
  difficulty: DifficultyLevel,
  isBossWave = false,
): number {
  const base = Math.round(getPartyTotalPoints(heroes) * DIFFICULTY_INFO[difficulty].wavePercent);
  return isBossWave ? base * 2 : base;
}

export function getAvailableCollectionTemplates(
  collection: EnemyTemplate[],
  activeEnemies: ActiveEnemy[],
): EnemyTemplate[] {
  const busyIds = new Set(activeEnemies.map((e) => e.templateId));
  return collection.filter((tpl) => !busyIds.has(tpl.id));
}

export function rollQuarterLocation(rng: Rng = Math.random): BoardLocation {
  const r = rollDie(6, rng);
  if (r <= 4) {
    return { kind: 'quarter', index: r as TableQuarter };
  }
  return { kind: 'pick_quarter' };
}

export function rollCornerLocation(rng: Rng = Math.random): BoardLocation {
  const r = rollDie(6, rng);
  if (r <= 4) {
    return { kind: 'corner', index: r as TableCorner };
  }
  return { kind: 'pick_corner' };
}

export function formatLocationLabel(loc: BoardLocation): string {
  switch (loc.kind) {
    case 'quarter':
      return `Ćwiartka Q${loc.index}`;
    case 'corner':
      return `Narożnik C${loc.index}`;
    case 'center':
      return 'Środek stołu';
    case 'pick_quarter':
      return 'Wybierz ćwiartkę (5–6)';
    case 'pick_corner':
      return 'Wybierz narożnik (5–6)';
  }
}

export function draftWaveFromCollection(
  available: EnemyTemplate[],
  budget: number,
  waveNumber: number,
  isSentries: boolean,
  isBossWave: boolean,
  rng: Rng = Math.random,
): ActiveEnemy[] {
  if (available.length === 0 || budget <= 0) {
    return [];
  }

  // Shuffle a copy of available templates, then greedily pick fitting units
  const shuffled = [...available];
  for (let i = shuffled.length - 1; i > 0; i -= 1) {
    const j = rollDie(i + 1, rng) - 1;
    const tmp = shuffled[i];
    shuffled[i] = shuffled[j];
    shuffled[j] = tmp;
  }

  let bestCombo: EnemyTemplate[] = [];
  let bestSpent = 0;

  // Run several randomized greedy passes to get close to the exact budget
  const attempts = Math.min(12, Math.max(4, available.length));
  for (let attempt = 0; attempt < attempts; attempt += 1) {
    const pool = [...shuffled];
    if (attempt > 0) {
      for (let i = pool.length - 1; i > 0; i -= 1) {
        const j = rollDie(i + 1, rng) - 1;
        const tmp = pool[i];
        pool[i] = pool[j];
        pool[j] = tmp;
      }
    }

    const picked: EnemyTemplate[] = [];
    let spent = 0;
    for (const tpl of pool) {
      if (spent + tpl.points <= budget) {
        picked.push(tpl);
        spent += tpl.points;
      }
    }

    if (spent > bestSpent) {
      bestSpent = spent;
      bestCombo = picked;
    }
    if (bestSpent === budget) {
      break;
    }
  }

  // Fallback: if even the cheapest unit exceeds budget, pick the cheapest single unit
  if (bestCombo.length === 0) {
    const cheapest = [...available].sort((a, b) => a.points - b.points)[0];
    if (cheapest) {
      bestCombo = [cheapest];
    }
  }

  return bestCombo.map((tpl) => {
    const spawnLocation = isSentries ? rollQuarterLocation(rng) : rollCornerLocation(rng);
    const ambushRoundsLeft = tpl.hasAmbush ? rollD3(rng) : 0;
    return {
      instanceId: nextId('inst'),
      templateId: tpl.id,
      name: tpl.name,
      modelCount: tpl.modelCount,
      quality: tpl.quality,
      defense: tpl.defense,
      points: tpl.points,
      rules: tpl.rules,
      weapons: tpl.weapons,
      toughValue: tpl.toughValue,
      casterLevel: tpl.casterLevel,
      waveNumber,
      isBossWave,
      spawnLocation,
      ambushRoundsLeft,
      activity: 'ready',
      shaken: false,
      usedLimitedWeapons: [],
    };
  });
}

function buildPrimaryObjective(
  roll: number,
  heroCorner: BoardLocation,
  rng: Rng,
): MissionObjectiveState {
  const tpl = PRIMARY_OBJECTIVES[roll - 1] ?? PRIMARY_OBJECTIVES[0];
  const markers: ObjectiveMarkerItem[] = [];

  const quarterOrCenterPool: BoardLocation[] = [
    { kind: 'quarter', index: 1 },
    { kind: 'quarter', index: 2 },
    { kind: 'quarter', index: 3 },
    { kind: 'quarter', index: 4 },
    { kind: 'center' },
  ];

  const pickDistinct = (pool: BoardLocation[], count: number): BoardLocation[] => {
    const copy = [...pool];
    const out: BoardLocation[] = [];
    for (let i = 0; i < count && copy.length > 0; i += 1) {
      const idx = rollDie(copy.length, rng) - 1;
      out.push(copy.splice(idx, 1)[0]);
    }
    return out;
  };

  if (roll === 1) {
    markers.push({ id: nextId('obj'), label: 'AI Goal (Środek)', location: { kind: 'center' }, done: false });
  } else if (roll === 2) {
    const [loc] = pickDistinct(quarterOrCenterPool, 1);
    markers.push({ id: nextId('obj'), label: 'Cel Target Defense', location: loc, done: false });
  } else if (roll === 3) {
    const cornerIdx = rollDie(4, rng) as TableCorner;
    const loc: BoardLocation =
      heroCorner.kind === 'corner' && heroCorner.index === cornerIdx
        ? { kind: 'center' }
        : { kind: 'corner', index: cornerIdx };
    markers.push({ id: nextId('obj'), label: 'Ładunek Retrieval', location: loc, done: false });
  } else if (roll === 4) {
    const locs = pickDistinct(quarterOrCenterPool, 2);
    locs.forEach((loc, idx) =>
      markers.push({ id: nextId('obj'), label: `Ślad #${idx + 1}`, location: loc, done: false }),
    );
  } else if (roll === 5) {
    const locs = pickDistinct(quarterOrCenterPool, 3);
    locs.forEach((loc, idx) =>
      markers.push({ id: nextId('obj'), label: `Strefa #${idx + 1}`, location: loc, done: false }),
    );
  } else if (roll === 6) {
    const corners: TableCorner[] = [1, 2, 3, 4];
    const picked: TableCorner[] = [];
    for (let i = 0; i < 2; i += 1) {
      const idx = rollDie(corners.length, rng) - 1;
      picked.push(corners.splice(idx, 1)[0]);
    }
    picked.forEach((c, idx) => {
      const loc: BoardLocation =
        heroCorner.kind === 'corner' && heroCorner.index === c
          ? { kind: 'center' }
          : { kind: 'corner', index: c };
      markers.push({ id: nextId('obj'), label: `Punkt dostawy #${idx + 1}`, location: loc, done: false });
    });
  }

  return {
    roll: tpl.roll,
    code: tpl.code,
    title: tpl.title,
    statTest: tpl.statTest,
    description: tpl.description,
    aiGoalText: tpl.aiGoalText,
    completed: false,
    tokensCurrent: 0,
    tokensTarget: tpl.tokensTarget,
    markers,
  };
}

export function buildSecondaryObjective(
  heroes: Hero[],
  rng: Rng = Math.random,
  forcedRoll?: number,
): MissionObjectiveState {
  const roll = forcedRoll ?? rollDie(6, rng);
  const tpl = SECONDARY_OBJECTIVES[roll - 1] ?? SECONDARY_OBJECTIVES[0];
  const livingHeroes = heroes.filter((h) => !h.unconscious);
  const targetHero =
    livingHeroes.length > 0
      ? pickRandom(livingHeroes, rng)
      : heroes.length > 0
        ? pickRandom(heroes, rng)
        : undefined;

  const markers: ObjectiveMarkerItem[] = [];
  if (roll === 1 || roll === 2 || roll === 3) {
    markers.push({ id: nextId('sobj'), label: `Cel ${tpl.code}`, location: { kind: 'center' }, done: false });
  } else if (roll === 4) {
    markers.push({
      id: nextId('sobj'),
      label: `Sabotage (najdalszy narożnik od ${targetHero?.name ?? 'Bohatera'})`,
      location: { kind: 'pick_corner' },
      done: false,
    });
  } else if (roll === 5) {
    markers.push({
      id: nextId('sobj'),
      label: `Scavenge #1 (narożnik najbliżej ${targetHero?.name ?? 'Bohatera'})`,
      location: { kind: 'pick_corner' },
      done: false,
    });
    markers.push({
      id: nextId('sobj'),
      label: `Scavenge #2 (narożnik najbliżej ${targetHero?.name ?? 'Bohatera'})`,
      location: { kind: 'pick_corner' },
      done: false,
    });
  } else if (roll === 6) {
    markers.push({
      id: nextId('sobj'),
      label: `Ewakuacja (najdalszy narożnik od ${targetHero?.name ?? 'Bohatera'})`,
      location: { kind: 'pick_corner' },
      done: false,
    });
  }

  return {
    roll: tpl.roll,
    code: tpl.code,
    title: tpl.title,
    statTest: tpl.statTest,
    description: tpl.description,
    aiGoalText: tpl.aiGoalText,
    completed: false,
    tokensCurrent: 0,
    tokensTarget: tpl.tokensTarget,
    markers,
    targetHeroName: targetHero?.name,
  };
}

export function generateSearchTokens(heroCount: number, rng: Rng = Math.random): SearchToken[] {
  const total = rollD3(rng) + Math.max(1, heroCount);
  const quarterCount = Math.ceil(total / 2);
  const tokens: SearchToken[] = [];

  for (let i = 0; i < total; i += 1) {
    const group: 'quarter' | 'corner' = i < quarterCount ? 'quarter' : 'corner';
    const location = group === 'quarter' ? rollQuarterLocation(rng) : rollCornerLocation(rng);
    tokens.push({
      id: nextId('tok'),
      group,
      location,
      revealed: false,
      collected: false,
      resultText: null,
    });
  }

  return tokens;
}

export function rollHiddenTreasure(
  system: QuestSystem,
  bonusRoll = 0,
  rng: Rng = Math.random,
): string {
  const roll = rollDie(6, rng) + bonusRoll;
  const tbl = TREASURE_TABLES[system];

  if (roll <= 2) {
    const condRoll = rollDie(6, rng);
    const condMap: Record<number, string> = {
      1: 'Afflicted',
      2: 'Diseased',
      3: 'Impaired',
      4: 'Crippled',
      5: 'Brak efektu (5–6)',
      6: 'Brak efektu (5–6)',
    };
    return `⚠️ Hazard (rzut ${roll}): Usuń token. Jeśli Bohater w 1" → ${condMap[condRoll]} (rzut ${condRoll}).`;
  }

  if (roll === 3) {
    const sub = rollDie(6, rng);
    const item = sub <= 3 ? tbl.pouchItems[0] : sub <= 5 ? tbl.pouchItems[1] : tbl.pouchItems[2];
    return `🧪 ${tbl.pouchName} (rzut ${roll}/${sub}): 1x ${item}`;
  }

  if (roll === 4) {
    const sub = rollDie(6, rng);
    const item = sub <= 3 ? tbl.bagItems[0] : sub <= 5 ? tbl.bagItems[1] : tbl.bagItems[2];
    return `💣 ${tbl.bagName} (rzut ${roll}/${sub}): 1x ${item}`;
  }

  if (roll === 5) {
    const sub = rollDie(6, rng);
    const item = sub <= 3 ? tbl.boxItems[0] : sub <= 5 ? tbl.boxItems[1] : tbl.boxItems[2];
    return `🧰 ${tbl.boxName} (rzut ${roll}/${sub}): 1x ${item}`;
  }

  if (roll === 6) {
    const sub = rollDie(6, rng);
    const amount =
      sub <= 3 ? tbl.stashAmounts[0] : sub <= 5 ? tbl.stashAmounts[1] : tbl.stashAmounts[2];
    return `💰 ${tbl.stashName} (rzut ${roll}/${sub}): ${amount}`;
  }

  return `👑 Treasure Trove (rzut ${roll}+): Wybierz dowolne 2 przedmioty lub walutę z tabeli Skarbów!`;
}

export function rollRandomEvent(
  system: QuestSystem,
  heroes: Hero[],
  rng: Rng = Math.random,
): ActiveRandomEvent {
  const d1 = rollDie(6, rng);
  const d2 = rollDie(6, rng);
  const code = `${d1}${d2}`;
  const def = RANDOM_EVENTS.find((e) => e.code === code) ?? RANDOM_EVENTS[0];

  const title = system === 'aof_quest' ? def.titleAof : def.titleSq;
  const effect = system === 'aof_quest' && def.effectAof ? def.effectAof : def.effectSq;

  const living = heroes.filter((h) => !h.unconscious);
  const targetHeroName =
    def.targetsHero && (living.length > 0 || heroes.length > 0)
      ? pickRandom(living.length > 0 ? living : heroes, rng).name
      : undefined;
  const targetQuarter = def.targetsQuarter ? (rollDie(4, rng) as TableQuarter) : undefined;

  return {
    code: def.code,
    title,
    effect,
    targetHeroName,
    targetQuarter,
    modifierTag: def.modifierTag ?? 'none',
  };
}

function rollAwareness(rng: Rng): AwarenessLevel {
  const r = rollDie(6, rng);
  if (r === 1) return 'full_assault';
  if (r <= 3) return 'alarmed';
  return 'vigilant';
}

function rollTimeOfDay(rng: Rng): TimeOfDayLevel {
  const r = rollDie(6, rng);
  if (r === 1) return 'dusk';
  if (r === 2) return 'night';
  if (r === 3) return 'dawn';
  return 'day';
}

function rollWeather(rng: Rng): WeatherLevel {
  const r = rollDie(6, rng);
  if (r === 1) return 'worsening';
  if (r === 2) return 'bad';
  if (r === 3) return 'improving';
  return 'good';
}

export function generateMissionPrep(state: GameState, rng: Rng = Math.random): GameState {
  const heroCorner = rollCornerLocation(rng);
  const primaryRoll = rollDie(6, rng);
  const primary = buildPrimaryObjective(primaryRoll, heroCorner, rng);
  const searchTokens = generateSearchTokens(state.heroes.length, rng);
  const waveBudget = getWaveBudget(state.heroes, state.difficulty, false);
  const sentries = draftWaveFromCollection(state.collection, waveBudget, 0, true, false, rng);

  const awareness: AwarenessLevel = state.challengesConfig.awarenessEnabled
    ? rollAwareness(rng)
    : 'vigilant';
  const timeOfDay: TimeOfDayLevel = state.challengesConfig.timeOfDayEnabled
    ? rollTimeOfDay(rng)
    : 'day';
  const weather: WeatherLevel = state.challengesConfig.weatherEnabled
    ? rollWeather(rng)
    : 'good';

  const resetHeroes = state.heroes.map((h) => ({
    ...h,
    currentWounds: 0,
    currentPower: h.maxPower,
    activated: false,
    shaken: false,
    unconscious: false,
    conditions: [],
  }));

  const sentriesPts = sentries.reduce((s, e) => s + e.points, 0);

  const nextState: GameState = {
    ...state,
    phase: 'mission_prep',
    heroes: resetHeroes,
    heroCorner,
    primary,
    secondary: null,
    primaryCompletedThisRound: false,
    searchTokens,
    round: 1,
    alertness: 0,
    waveCount: 0,
    enemies: sentries,
    activeEnemyId: null,
    lastCasterRoll: null,
    challenges: {
      awareness,
      timeOfDay,
      weather,
      bossFightTriggered: false,
      bossWaveCleared: false,
      currentEvent: null,
    },
    story: createEmptyStory(),
    log: [
      `Wygenerowano misję: ${primary.code} ${primary.title}. Sentries: ${sentries.length} szt. (${sentriesPts}/${waveBudget} pkt).`,
    ],
  };

  return {
    ...nextState,
    story: generateAct1Offline(nextState, rng),
  };
}

export function startMissionPlay(state: GameState, rng: Rng = Math.random): GameState {
  const startEvent = state.challengesConfig.randomEventsEnabled
    ? rollRandomEvent(state.system, state.heroes, rng)
    : null;

  const log = [...state.log, 'Start misji — Runda 1 (najpierw aktywują się Bohaterowie, potem AI).'];
  if (startEvent) {
    const extra = startEvent.targetHeroName
      ? ` [Cel: ${startEvent.targetHeroName}]`
      : startEvent.targetQuarter
        ? ` [Ćwiartka Q${startEvent.targetQuarter}]`
        : '';
    log.push(`🎲 Random Event ${startEvent.code} — ${startEvent.title}${extra}: ${startEvent.effect}`);
  }

  return {
    ...state,
    phase: 'play',
    round: 1,
    challenges: {
      ...state.challenges,
      currentEvent: startEvent,
    },
    log: log.slice(-15),
  };
}

export function getCurrentAiGoal(state: GameState): string {
  if (state.challenges.bossFightTriggered) {
    return 'Najbliższy przytomny Bohater (Boss Fight!)';
  }
  if (state.primary && !state.primary.completed) {
    return `${state.primary.code}: ${state.primary.aiGoalText}`;
  }
  if (state.secondary && !state.secondary.completed) {
    return `${state.secondary.code}: ${state.secondary.aiGoalText}`;
  }
  return 'Najbliższy przytomny Bohater (cele ukończone)';
}

export function endMissionRound(state: GameState, rng: Rng = Math.random): GameState {
  const nextRound = state.round + 1;
  const log = [...state.log];

  // 1. Secondary objective trigger if Primary was completed this round
  let secondary = state.secondary;
  let alertnessGain = 1;

  if (state.primaryCompletedThisRound && !secondary) {
    secondary = buildSecondaryObjective(state.heroes, rng);
    alertnessGain = 3;
    log.push(
      `🎯 Cel główny ukończony! Wylosowano Secondary: ${secondary.code} ${secondary.title}. Alertness +3!`,
    );
  } else {
    const enemiesOnTable = state.enemies.filter((e) => e.ambushRoundsLeft === 0).length;
    alertnessGain = enemiesOnTable === 0 ? 2 : 1;
  }

  // 2. Awareness optional challenge roll
  if (state.challengesConfig.awarenessEnabled && !state.challenges.bossFightTriggered) {
    if (state.challenges.awareness === 'full_assault') {
      const r = rollDie(6, rng);
      if (r <= 2) {
        alertnessGain += 1;
        log.push(`🚨 ${AWARENESS_INFO.full_assault.label} (rzut ${r}): Alertness +1.`);
      }
    } else if (state.challenges.awareness === 'alarmed') {
      const r = rollDie(6, rng);
      if (r === 1) {
        alertnessGain += 1;
        log.push(`🚨 ${AWARENESS_INFO.alarmed.label} (rzut ${r}): Alertness +1.`);
      }
    }
  }

  let alertness = state.challenges.bossFightTriggered
    ? state.alertness
    : state.alertness + alertnessGain;
  let waveCount = state.waveCount;
  let enemies = state.enemies.map((e) => ({
    ...e,
    activity: 'ready' as const,
  }));

  // 3. Decrement Ambush counters for units waiting in reserve
  const deployedAmbushNames: string[] = [];
  enemies = enemies.map((e) => {
    if (e.ambushRoundsLeft > 0) {
      const left = e.ambushRoundsLeft - 1;
      if (left === 0) {
        deployedAmbushNames.push(e.name);
      }
      return { ...e, ambushRoundsLeft: left };
    }
    return e;
  });
  if (deployedAmbushNames.length > 0) {
    log.push(
      `🪂 Ambush wchodzi na stół (w 6" od AI Goal): ${deployedAmbushNames.join(', ')}!`,
    );
  }

  // 4. Reinforcements wave on Alertness >= 6 (unless Boss Fight already stopped reinforcements)
  let timeOfDay = state.challenges.timeOfDay;
  let weather = state.challenges.weather;
  let currentEvent = state.challenges.currentEvent;

  if (!state.challenges.bossFightTriggered && alertness >= 6) {
    alertness = 0;
    waveCount += 1;
    const budget = getWaveBudget(state.heroes, state.difficulty, false);
    const available = getAvailableCollectionTemplates(state.collection, enemies);
    const newWave = draftWaveFromCollection(available, budget, waveCount, false, false, rng);
    enemies = [...enemies, ...newWave];

    const wavePts = newWave.reduce((s, e) => s + e.points, 0);
    log.push(
      `🔔 Alertness 6! Wchodzi Fala Posiłków #${waveCount}: ${newWave.length} szt. (${wavePts}/${budget} pkt).`,
    );

    if (state.challengesConfig.timeOfDayEnabled) {
      const nextTod = TIME_OF_DAY_INFO[timeOfDay].next;
      if (nextTod !== timeOfDay) {
        timeOfDay = nextTod;
        log.push(`🌗 Pora dnia zmienia się na: ${TIME_OF_DAY_INFO[timeOfDay].label}.`);
      }
    }
    if (state.challengesConfig.weatherEnabled) {
      const nextWeather = WEATHER_INFO[weather].next;
      if (nextWeather !== weather) {
        weather = nextWeather;
        log.push(`🌧️ Pogoda zmienia się na: ${WEATHER_INFO[weather].label}.`);
      }
    }
    if (state.challengesConfig.randomEventsEnabled) {
      currentEvent = rollRandomEvent(state.system, state.heroes, rng);
      const extra = currentEvent.targetHeroName
        ? ` [Cel: ${currentEvent.targetHeroName}]`
        : currentEvent.targetQuarter
          ? ` [Ćwiartka Q${currentEvent.targetQuarter}]`
          : '';
      log.push(
        `🎲 Random Event ${currentEvent.code} — ${currentEvent.title}${extra}: ${currentEvent.effect}`,
      );
    }
  } else if (!state.challenges.bossFightTriggered) {
    log.push(`Koniec Rundy ${state.round} → Runda ${nextRound} (Alertness: ${alertness}/6).`);
  } else {
    log.push(`Koniec Rundy ${state.round} → Runda ${nextRound} (Boss Fight — brak kolejnych fal).`);
  }

  const resetHeroes = state.heroes.map((h) => ({ ...h, activated: false }));

  const nextState: GameState = {
    ...state,
    round: nextRound,
    alertness,
    waveCount,
    secondary,
    primaryCompletedThisRound: false,
    enemies,
    heroes: resetHeroes,
    activeEnemyId: null,
    lastCasterRoll: null,
    challenges: {
      ...state.challenges,
      timeOfDay,
      weather,
      currentEvent,
    },
    log: log.slice(-15),
  };

  if (secondary && !state.secondary) {
    return {
      ...nextState,
      story: {
        ...nextState.story,
        act2: generateAct2Offline(nextState, rng),
      },
    };
  }

  return nextState;
}

export function triggerBossFight(state: GameState, rng: Rng = Math.random): GameState {
  if (state.challenges.bossFightTriggered) return state;
  const waveCount = state.waveCount + 1;
  const budget = getWaveBudget(state.heroes, state.difficulty, true);
  const available = getAvailableCollectionTemplates(state.collection, state.enemies);
  const bossWave = draftWaveFromCollection(available, budget, waveCount, false, true, rng);
  const pts = bossWave.reduce((s, e) => s + e.points, 0);

  const nextState: GameState = {
    ...state,
    waveCount,
    alertness: 0,
    enemies: [...state.enemies, ...bossWave],
    challenges: {
      ...state.challenges,
      bossFightTriggered: true,
    },
    log: [
      ...state.log,
      `💀 BOSS FIGHT! Wchodzi podwójna fala (${bossWave.length} szt., ${pts}/${budget} pkt). Brak dalszych posiłków!`,
    ].slice(-15),
  };

  return {
    ...nextState,
    story: {
      ...nextState.story,
      act3: generateAct3Offline(nextState, 'boss', rng),
    },
  };
}

export function revealSearchToken(
  state: GameState,
  tokenId: string,
  rng: Rng = Math.random,
): GameState {
  let resultMsg = '';
  const searchTokens = state.searchTokens.map((tok) => {
    if (tok.id !== tokenId || tok.revealed) return tok;
    resultMsg = rollHiddenTreasure(state.system, 0, rng);
    return { ...tok, revealed: true, resultText: resultMsg };
  });

  return {
    ...state,
    searchTokens,
    log: resultMsg ? [...state.log, `🔍 Search Token: ${resultMsg}`].slice(-15) : state.log,
  };
}

export function drawRandomReadyEnemy(
  enemies: ActiveEnemy[],
  rng: Rng = Math.random,
): ActiveEnemy | null {
  const onTableReady = enemies.filter((e) => e.ambushRoundsLeft === 0 && e.activity === 'ready');
  if (onTableReady.length === 0) return null;
  const normal = onTableReady.filter((e) => !e.shaken);
  const pool = normal.length > 0 ? normal : onTableReady;
  return pickRandom(pool, rng);
}

function scoreWeaponProfile(weaponsText: string): {
  rangedScore: number;
  meleeScore: number;
  maxRange: number;
} {
  const parts = splitTopLevelCommaList(weaponsText);
  let rangedScore = 0;
  let meleeScore = 0;
  let maxRange = 0;

  for (const part of parts) {
    const rangeMatch = part.match(/(\d+)\s*"/);
    const attacksMatch = part.match(/\bA(\d+)\b/i);
    const apMatch = part.match(/\bAP\((\d+)\)/i);
    const blastMatch = part.match(/\bBlast\((\d+)\)/i);
    const deadlyMatch = part.match(/\bDeadly\((\d+)\)/i);
    const isAssault = /\bAssault\b/i.test(part);

    const attacks = attacksMatch ? Number.parseInt(attacksMatch[1], 10) : 1;
    const apBonus = apMatch ? Number.parseInt(apMatch[1], 10) * 0.5 : 0;
    const blastMult = blastMatch ? Math.min(2, Number.parseInt(blastMatch[1], 10) * 0.6) : 1;
    const deadlyBonus = deadlyMatch ? Number.parseInt(deadlyMatch[1], 10) * 0.3 : 0;
    const score = attacks * blastMult + apBonus + deadlyBonus;

    if (rangeMatch) {
      const rngVal = Number.parseInt(rangeMatch[1], 10);
      if (rngVal > maxRange) maxRange = rngVal;
      rangedScore += score;
      if (isAssault) {
        meleeScore += score;
      }
    } else {
      meleeScore += score;
    }
  }

  return { rangedScore, meleeScore, maxRange };
}

export function buildAiActivationBriefing(
  enemy: ActiveEnemy,
  state: GameState,
): AiActivationBriefing {
  const isFast = /\bFast\b/i.test(enemy.rules);
  const isSlow = /\bSlow\b/i.test(enemy.rules);
  const isImmobile = /\bImmobile\b/i.test(enemy.rules);
  const isIndirect = /\bIndirect\b/i.test(enemy.rules) || /\bIndirect\b/i.test(enemy.weapons);
  const isFlying = /\bFlying\b/i.test(enemy.rules);
  const isStrider = /\bStrider\b/i.test(enemy.rules);
  const isVillain = /\bVillain\b/i.test(enemy.rules);

  let advanceInches = isImmobile ? 0 : 6 + (isFast ? 2 : 0) - (isSlow ? 2 : 0);
  let rushInches = isImmobile ? 0 : 12 + (isFast ? 4 : 0) - (isSlow ? 4 : 0);
  let chargeInches = rushInches;

  const activeModifiers: string[] = [];

  if (state.challenges.weather === 'bad') {
    advanceInches = Math.floor(advanceInches / 2);
    rushInches = Math.floor(rushInches / 2);
    chargeInches = Math.floor(chargeInches / 2);
    activeModifiers.push('🌧️ Zła pogoda (Bad): ruch skrócony o połowę, -1 do trafienia w walce wręcz.');
  } else if (state.challenges.weather === 'improving') {
    activeModifiers.push('🌦️ Pogoda (Improving): -1 do trafienia w walce wręcz.');
  }

  if (state.challenges.timeOfDay === 'night') {
    activeModifiers.push('🌙 Noc (Night): LoS ograniczony do 12", -1 do trafienia w strzelaniu.');
  } else if (state.challenges.timeOfDay === 'dawn') {
    activeModifiers.push('🌅 Świt (Dawn): -1 do trafienia w strzelaniu.');
  }

  const ev = state.challenges.currentEvent;
  if (ev && ev.modifierTag && ev.modifierTag !== 'none') {
    activeModifiers.push(`🎲 Event ${ev.code} (${ev.title}): ${ev.effect}`);
  }

  const { rangedScore, meleeScore, maxRange } = scoreWeaponProfile(enemy.weapons);
  const effectiveRange =
    ev?.modifierTag === 'range-6' && maxRange > 0 ? Math.max(6, maxRange - 6) : maxRange;

  let preferredStyle: 'shoot' | 'melee' | 'balanced' = 'balanced';
  let styleReason = '';

  if (rangedScore === 0 && meleeScore > 0) {
    preferredStyle = 'melee';
    styleReason = `Brak broni strzeleckiej — zawsze preferuje SZARŻĘ (zasięg ${chargeInches}").`;
  } else if (rangedScore > meleeScore * 1.2) {
    preferredStyle = 'shoot';
    styleReason = `Wyższy potencjał ogniowy (zasięg ${effectiveRange}") — preferuje STRZAŁ (Hold lub Advance ${advanceInches}"), chyba że szarża da więcej obrażeń.`;
  } else if (meleeScore > rangedScore * 1.2) {
    preferredStyle = 'melee';
    styleReason = `Silniejszy w walce wręcz — preferuje SZARŻĘ (${chargeInches}"), jeśli dosięgnie Bohatera.`;
  } else {
    preferredStyle = 'balanced';
    styleReason = `Wszechstronny (strzał ${effectiveRange}" vs szarża ${chargeInches}") — wybierz akcję zadającą więcej obrażeń.`;
  }

  const aiGoal = getCurrentAiGoal(state);
  const steps: string[] = [];

  if (enemy.shaken) {
    steps.push(
      'Jednostka jest SHAKEN — marnuje pełną aktywację na bezczynność (nie rusza się, nie strzela, nie rzuca czarów) i na końcu zdejmuje status Shaken.',
    );
  } else if (isImmobile) {
    steps.push(
      'Jednostka ma Immobile — wykonuje wyłącznie Hold i strzela do najbliższego widocznego Bohatera w zasięgu.',
    );
  } else {
    const losLimit = state.challenges.timeOfDay === 'night' ? '12" (Noc!)' : 'linii widzenia lub w 12" (nawet bez LoS)';
    steps.push(`1. Czy jakikolwiek przytomny Bohater jest w ${losLimit}? Jeśli NIE → idź do kroku 3.`);
    if (preferredStyle === 'melee') {
      steps.push(
        `2. Jeśli TAK: sprawdź czy dosięgnie najbliższego Bohatera szarżą (${chargeInches}") → SZARŻA (Charge ${chargeInches}"). Jeśli ma broń strzelecką i jest w zasięgu (${effectiveRange}"), a nie dosięga szarżą → Advance ${advanceInches}" i STRZAŁ. W przeciwnym razie → Rush ${rushInches}" do najbliższego Bohatera.`,
      );
    } else {
      steps.push(
        `2. Jeśli TAK: jeśli Bohater jest w zasięgu broni (${effectiveRange}") → Hold i STRZAŁ (lub Advance ${advanceInches}" żeby wejść w zasięg i strzelić). Jeśli szarża (${chargeInches}") zada wyraźnie więcej obrażeń → Charge ${chargeInches}". Jeśli nikt nie jest w zasięgu → Rush ${rushInches}" do najbliższego Bohatera.`,
      );
    }
    steps.push(
      `3. Brak Bohaterów w zasięgu wykrycia: czy jednostka jest w 3" od AI Goal (${aiGoal})? TAK → Pomiń aktywację. NIE → Rush ${rushInches}" do AI Goal.`,
    );
  }

  const specialReminders: string[] = [];
  if (enemy.toughValue >= 9) {
    specialReminders.push('Tough(9+): nie staje się Shaken — zamiast tego otrzymuje D3 ran!');
  }
  if (isIndirect) {
    specialReminders.push('Indirect: przy Hold strzela bez linii widzenia i ignoruje Cover od Sight Blockers.');
  }
  if (isFlying) {
    specialReminders.push('Flying: ignoruje trudny/niebezpieczny teren i przelatuje nad modelami.');
  } else if (isStrider) {
    specialReminders.push('Strider: ignoruje Difficult Terrain.');
  }
  if (isVillain) {
    specialReminders.push('Villain: sojusznicy AI w 6" używają jego Quality do Morale (o ile nie Shaken).');
  }
  if (/\bLimited\b/i.test(enemy.weapons)) {
    specialReminders.push('Posiada broń Limited (raz na misję) — odhacz checkbox po użyciu!');
  }

  return {
    enemyId: enemy.instanceId,
    advanceInches,
    rushInches,
    chargeInches,
    isImmobile,
    isShaken: enemy.shaken,
    cannotBeShakenTough9: enemy.toughValue >= 9,
    preferredStyle,
    styleReason,
    steps,
    aiGoal,
    activeModifiers,
    specialReminders,
    casterLevel: enemy.casterLevel,
  };
}

export function adjustHeroWounds(heroes: Hero[], heroId: string, delta: number): Hero[] {
  return heroes.map((h) => {
    if (h.id !== heroId) return h;
    const nextWounds = Math.max(0, Math.min(h.maxTough, h.currentWounds + delta));
    const unconscious = nextWounds >= h.maxTough;
    return { ...h, currentWounds: nextWounds, unconscious };
  });
}

export function adjustHeroPower(heroes: Hero[], heroId: string, delta: number): Hero[] {
  return heroes.map((h) => {
    if (h.id !== heroId) return h;
    const nextPower = Math.max(0, Math.min(h.maxPower + 6, h.currentPower + delta));
    return { ...h, currentPower: nextPower };
  });
}

export function restHero(heroes: Hero[], heroId: string): Hero[] {
  return heroes.map((h) =>
    h.id === heroId ? { ...h, currentPower: h.maxPower, activated: true } : h,
  );
}

export function reviveHero(heroes: Hero[], heroId: string): Hero[] {
  return heroes.map((h) => {
    if (h.id !== heroId) return h;
    const restoredWounds = Math.max(0, h.maxTough - 3);
    return { ...h, currentWounds: restoredWounds, unconscious: false };
  });
}

export function toggleHeroCondition(
  heroes: Hero[],
  heroId: string,
  cond: StatusCondition,
): Hero[] {
  return heroes.map((h) => {
    if (h.id !== heroId) return h;
    const has = h.conditions.includes(cond);
    return {
      ...h,
      conditions: has ? h.conditions.filter((c) => c !== cond) : [...h.conditions, cond],
    };
  });
}

export function adjustHeroConsumable(
  heroes: Hero[],
  heroId: string,
  consumableId: string,
  delta: number,
): Hero[] {
  return heroes.map((h) => {
    if (h.id !== heroId) return h;
    const next = h.consumables
      .map((c) => (c.id === consumableId ? { ...c, count: c.count + delta } : c))
      .filter((c) => c.count > 0);
    return { ...h, consumables: next };
  });
}

export function toggleEnemyLimitedWeapon(
  enemies: ActiveEnemy[],
  instanceId: string,
  weaponKey: string,
): ActiveEnemy[] {
  return enemies.map((e) => {
    if (e.instanceId !== instanceId) return e;
    const exists = e.usedLimitedWeapons.includes(weaponKey);
    return {
      ...e,
      usedLimitedWeapons: exists
        ? e.usedLimitedWeapons.filter((k) => k !== weaponKey)
        : [...e.usedLimitedWeapons, weaponKey],
    };
  });
}
