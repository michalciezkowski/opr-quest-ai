import {
  AWARENESS_INFO,
  DIFFICULTY_INFO,
  SYSTEM_LABELS,
  TIME_OF_DAY_INFO,
  WEATHER_INFO,
} from './data.ts';
import {
  buildAiActivationBriefing,
  getAvailableCollectionTemplates,
  getCurrentAiGoal,
  getSystemItemCatalog,
} from './engine.ts';
import type {
  ActiveEnemy,
  GameState,
  Hero,
  MissionObjectiveState,
  QuestSystem,
  SearchToken,
  StatusCondition,
} from './types.ts';
import {
  escapeHtml,
  renderBoardMap,
  renderLocationSelect,
  renderRuleToken,
  renderRulesWithTips,
  renderStoryChronicle,
  renderWeaponsWithTips,
} from './ui-helpers.ts';
import type { StoryUiContext } from './ui-helpers.ts';

const STATUS_CONDITIONS: Array<{ id: StatusCondition; label: string }> = [
  { id: 'afflicted', label: 'Afflicted' },
  { id: 'crippled', label: 'Crippled' },
  { id: 'diseased', label: 'Diseased' },
  { id: 'impaired', label: 'Impaired' },
];

function renderObjectiveCard(obj: MissionObjectiveState, kind: 'primary' | 'secondary'): string {
  const isPrimary = kind === 'primary';
  const titlePrefix = isPrimary ? 'Cel Główny' : 'Cel Poboczny (Secondary)';
  const tokenHtml =
    obj.tokensTarget > 0
      ? `
        <div class="obj-tokens-bar">
          <span>Tokeny celu: <strong>${obj.tokensCurrent} / ${obj.tokensTarget}</strong></span>
          <div class="actions-group">
            <button type="button" class="btn btn-sm" data-action="obj-token-delta" data-obj-kind="${kind}" data-delta="-1">-</button>
            <button type="button" class="btn btn-sm btn-primary" data-action="obj-token-delta" data-obj-kind="${kind}" data-delta="1">+1 Token</button>
          </div>
        </div>
      `
      : '';

  return `
    <article class="mission-card ${obj.completed ? 'is-completed' : ''}">
      <div class="mission-card-top">
        <span class="mission-name">${isPrimary ? '🎯' : '⭐'} ${escapeHtml(titlePrefix)}: ${escapeHtml(obj.code)} — ${escapeHtml(obj.title)}</span>
        <span class="badge ${obj.completed ? 'badge-activated' : 'badge-role'}">Test: ${obj.statTest}</span>
      </div>
      ${obj.targetHeroName ? `<div class="verify-meta" style="margin-bottom:4px">Wylosowany Bohater: <strong>${escapeHtml(obj.targetHeroName)}</strong></div>` : ''}
      <div class="mission-condition">${escapeHtml(obj.description)}</div>
      ${tokenHtml}
      <div class="actions-row" style="margin-top:8px">
        <span class="verify-meta"><strong>AI Goal:</strong> ${escapeHtml(obj.aiGoalText)}</span>
        <button type="button" class="btn btn-sm ${obj.completed ? '' : 'btn-success'}" data-action="toggle-obj-complete" data-obj-kind="${kind}">
          ${obj.completed ? '✓ Ukończony (cofnij)' : '✓ Oznacz ukończony'}
        </button>
      </div>
    </article>
  `;
}

