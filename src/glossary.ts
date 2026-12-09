const RULES_GLOSSARY: Record<string, string> = {
  ambush:
    'AI: wchodzi na stół po D3 rundach od swojej fali, na początku rundy w 6" od losowego AI Goal. Bohater: wchodzi od 2. rundy >9" od wrogów.',
  ap: 'AP(X): Cel ma -X do rzutów Defense przeciwko tej broni.',
  assault: 'Broń działa zarówno jako broń dystansowa, jak i w walce wręcz.',
  bane: 'Ignoruje Regeneration; cel musi przerzucić niemodyfikowane 6 na Defense.',
  blast:
    'Blast(X): Ignoruje Cover; każde trafienie mnoży się xX (rozdzielane po równo między cel i wrogów w 3", max tyle ile modeli w unicie).',
  brace: 'Brace(X): Szarżujący wróg wykonuje o X mniej rzutów Impact (o ile obrońca nie jest Fatigued).',
  caster:
    'Caster(X): Dostaje X tokenów na starcie rundy (max 6). AI: wybiera 1 losowy czar i wydaje wszystkie tokeny (sukces na 4+).',
  'caster group':
    'Caster Group(X): Jednostka zyskuje X tokenów czarów na starcie rundy i rzuca jak Caster(X).',
  counter: 'Uderza jako pierwsza w walce wręcz, gdy zostanie zaszarżowana (o ile nie jest Fatigued).',
  deadly: 'Deadly(X): Każda nieobroniona rana mnoży się xX na jednym modelu (nadwyżka nie przechodzi).',
  fast: 'Ruch +2" przy Advance oraz +4" przy Rush/Charge.',
  fear: 'Fear(X): W walce wręcz wróg liczy się jakby dostał +X ran przy teście Morale (musi zadać min. 1 ranę).',
  fearless: 'Po oblanym teście Morale rzuć D6 — na 4+ test jednak zdany.',
  flying: 'Przechodzi nad jednostkami i terenem; ignoruje Difficult/Dangerous Terrain; automatycznie zdaje skoki.',
  furious: 'Przy szarży niemodyfikowana 6 na trafienie daje +1 dodatkowe trafienie.',
  immobile: 'Może wykonywać wyłącznie akcję Hold.',
  impact: 'Impact(X): Przy szarży przed atakami rzuć X kośćmi — każde 2+ to 1 trafienie (o ile nie Fatigued).',
  indirect: 'Przy Hold może strzelać bez linii widzenia i ignoruje Cover od Sight Blockers.',
  limited: 'Broń jednorazowego użytku — tylko raz na całą misję.',
  parry: 'Parry(X): W walce wręcz rzuć X kośćmi na model (max tyle ile trafień) — każde 6+ ignoruje 1 trafienie.',
  regeneration: 'Rzuć D6 za każdą otrzymaną ranę — na 5+ rana jest zignorowana.',
  relentless: 'Przy strzelaniu >9" niemodyfikowana 6 na trafienie daje +1 dodatkowe trafienie.',
  reliable: 'Atakuje z Quality 2+ tą bronią.',
  rending: 'Ignoruje Regeneration; niemodyfikowana 6 na trafienie ma AP(+4).',
  scout: 'Może rozstawić się w promieniu 9" od swojej strefy wystawienia.',
  shred: 'Każda niemodyfikowana 1 na rzucie Defense celu zadaje 1 dodatkową ranę.',
  slow: 'Ruch -2" przy Advance oraz -4" przy Rush/Charge.',
  'spell amplifier': 'Otrzymuje +1 do rzutów na rzucanie czarów.',
  stealth: 'Wrogowie strzelający z >9" mają -1 do trafienia.',
  strider: 'Ignoruje Difficult Terrain; rzuca połowę kości przy skokach (w górę).',
  surge: 'Niemodyfikowana 6 na trafienie daje +1 dodatkowe trafienie.',
  thrust: 'Przy szarży dostaje +1 do trafienia i AP(+1) w walce wręcz.',
  tough: 'Tough(X): Model wymaga X ran do usunięcia. AI z Tough(9+) nie staje się Shaken — zamiast tego dostaje D3 ran!',
  unstoppable: 'Ignoruje Regeneration oraz wszystkie ujemne modyfikatory spoza własnych zasad.',
  villain: 'Jednostki AI w 6" używają Quality tego modelu do testów Morale (o ile nie jest Shaken).',
  hero: 'Bohater / Lider.',
  devout: 'Strzelając/szarżując w najbliższy cel, niemodyfikowana 6 na trafienie daje +1 trafienie.',
  'enhanced devout': 'Zawsze dostaje +1 trafienie na niemodyfikowanej 6 z Devout (nie tylko w najbliższy cel).',
  ferocious: 'Strzelając/szarżując w najbliższy cel, niemodyfikowana 6 na trafienie daje +1 trafienie.',
  mischievous: 'Specjalna zasada armii Goblinów — sprawdź opis w army booku.',
  'good fighter': 'Otrzymuje +1 do trafienia w walce wręcz.',
  'melee slayer': 'Specjalista walki wręcz przeciw twardym celom (sprawdź army book).',
  defense: 'Defense(+X): Modyfikator do rzutu Defense.',
  purge: 'Przeciw jednostkom Shaken lub Fatigued broń zyskuje AP(+2).',
  afflicted: 'Przy aktywacji test Str — porażka = 1 rana (zdany usuwa status).',
  crippled: 'Przy aktywacji test Dex aby usunąć; ruch skrócony o połowę.',
  diseased: 'Przy aktywacji test Wil aby usunąć; bierze tyle ran, ile wyda/straci Power.',
  impaired: 'Przy aktywacji może wydać D3 Power aby usunąć; -1 do wszystkich rzutów statystyk.',
};

export function splitTopLevelCommaList(input: string): string[] {
  const result: string[] = [];
  let current = '';
  let depth = 0;

  for (const ch of input) {
    if (ch === '(') {
      depth += 1;
      current += ch;
    } else if (ch === ')') {
      depth = Math.max(0, depth - 1);
      current += ch;
    } else if (ch === ',' && depth === 0) {
      const trimmed = current.trim();
      if (trimmed) result.push(trimmed);
      current = '';
    } else {
      current += ch;
    }
  }

  const tail = current.trim();
  if (tail) result.push(tail);
  return result;
}

export function lookupRuleDescription(rawToken: string): { title: string; description: string } | null {
  const cleaned = rawToken.trim().replace(/^\d+x\s+/i, '');
  if (!cleaned) return null;

  const baseName = cleaned.replace(/\([^)]*\)$/, '').trim().toLowerCase();
  const desc = RULES_GLOSSARY[baseName];
  if (!desc) return null;

  return { title: cleaned, description: desc };
}
