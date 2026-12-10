import { splitTopLevelCommaList } from './glossary.ts';
import type { ConsumableItem, EnemyTemplate, Hero, QuestSystem } from './types.ts';

let idSeq = 0;

export function nextId(prefix: string): string {
  idSeq += 1;
  return `${prefix}-${idSeq}`;
}

export function resetParserIds(): void {
  idSeq = 0;
}

export function detectSystemFromText(rawText: string): QuestSystem | null {
  if (/\[AOFQ(?:AI)?\b/i.test(rawText)) return 'aof_quest';
  if (/\[GFSQ(?:AI)?\b/i.test(rawText)) return 'star_quest';
  return null;
}

export function extractToughValue(rules: string, fallback = 1): number {
  const m = rules.match(/\bTough\s*\((\d+)\)/i);
  if (m) {
    const val = Number.parseInt(m[1], 10);
    if (Number.isFinite(val) && val > 0) return val;
  }
  return fallback;
}

export function extractCasterLevel(rules: string): number | null {
  const m = rules.match(/\bCaster(?:\s+Group)?\s*\((\d+)\)/i);
  if (!m) return null;
  const val = Number.parseInt(m[1], 10);
  return Number.isFinite(val) && val > 0 ? val : null;
}

export interface ParsedHeroRoster {
  heroes: Hero[];
  detectedSystem: QuestSystem | null;
  warnings: string[];
}

const HERO_HEADER_REGEX =
  /^\+\+\s*(.+?)\s*-\s*(.+?)\s*\(([^)]+)\)\s*\[(?:GFSQ|AOFQ)\s+(\d+)pts\]\s*(?:\[Lvl\s*(\d+)\])?\s*\+\+$/i;

const HERO_STATS_REGEX =
  /^(.+?)\s*\|\s*Qua\s+(\d+\+)\s+Def\s+(\d+\+)\s+Tou\s+(\d+)\s+Pow\s+(\d+)\s*\|\s*Str\s+(\d+\+)\s+Dex\s+(\d+\+)\s+Wil\s+(\d+\+)\s*\|\s*(\d+)pts(?:\s*\|\s*(\d+)XP)?(?:\s*\|\s*(.*))?$/i;

function parseConsumablesLine(raw: string): ConsumableItem[] {
  const cleaned = raw.replace(/^Consumables:\s*/i, '').trim();
  if (!cleaned) return [];
  return splitTopLevelCommaList(cleaned).map((entry) => {
    const m = entry.match(/^(\d+)x\s+(.+)$/i);
    const count = m ? Number.parseInt(m[1], 10) : 1;
    const name = m ? m[2].trim() : entry.trim();
    return {
      id: nextId('cons'),
      name,
      count: Number.isFinite(count) && count > 0 ? count : 1,
    };
  });
}

function parseSkillsLine(raw: string): string[] {
  const cleaned = raw.replace(/^Skills:\s*/i, '').trim();
  if (!cleaned) return [];
  return splitTopLevelCommaList(cleaned);
}

export function parseHeroRoster(rawText: string): ParsedHeroRoster {
  const warnings: string[] = [];
  const normalized = rawText.replace(/\r\n/g, '\n').trim();
  const detectedSystem = detectSystemFromText(normalized);

  if (!normalized) {
    return {
      heroes: [],
      detectedSystem: null,
      warnings: ['Wklej eksport Bohaterów z ArmyForge lub dodaj Bohatera ręcznie.'],
    };
  }

  // Split heroes ONLY on a new ++ header or a new HERO_STATS_REGEX line when the current chunk already has stats.
  // Blank lines between stats, weapons, consumables and skills are safely ignored.
  const lines = normalized
    .split('\n')
    .map((l) => l.trim())
    .filter(Boolean);
  const chunks: string[][] = [];
  let current: string[] = [];
  let currentHasStats = false;

  for (const line of lines) {
    const isHeader = /^\+\+/.test(line);
    const isStats = HERO_STATS_REGEX.test(line);

    if (isHeader && current.length > 0) {
      chunks.push(current);
      current = [line];
      currentHasStats = false;
      continue;
    }
    if (isStats && currentHasStats) {
      chunks.push(current);
      current = [line];
      currentHasStats = true;
      continue;
    }

    current.push(line);
    if (isStats) {
      currentHasStats = true;
    }
  }
  if (current.length > 0) {
    chunks.push(current);
  }

  const heroes: Hero[] = [];

  for (const chunk of chunks) {
    let headerName = '';
    let heroClass = '';
    let faction = '';
    let headerPts = 0;
    let level = 1;
    let startIdx = 0;

    const headerMatch = chunk[0].match(HERO_HEADER_REGEX);
    if (headerMatch) {
      headerName = headerMatch[1].trim();
      heroClass = headerMatch[2].trim();
      faction = headerMatch[3].trim();
      headerPts = Number.parseInt(headerMatch[4], 10) || 0;
      level = headerMatch[5] ? Number.parseInt(headerMatch[5], 10) || 1 : 1;
      startIdx = 1;
    } else if (/^\+\+/.test(chunk[0])) {
      headerName = chunk[0].replace(/^\+\+\s*|\s*\+\+$/g, '').trim();
      startIdx = 1;
    }

    const bodyLines = chunk.slice(startIdx);
    if (bodyLines.length === 0) continue;

    let name = headerName || 'Bohater';
    let quality = '4+';
    let defense = '4+';
    let maxTough = 9;
    let maxPower = 3;
    let str = '4+';
    let dex = '4+';
    let wil = '4+';
    let points = headerPts || 150;
    let xp = 0;
    let rules = '';
    const weaponLines: string[] = [];
    let consumables: ConsumableItem[] = [];
    let skills: string[] = [];

    for (const line of bodyLines) {
      const statsMatch = line.match(HERO_STATS_REGEX);
      if (statsMatch) {
        name = statsMatch[1].trim();
        quality = statsMatch[2];
        defense = statsMatch[3];
        maxTough = Number.parseInt(statsMatch[4], 10) || 9;
        maxPower = Number.parseInt(statsMatch[5], 10) || 3;
        str = statsMatch[6];
        dex = statsMatch[7];
        wil = statsMatch[8];
        points = Number.parseInt(statsMatch[9], 10) || points;
        xp = statsMatch[10] ? Number.parseInt(statsMatch[10], 10) || 0 : 0;
        rules = (statsMatch[11] ?? '').trim();
      } else if (/^Consumables:/i.test(line)) {
        consumables = parseConsumablesLine(line);
      } else if (/^Skills:/i.test(line)) {
        skills = parseSkillsLine(line);
      } else {
        weaponLines.push(line);
      }
    }

    heroes.push({
      id: nextId('hero'),
      name,
      heroClass,
      faction,
      level,
      points,
      xp,
      credits: 0,
      quality,
      defense,
      maxTough,
      currentWounds: 0,
      maxPower,
      currentPower: maxPower,
      str,
      dex,
      wil,
      rules,
      weapons: weaponLines.join(', '),
      consumables,
      skills,
      activated: false,
      shaken: false,
      unconscious: false,
      conditions: [],
    });
  }

  if (heroes.length === 0) {
    warnings.push('Nie rozpoznano żadnego Bohatera. Sprawdź format eksportu ArmyForge.');
  }

  return { heroes, detectedSystem, warnings };
}

export function createManualHero(name: string, points: number, maxTough = 9, maxPower = 3): Hero {
  return {
    id: nextId('hero'),
    name: name.trim() || 'Nowy Bohater',
    heroClass: 'Hero',
    faction: '',
    level: 1,
    points: Math.max(25, points || 150),
    xp: 0,
    credits: 0,
    quality: '4+',
    defense: '4+',
    maxTough: Math.max(1, maxTough || 9),
    currentWounds: 0,
    maxPower: Math.max(0, maxPower || 3),
    currentPower: Math.max(0, maxPower || 3),
    str: '4+',
    dex: '4+',
    wil: '4+',
    rules: `Tough(${Math.max(1, maxTough || 9)})`,
    weapons: 'Hand Weapon (A3)',
    consumables: [],
    skills: [],
    activated: false,
    shaken: false,
    unconscious: false,
    conditions: [],
  };
}

export interface ParsedEnemyCollection {
  title: string;
  expectedUnitCount: number | null;
  enemies: EnemyTemplate[];
  detectedSystem: QuestSystem | null;
  warnings: string[];
}

const COLLECTION_HEADER_REGEX = /^\+\+\s*(.+?)\s*\+\+$/;
const EXPECTED_UNITS_REGEX = /\[(\d+)\s+Units?\]/i;
const ENEMY_LINE_REGEX =
  /^(?:(\d+)x\s+)?(.+?)\s+\[(\d+)\]\s+(Q\d+\+)\s+(D\d+\+)(?:\s*\|\s*(\d+)pts)?(?:\s*\|\s*(.*))?$/i;

export function parseEnemyCollection(rawText: string): ParsedEnemyCollection {
  const warnings: string[] = [];
  const normalized = rawText.replace(/\r\n/g, '\n').trim();
  const detectedSystem = detectSystemFromText(normalized);

  if (!normalized) {
    return {
      title: 'Kolekcja Wrogów',
      expectedUnitCount: null,
      enemies: [],
      detectedSystem: null,
      warnings: ['Wklej kolekcję przeciwników z ArmyForge ([GFSQAI] lub [AOFQAI]).'],
    };
  }

  const rawBlocks = normalized
    .split(/\n\s*\n/)
    .map((block) =>
      block
        .split('\n')
        .map((line) => line.trim())
        .filter(Boolean),
    )
    .filter((lines) => lines.length > 0);

  let title = 'Kolekcja Wrogów';
  let expectedUnitCount: number | null = null;
  const unitBlocks: string[][] = [];

  for (let i = 0; i < rawBlocks.length; i += 1) {
    const block = rawBlocks[i];
    const headerMatch = block[0].match(COLLECTION_HEADER_REGEX);
    if (i === 0 && headerMatch) {
      title = headerMatch[1].trim();
      const countMatch = title.match(EXPECTED_UNITS_REGEX);
      if (countMatch) {
        expectedUnitCount = Number.parseInt(countMatch[1], 10);
      }
      if (block.length > 1) {
        unitBlocks.push(block.slice(1));
      }
      continue;
    }
    unitBlocks.push(block);
  }

  const enemies: EnemyTemplate[] = [];

  for (const block of unitBlocks) {
    const [firstLine, ...restLines] = block;
    const weapons = restLines.join(', ');
    const match = firstLine.match(ENEMY_LINE_REGEX);

    if (match) {
      const multiplier = match[1] ? Number.parseInt(match[1], 10) : 1;
      const baseName = match[2].trim();
      const modelCount = Number.parseInt(match[3], 10) || 1;
      const quality = match[4].toUpperCase();
      const defense = match[5].toUpperCase();
      const points = match[6] ? Number.parseInt(match[6], 10) : 50;
      const rules = (match[7] ?? '').trim();
      const toughValue = extractToughValue(rules, 1);
      const hasAmbush = /\bAmbush\b/i.test(rules);
      const casterLevel = extractCasterLevel(rules);

      const safeMult = Number.isFinite(multiplier) && multiplier > 0 ? multiplier : 1;
      for (let i = 0; i < safeMult; i += 1) {
        const name = safeMult > 1 ? `${baseName} #${i + 1}` : baseName;
        enemies.push({
          id: nextId('enemy'),
          name,
          modelCount,
          quality,
          defense,
          points: Number.isFinite(points) && points > 0 ? points : 50,
          rules,
          weapons,
          toughValue,
          hasAmbush,
          casterLevel,
        });
      }
    } else {
      warnings.push(`Pominięto nierozpoznany wpis: "${firstLine}"`);
    }
  }

  if (expectedUnitCount !== null && enemies.length !== expectedUnitCount) {
    warnings.push(
      `Nagłówek wskazuje ${expectedUnitCount} jednostek, a rozpoznano ${enemies.length}.`,
    );
  }

  return { title, expectedUnitCount, enemies, detectedSystem, warnings };
}
