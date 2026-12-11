import { SYSTEM_LABELS } from './data.ts';
import { formatLocationLabel } from './engine.ts';
import { lookupRuleDescription, splitTopLevelCommaList } from './glossary.ts';
import type { BoardLocation, GameState, StoryAct, TableCorner, TableQuarter } from './types.ts';

export function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function renderRuleToken(rawToken: string, extraClass = ''): string {
  const tip = lookupRuleDescription(rawToken);
  const safe = escapeHtml(rawToken);
  if (!tip) {
    return extraClass ? `<span class="${extraClass}">${safe}</span>` : safe;
  }
  const cls = extraClass ? `${extraClass} rule-tip-trigger` : 'rule-tip-trigger';
  return `<span class="${cls}" tabindex="0" data-rule-token="${escapeHtml(rawToken)}">${safe}</span>`;
}

export function renderRulesWithTips(rulesText: string): string {
  return splitTopLevelCommaList(rulesText)
    .map((tok) => renderRuleToken(tok))
    .join(', ');
}

export function isLimitedWeapon(weaponText: string): boolean {
  return /\bLimited\b/i.test(weaponText);
}

export function renderWeaponsWithTips(
  weaponsText: string,
  limitedCtx?: { enemyId: string; usedKeys: string[] },
): string {
  const weapons = splitTopLevelCommaList(weaponsText);
  return weapons
    .map((weapon, idx) => {
      const openIdx = weapon.indexOf('(');
      const closeIdx = weapon.lastIndexOf(')');
      let rendered: string;
      if (openIdx === -1 || closeIdx <= openIdx) {
        rendered = escapeHtml(weapon);
      } else {
        const prefix = weapon.slice(0, openIdx + 1);
        const inner = weapon.slice(openIdx + 1, closeIdx);
        const suffix = weapon.slice(closeIdx);
        const innerHtml = splitTopLevelCommaList(inner)
          .map((part) => renderRuleToken(part))
          .join(', ');
        rendered = `${escapeHtml(prefix)}${innerHtml}${escapeHtml(suffix)}`;
      }

      if (!limitedCtx || !isLimitedWeapon(weapon)) {
        return rendered;
      }

      const key = `0:${idx}`;
      const isUsed = limitedCtx.usedKeys.includes(key);
      const badge = isUsed ? '<span class="limited-used-badge">Użyta</span>' : '';
      return `<label class="limited-weapon-toggle ${isUsed ? 'is-used' : ''}" title="Oznacz broń Limited jako zużytą w tej misji"><input type="checkbox" data-toggle-limited-enemy="${escapeHtml(limitedCtx.enemyId)}" data-limited-key="${key}" ${isUsed ? 'checked' : ''} /><span class="limited-weapon-text">${rendered}</span>${badge}</label>`;
    })
    .join(', ');
}

export function encodeLocationValue(loc: BoardLocation): string {
  if (loc.kind === 'quarter') return `quarter:${loc.index}`;
  if (loc.kind === 'corner') return `corner:${loc.index}`;
  if (loc.kind === 'center') return 'center:0';
  return loc.kind;
}

export function renderLocationSelect(
  enemyId: string,
  current: BoardLocation,
  includeCorners = true,
): string {
  const val = encodeLocationValue(current);
  const needsPick = current.kind === 'pick_quarter' || current.kind === 'pick_corner';
  const showCorners = includeCorners || current.kind === 'corner' || current.kind === 'pick_corner';
  const options: Array<{ value: string; label: string }> = [
    ...(needsPick ? [{ value: val, label: formatLocationLabel(current) }] : []),
    { value: 'quarter:1', label: 'Ćwiartka Q1' },
    { value: 'quarter:2', label: 'Ćwiartka Q2' },
    { value: 'quarter:3', label: 'Ćwiartka Q3' },
    { value: 'quarter:4', label: 'Ćwiartka Q4' },
    ...(showCorners
      ? [
          { value: 'corner:1', label: 'Narożnik C1' },
          { value: 'corner:2', label: 'Narożnik C2' },
          { value: 'corner:3', label: 'Narożnik C3' },
          { value: 'corner:4', label: 'Narożnik C4' },
        ]
      : []),
    { value: 'center:0', label: 'Środek stołu' },
  ];

  return `
    <select class="loc-select" data-change-enemy-loc="${escapeHtml(enemyId)}" aria-label="Pozycja jednostki">
      ${options
        .map(
          (o) =>
            `<option value="${o.value}" ${o.value === val ? 'selected' : ''}>${escapeHtml(o.label)}</option>`,
        )
        .join('')}
    </select>
  `;
}

