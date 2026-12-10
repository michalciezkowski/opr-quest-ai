import {
  addItemToHero,
  adjustEnemyWounds,
  adjustHeroConsumable,
  adjustHeroCredits,
  adjustHeroPower,
  adjustHeroWounds,
  advanceCornerToQuarter,
  applyEventLootToHeroes,
  assignSearchTokenReward,
  buildSecondaryObjective,
  completeEnemyActivation,
  createInitialGameState,
  draftWaveFromCollection,
  drawRandomReadyEnemy,
  endMissionRound,
  generateMissionPrep,
  getAvailableCollectionTemplates,
  getWaveBudget,
  restHero,
  revealSearchToken,
  reviveHero,
  rollDie,
  rollRandomEvent,
  setEnemyLocation,
  startMissionPlay,
  toggleEnemyLimitedWeapon,
  toggleHeroCondition,
  triggerBossFight,
} from './engine.ts';
import {
  createManualHero,
  parseEnemyCollection,
  parseHeroRoster,
} from './parser.ts';
import {
  buildLlmStoryPrompt,
  createEmptyStory,
  generateAct1Offline,
  generateAct2Offline,
  generateAct3Offline,
  parsePastedStoryText,
} from './story.ts';
import {
  clearSavedGameState,
  deleteCollectionPreset,
  deleteHeroPreset,
  loadCollectionPresets,
  loadGameState,
  loadHeroPresets,
  saveCollectionPreset,
  saveGameState,
  saveHeroPreset,
} from './storage.ts';
import type {
  BoardLocation,
  DifficultyLevel,
  GameState,
  QuestSystem,
  StatusCondition,
  TableCorner,
  TableQuarter,
} from './types.ts';
import { attachTooltipEvents, hideRuleTooltip, renderHeader } from './ui-helpers.ts';
import { renderPlayPhase } from './ui-play.ts';
import { renderMissionPrepPhase, renderSetupPhase } from './ui-setup.ts';

const SAMPLE_HEROES = `++ Watcher of the Sacred Flame - Sentinel (Blessed Sisters) [GFSQ 250pts] [Lvl 4] ++

Watcher of the Sacred Flame | Qua 3+ Def 6+ Tou 10 Pow 3 | Str 5+ Dex 6+ Wil 4+ | 250pts | 12XP | Tough(10), Devout, Enhanced Devout, Sentinel Meditation
Burst Shotgun (12", A4, AP(1)), Procession Sword (A3, AP(1), Purge)
Consumables: 1x Curing Kit, 1x Med Kit, 1x Power Injector
Skills: Healing Touch, Battle Rest

++ Ironclad Vanguard - Fighter (Battle Brothers) [GFSQ 225pts] [Lvl 3] ++

Ironclad Vanguard | Qua 3+ Def 3+ Tou 9 Pow 3 | Str 3+ Dex 5+ Wil 4+ | 225pts | 8XP | Tough(9), Fearless
Heavy Rifle (18", A2, AP(1)), Energy Sword (A3, Rending)
Consumables: 1x Med Kit, 1x Stun Grenade
Skills: Shield Bash, Hold the Line`;

const SAMPLE_COLLECTION = `++ Greenskins QUEST - Goblins (v3.6.1), Orcs (v3.6.1) [AOFQAI 945pts] [18 Units] ++

Goblin Leader [1] Q5+ D5+ | 95pts | Hero, Tough(9), Mischievous, Strider
Dual Hand Weapons (A12)

3x Warrior [1] Q5+ D6+ | 25pts | Mischievous, Tough(3), Strider
Hand Weapon (A3, Parry(1))

3x Shooter [1] Q5+ D6+ | 45pts | Mischievous, Tough(3), Strider
Shortbow (18", A6), Strike (A3)

Orc Leader [1] Q5+ D6+ | 95pts | Hero, Tough(9), Ferocious, Defense(+1)
Dual Hand Weapons (A12)

3x Iron Warrior [1] Q5+ D5+ | 30pts | Ferocious, Tough(3)
Hand Weapon (A3, Parry(1))

Shaman [1] Q5+ D6+ | 50pts | Caster Group(1), Mischievous, Tough(3), Strider
Shaman Wand (9", A3, Assault, Unstoppable)

3x Bone Warrior [1] Q5+ D6+ | 40pts | Strider, Ferocious, Tough(3)
Dual Hand Weapons (A6)

Nasty Assassin [1] Q5+ D6+ | 75pts | Stealth, Good Fighter, Mischievous, Tough(3), Strider
Poison Daggers (A9, Shred)

Troll [1] Q4+ D4+ | 150pts | Regeneration, Tough(9), Mischievous, Furious
Throw Rocks (12", A3, Blast(3), Indirect), Strike (A3)

Iron Guard [1] Q4+ D3+ | 60pts | Melee Slayer, Ferocious, Tough(3)
Great Weapon (A3, AP(2))`;