function renderActiveEnemyBriefing(state: GameState): string {
  const readyCount = state.enemies.filter(
    (e) => e.ambushRoundsLeft === 0 && e.activity === 'ready',
  ).length;

  if (!state.activeEnemyId) {
    return `
      <div class="alert alert-info actions-row">
        <span>
          <strong>Kolej AI:</strong> Kliknij <strong>Aktywuj</strong> na jednostce najbliższej Bohaterowi (zasady oficjalne) lub wylosuj losową jednostkę AI (${readyCount} gotowych).
          <br /><span class="verify-meta">Aktualny AI Goal: <strong>${escapeHtml(getCurrentAiGoal(state))}</strong></span>
        </span>
        <button type="button" class="btn btn-primary" data-action="draw-random-ai" ${readyCount === 0 ? 'disabled' : ''}>
          🎲 Losuj następnego AI
        </button>
      </div>
    `;
  }

  const enemy = state.enemies.find((e) => e.instanceId === state.activeEnemyId);
  if (!enemy) return '';

  const brief = buildAiActivationBriefing(enemy, state);
  const styleBadge =
    brief.preferredStyle === 'melee'
      ? '<span class="badge badge-destroyed">⚔️ Preferuje SZARŻĘ</span>'
      : brief.preferredStyle === 'shoot'
        ? '<span class="badge badge-role">🎯 Preferuje STRZAŁ</span>'
        : '<span class="badge badge-active">⚖️ Strzał / Szarża</span>';

  const casterHtml =
    brief.casterLevel !== null && !enemy.shaken
      ? `
        <div class="caster-roll-box is-caster-first">
          <strong>✨ KROK 1 (PIERWSZE przed ruchem/atakiem):</strong>
          <button type="button" class="btn btn-sm btn-primary" data-action="roll-enemy-spell" data-enemy-id="${enemy.instanceId}">
            🎲 Losuj czar AI (1–6, Caster ${brief.casterLevel})
          </button>
          ${
            state.lastCasterRoll && state.lastCasterRoll.enemyId === enemy.instanceId
              ? `<span class="caster-roll-result">Wylosowano czar #${state.lastCasterRoll.spellNum} — AI wydaje wszystkie tokeny na rzut (4+). Jeśli brak celu, pomija czar.</span>`
              : ''
          }
        </div>
      `
      : '';

  const modifiersHtml =
    brief.activeModifiers.length > 0
      ? `<div class="challenge-callout">${brief.activeModifiers.map((m) => escapeHtml(m)).join('<br />')}</div>`
      : '';

  const remindersHtml =
    brief.specialReminders.length > 0
      ? `<div class="tactical-note" style="margin-top:8px"><strong>Uwagi specjalne:</strong> ${brief.specialReminders.map((r) => escapeHtml(r)).join(' • ')}</div>`
      : '';

  return `
    <section class="active-banner">
      <div class="active-banner-header">
        <div class="active-banner-main">
          <span class="active-banner-label">Aktywna jednostka AI • ${enemy.isBossWave ? '💀 Boss Wave' : enemy.waveNumber === 0 ? 'Sentries' : `Fala #${enemy.waveNumber}`}</span>
          <span class="active-banner-title">${escapeHtml(enemy.name)} [${enemy.modelCount}] ${enemy.quality} ${enemy.defense} (Tou ${enemy.toughValue})</span>
          <span class="active-banner-weapons">${renderWeaponsWithTips(enemy.weapons, { enemyId: enemy.instanceId, usedKeys: enemy.usedLimitedWeapons })}</span>
        </div>
        <div class="actions-group">
          ${styleBadge}
          ${enemy.shaken ? '<span class="badge badge-shaken">⚠ SHAKEN</span>' : ''}
          <button type="button" class="btn btn-primary" data-action="draw-random-ai" ${readyCount === 0 ? 'disabled' : ''}>
            🎲 Losuj następnego AI
          </button>
          <button type="button" class="btn btn-success" data-action="finish-enemy-activation" data-enemy-id="${enemy.instanceId}">
            ${enemy.shaken ? '✓ Zdejmij Shaken i zakończ' : '✓ Zakończ aktywację'}
          </button>
        </div>
      </div>

      ${modifiersHtml}
      ${casterHtml}

      <div class="tactical-grid">
        <div class="tactical-box">
          <h4>Zasięgi i profil decyzji</h4>
          <div class="range-pills">
            <span class="stat-chip">Advance: <strong>${brief.advanceInches}"</strong></span>
            <span class="stat-chip">Rush: <strong>${brief.rushInches}"</strong></span>
            <span class="stat-chip">Charge: <strong>${brief.chargeInches}"</strong></span>
          </div>
          <p class="helper-text" style="margin:8px 0 0">${escapeHtml(brief.styleReason)}</p>
          ${remindersHtml}
        </div>
        <div class="tactical-box">
          <h4>Drzewko AI (AI Goal: ${escapeHtml(brief.aiGoal)})</h4>
          <ol class="tactical-list">
            ${brief.steps.map((s) => `<li>${escapeHtml(s)}</li>`).join('')}
          </ol>
        </div>
      </div>
    </section>
  `;
}

function renderHeroCard(hero: Hero, system: QuestSystem): string {
  const hpLeft = Math.max(0, hero.maxTough - hero.currentWounds);
  const hpPct = Math.round((hpLeft / Math.max(1, hero.maxTough)) * 100);
  const hpClass = hero.unconscious ? 'is-down' : hpLeft <= Math.floor(hero.maxTough / 2) ? 'is-low' : '';
  const unit = SYSTEM_LABELS[system].currencyUnit;
  const catalog = getSystemItemCatalog(system);

  const condButtons = STATUS_CONDITIONS.map((c) => {
    const active = hero.conditions.includes(c.id);
    return `<button type="button" class="cond-pill ${active ? 'is-active' : ''}" data-action="toggle-hero-condition" data-hero-id="${hero.id}" data-condition="${c.id}" title="${escapeHtml(c.label)}">${renderRuleToken(c.label)}</button>`;
  }).join('');

  const consumablesHtml = `
    <div class="hero-subrow">
      <strong>Przedmioty:</strong>
      ${
        hero.consumables.length > 0
          ? hero.consumables
              .map(
                (c) =>
                  `<span class="cons-chip">${c.count}x ${escapeHtml(c.name)} <button type="button" class="vp-btn" data-action="hero-cons-delta" data-hero-id="${hero.id}" data-cons-id="${c.id}" data-delta="-1" title="Użyj 1x">-</button><button type="button" class="vp-btn" data-action="hero-cons-delta" data-hero-id="${hero.id}" data-cons-id="${c.id}" data-delta="1" title="Dodaj 1x">+</button></span>`,
              )
              .join('')
          : '<span class="verify-meta">brak</span>'
      }
      <select class="loc-select" data-add-hero-item="${hero.id}" aria-label="Dodaj przedmiot Bohaterowi">
        <option value="">+ Dodaj przedmiot...</option>
        ${catalog.map((item) => `<option value="${escapeHtml(item)}">${escapeHtml(item)}</option>`).join('')}
      </select>
    </div>
  `;

  const skillsHtml =
    hero.skills.length > 0
      ? `<div class="hero-subrow"><strong>Skills:</strong> ${hero.skills.map((s) => renderRuleToken(s, 'tag-pill')).join('')}</div>`
      : '';

  return `
    <article class="hero-card ${hero.unconscious ? 'is-unconscious' : ''} ${hero.activated ? 'is-activated' : ''}">
      <div class="unit-card-top">
        <div>
          <span class="unit-name">${escapeHtml(hero.name)}</span>
          <span class="verify-meta">${hero.heroClass ? `${escapeHtml(hero.heroClass)} • ` : ''}Lvl ${hero.level} • ${hero.points} pkt</span>
        </div>
        <div class="unit-badges">
          ${hero.unconscious ? '<span class="badge badge-destroyed">💀 Unconscious</span>' : ''}
          ${hero.shaken ? '<span class="badge badge-shaken">⚠ Shaken</span>' : ''}
          <button type="button" class="btn btn-sm ${hero.activated ? 'btn-success' : ''}" data-action="toggle-hero-activated" data-hero-id="${hero.id}">
            ${hero.activated ? '✓ Aktywowany' : 'Gotowy'}
          </button>
        </div>
      </div>

      <div class="hero-stats-strip">
        <span>Qua <strong>${escapeHtml(hero.quality)}</strong></span>
        <span>Def <strong>${escapeHtml(hero.defense)}</strong></span>
        <span>Str <strong>${escapeHtml(hero.str)}</strong></span>
        <span>Dex <strong>${escapeHtml(hero.dex)}</strong></span>
        <span>Wil <strong>${escapeHtml(hero.wil)}</strong></span>
        <span class="hero-credits-inline">
          💰 <strong>${hero.credits ?? 0}${unit}</strong>
          <button type="button" class="vp-btn" data-action="hero-credits" data-hero-id="${hero.id}" data-delta="-5" title="-5${unit}">-5</button>
          <button type="button" class="vp-btn" data-action="hero-credits" data-hero-id="${hero.id}" data-delta="5" title="+5${unit}">+5</button>
        </span>
      </div>

      <div class="hero-meters">
        <div class="meter-box">
          <div class="meter-top">
            <span>❤️ HP: <strong>${hpLeft} / ${hero.maxTough}</strong></span>
            <div class="actions-group">
              <button type="button" class="vp-btn" data-action="hero-wounds" data-hero-id="${hero.id}" data-delta="1" title="Zadaj 1 ranę">-1 HP</button>
              <button type="button" class="vp-btn" data-action="hero-wounds" data-hero-id="${hero.id}" data-delta="-1" title="Ulecz 1 ranę">+1 HP</button>
            </div>
          </div>
          <div class="meter-bar"><div class="meter-fill ${hpClass}" style="width:${hpPct}%"></div></div>
        </div>

        <div class="meter-box">
          <div class="meter-top">
            <span>⚡ Power: <strong>${hero.currentPower} / ${hero.maxPower}</strong></span>
            <div class="actions-group">
              <button type="button" class="vp-btn" data-action="hero-power" data-hero-id="${hero.id}" data-delta="-1">-</button>
              <button type="button" class="vp-btn" data-action="hero-power" data-hero-id="${hero.id}" data-delta="1">+</button>
            </div>
          </div>
          <div class="actions-group" style="margin-top:4px">
            <button type="button" class="btn btn-sm" data-action="hero-rest" data-hero-id="${hero.id}" title="Odnawia pełny Power, ale kończy aktywację">💤 Rest</button>
            <button type="button" class="btn btn-sm" data-action="hero-power" data-hero-id="${hero.id}" data-delta="-3" title="Dodatkowa akcja za 3 Power">⚡ -3 Akcja</button>
            ${
              hero.unconscious
                ? `<button type="button" class="btn btn-sm btn-success" data-action="hero-revive" data-hero-id="${hero.id}" title="Wskrzesza z 3 HP (wymaga 3 Power od sojusznika w 3&quot;)">🩹 Revive (+3 HP)</button>`
                : `<button type="button" class="btn btn-sm ${hero.shaken ? 'btn-morale-shaken' : ''}" data-action="toggle-hero-shaken" data-hero-id="${hero.id}">Shaken</button>`
            }
          </div>
        </div>
      </div>

      <div class="hero-conditions">${condButtons}</div>
      ${hero.weapons ? `<div class="profile-weapons" style="margin-top:4px">${renderWeaponsWithTips(hero.weapons)}</div>` : ''}
      ${consumablesHtml}
      ${skillsHtml}
      ${
        hero.rules
          ? `<details class="rules-details"><summary>Zasady specjalne</summary><div class="rules-body">${renderRulesWithTips(hero.rules)}</div></details>`
          : ''
      }
    </article>
  `;
}

function renderEnemyCard(enemy: ActiveEnemy, isActive: boolean, currentRound: number): string {
  const isAmbush = enemy.ambushRoundsLeft > 0;
  const stateCls = isActive
    ? 'state-active'
    : enemy.activity === 'activated'
      ? 'state-activated'
      : 'state-ready';

  const maxWounds = Math.max(1, enemy.toughValue * Math.max(1, enemy.modelCount));
  const wounds = enemy.currentWounds ?? 0;
  const hpLeft = Math.max(0, maxWounds - wounds);
  const hpPct = Math.round((hpLeft / maxWounds) * 100);
  const needsMorale = wounds > 0 && hpLeft <= Math.floor(maxWounds / 2) && hpLeft > 0;
  const isDead = hpLeft === 0;
  const hpClass = isDead ? 'is-down' : needsMorale ? 'is-low' : '';
  const hasMoved =
    enemy.movedManually ||
    currentRound > (enemy.spawnRound ?? 1) ||
    enemy.activity === 'activated';
  const locLabel = hasMoved ? 'Pozycja:' : 'Wejście:';

  return `
    <article class="unit-card ${stateCls}">
      <div class="unit-card-top">
        <div>
          <span class="unit-name">${escapeHtml(enemy.name)}</span>
          <span class="verify-meta">[${enemy.modelCount}] ${enemy.quality} ${enemy.defense} • Tou ${enemy.toughValue} • ${enemy.points} pkt</span>
        </div>
        <div class="unit-badges">
          <span class="badge badge-role">${enemy.isBossWave ? '💀 Boss' : enemy.waveNumber === 0 ? 'Sentry' : `Fala #${enemy.waveNumber}`}</span>
          ${isAmbush ? `<span class="badge badge-shaken">🪂 Ambush (${enemy.ambushRoundsLeft}r)</span>` : ''}
          ${enemy.shaken ? '<span class="badge badge-shaken">⚠ Shaken</span>' : ''}
          ${needsMorale ? '<span class="badge badge-shaken">⚠ Test Morale</span>' : ''}
          ${isDead ? '<span class="badge badge-destroyed">☠ 0 HP</span>' : ''}
        </div>
      </div>

      <div class="enemy-meta-row">
        <div class="enemy-pos-box">
          <span class="verify-meta">${locLabel}</span>
          ${renderLocationSelect(enemy.instanceId, enemy.spawnLocation, !hasMoved)}
        </div>
        <div class="enemy-wounds-box">
          <span>❤️ Rany: <strong>${wounds} / ${maxWounds}</strong></span>
          <button type="button" class="vp-btn" data-action="enemy-wounds" data-enemy-id="${enemy.instanceId}" data-delta="-1" title="Cofnij 1 ranę">-</button>
          <button type="button" class="vp-btn" data-action="enemy-wounds" data-enemy-id="${enemy.instanceId}" data-delta="1" title="Dodaj 1 ranę">+1 Rana</button>
        </div>
      </div>
      <div class="meter-bar" style="margin-top:0"><div class="meter-fill ${hpClass}" style="width:${hpPct}%"></div></div>

      <div class="profile-weapons">${renderWeaponsWithTips(enemy.weapons, { enemyId: enemy.instanceId, usedKeys: enemy.usedLimitedWeapons })}</div>
      ${
        enemy.rules
          ? `<details class="rules-details"><summary>Zasady specjalne</summary><div class="rules-body">${renderRulesWithTips(enemy.rules)}</div></details>`
          : ''
      }

      <div class="unit-controls">
        <div class="unit-controls-left">
          ${
            isAmbush
              ? `<button type="button" class="btn btn-sm btn-primary" data-action="deploy-ambush-now" data-enemy-id="${enemy.instanceId}">⬇ Wystaw teraz</button>`
              : `<button type="button" class="btn btn-sm ${isActive ? 'btn-success' : 'btn-primary'}" data-action="activate-enemy" data-enemy-id="${enemy.instanceId}">
                  ${isActive ? '● Aktywny' : enemy.activity === 'activated' ? '↺ Aktywuj ponownie' : '▶ Aktywuj'}
                </button>`
          }
          ${
            enemy.toughValue >= 9
              ? '<span class="verify-meta" title="Tough 9+ nie może być Shaken — bierze D3 ran">Tou 9+ (bez Shaken)</span>'
              : `<button type="button" class="btn btn-sm ${enemy.shaken ? 'btn-morale-shaken' : ''}" data-action="toggle-enemy-shaken" data-enemy-id="${enemy.instanceId}">Shaken</button>`
          }
        </div>
        <button type="button" class="btn btn-danger btn-sm" data-action="destroy-enemy" data-enemy-id="${enemy.instanceId}" title="Usuń ze stołu — figurka wraca do puli kolekcji">
          ☠ Zniszcz
        </button>
      </div>
    </article>
  `;
}

function renderRevealedTokenRow(tok: SearchToken, state: GameState): string {
  const canAssign =
    !tok.collected &&
    (tok.rewardKind === 'item' || tok.rewardKind === 'currency' || tok.rewardKind === 'trove') &&
    state.heroes.length > 0;

  if (!canAssign) {
    const badge = tok.assignedHeroName
      ? ` <span class="badge badge-activated">✓ → ${escapeHtml(tok.assignedHeroName)}</span>`
      : '';
    return `<div class="revealed-item">${escapeHtml(tok.resultText ?? '')}${badge}</div>`;
  }

  const heroOpts = state.heroes
    .map((h) => `<option value="${h.id}">${escapeHtml(h.name)}</option>`)
    .join('');

  const troveItemSelect =
    tok.rewardKind === 'trove'
      ? `<select class="loc-select" id="trove-item-${tok.id}">${getSystemItemCatalog(state.system)
          .map((item) => `<option value="${escapeHtml(item)}">${escapeHtml(item)}</option>`)
          .join('')}</select>`
      : '';

  return `
    <div class="revealed-item actions-row">
      <span>${escapeHtml(tok.resultText ?? '')}</span>
      <div class="actions-group">
        ${troveItemSelect}
        <select class="loc-select" id="token-hero-${tok.id}" aria-label="Wybierz Bohatera">${heroOpts}</select>
        <button type="button" class="btn btn-sm btn-success" data-action="assign-token-loot" data-token-id="${tok.id}">📦 Przydziel</button>
      </div>
    </div>
  `;
}

export function renderPlayPhase(
  state: GameState,
  canUndo: boolean,
  storyCtx: StoryUiContext,
): string {
  const onTable = state.enemies.filter((e) => e.ambushRoundsLeft === 0);
  const inAmbush = state.enemies.filter((e) => e.ambushRoundsLeft > 0);
  const readyAi = onTable.filter((e) => e.activity === 'ready').length;
  const freePoolCount = getAvailableCollectionTemplates(state.collection, state.enemies).length;
  const sys = SYSTEM_LABELS[state.system];
  const diff = DIFFICULTY_INFO[state.difficulty];

  const canBossFight =
    state.challengesConfig.bossFightsEnabled &&
    !state.challenges.bossFightTriggered &&
    state.primary?.completed &&
    (!state.secondary || state.secondary.completed);

  const rewardPay = `${diff.hazardPayMultiplier}${sys.currencyUnit}`;
  const rewardPrimaryXp = state.difficulty * 2;
  const rewardSecondaryXp = state.difficulty;

  const envPills: string[] = [];
  if (state.challengesConfig.awarenessEnabled) {
    envPills.push(`<span class="stat-chip">🚨 ${escapeHtml(AWARENESS_INFO[state.challenges.awareness].label)}</span>`);
  }
  if (state.challengesConfig.timeOfDayEnabled) {
    envPills.push(`<span class="stat-chip">🌗 ${escapeHtml(TIME_OF_DAY_INFO[state.challenges.timeOfDay].label)}</span>`);
  }
  if (state.challengesConfig.weatherEnabled) {
    envPills.push(`<span class="stat-chip">🌧️ ${escapeHtml(WEATHER_INFO[state.challenges.weather].label)}</span>`);
  }

  const eventBanner = state.challenges.currentEvent
    ? `
      <div class="doctrine-banner">
        <div>
          <span class="doctrine-label">🎲 Random Event #${escapeHtml(state.challenges.currentEvent.code)}:</span>
          <strong>${escapeHtml(state.challenges.currentEvent.title)}</strong>
          ${state.challenges.currentEvent.targetHeroName ? `<span class="badge badge-active">Cel: ${escapeHtml(state.challenges.currentEvent.targetHeroName)}</span>` : ''}
          ${state.challenges.currentEvent.targetQuarter ? `<span class="badge badge-role">Ćwiartka Q${state.challenges.currentEvent.targetQuarter}</span>` : ''}
          — <span>${escapeHtml(state.challenges.currentEvent.effect)}</span>
        </div>
        <button type="button" class="btn btn-sm" data-action="reroll-event">🎲 Nowy Event</button>
      </div>
    `
    : '';

  const revealedTokens = state.searchTokens.filter((t) => t.revealed && t.resultText);

  return `
    <div class="control-bar">
      <div class="actions-group">
        <span class="round-badge">Runda ${state.round}</span>
        <div class="alertness-box" title="Na 6 wchodzi fala Posiłków (Reinforcements)">
          <span>🚨 Alertness: <strong>${state.alertness} / 6</strong></span>
          <button type="button" class="vp-btn" data-action="alertness-delta" data-delta="-1">-</button>
          <button type="button" class="vp-btn" data-action="alertness-delta" data-delta="1">+</button>
        </div>
        <span class="stat-chip">AI na stole: <strong>${onTable.length}</strong> (gotowe: ${readyAi})</span>
        <span class="stat-chip">Wolne w kolekcji: <strong>${freePoolCount}</strong></span>
        ${envPills.join('')}
      </div>
      <div class="actions-group">
        <button type="button" class="btn btn-success btn-lg" data-action="end-round">
          Zakończ rundę →
        </button>
        <button type="button" class="btn btn-sm" data-action="undo" ${canUndo ? '' : 'disabled'}>↶ Cofnij</button>
        <button type="button" class="btn btn-danger btn-sm" data-action="new-mission">Nowa misja</button>
      </div>
    </div>

    ${eventBanner}

    ${renderStoryChronicle(state, storyCtx, true)}

    <section class="missions-panel">
      <div class="missions-header">
        <div class="missions-title">
          <span>Cele Misji i Nagrody</span>
          <span class="zone-count">Hazard Pay: ${rewardPay} • Primary: +${rewardPrimaryXp} XP • Secondary: +${rewardSecondaryXp} XP</span>
        </div>
        <div class="actions-group">
          ${
            state.primary?.completed && !state.secondary
              ? '<button type="button" class="btn btn-sm btn-primary" data-action="roll-secondary-now">⭐ Wylosuj Secondary teraz</button>'
              : ''
          }
          ${
            canBossFight
              ? '<button type="button" class="btn btn-sm btn-danger" data-action="trigger-boss-fight">💀 Uruchom Boss Fight (2× fala)</button>'
              : ''
          }
          <button type="button" class="btn btn-sm" data-action="spawn-wave-now" ${state.challenges.bossFightTriggered ? 'disabled' : ''}>
            + Przyzwij falę Posiłków
          </button>
        </div>
      </div>
      <div class="objectives-pair">
        ${state.primary ? renderObjectiveCard(state.primary, 'primary') : ''}
        ${
          state.secondary
            ? renderObjectiveCard(state.secondary, 'secondary')
            : `<article class="mission-card is-placeholder">
                <div class="mission-name">⭐ Cel Poboczny (Secondary)</div>
                <div class="mission-condition">Pojawi się automatycznie na końcu rundy, w której ukończycie Cel Główny (Alertness wzrośnie wtedy o +3).</div>
              </article>`
        }
      </div>
    </section>

    ${renderActiveEnemyBriefing(state)}

    <div class="play-main-grid">
      <section class="panel">
        <div class="actions-row" style="margin-bottom:10px">
          <h2>🛡️ Drużyna Bohaterów (${state.heroes.length})</h2>
          <span class="verify-meta">Najpierw aktywują się wszyscy Bohaterowie</span>
        </div>
        <div class="heroes-list">
          ${state.heroes.map((h) => renderHeroCard(h, state.system)).join('')}
        </div>

        <h3 style="margin-top:16px">🗺️ Mapa Stołu 2×2 (kliknij 🔍 Token, aby odkryć skarb)</h3>
        ${renderBoardMap(state, true)}
        ${
          revealedTokens.length > 0
            ? `<div class="revealed-tokens-list">${revealedTokens
                .map((t) => renderRevealedTokenRow(t, state))
                .join('')}</div>`
            : ''
        }
      </section>

      <section class="panel">
        <div class="actions-row" style="margin-bottom:10px">
          <h2>👾 Przeciwnicy AI na stole (${onTable.length})</h2>
          <span class="verify-meta">Aktywacja: od najbliższego Bohaterowi (lub 🎲 Losuj)</span>
        </div>
        <div class="unit-list">
          ${
            onTable.length === 0
              ? '<div class="zone-empty">Brak wrogów na stole! Na końcu rundy Alertness wzrośnie o +2.</div>'
              : onTable
                  .map((e) => renderEnemyCard(e, e.instanceId === state.activeEnemyId, state.round))
                  .join('')
          }
        </div>

        ${
          inAmbush.length > 0
            ? `<h3 style="margin-top:16px">🪂 Rezerwa Ambush (${inAmbush.length})</h3>
               <div class="unit-list">${inAmbush.map((e) => renderEnemyCard(e, false, state.round)).join('')}</div>`
            : ''
        }

        ${
          state.log.length > 0
            ? `<details class="rules-details" style="margin-top:14px" open>
                <summary>📜 Dziennik misji (ostatnie zdarzenia)</summary>
                <div class="log-list">
                  ${[...state.log]
                    .reverse()
                    .slice(0, 8)
                    .map((line) => `<div class="log-line">${escapeHtml(line)}</div>`)
                    .join('')}
                </div>
              </details>`
            : ''
        }
      </section>
    </div>
  `;
}
