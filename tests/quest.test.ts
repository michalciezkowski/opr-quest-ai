import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  addItemToHero,
  adjustEnemyWounds,
  adjustHeroPower,
  adjustHeroWounds,
  applyEventLootToHeroes,
  assignSearchTokenReward,
  buildAiActivationBriefing,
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
  rollHiddenTreasure,
  setEnemyLocation,
  startMissionPlay,
  toggleEnemyLimitedWeapon,
  triggerBossFight,
} from '../src/engine.ts';
import { lookupRuleDescription } from '../src/glossary.ts';
import {
  parseEnemyCollection,
  parseHeroRoster,
  resetParserIds,
} from '../src/parser.ts';
import {
  buildLlmStoryPrompt,
  cleanCollectionNameForStory,
  cleanUnitNameForStory,
  generateAct3Offline,
  parsePastedStoryText,
} from '../src/story.ts';
import type { Rng } from '../src/types.ts';

function seqRng(values: number[]): Rng {
  let i = 0;
  return () => {
    const v = values[i % values.length];
    i += 1;
    return v;
  };
}

const SAMPLE_HERO_TEXT = `++ Watcher of the Sacred Flame - Sentinel (Blessed Sisters) [GFSQ 250pts] [Lvl 4] ++

Watcher of the Sacred Flame | Qua 3+ Def 6+ Tou 10 Pow 3 | Str 5+ Dex 6+ Wil 4+ | 250pts | 12XP | Tough(10), Devout, Enhanced Devout, Sentinel Meditation
Burst Shotgun (12", A4, AP(1)), Procession Sword (A3, AP(1), Purge)
Consumables: 1x Curing Kit, 1x Med Kit, 1x Power Injector
Skills: Healing Touch, Battle Rest`;

const SAMPLE_GREENSKINS_TEXT = `++ Greenskins QUEST - Goblins (v3.6.1), Orcs (v3.6.1) [AOFQAI 945pts] [18 Units] ++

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

describe('opr-quest-ai parsers', () => {
  it('parsuje Bohatera z ArmyForge wraz z Tou/Pow/Str/Dex/Wil, Consumables i Skills', () => {
    resetParserIds();
    const res = parseHeroRoster(SAMPLE_HERO_TEXT);
    assert.equal(res.detectedSystem, 'star_quest');
    assert.equal(res.heroes.length, 1);
    const h = res.heroes[0];
    assert.equal(h.name, 'Watcher of the Sacred Flame');
    assert.equal(h.heroClass, 'Sentinel');
    assert.equal(h.faction, 'Blessed Sisters');
    assert.equal(h.level, 4);
    assert.equal(h.points, 250);
    assert.equal(h.maxTough, 10);
    assert.equal(h.maxPower, 3);
    assert.equal(h.str, '5+');
    assert.equal(h.dex, '6+');
    assert.equal(h.wil, '4+');
    assert.equal(h.consumables.length, 3);
    assert.deepEqual(h.skills, ['Healing Touch', 'Battle Rest']);
  });

  it('nie rozbija pojedynczego Bohatera przy pustych liniach miedzy bronia a Skills i obsluguje 2 Bohaterow bez ++', () => {
    resetParserIds();
    const bjornAndGrak = `++ Bjorn - Barbarian (Human Empire) [AOFQ 180pts] [Lvl 3] ++

Bjorn | Qua 4+ Def 6+ Tou 9 Pow 4 | Str 3+ Dex 6+ Wil 6+ | 180pts | 6XP | Tough(9), Hold the Line, Defense(+1), Barbaric Frenzy

Master Hand Weapon (A3, AP(1), Parry(3))

Skills: Battle Rest, Blood Frenzy