const MAX_UNDO = 30;

function hydrateLoadedState(loaded: GameState | null): GameState {
  if (!loaded) return createInitialGameState('star_quest');
  let next: GameState = {
    ...loaded,
    story: loaded.story ?? createEmptyStory(),
    heroes: (loaded.heroes ?? []).map((h) => ({ ...h, credits: h.credits ?? 0 })),
    enemies: (loaded.enemies ?? []).map((e) => ({
      ...e,
      currentWounds: e.currentWounds ?? 0,
      spawnRound: e.spawnRound ?? 1,
      movedManually: e.movedManually ?? false,
    })),
  };
  if (next.phase !== 'setup' && !next.story.act1) {
    next = { ...next, story: generateAct1Offline(next) };
  }
  if (next.phase === 'play' && next.secondary && !next.story.act2) {
    next = { ...next, story: { ...next.story, act2: generateAct2Offline(next) } };
  }
  if (next.phase === 'play' && next.challenges?.bossFightTriggered && !next.story.act3) {
    next = { ...next, story: { ...next.story, act3: generateAct3Offline(next, 'boss') } };
  }
  return next;
}

let state: GameState = hydrateLoadedState(loadGameState());
let undoStack: GameState[] = [];
let heroDraft = '';
let collectionDraft = '';
let heroWarning = '';
let collectionWarning = '';
let heroPresets = loadHeroPresets();
let collectionPresets = loadCollectionPresets();
let pastingStoryAct: 1 | 2 | 3 | null = null;
let pasteStoryDraft = '';
let storyNotice = '';

function pushUndo(): void {
  undoStack.push(JSON.parse(JSON.stringify(state)) as GameState);
  if (undoStack.length > MAX_UNDO) {
    undoStack.shift();
  }
}

function persistAndRender(): void {
  saveGameState(state);
  hideRuleTooltip();
  const root = document.getElementById('app');
  if (!root) return;

  const storyCtx = {
    pastingAct: pastingStoryAct,
    pasteDraft: pasteStoryDraft,
    storyNotice,
  };

  let body = '';
  if (state.phase === 'setup') {
    body = renderSetupPhase(state, {
      heroDraft,
      collectionDraft,
      heroWarning,
      collectionWarning,
      heroPresets,
      collectionPresets,
    });
  } else if (state.phase === 'mission_prep') {
    body = renderMissionPrepPhase(state, storyCtx);
  } else {
    body = renderPlayPhase(state, undoStack.length > 0, storyCtx);
  }

  root.innerHTML = `${renderHeader(state)}<main>${body}</main>`;
}

