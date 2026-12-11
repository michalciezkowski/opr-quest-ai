import {
  AWARENESS_INFO,
  DIFFICULTY_INFO,
  TIME_OF_DAY_INFO,
  WEATHER_INFO,
} from './data.ts';
import {
  formatLocationLabel,
  getPartyTotalPoints,
  getWaveBudget,
} from './engine.ts';
import type {
  DifficultyLevel,
  GameState,
  SavedCollectionPreset,
  SavedHeroPreset,
} from './types.ts';
import {
  escapeHtml,
  renderBoardMap,
  renderLocationSelect,
  renderStoryChronicle,
  renderWeaponsWithTips,
} from './ui-helpers.ts';
import type { StoryUiContext } from './ui-helpers.ts';

export interface SetupDrafts {
  heroDraft: string;
  collectionDraft: string;
  heroWarning: string;
  collectionWarning: string;
  heroPresets: SavedHeroPreset[];
  collectionPresets: SavedCollectionPreset[];
}

export function renderSetupPhase(state: GameState, drafts: SetupDrafts): string {
  const partyPts = getPartyTotalPoints(state.heroes);
  const waveBudget = getWaveBudget(state.heroes, state.difficulty, false);
  const collectionPts = state.collection.reduce((s, e) => s + e.points, 0);
  const canGenerate = state.heroes.length > 0 && state.collection.length > 0;

  const heroPresetsHtml =
    drafts.heroPresets.length > 0
      ? `<div class="preset-bar"><span class="verify-meta">Zapisane drużyny:</span>${drafts.heroPresets
          .map(
            (p) =>
              `<span class="preset-chip"><button type="button" class="preset-load" data-action="load-hero-preset" data-preset-id="${p.id}">${escapeHtml(p.name)}</button><button type="button" class="preset-del" data-action="delete-hero-preset" data-preset-id="${p.id}" title="Usuń">×</button></span>`,
          )
          .join('')}</div>`
      : '';

  const colPresetsHtml =
    drafts.collectionPresets.length > 0
      ? `<div class="preset-bar"><span class="verify-meta">Zapisane kolekcje:</span>${drafts.collectionPresets
          .map(
            (p) =>
              `<span class="preset-chip"><button type="button" class="preset-load" data-action="load-collection-preset" data-preset-id="${p.id}">${escapeHtml(p.name)}</button><button type="button" class="preset-del" data-action="delete-collection-preset" data-preset-id="${p.id}" title="Usuń">×</button></span>`,
          )
          .join('')}</div>`
      : '';

  const heroesListHtml =
    state.heroes.length === 0
      ? '<div class="zone-empty">Brak wczytanych Bohaterów. Wklej eksport z ArmyForge powyżej lub dodaj ręcznie.</div>'
      : `<div class="setup-mini-list">${state.heroes
          .map(
            (h) => `
            <div class="setup-mini-row">
              <div>
                <strong>${escapeHtml(h.name)}</strong>
                <span class="verify-meta">Lvl ${h.level} • ${h.points} pkt • Q${h.quality} D${h.defense} Tou ${h.maxTough} Pow ${h.maxPower} • Str ${h.str} Dex ${h.dex} Wil ${h.wil}</span>
              </div>
              <button type="button" class="btn btn-danger btn-sm" data-action="remove-hero" data-hero-id="${h.id}">Usuń</button>
            </div>`,
          )
          .join('')}</div>`;

  const collectionListHtml =
    state.collection.length === 0
      ? '<div class="zone-empty">Brak wczytanej kolekcji wrogów. Wklej listę [GFSQAI] lub [AOFQAI] z ArmyForge.</div>'
      : `<div class="setup-summary-bar">
          <span>Wczytano: <strong>${state.collection.length} jednostek</strong> (łącznie <strong>${collectionPts} pkt</strong>) — ${escapeHtml(state.collectionTitle)}</span>
          <button type="button" class="btn btn-danger btn-sm" data-action="clear-collection">Wyczyść kolekcję</button>
        </div>
        <details class="rules-details">
          <summary>Pokaż wszystkie modele w kolekcji (${state.collection.length})</summary>
          <div class="setup-mini-list" style="margin-top:8px">
            ${state.collection
              .map(
                (e) =>
                  `<div class="setup-mini-row"><span><strong>${escapeHtml(e.name)}</strong> [${e.modelCount}] ${e.quality} ${e.defense} • <strong>${e.points} pkt</strong></span><span class="verify-meta">${escapeHtml(e.rules)}</span></div>`,
              )
              .join('')}
          </div>
        </details>`;

  const diffOptions = ([1, 2, 3, 4] as DifficultyLevel[])
    .map(
      (d) =>
        `<option value="${d}" ${state.difficulty === d ? 'selected' : ''}>${escapeHtml(DIFFICULTY_INFO[d].name)}</option>`,
    )
    .join('');

  return `
    <div class="setup-two-col">
      <section class="panel">
        <div class="actions-row" style="margin-bottom:8px">
          <h2>1. Drużyna Bohaterów (2–4)</h2>
          <div class="actions-group">
            <button type="button" class="btn btn-sm" data-action="load-sample-heroes">Wklej przykład</button>
          </div>
        </div>
        <p class="helper-text">Wklej jednego lub kilku Bohaterów z ArmyForge (jeden pod drugim). Parser wczyta Qua/Def/Tou/Pow, Str/Dex/Wil, punkty, Consumables i Skills.</p>
        ${heroPresetsHtml}
        <textarea id="hero-draft-input" class="roster-textarea compact-textarea" placeholder="++ Watcher of the Sacred Flame - Sentinel (Blessed Sisters) [GFSQ 250pts] [Lvl 4] ++&#10;...">${escapeHtml(drafts.heroDraft)}</textarea>
        ${drafts.heroWarning ? `<div class="alert alert-warning" style="margin-top:8px">${escapeHtml(drafts.heroWarning)}</div>` : ''}
        <div class="actions-row" style="margin-top:10px">
          <div class="actions-group">
            <button type="button" class="btn btn-primary" data-action="parse-heroes">Wczytaj Bohaterów</button>
            <button type="button" class="btn btn-sm" data-action="save-hero-preset" ${state.heroes.length === 0 ? 'disabled' : ''}>💾 Zapisz drużynę</button>
          </div>
          <span class="stat-chip">Drużyna: <strong>${state.heroes.length}</strong> • <strong>${partyPts} pkt</strong></span>
        </div>
        <div style="margin-top:12px">${heroesListHtml}</div>
        <div class="add-hero-inline">
          <input type="text" id="manual-hero-name" placeholder="Dodaj ręcznie: imię" />
          <input type="number" id="manual-hero-pts" value="150" min="25" step="5" title="Punkty" />
          <button type="button" class="btn btn-sm" data-action="add-manual-hero">+ Dodaj</button>
        </div>
      </section>

      <section class="panel">
        <div class="actions-row" style="margin-bottom:8px">
          <h2>2. Kolekcja Wrogów AI</h2>
          <div class="actions-group">
            <button type="button" class="btn btn-sm" data-action="load-sample-collection">Wklej przykład (Greenskins)</button>
          </div>
        </div>
        <p class="helper-text">Wklej całą swoją kolekcję modeli z ArmyForge ([GFSQAI] lub [AOFQAI]). Apka sama wylosuje fale z wolnych modeli, a zniszczone wrócą do puli.</p>
        ${colPresetsHtml}
        <textarea id="collection-draft-input" class="roster-textarea compact-textarea" placeholder="++ Greenskins QUEST - Goblins (v3.6.1), Orcs (v3.6.1) [AOFQAI 945pts] [18 Units] ++&#10;...">${escapeHtml(drafts.collectionDraft)}</textarea>
        ${drafts.collectionWarning ? `<div class="alert alert-warning" style="margin-top:8px">${escapeHtml(drafts.collectionWarning)}</div>` : ''}
        <div class="actions-row" style="margin-top:10px">
          <div class="actions-group">
            <button type="button" class="btn btn-primary" data-action="parse-collection">Wczytaj Kolekcję</button>
            <button type="button" class="btn btn-sm" data-action="save-collection-preset" ${state.collection.length === 0 ? 'disabled' : ''}>💾 Zapisz kolekcję</button>
          </div>
          <span class="stat-chip">Fala (${Math.round(DIFFICULTY_INFO[state.difficulty].wavePercent * 100)}%): <strong>${waveBudget} pkt</strong></span>
        </div>
        <div style="margin-top:12px">${collectionListHtml}</div>
      </section>
    </div>

    <section class="panel" style="margin-top:16px">
      <h2>3. Poziom trudności i Opcjonalne Wyzwania (Campaign Builder)</h2>
      <div class="options-grid">
        <div>
          <label class="verify-meta" for="difficulty-select" style="display:block;margin-bottom:6px">Poziom trudności (rozmiar fali % punktów Bohaterów):</label>
          <select id="difficulty-select" data-change-difficulty style="width:100%">
            ${diffOptions}
          </select>
          <p class="helper-text" style="margin-top:6px;margin-bottom:0">
            Budżet 1 fali: <strong>${waveBudget} pkt</strong> (Boss Fight: <strong>${waveBudget * 2} pkt</strong>). Zalecana kolekcja: min. 2–3 pełne fale (${waveBudget * 2}–${waveBudget * 3} pkt).
          </p>
        </div>
        <div class="challenges-checkboxes">
          <label class="checkbox-label">
            <input type="checkbox" data-toggle-challenge="randomEventsEnabled" ${state.challengesConfig.randomEventsEnabled ? 'checked' : ''} />
            <span>Random Events (11–66 na starcie misji i przy każdych Posiłkach)</span>
          </label>
          <label class="checkbox-label">
            <input type="checkbox" data-toggle-challenge="bossFightsEnabled" ${state.challengesConfig.bossFightsEnabled ? 'checked' : ''} />
            <span>Boss Fights (opcjonalna podwójna fala po ukończeniu celów)</span>
          </label>
          <label class="checkbox-label">
            <input type="checkbox" data-toggle-challenge="awarenessEnabled" ${state.challengesConfig.awarenessEnabled ? 'checked' : ''} />
            <span>Awareness (Full Assault / Alarmed / Vigilant — szybszy Alertness)</span>
          </label>
          <label class="checkbox-label">
            <input type="checkbox" data-toggle-challenge="timeOfDayEnabled" ${state.challengesConfig.timeOfDayEnabled ? 'checked' : ''} />
            <span>Time of Day (Dusk → Night → Dawn → Day przy Posiłkach)</span>
          </label>
          <label class="checkbox-label">
            <input type="checkbox" data-toggle-challenge="weatherEnabled" ${state.challengesConfig.weatherEnabled ? 'checked' : ''} />
            <span>Weather (Worsening → Bad → Improving → Good przy Posiłkach)</span>
          </label>
        </div>
      </div>

      <div class="actions-row" style="margin-top:16px">
        <span class="verify-meta">Autozapis w przeglądarce jest aktywny — możesz wrócić do misji w dowolnym momencie.</span>
        <button type="button" class="btn btn-success btn-lg" data-action="generate-mission" ${canGenerate ? '' : 'disabled'}>
          🎲 Wygeneruj Misję →
        </button>
      </div>
    </section>
  `;
}