Grak Szczerbiec | Qua 3+ Def 6+ Tou 9 Pow 4 | Str 3+ Dex 6+ Wil 6+ | 210pts | 9XP | Tough(9), Ferocious, 3x Defense(+1), Enhanced Ferocious, Barbaric Frenzy
Dual Hand Weapons (A4)
Consumables: 2x Curing Potion
Skills: Rage, Battle Rest`;

    const res = parseHeroRoster(bjornAndGrak);
    assert.equal(res.detectedSystem, 'aof_quest');
    assert.equal(res.heroes.length, 2);
    assert.equal(res.heroes[0].name, 'Bjorn');
    assert.equal(res.heroes[0].weapons, 'Master Hand Weapon (A3, AP(1), Parry(3))');
    assert.deepEqual(res.heroes[0].skills, ['Battle Rest', 'Blood Frenzy']);
    assert.equal(res.heroes[1].name, 'Grak Szczerbiec');
    assert.equal(res.heroes[1].points, 210);
    assert.equal(res.heroes[1].consumables.length, 1);
  });

  it('parsuje kolekcje Greenskins [AOFQAI 945pts] [18 Units] z poprawnym kosztem jednostkowym 3x', () => {
    resetParserIds();
    const res = parseEnemyCollection(SAMPLE_GREENSKINS_TEXT);
    assert.equal(res.detectedSystem, 'aof_quest');
    assert.equal(res.enemies.length, 18);
    assert.equal(res.warnings.length, 0);
    const totalPts = res.enemies.reduce((s, e) => s + e.points, 0);
    assert.equal(totalPts, 945);
    const shaman = res.enemies.find((e) => e.name === 'Shaman');
    assert.equal(shaman?.casterLevel, 1);
    const troll = res.enemies.find((e) => e.name === 'Troll');
    assert.equal(troll?.toughValue, 9);
  });
});

describe('opr-quest-ai engine', () => {
  it('wylicza budzet fali i losuje Sentries bez przekraczania budzetu oraz blokuje zajete modele', () => {
    resetParserIds();
    const heroes = parseHeroRoster(SAMPLE_HERO_TEXT).heroes;
    const collection = parseEnemyCollection(SAMPLE_GREENSKINS_TEXT).enemies;

    assert.equal(getWaveBudget(heroes, 1), 63);
    assert.equal(getWaveBudget(heroes, 2), 125);
    assert.equal(getWaveBudget(heroes, 3), 250);
    assert.equal(getWaveBudget(heroes, 4), 500);
    assert.equal(getWaveBudget(heroes, 2, true), 250);

    const wave1 = draftWaveFromCollection(collection, 125, 0, true, false, seqRng([0.2, 0.7, 0.4]));
    const wave1Pts = wave1.reduce((s, e) => s + e.points, 0);
    assert.ok(wave1.length > 0);
    assert.ok(wave1Pts <= 125);

    const availableAfter = getAvailableCollectionTemplates(collection, wave1);
    assert.equal(availableAfter.length, collection.length - wave1.length);
  });

  it('generuje misje, podbija Alertness, wzywa Posilki na 6 i losuje Secondary po Primary', () => {
    resetParserIds();
    const heroes = parseHeroRoster(SAMPLE_HERO_TEXT).heroes;
    const collection = parseEnemyCollection(SAMPLE_GREENSKINS_TEXT).enemies;

    let state = {
      ...createInitialGameState('aof_quest'),
      difficulty: 2 as const,
      heroes,
      collection,
      challengesConfig: {
        bossFightsEnabled: true,
        awarenessEnabled: false,
        timeOfDayEnabled: true,
        weatherEnabled: true,
        randomEventsEnabled: true,
      },
    };

    state = generateMissionPrep(state, seqRng([0.1, 0.3, 0.5, 0.7]));
    assert.equal(state.phase, 'mission_prep');
    assert.ok(state.primary);
    assert.ok(state.searchTokens.length >= 2);
    assert.ok(state.enemies.length > 0);

    state = startMissionPlay(state, seqRng([0.2, 0.4]));
    assert.equal(state.phase, 'play');
    assert.ok(state.challenges.currentEvent);

    // Ukonczenie Primary w Rundzie 1 -> na koncu rundy pojawia sie Secondary i Alertness +3
    state = {
      ...state,
      primary: state.primary ? { ...state.primary, completed: true } : null,
      primaryCompletedThisRound: true,
    };
    state = endMissionRound(state, seqRng([0.3, 0.6, 0.1]));
    assert.equal(state.round, 2);
    assert.ok(state.secondary);
    assert.equal(state.alertness, 3);

    // Ustawiamy Alertness na 5 -> koniec rundy dobija do 6, zeruje Alertness i wzywa Fale #1
    const enemiesBefore = state.enemies.length;
    state = { ...state, alertness: 5 };
    state = endMissionRound(state, seqRng([0.2, 0.5, 0.8]));
    assert.equal(state.alertness, 0);
    assert.equal(state.waveCount, 1);
    assert.ok(state.enemies.length > enemiesBefore);

    // Boss Fight wzywa podwojna fale i ustawia flage bossFightTriggered
    const beforeBoss = state.enemies.length;
    state = triggerBossFight(state, seqRng([0.1, 0.4]));
    assert.equal(state.challenges.bossFightTriggered, true);
    assert.ok(state.enemies.length > beforeBoss);
  });

  it('buduje Inteligentna Karte Aktywacji AI (zasiegi, styl, Tough 9+, Night/Weather, Limited)', () => {
    resetParserIds();
    const heroes = parseHeroRoster(SAMPLE_HERO_TEXT).heroes;
    const collection = parseEnemyCollection(SAMPLE_GREENSKINS_TEXT).enemies;

    let state = {
      ...createInitialGameState('aof_quest'),
      heroes,
      collection,
    };
    state = generateMissionPrep(state, seqRng([0.2, 0.4, 0.6]));
    state = startMissionPlay(state, seqRng([0.5, 0.5]));
    state = {
      ...state,
      challenges: {
        ...state.challenges,
        timeOfDay: 'night',
        weather: 'bad',
      },
    };

    const trollTpl = collection.find((e) => e.name === 'Troll')!;
    const trollWave = draftWaveFromCollection([trollTpl], 200, 1, false, false, seqRng([0.1]));
    const troll = trollWave[0];

    const brief = buildAiActivationBriefing(troll, state);
    // Bad Weather skraca ruch o polowe (6 -> 3, 12 -> 6)
    assert.equal(brief.advanceInches, 3);
    assert.equal(brief.rushInches, 6);
    assert.equal(brief.cannotBeShakenTough9, true);
    assert.ok(brief.activeModifiers.some((m) => m.includes('Noc')));
    assert.ok(brief.activeModifiers.some((m) => m.includes('Zła pogoda')));
    assert.ok(brief.specialReminders.some((r) => r.includes('Indirect')));

    const toggled = toggleEnemyLimitedWeapon([troll], troll.instanceId, '0:0');
    assert.deepEqual(toggled[0].usedLimitedWeapons, ['0:0']);

    const randomEnemy = drawRandomReadyEnemy([troll], seqRng([0.0]));
    assert.equal(randomEnemy?.instanceId, troll.instanceId);
  });

  it('obsluguje karty Bohaterow (rany, Unconscious, Revive, Rest) oraz Search Tokens (Star Quest vs AOFQ)', () => {
    resetParserIds();
    let heroes = parseHeroRoster(SAMPLE_HERO_TEXT).heroes;
    const hid = heroes[0].id;

    heroes = adjustHeroWounds(heroes, hid, 10);
    assert.equal(heroes[0].unconscious, true);
    heroes = reviveHero(heroes, hid);
    assert.equal(heroes[0].unconscious, false);
    assert.equal(heroes[0].currentWounds, 7); // 3 HP left out of 10

    heroes = adjustHeroPower(heroes, hid, -3);
    assert.equal(heroes[0].currentPower, 0);
    heroes = restHero(heroes, hid);
    assert.equal(heroes[0].currentPower, 3);
    assert.equal(heroes[0].activated, true);

    const sqTreasure = rollHiddenTreasure('star_quest', 0, seqRng([0.9, 0.1])); // roll 6 -> Credits Stash
    assert.match(sqTreasure, /Credits Stash/);
    const aofTreasure = rollHiddenTreasure('aof_quest', 0, seqRng([0.9, 0.1])); // roll 6 -> Gold Stash
    assert.match(aofTreasure, /Gold Stash/);

    let state = {
      ...createInitialGameState('star_quest'),
      heroes,
      collection: parseEnemyCollection(SAMPLE_GREENSKINS_TEXT).enemies,
    };
    state = generateMissionPrep(state, seqRng([0.1, 0.2]));
    const firstTokId = state.searchTokens[0].id;
    state = revealSearchToken(state, firstTokId, seqRng([0.5, 0.2]));
    assert.equal(state.searchTokens[0].revealed, true);
    assert.ok(state.searchTokens[0].resultText);
  });

  it('generuje 3-aktowa fabule (Akt I Briefing, Akt II Secondary, Akt III Boss/Epilog) oraz prompt LLM', () => {
    resetParserIds();
    const heroes = parseHeroRoster(SAMPLE_HERO_TEXT).heroes;
    const collection = parseEnemyCollection(SAMPLE_GREENSKINS_TEXT).enemies;

    let state = {
      ...createInitialGameState('star_quest'),
      heroes,
      collectionTitle: 'Greenskins QUEST - Goblins (v3.6.1), Orcs (v3.6.1) [AOFQAI 945pts] [18 Units]',
      collection,
    };

    assert.equal(cleanCollectionNameForStory(state.collectionTitle), 'Greenskins');
    assert.equal(cleanUnitNameForStory('Warrior #2'), 'Warrior');

    state = generateMissionPrep(state, seqRng([0.2, 0.4, 0.6]));
    assert.ok(state.story.act1);
    assert.equal(state.story.act1?.paragraphs.length, 3);
    assert.match(state.story.act1?.paragraphs[0] ?? '', /Watcher of the Sacred Flame/);
    assert.doesNotMatch(state.story.act1?.paragraphs[0] ?? '', /\(Sentinel\)/);
    assert.doesNotMatch(state.story.act1?.paragraphs[1] ?? '', /v3\.6\.1/);
    assert.doesNotMatch(state.story.act1?.paragraphs[1] ?? '', /#\d+/);
    assert.doesNotMatch(state.story.act1?.paragraphs[1] ?? '', /Poziom 2/);
    assert.match(state.story.act1?.quote ?? '', /Watcher of the Sacred Flame/);

    const prompt = buildLlmStoryPrompt(state, 1);
    assert.match(prompt, /Watcher of the Sacred Flame/);
    assert.match(prompt, /Greenskins/);
    assert.match(prompt, /Star Quest/);

    state = startMissionPlay(state, seqRng([0.3, 0.3]));
    state = {
      ...state,
      primary: state.primary ? { ...state.primary, completed: true } : null,
      primaryCompletedThisRound: true,
    };
    state = endMissionRound(state, seqRng([0.2, 0.5]));
    assert.ok(state.story.act2);
    assert.equal(state.story.act2?.act, 2);

    const epilogue = generateAct3Offline(state, 'epilogue', seqRng([0.1]));
    assert.equal(epilogue.act, 3);
    assert.match(epilogue.title, /Epilog/);

    state = triggerBossFight(state, seqRng([0.2, 0.4]));
    assert.ok(state.story.act3);
    assert.match(state.story.act3?.title ?? '', /Boss Fight/);

    const pasted = parsePastedStoryText(
      'Pierwszy akapit.\n\nDrugi akapit.\n\n„Naprzód!” — Watcher',
      1,
      'Akt I',
      'Kael-9',
    );
    assert.equal(pasted?.source, 'custom');
    assert.equal(pasted?.paragraphs.length, 2);
    assert.equal(pasted?.quote, '„Naprzód!” — Watcher');
  });

  it('obsluguje rany wrogow, zmiane pozycji, Caster jako pierwszy krok, loot z Tokena/Eventu i nowe skille w slowniku', () => {
    resetParserIds();
    const heroes = parseHeroRoster(SAMPLE_HERO_TEXT).heroes;
    const collection = parseEnemyCollection(SAMPLE_GREENSKINS_TEXT).enemies;

    // Slownik: skille Quest + zasady armijne
    assert.ok(lookupRuleDescription('Battle Rest'));
    assert.ok(lookupRuleDescription('Rage'));
    assert.ok(lookupRuleDescription('Hold the Line'));
    assert.ok(lookupRuleDescription('Mischievous'));

    // Caster jako 1. krok w briefingu AI
    const shamanTpl = collection.find((e) => e.name === 'Shaman')!;
    const [shaman] = draftWaveFromCollection([shamanTpl], 100, 0, true, false, seqRng([0.1]));
    let state = { ...createInitialGameState('aof_quest'), heroes, collection };
    state = generateMissionPrep(state, seqRng([0.1, 0.2, 0.3]));
    const brief = buildAiActivationBriefing(shaman, state);
    assert.match(brief.steps[0], /CASTER\(1\).*JAKO PIERWSZE/i);

    // Rany na wrogu + zmiana pozycji + auto-przejscie C1-C4 -> Q1-Q4 po aktywacji Posilkow
    let enemies = adjustEnemyWounds([shaman], shaman.instanceId, 2);
    assert.equal(enemies[0].currentWounds, 2);
    enemies = setEnemyLocation(enemies, shaman.instanceId, { kind: 'corner', index: 4 }, false);
    enemies = completeEnemyActivation(enemies, shaman.instanceId, true);
    assert.deepEqual(enemies[0].spawnLocation, { kind: 'quarter', index: 4 });
    assert.equal(enemies[0].movedManually, true);
    assert.equal(enemies[0].activity, 'activated');

    // Przydzielenie skarbu z Search Tokena do Bohatera
    const tokId = state.searchTokens[0].id;
    state = revealSearchToken(state, tokId, seqRng([0.4, 0.1])); // roll 3 -> Elixir Pouch (Heroic Elixir)
    assert.equal(state.searchTokens[0].rewardKind, 'item');
    state = assignSearchTokenReward(state, tokId, state.heroes[0].id);
    assert.equal(state.searchTokens[0].collected, true);
    assert.ok(state.heroes[0].consumables.some((c) => c.name === 'Heroic Elixir'));

    // Automatyczne dodanie zlota z Eventu 64 oraz przedmiotu z Eventu 65
    const evGold = applyEventLootToHeroes('aof_quest', state.heroes, {
      code: '64',
      title: 'Gold Stash',
      effect: '15g',
      targetHeroName: state.heroes[0].name,
    });
    assert.equal(evGold.heroes[0].credits, 15);
    const evPot = applyEventLootToHeroes('aof_quest', evGold.heroes, {
      code: '65',
      title: 'Potion Box',
      effect: 'Health Potion',
      targetHeroName: state.heroes[0].name,
    });
    assert.ok(evPot.heroes[0].consumables.some((c) => c.name === 'Health Potion'));

    // Reczne dodanie przedmiotu
    const withAdded = addItemToHero(evPot.heroes, state.heroes[0].id, 'Health Potion');
    assert.equal(withAdded[0].consumables.find((c) => c.name === 'Health Potion')?.count, 2);
  });
});