function handleAction(el: HTMLElement): void {
  const action = el.getAttribute('data-action');
  if (!action) return;

  switch (action) {
    case 'set-system': {
      const sys = el.getAttribute('data-system') as QuestSystem | null;
      if (sys !== 'star_quest' && sys !== 'aof_quest') return;
      state = { ...state, system: sys };
      if (state.phase === 'mission_prep' && state.story.act1?.source === 'offline') {
        state = { ...state, story: generateAct1Offline(state) };
      }
      persistAndRender();
      break;
    }
    case 'load-sample-heroes': {
      heroDraft = SAMPLE_HEROES;
      heroWarning = '';
      persistAndRender();
      break;
    }
    case 'load-sample-collection': {
      collectionDraft = SAMPLE_COLLECTION;
      collectionWarning = '';
      persistAndRender();
      break;
    }
    case 'parse-heroes': {
      const input = document.getElementById('hero-draft-input') as HTMLTextAreaElement | null;
      heroDraft = input ? input.value : heroDraft;
      const parsed = parseHeroRoster(heroDraft);
      heroWarning = parsed.warnings.join(' ');
      if (parsed.heroes.length > 0) {
        state = {
          ...state,
          system: parsed.detectedSystem ?? state.system,
          heroes: parsed.heroes,
        };
      }
      persistAndRender();
      break;
    }
    case 'remove-hero': {
      const heroId = el.getAttribute('data-hero-id');
      state = { ...state, heroes: state.heroes.filter((h) => h.id !== heroId) };
      persistAndRender();
      break;
    }
    case 'add-manual-hero': {
      const nameEl = document.getElementById('manual-hero-name') as HTMLInputElement | null;
      const ptsEl = document.getElementById('manual-hero-pts') as HTMLInputElement | null;
      const name = nameEl?.value.trim() ?? '';
      const pts = Number.parseInt(ptsEl?.value ?? '150', 10) || 150;
      if (!name) {
        nameEl?.focus();
        return;
      }
      state = { ...state, heroes: [...state.heroes, createManualHero(name, pts)] };
      persistAndRender();
      break;
    }
    case 'save-hero-preset': {
      if (state.heroes.length === 0) return;
      const defaultName = state.heroes.map((h) => h.name.split(' ')[0]).join(' + ');
      const presetName = window.prompt('Nazwa zapisywanej drużyny:', defaultName);
      if (!presetName?.trim()) return;
      const raw = heroDraft.trim() || SAMPLE_HEROES;
      heroPresets = saveHeroPreset({
        id: `hp-${Date.now()}`,
        name: presetName.trim(),
        system: state.system,
        rawText: raw,
        updatedAt: Date.now(),
      });
      persistAndRender();
      break;
    }
    case 'load-hero-preset': {
      const pid = el.getAttribute('data-preset-id');
      const found = heroPresets.find((p) => p.id === pid);
      if (!found) return;
      heroDraft = found.rawText;
      const parsed = parseHeroRoster(found.rawText);
      heroWarning = parsed.warnings.join(' ');
      if (parsed.heroes.length > 0) {
        state = { ...state, system: parsed.detectedSystem ?? found.system, heroes: parsed.heroes };
      }
      persistAndRender();
      break;
    }
    case 'delete-hero-preset': {
      const pid = el.getAttribute('data-preset-id');
      if (!pid) return;
      heroPresets = deleteHeroPreset(pid);
      persistAndRender();
      break;
    }
    case 'parse-collection': {
      const input = document.getElementById('collection-draft-input') as HTMLTextAreaElement | null;
      collectionDraft = input ? input.value : collectionDraft;
      const parsed = parseEnemyCollection(collectionDraft);
      collectionWarning = parsed.warnings.join(' ');
      if (parsed.enemies.length > 0) {
        state = {
          ...state,
          system: parsed.detectedSystem ?? state.system,
          collectionTitle: parsed.title,
          collection: parsed.enemies,
        };
      }
      persistAndRender();
      break;
    }
    case 'clear-collection': {
      state = { ...state, collectionTitle: '', collection: [] };
      persistAndRender();
      break;
    }
    case 'save-collection-preset': {
      if (state.collection.length === 0) return;
      const presetName = window.prompt('Nazwa zapisywanej kolekcji:', state.collectionTitle || 'Kolekcja AI');
      if (!presetName?.trim()) return;
      const raw = collectionDraft.trim() || SAMPLE_COLLECTION;
      collectionPresets = saveCollectionPreset({
        id: `cp-${Date.now()}`,
        name: presetName.trim(),
        system: state.system,
        rawText: raw,
        updatedAt: Date.now(),
      });
      persistAndRender();
      break;
    }
    case 'load-collection-preset': {
      const pid = el.getAttribute('data-preset-id');
      const found = collectionPresets.find((p) => p.id === pid);
      if (!found) return;
      collectionDraft = found.rawText;
      const parsed = parseEnemyCollection(found.rawText);
      collectionWarning = parsed.warnings.join(' ');
      if (parsed.enemies.length > 0) {
        state = {
          ...state,
          system: parsed.detectedSystem ?? found.system,
          collectionTitle: parsed.title,
          collection: parsed.enemies,
        };
      }
      persistAndRender();
      break;
    }
    case 'delete-collection-preset': {
      const pid = el.getAttribute('data-preset-id');
      if (!pid) return;
      collectionPresets = deleteCollectionPreset(pid);
      persistAndRender();
      break;
    }
    case 'generate-mission':
    case 'reroll-mission': {
      if (state.heroes.length === 0 || state.collection.length === 0) return;
      undoStack = [];
      state = generateMissionPrep(state);
      persistAndRender();
      break;
    }
    case 'reroll-sentries': {
      const budget = getWaveBudget(state.heroes, state.difficulty, false);
      const sentries = draftWaveFromCollection(state.collection, budget, 0, true, false);
      const updated: GameState = { ...state, enemies: sentries };
      state =
        updated.story.act1?.source === 'offline'
          ? { ...updated, story: generateAct1Offline(updated) }
          : updated;
      persistAndRender();
      break;
    }
    case 'assign-hero-corner': {
      const c = Number.parseInt(el.getAttribute('data-corner') ?? '1', 10) as TableCorner;
      if (c < 1 || c > 4) return;
      state = { ...state, heroCorner: { kind: 'corner', index: c } };
      persistAndRender();
      break;
    }
    case 'assign-enemy-loc': {
      const eid = el.getAttribute('data-enemy-id');
      const kind = el.getAttribute('data-loc-kind');
      const idx = Number.parseInt(el.getAttribute('data-loc-index') ?? '1', 10);
      if (!eid || idx < 1 || idx > 4) return;
      const loc: BoardLocation =
        kind === 'quarter'
          ? { kind: 'quarter', index: idx as TableQuarter }
          : { kind: 'corner', index: idx as TableCorner };
      state = {
        ...state,
        enemies: state.enemies.map((e) => (e.instanceId === eid ? { ...e, spawnLocation: loc } : e)),
      };
      persistAndRender();
      break;
    }
    case 'assign-token-loc': {
      const tid = el.getAttribute('data-token-id');
      const kind = el.getAttribute('data-loc-kind');
      const idx = Number.parseInt(el.getAttribute('data-loc-index') ?? '1', 10);
      if (!tid || idx < 1 || idx > 4) return;
      const loc: BoardLocation =
        kind === 'quarter'
          ? { kind: 'quarter', index: idx as TableQuarter }
          : { kind: 'corner', index: idx as TableCorner };
      state = {
        ...state,
        searchTokens: state.searchTokens.map((t) => (t.id === tid ? { ...t, location: loc } : t)),
      };
      persistAndRender();
      break;
    }
    case 'back-to-setup': {
      state = { ...state, phase: 'setup' };
      persistAndRender();
      break;
    }
    case 'start-mission': {
      undoStack = [];
      state = startMissionPlay(state);
      persistAndRender();
      break;
    }
    case 'undo': {
      const prev = undoStack.pop();
      if (!prev) return;
      state = prev;
      persistAndRender();
      break;
    }
    case 'new-mission': {
      if (!window.confirm('Zakończyć bieżącą misję i wrócić do ekranu przygotowania?')) return;
      undoStack = [];
      clearSavedGameState();
      state = {
        ...state,
        phase: 'setup',
        enemies: [],
        activeEnemyId: null,
        primary: null,
        secondary: null,
        searchTokens: [],
        round: 1,
        alertness: 0,
        waveCount: 0,
        log: [],
      };
      persistAndRender();
      break;
    }
    case 'end-round': {
      pushUndo();
      state = endMissionRound(state);
      persistAndRender();
      break;
    }
    case 'alertness-delta': {
      const delta = Number.parseInt(el.getAttribute('data-delta') ?? '0', 10);
      pushUndo();
      state = { ...state, alertness: Math.max(0, Math.min(6, state.alertness + delta)) };
      persistAndRender();
      break;
    }
    case 'spawn-wave-now': {
      if (state.challenges.bossFightTriggered) return;
      pushUndo();
      const nextWave = state.waveCount + 1;
      const budget = getWaveBudget(state.heroes, state.difficulty, false);
      const avail = getAvailableCollectionTemplates(state.collection, state.enemies);
      const wave = draftWaveFromCollection(avail, budget, nextWave, false, false);
      const pts = wave.reduce((s, e) => s + e.points, 0);
      state = {
        ...state,
        waveCount: nextWave,
        alertness: 0,
        enemies: [...state.enemies, ...wave],
        log: [...state.log, `🔔 Ręcznie wezwano Falę #${nextWave}: ${wave.length} szt. (${pts}/${budget} pkt).`].slice(-15),
      };
      persistAndRender();
      break;
    }
    case 'trigger-boss-fight': {
      pushUndo();
      state = triggerBossFight(state);
      persistAndRender();
      break;
    }
    case 'reroll-event': {
      pushUndo();
      const ev = rollRandomEvent(state.system, state.heroes);
      const loot = applyEventLootToHeroes(state.system, state.heroes, ev);
      const log = [...state.log, `🎲 Nowy Event ${ev.code} — ${ev.title}: ${ev.effect}`];
      if (loot.note) log.push(loot.note);
      state = {
        ...state,
        heroes: loot.heroes,
        challenges: { ...state.challenges, currentEvent: ev },
        log: log.slice(-15),
      };
      persistAndRender();
      break;
    }
    case 'assign-token-loot': {
      const tid = el.getAttribute('data-token-id');
      if (!tid) return;
      const heroSel = document.getElementById(`token-hero-${tid}`) as HTMLSelectElement | null;
      const troveSel = document.getElementById(`trove-item-${tid}`) as HTMLSelectElement | null;
      const heroId = heroSel?.value;
      if (!heroId) return;
      pushUndo();
      state = assignSearchTokenReward(state, tid, heroId, troveSel?.value);
      persistAndRender();
      break;
    }
    case 'enemy-wounds': {
      const eid = el.getAttribute('data-enemy-id');
      const delta = Number.parseInt(el.getAttribute('data-delta') ?? '0', 10);
      if (!eid) return;
      pushUndo();
      state = { ...state, enemies: adjustEnemyWounds(state.enemies, eid, delta) };
      persistAndRender();
      break;
    }
    case 'hero-credits': {
      const hid = el.getAttribute('data-hero-id');
      const delta = Number.parseInt(el.getAttribute('data-delta') ?? '0', 10);
      if (!hid) return;
      pushUndo();
      state = { ...state, heroes: adjustHeroCredits(state.heroes, hid, delta) };
      persistAndRender();
      break;
    }
    case 'reveal-token': {
      const tid = el.getAttribute('data-token-id');
      if (!tid) return;
      pushUndo();
      state = revealSearchToken(state, tid);
      persistAndRender();
      break;
    }
    case 'toggle-obj-complete': {
      const kind = el.getAttribute('data-obj-kind');
      pushUndo();
      if (kind === 'primary' && state.primary) {
        const nextCompleted = !state.primary.completed;
        state = {
          ...state,
          primary: { ...state.primary, completed: nextCompleted },
          primaryCompletedThisRound: nextCompleted && !state.secondary,
        };
      } else if (kind === 'secondary' && state.secondary) {
        state = {
          ...state,
          secondary: { ...state.secondary, completed: !state.secondary.completed },
        };
      }
      persistAndRender();
      break;
    }
    case 'roll-secondary-now': {
      if (state.secondary) return;
      pushUndo();
      const sec = buildSecondaryObjective(state.heroes);
      const nextState: GameState = {
        ...state,
        secondary: sec,
        primaryCompletedThisRound: false,
        log: [...state.log, `⭐ Wylosowano Secondary: ${sec.code} ${sec.title}.`].slice(-15),
      };
      state = {
        ...nextState,
        story: { ...nextState.story, act2: generateAct2Offline(nextState) },
      };
      persistAndRender();
      break;
    }
    case 'reroll-story-act': {
      const actNum = Number.parseInt(el.getAttribute('data-act') ?? '1', 10) as 1 | 2 | 3;
      storyNotice = '';
      if (actNum === 1) {
        const nextStory = generateAct1Offline(state);
        state = {
          ...state,
          story: { ...state.story, operationName: nextStory.operationName, location: nextStory.location, act1: nextStory.act1 },
        };
      } else if (actNum === 2) {
        state = { ...state, story: { ...state.story, act2: generateAct2Offline(state) } };
      } else if (actNum === 3) {
        const mode = state.challenges.bossFightTriggered ? 'boss' : 'epilogue';
        state = { ...state, story: { ...state.story, act3: generateAct3Offline(state, mode) } };
      }
      persistAndRender();
      break;
    }
    case 'generate-epilogue': {
      storyNotice = '';
      state = {
        ...state,
        story: { ...state.story, act3: generateAct3Offline(state, 'epilogue') },
      };
      persistAndRender();
      break;
    }
    case 'open-story-chatgpt': {
      const actNum = Number.parseInt(el.getAttribute('data-act') ?? '1', 10) as 1 | 2 | 3;
      const prompt = buildLlmStoryPrompt(state, actNum);
      const url = `https://chatgpt.com/?q=${encodeURIComponent(prompt)}`;
      window.open(url, '_blank', 'noopener,noreferrer');
      pastingStoryAct = actNum;
      pasteStoryDraft = '';
      storyNotice = `💬 Otwarto ChatGPT z gotowym promptem dla Aktu ${actNum}. Skopiuj odpowiedź i wklej ją w pole poniżej.`;
      persistAndRender();
      break;
    }
    case 'copy-story-prompt': {
      const actNum = Number.parseInt(el.getAttribute('data-act') ?? '1', 10) as 1 | 2 | 3;
      const prompt = buildLlmStoryPrompt(state, actNum);
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard
          .writeText(prompt)
          .then(() => {
            storyNotice = `📋 Skopiowano prompt dla Aktu ${actNum}! Wklej go w ChatGPT / Gemini, a potem kliknij „📥 Wklej opis”.`;
            persistAndRender();
          })
          .catch(() => {
            window.prompt('Skopiuj prompt:', prompt);
          });
      } else {
        window.prompt('Skopiuj prompt:', prompt);
      }
      break;
    }
    case 'open-paste-story': {
      const actNum = Number.parseInt(el.getAttribute('data-act') ?? '1', 10) as 1 | 2 | 3;
      pastingStoryAct = pastingStoryAct === actNum ? null : actNum;
      pasteStoryDraft = '';
      storyNotice = '';
      persistAndRender();
      break;
    }
    case 'cancel-paste-story': {
      pastingStoryAct = null;
      pasteStoryDraft = '';
      persistAndRender();
      break;
    }
    case 'save-pasted-story': {
      const actNum = Number.parseInt(el.getAttribute('data-act') ?? '1', 10) as 1 | 2 | 3;
      const input = document.getElementById('story-paste-input') as HTMLTextAreaElement | null;
      const raw = input ? input.value : pasteStoryDraft;
      const existing =
        actNum === 1 ? state.story.act1 : actNum === 2 ? state.story.act2 : state.story.act3;
      const parsed = parsePastedStoryText(
        raw,
        actNum,
        existing?.title ?? `Akt ${actNum}`,
        state.story.location,
      );
      if (!parsed) {
        storyNotice = '⚠️ Wklej najpierw tekst opisu przed zapisaniem.';
        persistAndRender();
        return;
      }
      pastingStoryAct = null;
      pasteStoryDraft = '';
      storyNotice = `✍️ Zapisano własny opis dla Aktu ${actNum}.`;
      if (actNum === 1) {
        state = { ...state, story: { ...state.story, act1: parsed } };
      } else if (actNum === 2) {
        state = { ...state, story: { ...state.story, act2: parsed } };
      } else {
        state = { ...state, story: { ...state.story, act3: parsed } };
      }
      persistAndRender();
      break;
    }
    case 'obj-token-delta': {
      const kind = el.getAttribute('data-obj-kind');
      const delta = Number.parseInt(el.getAttribute('data-delta') ?? '0', 10);
      pushUndo();
      if (kind === 'primary' && state.primary) {
        const nextTok = Math.max(0, Math.min(state.primary.tokensTarget, state.primary.tokensCurrent + delta));
        const completed = nextTok >= state.primary.tokensTarget;
        state = {
          ...state,
          primary: { ...state.primary, tokensCurrent: nextTok, completed },
          primaryCompletedThisRound: completed && !state.secondary,
        };
      } else if (kind === 'secondary' && state.secondary) {
        const nextTok = Math.max(0, Math.min(state.secondary.tokensTarget, state.secondary.tokensCurrent + delta));
        state = {
          ...state,
          secondary: { ...state.secondary, tokensCurrent: nextTok, completed: nextTok >= state.secondary.tokensTarget },
        };
      }
      persistAndRender();
      break;
    }
    case 'draw-random-ai': {
      const picked = drawRandomReadyEnemy(state.enemies);
      if (!picked) return;
      pushUndo();
      state = {
        ...state,
        activeEnemyId: picked.instanceId,
        lastCasterRoll: null,
        enemies: state.enemies.map((e) => {
          if (e.instanceId === picked.instanceId) return { ...e, activity: 'active' };
          if (e.activity === 'active') {
            return { ...advanceCornerToQuarter(e), activity: 'activated', shaken: false };
          }
          return e;
        }),
      };
      persistAndRender();
      break;
    }
    case 'activate-enemy': {
      const eid = el.getAttribute('data-enemy-id');
      if (!eid) return;
      pushUndo();
      state = {
        ...state,
        activeEnemyId: eid,
        lastCasterRoll: null,
        enemies: state.enemies.map((e) => {
          if (e.instanceId === eid) return { ...e, activity: 'active' };
          if (e.activity === 'active') {
            return { ...advanceCornerToQuarter(e), activity: 'activated', shaken: false };
          }
          return e;
        }),
      };
      persistAndRender();
      break;
    }
    case 'finish-enemy-activation': {
      const eid = el.getAttribute('data-enemy-id');
      if (!eid) return;
      pushUndo();
      state = {
        ...state,
        activeEnemyId: state.activeEnemyId === eid ? null : state.activeEnemyId,
        enemies: completeEnemyActivation(state.enemies, eid, true),
      };
      persistAndRender();
      break;
    }
    case 'roll-enemy-spell': {
      const eid = el.getAttribute('data-enemy-id');
      if (!eid) return;
      state = { ...state, lastCasterRoll: { enemyId: eid, spellNum: rollDie(6) } };
      persistAndRender();
      break;
    }
    case 'toggle-enemy-shaken': {
      const eid = el.getAttribute('data-enemy-id');
      if (!eid) return;
      pushUndo();
      state = {
        ...state,
        enemies: state.enemies.map((e) => (e.instanceId === eid ? { ...e, shaken: !e.shaken } : e)),
      };
      persistAndRender();
      break;
    }
    case 'deploy-ambush-now': {
      const eid = el.getAttribute('data-enemy-id');
      if (!eid) return;
      pushUndo();
      state = {
        ...state,
        enemies: state.enemies.map((e) =>
          e.instanceId === eid ? { ...e, ambushRoundsLeft: 0 } : e,
        ),
      };
      persistAndRender();
      break;
    }
    case 'destroy-enemy': {
      const eid = el.getAttribute('data-enemy-id');
      if (!eid) return;
      const removed = state.enemies.find((e) => e.instanceId === eid);
      pushUndo();
      state = {
        ...state,
        activeEnemyId: state.activeEnemyId === eid ? null : state.activeEnemyId,
        enemies: state.enemies.filter((e) => e.instanceId !== eid),
        log: removed
          ? [...state.log, `☠ Zniszczono: ${removed.name} (figurka wraca do puli kolekcji).`].slice(-15)
          : state.log,
      };
      persistAndRender();
      break;
    }
    case 'hero-wounds': {
      const hid = el.getAttribute('data-hero-id');
      const delta = Number.parseInt(el.getAttribute('data-delta') ?? '0', 10);
      if (!hid) return;
      pushUndo();
      state = { ...state, heroes: adjustHeroWounds(state.heroes, hid, delta) };
      persistAndRender();
      break;
    }
    case 'hero-power': {
      const hid = el.getAttribute('data-hero-id');
      const delta = Number.parseInt(el.getAttribute('data-delta') ?? '0', 10);
      if (!hid) return;
      pushUndo();
      state = { ...state, heroes: adjustHeroPower(state.heroes, hid, delta) };
      persistAndRender();
      break;
    }
    case 'hero-rest': {
      const hid = el.getAttribute('data-hero-id');
      if (!hid) return;
      pushUndo();
      state = { ...state, heroes: restHero(state.heroes, hid) };
      persistAndRender();
      break;
    }
    case 'hero-revive': {
      const hid = el.getAttribute('data-hero-id');
      if (!hid) return;
      pushUndo();
      state = { ...state, heroes: reviveHero(state.heroes, hid) };
      persistAndRender();
      break;
    }
    case 'toggle-hero-activated': {
      const hid = el.getAttribute('data-hero-id');
      if (!hid) return;
      pushUndo();
      state = {
        ...state,
        heroes: state.heroes.map((h) => (h.id === hid ? { ...h, activated: !h.activated } : h)),
      };
      persistAndRender();
      break;
    }
    case 'toggle-hero-shaken': {
      const hid = el.getAttribute('data-hero-id');
      if (!hid) return;
      pushUndo();
      state = {
        ...state,
        heroes: state.heroes.map((h) => (h.id === hid ? { ...h, shaken: !h.shaken } : h)),
      };
      persistAndRender();
      break;
    }
    case 'toggle-hero-condition': {
      const hid = el.getAttribute('data-hero-id');
      const cond = el.getAttribute('data-condition') as StatusCondition | null;
      if (!hid || !cond) return;
      pushUndo();
      state = { ...state, heroes: toggleHeroCondition(state.heroes, hid, cond) };
      persistAndRender();
      break;
    }
    case 'hero-cons-delta': {
      const hid = el.getAttribute('data-hero-id');
      const cid = el.getAttribute('data-cons-id');
      const delta = Number.parseInt(el.getAttribute('data-delta') ?? '0', 10);
      if (!hid || !cid) return;
      pushUndo();
      state = { ...state, heroes: adjustHeroConsumable(state.heroes, hid, cid, delta) };
      persistAndRender();
      break;
    }
  }
}