export function renderMissionPrepPhase(state: GameState, storyCtx: StoryUiContext): string {
  const waveBudget = getWaveBudget(state.heroes, state.difficulty, false);
  const sentriesPts = state.enemies.reduce((s, e) => s + e.points, 0);
  const primary = state.primary;

  const sentriesRows = state.enemies
    .map(
      (e) => `
      <div class="sentry-row">
        <div>
          <strong>${escapeHtml(e.name)}</strong> [${e.modelCount}] ${e.quality} ${e.defense} • <strong>${e.points} pkt</strong>
          ${e.ambushRoundsLeft > 0 ? `<span class="badge badge-shaken">🪂 Ambush (za ${e.ambushRoundsLeft} rund)</span>` : ''}
          <div class="profile-weapons">${renderWeaponsWithTips(e.weapons)}</div>
        </div>
        <div class="actions-group">
          ${renderLocationSelect(e.instanceId, e.spawnLocation, false)}
        </div>
      </div>`,
    )
    .join('');

  const challengesBadges: string[] = [];
  if (state.challengesConfig.awarenessEnabled) {
    challengesBadges.push(`🚨 Awareness: <strong>${escapeHtml(AWARENESS_INFO[state.challenges.awareness].label)}</strong>`);
  }
  if (state.challengesConfig.timeOfDayEnabled) {
    challengesBadges.push(`🌗 Pora dnia: <strong>${escapeHtml(TIME_OF_DAY_INFO[state.challenges.timeOfDay].label)}</strong>`);
  }
  if (state.challengesConfig.weatherEnabled) {
    challengesBadges.push(`🌧️ Pogoda: <strong>${escapeHtml(WEATHER_INFO[state.challenges.weather].label)}</strong>`);
  }

  return `
    <div class="control-bar">
      <div class="actions-group">
        <button type="button" class="btn" data-action="back-to-setup">← Wróć do ustawień</button>
        <button type="button" class="btn" data-action="reroll-mission">🎲 Przelosuj całą misję</button>
        <button type="button" class="btn" data-action="reroll-sentries">👾 Przelosuj tylko Sentries</button>
      </div>
      <button type="button" class="btn btn-success btn-lg" data-action="start-mission">
        Rozpocznij Misję (Runda 1) →
      </button>
    </div>

    ${renderStoryChronicle(state, storyCtx, false)}

    <div class="prep-grid">
      <section class="panel">
        <h2>🎯 Cel Główny: ${primary ? escapeHtml(`${primary.code} — ${primary.title}`) : '—'}</h2>
        ${primary ? `<p class="helper-text" style="margin-bottom:10px">${escapeHtml(primary.description)}</p>` : ''}
        <div class="tactical-note" style="margin-bottom:12px">
          <div><strong>AI Goal:</strong> ${primary ? escapeHtml(primary.aiGoalText) : '—'}</div>
          <div><strong>Start Bohaterów:</strong> ${escapeHtml(formatLocationLabel(state.heroCorner))} (w 6" od narożnika)</div>
          <div><strong>Search Tokens:</strong> ${state.searchTokens.length} szt. (po równo ćwiartki i narożniki)</div>
          ${challengesBadges.length > 0 ? `<div style="margin-top:6px">${challengesBadges.join(' • ')}</div>` : ''}
        </div>
        <h3>Mapa rozstawienia (Ćwiartki Q1–Q4, Narożniki C1–C4)</h3>
        ${renderBoardMap(state, false)}
      </section>

      <section class="panel">
        <div class="actions-row" style="margin-bottom:10px">
          <h2>👾 Sentries — Fala startowa</h2>
          <span class="stat-chip"><strong>${sentriesPts} / ${waveBudget} pkt</strong> (${state.enemies.length} szt.)</span>
        </div>
        <p class="helper-text">Rozstaw Sentries na środku wskazanej ćwiartki (na 5–6 sam wybierasz ćwiartkę). Jednostki z <strong>Ambush</strong> czekają w rezerwie.</p>
        <div class="sentries-list">${sentriesRows || '<div class="zone-empty">Brak wylosowanych jednostek.</div>'}</div>
      </section>
    </div>
  `;
}
