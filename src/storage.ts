import type {
  GameState,
  SavedCollectionPreset,
  SavedHeroPreset,
} from './types.ts';

const STATE_KEY = 'opr_quest_ai_state_v1';
const HERO_PRESETS_KEY = 'opr_quest_ai_hero_presets_v1';
const COLLECTION_PRESETS_KEY = 'opr_quest_ai_collection_presets_v1';
const GEMINI_KEY_STORAGE = 'opr_quest_ai_gemini_key_v1';

function safeStorage(): Storage | null {
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      return window.localStorage;
    }
  } catch {
    return null;
  }
  return null;
}

export function saveGameState(state: GameState): void {
  const storage = safeStorage();
  if (!storage) return;
  try {
    storage.setItem(STATE_KEY, JSON.stringify(state));
  } catch {
    // ignore quota errors
  }
}

export function loadGameState(): GameState | null {
  const storage = safeStorage();
  if (!storage) return null;
  try {
    const raw = storage.getItem(STATE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as GameState;
    if (!parsed || typeof parsed !== 'object' || !parsed.system || !parsed.phase) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

export function clearSavedGameState(): void {
  const storage = safeStorage();
  if (!storage) return;
  try {
    storage.removeItem(STATE_KEY);
  } catch {
    // ignore
  }
}

export function loadHeroPresets(): SavedHeroPreset[] {
  const storage = safeStorage();
  if (!storage) return [];
  try {
    const raw = storage.getItem(HERO_PRESETS_KEY);
    return raw ? (JSON.parse(raw) as SavedHeroPreset[]) : [];
  } catch {
    return [];
  }
}

export function saveHeroPreset(preset: SavedHeroPreset): SavedHeroPreset[] {
  const list = loadHeroPresets().filter((p) => p.id !== preset.id && p.name !== preset.name);
  const next = [preset, ...list].slice(0, 12);
  const storage = safeStorage();
  if (storage) {
    try {
      storage.setItem(HERO_PRESETS_KEY, JSON.stringify(next));
    } catch {
      // ignore
    }
  }
  return next;
}

export function deleteHeroPreset(id: string): SavedHeroPreset[] {
  const next = loadHeroPresets().filter((p) => p.id !== id);
  const storage = safeStorage();
  if (storage) {
    try {
      storage.setItem(HERO_PRESETS_KEY, JSON.stringify(next));
    } catch {
      // ignore
    }
  }
  return next;
}

export function loadCollectionPresets(): SavedCollectionPreset[] {
  const storage = safeStorage();
  if (!storage) return [];
  try {
    const raw = storage.getItem(COLLECTION_PRESETS_KEY);
    return raw ? (JSON.parse(raw) as SavedCollectionPreset[]) : [];
  } catch {
    return [];
  }
}

export function saveCollectionPreset(preset: SavedCollectionPreset): SavedCollectionPreset[] {
  const list = loadCollectionPresets().filter(
    (p) => p.id !== preset.id && p.name !== preset.name,
  );
  const next = [preset, ...list].slice(0, 12);
  const storage = safeStorage();
  if (storage) {
    try {
      storage.setItem(COLLECTION_PRESETS_KEY, JSON.stringify(next));
    } catch {
      // ignore
    }
  }
  return next;
}

export function deleteCollectionPreset(id: string): SavedCollectionPreset[] {
  const next = loadCollectionPresets().filter((p) => p.id !== id);
  const storage = safeStorage();
  if (storage) {
    try {
      storage.setItem(COLLECTION_PRESETS_KEY, JSON.stringify(next));
    } catch {
      // ignore
    }
  }
  return next;
}

export function loadGeminiApiKey(): string {
  const storage = safeStorage();
  if (!storage) return '';
  try {
    return storage.getItem(GEMINI_KEY_STORAGE) ?? '';
  } catch {
    return '';
  }
}

export function saveGeminiApiKey(key: string): void {
  const storage = safeStorage();
  if (!storage) return;
  try {
    const trimmed = key.trim();
    if (trimmed) {
      storage.setItem(GEMINI_KEY_STORAGE, trimmed);
    } else {
      storage.removeItem(GEMINI_KEY_STORAGE);
    }
  } catch {
    // ignore
  }
}