function attachEvents(): void {
  const root = document.getElementById('app');
  if (!root) return;

  root.addEventListener('click', (event) => {
    const target = event.target as HTMLElement | null;
    const actionEl = target?.closest<HTMLElement>('[data-action]');
    if (actionEl) handleAction(actionEl);
  });

  root.addEventListener('input', (event) => {
    const target = event.target as HTMLTextAreaElement | null;
    if (!target) return;
    if (target.id === 'hero-draft-input') heroDraft = target.value;
    if (target.id === 'collection-draft-input') collectionDraft = target.value;
    if (target.id === 'story-paste-input') pasteStoryDraft = target.value;
  });

  root.addEventListener('change', (event) => {
    const target = event.target as HTMLInputElement | HTMLSelectElement | null;
    if (!target) return;

    if (target.hasAttribute('data-change-difficulty')) {
      const d = Number.parseInt(target.value, 10) as DifficultyLevel;
      if (d >= 1 && d <= 4) {
        state = { ...state, difficulty: d };
        persistAndRender();
      }
      return;
    }

    const challengeKey = target.getAttribute('data-toggle-challenge');
    if (challengeKey && target instanceof HTMLInputElement) {
      state = {
        ...state,
        challengesConfig: {
          ...state.challengesConfig,
          [challengeKey]: target.checked,
        },
      };
      persistAndRender();
      return;
    }

    const changeLocEnemyId = target.getAttribute('data-change-enemy-loc');
    if (changeLocEnemyId) {
      const [kind, rawIdx] = target.value.split(':');
      const idx = Number.parseInt(rawIdx ?? '0', 10);
      let loc: BoardLocation | null = null;
      if (kind === 'quarter' && idx >= 1 && idx <= 4) {
        loc = { kind: 'quarter', index: idx as TableQuarter };
      } else if (kind === 'corner' && idx >= 1 && idx <= 4) {
        loc = { kind: 'corner', index: idx as TableCorner };
      } else if (kind === 'center') {
        loc = { kind: 'center' };
      }
      if (loc) {
        if (state.phase === 'play') pushUndo();
        state = {
          ...state,
          enemies: setEnemyLocation(state.enemies, changeLocEnemyId, loc, state.phase === 'play'),
        };
        persistAndRender();
      }
      return;
    }

    const addItemHeroId = target.getAttribute('data-add-hero-item');
    if (addItemHeroId && target.value) {
      pushUndo();
      const itemName = target.value;
      const hero = state.heroes.find((h) => h.id === addItemHeroId);
      state = {
        ...state,
        heroes: addItemToHero(state.heroes, addItemHeroId, itemName),
        log: hero
          ? [...state.log, `📦 Dodano 1x ${itemName} → ${hero.name}.`].slice(-15)
          : state.log,
      };
      persistAndRender();
      return;
    }

    const limEnemyId = target.getAttribute('data-toggle-limited-enemy');
    const limKey = target.getAttribute('data-limited-key');
    if (limEnemyId && limKey) {
      pushUndo();
      state = { ...state, enemies: toggleEnemyLimitedWeapon(state.enemies, limEnemyId, limKey) };
      persistAndRender();
    }
  });
}

document.addEventListener('DOMContentLoaded', () => {
  attachEvents();
  attachTooltipEvents();
  persistAndRender();
});