export function renderHeader(state: GameState): string {
  const sys = SYSTEM_LABELS[state.system];
  const steps = [
    { id: 'setup', label: '1. Drużyna i Kolekcja' },
    { id: 'mission_prep', label: '2. Generator Misji' },
    { id: 'play', label: '3. Rozgrywka' },
  ] as const;

  const order = { setup: 0, mission_prep: 1, play: 2 };
  const curIdx = order[state.phase];

  const pills = steps
    .map((s, idx) => {
      const cls =
        idx === curIdx
          ? 'step-pill is-current'
          : idx < curIdx
            ? 'step-pill is-done'
            : 'step-pill';
      return `<span class="${cls}">${escapeHtml(s.label)}</span>`;
    })
    .join('');

  return `
    <header class="app-header">
      <div class="app-brand">
        <h1>OPR Quest AI Controller</h1>
        <span class="subtitle">${escapeHtml(sys.name)}</span>
      </div>
      <div class="actions-group">
        <div class="system-switcher" role="group" aria-label="System gry">
          <button type="button" class="lang-btn ${state.system === 'star_quest' ? 'is-active' : ''}" data-action="set-system" data-system="star_quest">🚀 Star Quest</button>
          <button type="button" class="lang-btn ${state.system === 'aof_quest' ? 'is-active' : ''}" data-action="set-system" data-system="aof_quest">⚔️ AOF: Quest</button>
        </div>
        <nav class="stepper">${pills}</nav>
      </div>
    </header>
  `;
}

function matchesLocation(loc: BoardLocation, kind: 'quarter' | 'corner' | 'center', index?: number): boolean {
  if (loc.kind !== kind) return false;
  if (kind === 'center') return true;
  return 'index' in loc && loc.index === index;
}

export function renderBoardMap(state: GameState, interactiveTokens = false): string {
  const quarters: TableQuarter[] = [1, 2, 3, 4];
  const corners: TableCorner[] = [1, 2, 3, 4];

  const allMarkers = [
    ...(state.primary ? state.primary.markers.map((m) => ({ ...m, tag: state.primary!.code, isPrimary: true })) : []),
    ...(state.secondary ? state.secondary.markers.map((m) => ({ ...m, tag: state.secondary!.code, isPrimary: false })) : []),
  ];

  const renderCellBadges = (kind: 'quarter' | 'corner' | 'center', idx?: number): string => {
    const chips: string[] = [];

    if (kind === 'corner' && matchesLocation(state.heroCorner, 'corner', idx)) {
      chips.push('<span class="map-chip chip-hero">🛡️ Start Bohaterów</span>');
    }

    for (const m of allMarkers) {
      if (matchesLocation(m.location, kind, idx)) {
        chips.push(
          `<span class="map-chip ${m.isPrimary ? 'chip-primary' : 'chip-secondary'} ${m.done ? 'is-done' : ''}">🎯 ${escapeHtml(m.label)}</span>`,
        );
      }
    }

    for (const tok of state.searchTokens) {
      if (matchesLocation(tok.location, kind, idx)) {
        if (interactiveTokens && !tok.revealed) {
          chips.push(
            `<button type="button" class="map-chip chip-token is-clickable" data-action="reveal-token" data-token-id="${tok.id}" title="Kliknij, aby odkryć Search Token">🔍 Token</button>`,
          );
        } else if (tok.revealed) {
          chips.push(
            `<span class="map-chip chip-token is-revealed" title="${escapeHtml(tok.resultText ?? '')}">✓ Odkryty</span>`,
          );
        } else {
          chips.push('<span class="map-chip chip-token">🔍 Token</span>');
        }
      }
    }

    const spawnedHere = state.enemies.filter(
      (e) => e.ambushRoundsLeft === 0 && matchesLocation(e.spawnLocation, kind, idx),
    );
    for (const enemy of spawnedHere) {
      chips.push(
        `<span class="map-chip chip-enemy" title="${escapeHtml(`${enemy.name} (${enemy.points} pkt)`)}">👾 ${escapeHtml(enemy.name)}</span>`,
      );
    }

    if (
      state.challenges.currentEvent?.targetQuarter !== undefined &&
      kind === 'quarter' &&
      state.challenges.currentEvent.targetQuarter === idx
    ) {
      chips.push(
        `<span class="map-chip chip-event">⚡ ${escapeHtml(state.challenges.currentEvent.title)}</span>`,
      );
    }

    return chips.join('');
  };

  const cornerHtml = (c: TableCorner) => `
    <div class="board-corner corner-${c}">
      <div class="board-corner-title">C${c}</div>
      <div class="board-chips">${renderCellBadges('corner', c)}</div>
    </div>
  `;

  const quarterHtml = (q: TableQuarter) => `
    <div class="board-quarter">
      <div class="board-quarter-title">Ćwiartka Q${q}</div>
      <div class="board-chips">${renderCellBadges('quarter', q)}</div>
    </div>
  `;

  const pickTokens = state.searchTokens.filter(
    (t) => t.location.kind === 'pick_quarter' || t.location.kind === 'pick_corner',
  );
  const pickEnemies = state.enemies.filter(
    (e) =>
      e.ambushRoundsLeft === 0 &&
      (e.spawnLocation.kind === 'pick_quarter' || e.spawnLocation.kind === 'pick_corner'),
  );
  const pickHero =
    state.heroCorner.kind === 'pick_corner'
      ? `<span class="pick-assign-group"><span class="map-chip chip-hero">🛡️ Start Bohaterów:</span>${([1, 2, 3, 4] as TableCorner[])
          .map(
            (c) =>
              `<button type="button" class="vp-btn" data-action="assign-hero-corner" data-corner="${c}">C${c}</button>`,
          )
          .join('')}</span>`
      : '';

  const pickBarItems: string[] = [];
  if (pickHero) pickBarItems.push(pickHero);
  for (const tok of pickTokens) {
    const locTxt = formatLocationLabel(tok.location);
    const isQuarter = tok.location.kind === 'pick_quarter';
    const btns = ([1, 2, 3, 4] as const)
      .map(
        (n) =>
          `<button type="button" class="vp-btn" data-action="assign-token-loc" data-token-id="${tok.id}" data-loc-kind="${isQuarter ? 'quarter' : 'corner'}" data-loc-index="${n}">${isQuarter ? 'Q' : 'C'}${n}</button>`,
      )
      .join('');
    if (interactiveTokens && !tok.revealed) {
      pickBarItems.push(
        `<span class="pick-assign-group"><button type="button" class="map-chip chip-token is-clickable" data-action="reveal-token" data-token-id="${tok.id}">🔍 Token</button>${btns}</span>`,
      );
    } else if (tok.revealed) {
      pickBarItems.push(`<span class="map-chip chip-token is-revealed">✓ Odkryty (${escapeHtml(locTxt)})</span>`);
    } else {
      pickBarItems.push(`<span class="pick-assign-group"><span class="map-chip chip-token">🔍 Token:</span>${btns}</span>`);
    }
  }
  for (const e of pickEnemies) {
    const isQuarter = e.spawnLocation.kind === 'pick_quarter';
    const btns = ([1, 2, 3, 4] as const)
      .map(
        (n) =>
          `<button type="button" class="vp-btn" data-action="assign-enemy-loc" data-enemy-id="${e.instanceId}" data-loc-kind="${isQuarter ? 'quarter' : 'corner'}" data-loc-index="${n}">${isQuarter ? 'Q' : 'C'}${n}</button>`,
      )
      .join('');
    pickBarItems.push(
      `<span class="pick-assign-group"><span class="map-chip chip-enemy">👾 ${escapeHtml(e.name)}:</span>${btns}</span>`,
    );
  }
  const ambushEnemies = state.enemies.filter((e) => e.ambushRoundsLeft > 0);
  for (const e of ambushEnemies) {
    pickBarItems.push(
      `<span class="map-chip chip-event">🪂 ${escapeHtml(e.name)} (Ambush: za ${e.ambushRoundsLeft}r)</span>`,
    );
  }

  return `
    <div class="board-wrapper">
      <div class="board-corners-row">
        ${cornerHtml(corners[0])}
        ${cornerHtml(corners[1])}
      </div>
      <div class="board-grid">
        ${quarterHtml(quarters[0])}
        ${quarterHtml(quarters[1])}
        ${quarterHtml(quarters[2])}
        ${quarterHtml(quarters[3])}
        <div class="board-center-badge">
          <div class="board-center-title">ŚRODEK STOŁU</div>
          <div class="board-chips">${renderCellBadges('center')}</div>
        </div>
      </div>
      <div class="board-corners-row">
        ${cornerHtml(corners[2])}
        ${cornerHtml(corners[3])}
      </div>
      ${
        pickBarItems.length > 0
          ? `<div class="board-pick-bar"><span class="verify-meta">Rzuty 5–6 (wybierasz na stole):</span> ${pickBarItems.join('')}</div>`
          : ''
      }
    </div>
  `;
}

export interface StoryUiContext {
  pastingAct: 1 | 2 | 3 | null;
  pasteDraft: string;
  storyNotice: string;
}

function renderStoryActCard(act: StoryAct, ctx: StoryUiContext): string {
  const isPasting = ctx.pastingAct === act.act;
  const sourceBadge =
    act.source === 'custom'
      ? '<span class="badge badge-activated">✍️ Wklejony</span>'
      : '<span class="badge badge-role">Offline</span>';

  const pasteEditor = isPasting
    ? `
      <div class="story-paste-box" style="margin-top:8px">
        <textarea id="story-paste-input" class="roster-textarea compact-textarea" placeholder="Wklej wygenerowany opis z ChatGPT / Gemini / Claude (akapity oddzielone pustą linią, cytat na końcu)...">${escapeHtml(ctx.pasteDraft)}</textarea>
        <div class="actions-group" style="margin-top:6px">
          <button type="button" class="btn btn-sm btn-success" data-action="save-pasted-story" data-act="${act.act}">✓ Zapisz opis</button>
          <button type="button" class="btn btn-sm" data-action="cancel-paste-story">Anuluj</button>
        </div>
      </div>
    `
    : '';

  return `
    <div class="story-act-card">
      <div class="actions-row" style="margin-bottom:6px">
        <div>
          <strong class="story-act-title">${escapeHtml(act.title)}</strong>
          ${act.location ? `<span class="verify-meta"> • 📍 ${escapeHtml(act.location)}</span>` : ''}
        </div>
        <div class="actions-group">
          ${sourceBadge}
          <button type="button" class="btn btn-sm" data-action="reroll-story-act" data-act="${act.act}">🎲 Inna wersja</button>
          <button type="button" class="btn btn-sm btn-primary" data-action="open-story-chatgpt" data-act="${act.act}" title="Otwórz ChatGPT z gotowym promptem w nowej karcie">💬 ChatGPT</button>
          <button type="button" class="btn btn-sm" data-action="copy-story-prompt" data-act="${act.act}" title="Skopiuj gotowy prompt do schowka">📋 Prompt</button>
          <button type="button" class="btn btn-sm" data-action="open-paste-story" data-act="${act.act}" title="Wklej wygenerowany opis fabularny z czatu">📥 Wklej opis</button>
        </div>
      </div>
      <div class="story-paragraphs">
        ${act.paragraphs.map((p) => `<p>${escapeHtml(p)}</p>`).join('')}
      </div>
      ${act.quote ? `<blockquote class="story-quote">${escapeHtml(act.quote)}</blockquote>` : ''}
      ${pasteEditor}
    </div>
  `;
}

export function renderStoryChronicle(
  state: GameState,
  ctx: StoryUiContext,
  collapsible: boolean,
): string {
  const story = state.story ?? { operationName: '', location: '', act1: null, act2: null, act3: null };
  const acts: StoryAct[] = [story.act1, story.act2, story.act3].filter(
    (a): a is StoryAct => a !== null,
  );

  if (acts.length === 0) return '';

  const canGenerateEpilogue =
    state.phase === 'play' && Boolean(state.primary?.completed) && !story.act3;

  const innerHtml = `
    ${ctx.storyNotice ? `<div class="alert alert-info" style="margin-bottom:8px">${escapeHtml(ctx.storyNotice)}</div>` : ''}
    <div class="story-acts-list">
      ${acts.map((a) => renderStoryActCard(a, ctx)).join('')}
    </div>
    ${
      canGenerateEpilogue
        ? `<div class="story-footer actions-row">
            <button type="button" class="btn btn-sm btn-success" data-action="generate-epilogue">📜 Wygeneruj Epilog Misji (Akt III)</button>
          </div>`
        : ''
    }
  `;

  if (collapsible) {
    return `
      <details class="story-panel" open>
        <summary class="story-summary">
          <span>📖 Kronika Misji: <strong>${escapeHtml(story.operationName || 'Raport Operacji')}</strong> (${acts.length}/3 akty)</span>
          <span class="verify-meta">Kliknij, aby zwinąć / rozwinąć</span>
        </summary>
        <div class="story-panel-body">${innerHtml}</div>
      </details>
    `;
  }

  return `
    <section class="panel story-panel" style="margin-bottom:14px">
      <div class="actions-row" style="margin-bottom:10px">
        <h2>📖 Raport Fabularny Misji — ${escapeHtml(story.operationName || 'Briefing')}</h2>
        <span class="verify-meta">Gotowe do przeczytania na głos przed startem</span>
      </div>
      ${innerHtml}
    </section>
  `;
}

let tooltipEl: HTMLDivElement | null = null;

function ensureTooltipEl(): HTMLDivElement {
  if (!tooltipEl) {
    tooltipEl = document.createElement('div');
    tooltipEl.id = 'rule-tooltip';
    tooltipEl.className = 'rule-tooltip';
    tooltipEl.hidden = true;
    document.body.appendChild(tooltipEl);
  }
  return tooltipEl;
}

export function showRuleTooltip(trigger: HTMLElement): void {
  const token = trigger.getAttribute('data-rule-token');
  if (!token) return;
  const resolved = lookupRuleDescription(token);
  if (!resolved) return;

  const el = ensureTooltipEl();
  el.innerHTML = `
    <div class="rule-tooltip-title">${escapeHtml(resolved.title)}</div>
    <div class="rule-tooltip-desc">${escapeHtml(resolved.description)}</div>
  `;
  el.hidden = false;

  const rect = trigger.getBoundingClientRect();
  const tipRect = el.getBoundingClientRect();
  const margin = 10;

  let left = rect.left + rect.width / 2 - tipRect.width / 2;
  left = Math.max(margin, Math.min(left, window.innerWidth - tipRect.width - margin));
  let top = rect.top - tipRect.height - 8;
  if (top < margin) top = rect.bottom + 8;

  el.style.left = `${Math.round(left)}px`;
  el.style.top = `${Math.round(top)}px`;
}

export function hideRuleTooltip(): void {
  if (tooltipEl) tooltipEl.hidden = true;
}

export function attachTooltipEvents(): void {
  document.addEventListener('mouseover', (e) => {
    const trigger = (e.target as HTMLElement | null)?.closest<HTMLElement>('[data-rule-token]');
    if (trigger) showRuleTooltip(trigger);
  });
  document.addEventListener('mouseout', (e) => {
    if ((e.target as HTMLElement | null)?.closest<HTMLElement>('[data-rule-token]')) {
      hideRuleTooltip();
    }
  });
  document.addEventListener('focusin', (e) => {
    const trigger = (e.target as HTMLElement | null)?.closest<HTMLElement>('[data-rule-token]');
    if (trigger) showRuleTooltip(trigger);
  });
  document.addEventListener('focusout', (e) => {
    if ((e.target as HTMLElement | null)?.closest<HTMLElement>('[data-rule-token]')) {
      hideRuleTooltip();
    }
  });
  window.addEventListener('scroll', hideRuleTooltip, true);
}
