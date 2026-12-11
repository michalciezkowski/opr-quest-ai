const RULES_GLOSSARY: Record<string, string> = {
  // Core Quest / Star Quest rules
  ambush:
    'AI: wchodzi na stół po D3 rundach od swojej fali, na początku rundy w 6" od losowego AI Goal. Bohater: wchodzi od 2. rundy >9" od wrogów.',
  ap: 'AP(X): Cel ma -X do rzutów Defense przeciwko tej broni.',
  assault: 'Broń działa zarówno jako broń dystansowa, jak i w walce wręcz.',
  bane: 'Ignoruje Regeneration; cel musi przerzucić niemodyfikowane 6 na Defense.',
  blast:
    'Blast(X): Ignoruje Cover; każde trafienie mnoży się xX (rozdzielane po równo między cel i wrogów w 3", max tyle ile modeli w unicie).',
  brace: 'Brace(X): Szarżujący wróg wykonuje o X mniej rzutów Impact (o ile obrońca nie jest Fatigued).',
  caster:
    'Caster(X): Dostaje X tokenów na starcie rundy (max 6). AI: jako PIERWSZE przed ruchem/atakiem wybiera 1 losowy czar i wydaje wszystkie tokeny (4+).',
  'caster group':
    'Caster Group(X): Jednostka zyskuje X tokenów czarów na starcie rundy i rzuca jak Caster(X) (AI rzuca jako pierwsze przed atakiem).',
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

  // Status Conditions
  afflicted: 'Przy aktywacji test Str — porażka = 1 rana (zdany usuwa status).',
  crippled: 'Przy aktywacji test Dex aby usunąć; ruch skrócony o połowę.',
  diseased: 'Przy aktywacji test Wil aby usunąć; bierze tyle ran, ile wyda/straci Power.',
  impaired: 'Przy aktywacji może wydać D3 Power aby usunąć; -1 do wszystkich rzutów statystyk.',

  // Quest Simple & Hero Skills / Class Passives
  discover: 'Simple Skill (Wil): Odkryj Search Token w LoS i 6" (lub bez rzutu w 1" — wtedy od razu podnosisz).',
  push: 'Simple Skill (Str): Wybierz wroga w 3" i zdaj test Str — odpychasz cel o 2" prosto od siebie.',
  scurry: 'Simple Skill (Dex): Zdaj test Dex, aby przesunąć Bohatera o D3" w dowolnym kierunku.',
  'battle rest': 'Hero Skill: Pozwala odzyskać Power podczas walki bez marnowania pełnej tury na Rest (test statystyki Skilla).',
  'blood frenzy': 'Hero Skill (Barbarian): Zwiększa agresję w walce wręcz po zdaniu testu Skilla (dodatkowe ataki/premia w melee).',
  rage: 'Hero Skill (Barbarian): Zdaj test Str, aby wzmocnić ataki wręcz Bohatera w tej aktywacji (dodatkowe trafienia/AP).',
  'barbaric frenzy': 'Pasywka klasy Barbarian: Wzmacnia walkę wręcz Bohatera, gdy odnosi rany lub szarżuje.',
  'healing touch': 'Hero Skill (Sentinel/Healer): Zdaj test Wil, aby uleczyć rany sobie lub sojusznikowi w zasięgu.',
  'sentinel meditation': 'Pasywka klasy Sentinel: Wspomaga odzyskiwanie Power / ochronę drużyny podczas aktywacji.',
  'shield bash': 'Hero Skill (Fighter): Zdaj test Str, aby uderzyć tarczą wroga w zwarciu, zadając trafienia lub odpychając go.',
  'hold the line': 'Jeśli jednostka nie poruszyła się jeszcze w tej rundzie, zyskuje +1 do testów Morale (Human Empire).',
  'enhanced hold the line': 'Zawsze zyskuje +1 do testów Morale z Hold the Line (nawet po ruchu).',

  // Army-wide & Faction Special Rules (Goblins, Orcs, Sisters, Dark Brothers, Dwarves, etc.)
  mischievous: 'Gobliny (AOF): Po otrzymaniu trafień w walce wręcz lub przy aktywacji — specjalna zasada frakcyjna Goblinów (dodatkowe triki/uniki i mobilność w zwarciu).',
  ferocious: 'Orki (AOF / GFF): Atakując (strzał/szarża) najbliższy prawidłowy cel, niemodyfikowana 6 na trafienie daje +1 dodatkowe trafienie.',
  'enhanced ferocious': 'Zawsze daje +1 dodatkowe trafienie na niemodyfikowanej 6 z Ferocious (nie tylko w najbliższy cel).',
  'good fighter': 'Model otrzymuje +1 do rzutów na trafienie w walce wręcz.',
  'good shot': 'Model otrzymuje +1 do rzutów na trafienie podczas strzelania.',
  'bad shot': 'Model otrzymuje -1 do rzutów na trafienie podczas strzelania.',
  'melee slayer': 'W walce wręcz przeciwko jednostkom z Tough(3)+ broń tego modelu zyskuje AP(+2) lub dodatkowe obrażenia przeciw twardym celom.',
  'ranged slayer': 'Podczas strzelania do twardych celów (Tough(3)+) zyskuje premię przeciw pancerzowi.',
  defense: 'Defense(+X): Poprawia rzut obronny Defense o +X (np. Defense(+1) zamienia D6+ na D5+).',
  devout: 'Blessed Sisters: Strzelając/szarżując w najbliższy cel, niemodyfikowana 6 na trafienie daje +1 dodatkowe trafienie.',
  'enhanced devout': 'Zawsze daje +1 dodatkowe trafienie na niemodyfikowanej 6 z Devout.',
  darkborn: 'Dark Brothers: Dopóki jednostka nie poruszyła się w tej rundzie, wrogowie strzelający/szarżujący na nią mają -4"/-2" zasięgu (min. 6").',
  'enhanced darkborn': 'Wrogowie strzelający/szarżujący zawsze mają -4"/-2" zasięgu (nawet po ruchu jednostki).',
  'clan warrior': 'Przy ataku każda niemodyfikowana 6 na trafienie pozwala wykonać +1 dodatkowy atak tą bronią.',
  bounding: 'Przy aktywacji możesz przesunąć modele z tą zasadą o maksymalnie D3+1".',
  protected: 'Za każdą otrzymaną ranę rzuć D6 — na 6+ rana jest zignorowana.',
  fortified: 'Trafienia w tę jednostkę mają AP zmniejszone o 1 (min. AP(0)).',
  evasive: 'Wrogowie mają -1 do trafienia przeciwko tej jednostce.',
  mend: 'Raz na aktywację (przed atakiem) wybierz sojusznika z Tough w 3" i usuń z niego D3 ran.',
  purge: 'Przeciwko jednostkom Shaken lub Fatigued broń zyskuje AP(+2).',
  'piercing charge': 'Przy szarży broń tego modelu zyskuje AP(+1).',
  'precision charge': 'Otrzymuje +1 do rzutów na trafienie podczas szarży.',
  'precision fighter': 'Otrzymuje +1 do rzutów na trafienie w walce wręcz.',
  'rapid advance': 'Model porusza się o +4" przy akcji Advance.',
  vanguard: 'Po rozstawieniu może przestawić się w 9" od swojej pozycji (>9" od wrogów bez Vanguard).',
  'spell resistance': 'Ignoruje rany od czarów na 2+, a zwykłe rany na 6+.',
  'versatile expert': 'Przy aktywacji wybierz na czas tury: AP(+1) na broniach albo +1 do trafienia.',
  'unpredictable fighter': 'W walce wręcz rzuć D6: na 1–3 zyskuje AP(+1), na 4–6 zyskuje +1 do trafienia.',
  frenzy: 'Zyskuje premię do ataków/AP podczas szarży w walce wręcz.',
  armor: 'Armor(X): Zastępuje/wzmacnia rzut obronny pancerza do X+.',
  warbound: 'Strzelając/szarżując w najbliższy cel, każda niemodyfikowana 1 na Defense celu zadaje 1 dodatkową ranę.',
  'enhanced warbound': 'Zasada Warbound (dodatkowa rana na 1 w Defense celu) działa zawsze, nie tylko przeciw najbliższemu celowi.',
  'defensive frenzy': 'Za każdy całkowicie zniszczony oddział wroga dostaje 1 żeton (maks. 2); każdy żeton daje +1 do Defense do końca gry.',
  'fatigue debuff': 'Raz na aktywację (przed atakiem) wybierz wroga w 18" i LoS — musi zdać test Morale albo staje się Fatigued.',
  'melee evasion': 'Wrogowie otrzymują -1 do rzutów na trafienie w walce wręcz przeciwko tej jednostce.',
  'rapid charge': 'Model porusza się o +4" przy akcji szarży (Charge).',
  ravage: 'Ravage(X): Raz na rundę przy ataku wręcz (przed atakami, jeśli nie Fatigued) rzuć X kośćmi — każde 6+ zadaje 1 ranę.',
  'repel ambushers': 'Wrogie jednostki z Ambush muszą rozstawić się ponad 12" od tego oddziału.',
  shielded: 'Otrzymuje +1 do rzutów Defense przeciwko trafieniom niepochodzącym z zaklęć.',
  'ambush beacon': 'Sojusznicze jednostki z Ambush mogą ignorować limit dystansu od wrogów, jeśli wystawią się w 6" od tego modelu.',
  'casting buff': 'Raz na aktywację (przed atakiem) wybierz sojuszniczego Castera w 12" — zyskuje raz +1 do rzutu na czar.',
  destructive: 'Przy ataku przeciwko celom mającym ponad połowę rozmiaru lub Tough, trafienia zyskują AP(+1).',
  'enhanced clan warrior': 'Zasada Clan Warrior (+1 dodatkowy atak tą bronią) uruchamia się przy niemodyfikowanych rzutach 5–6 (zamiast tylko 6).',
  imprecise: 'Model otrzymuje -1 do rzutów na trafienie podczas atakowania.',
  'increased shooting range mark': 'Raz na aktywację (przed atakiem) wybierz wroga w 18" i LoS — sojusznicy strzelający w niego zyskują raz +6" zasięgu.',
  teleport: 'Raz na aktywację (przed atakiem) możesz przenieść model w 3" (Advance/Charge) lub w 6" (Rush) od jego pozycji.',
  'unique hero': 'Liczy się jako Hero; może zostać wzięty tylko raz na całą armię.',
  vengeance: 'Gdy jednostka zginie, kładzie żetony Vengeance (tyle ile modeli z tą zasadą na starcie) na zabójcy — sojusznicy mają +X do trafienia w ten cel.',
  'ignores cover': 'Broń ignoruje premię +1 do Defense za teren Cover.',
  'piercing marksman': 'Podczas strzelania do celów oddalonych o >9" bronie zyskują AP(+1).',
  'counter in melee aura': 'Ten model i jego oddział zyskują zasadę Counter na broniach w walce wręcz.',
  'enhanced clan warrior aura': 'Ten model i jego oddział zyskują Enhanced Clan Warrior (dodatkowy atak na 5–6).',
  'fearless aura': 'Ten model i jego oddział zyskują Fearless (4+ na uratowanie oblanego testu Morale).',
  'ignores cover aura': 'Ten model i jego oddział zyskują Ignores Cover na broniach podczas strzelania.',
  'piercing marksman aura': 'Ten model i jego oddział zyskują Piercing Marksman (AP(+1) przy strzale >9").',
  'precision fighter aura': 'Ten model i jego oddział otrzymują +1 do trafienia w walce wręcz.',
  'rapid advance aura': 'Ten model i jego oddział zyskują Rapid Advance (+4" przy Advance).',
  'rapid charge aura': 'Ten model i jego oddział poruszają się o +4" przy szarży (Charge).',
  'stealth aura': 'Ten model i jego oddział zyskują Stealth (-1 do trafienia przy strzale z >9").',
  'bane in melee buff': 'Raz na aktywację (przed atakiem) wybierz sojusznika w 12" — zyskuje raz Bane w walce wręcz.',
  coordinate: 'Na końcu aktywacji inny nieaktywowany sojusznik w 12" może aktywować się natychmiast (nie działa w łańcuchu).',
  cumbersome: 'Może wykonywać wyłącznie akcje Hold lub Advance, bez strzelania w ruchu.',
  'entrenched buff': 'Raz na aktywację (przed atakiem) wybierz sojusznika w 12" — zyskuje raz zasadę Entrenched.',
  'extended buff range': 'Jeśli w 24" od sojusznika z tą zasadą i Hero — ten Hero może używać swoich buffów (zasięg 12", bez czarów) na ten oddział.',
  fracture: 'Każda niemodyfikowana 6 na trafienie zyskuje AP(+2).',
  'morale debuff': 'Raz na aktywację (przed atakiem) wybierz wroga w 18" i LoS — otrzymuje raz -1 do testów Morale.',
  'no retreat buff': 'Raz na aktywację (przed atakiem) wybierz sojusznika w 12" — zyskuje raz zasadę No Retreat.',
  'precision shooter buff': 'Raz na aktywację (przed atakiem) wybierz sojusznika w 12" — zyskuje raz +1 do trafienia w strzelaniu.',
  'rapid advance buff': 'Raz na aktywację (przed atakiem) wybierz sojusznika w 12" — zyskuje raz Rapid Advance (+4" przy Advance).',
  'relentless mark': 'Raz na aktywację (przed atakiem) wybierz wroga w 18" i LoS — sojusznicy zyskują raz Relentless przeciw niemu.',
  'enhanced hold the line aura': 'Ten model i jego oddział zyskują Enhanced Hold the Line (+1 do Morale zawsze).',
  'regeneration aura': 'Ten model i jego oddział zyskują Regeneration (5+ na zignorowanie rany).',
  'inquisitorial agent': 'Raz na grę oddział może aktywować się po raz drugi w tej samej rundzie (zdejmuje Fatigue). Max 1/3 oddziałów w armii na rundę.',
  'delayed action': 'Raz na rundę, jeśli wróg ma więcej jednostek do aktywacji, oddział może spasować turę i aktywować się później.',
  'hit & run': 'Raz na rundę model może przesunąć się o maks. 3" po strzelaniu lub po walce wręcz.',
  infiltrate: 'Działa jak Ambush, ale może wejść dowolnie ponad 3" od wrogów.',
  'piercing tag': 'Piercing Tag(X): Raz na grę (przed atakiem) połóż X żetonów na wrogach w 24" i LoS — zdjęcie żetonu daje sojusznikowi AP(+1).',
  'quick throw': 'Może zawsze strzelać bronią Indirect bez linii widzenia (nie tylko przy Hold).',
  'spell accumulator': 'Spell Accumulator(X): Dostaje X żetonów na rundę (maks. 6), z których mogą korzystać sojuszniczy Casterzy w 12" (jeśli nie Shaken).',
  'spell conduit': 'Sojuszniczy Casterzy w 12" mogą rzucać czary z pozycji tego modelu i zyskują +1 do rzutu (jeśli nie Shaken).',
  'spell drain': 'Raz na aktywację (przed atakiem) wybierz wroga w 18" i LoS — musi zdać test Morale albo traci 2 żetony czarów.',
  'surprise attack': 'Surprise Attack(X): Liczy się jako Ambush; przy 1. aktywacji rzuć X kośćmi przeciw wrogowi w 6" i LoS — każde 2+ to 1 trafienie AP(1).',
  'takedown shot': 'Takedown Shot(X): Raz na grę przy strzelaniu wykonuje X dodatkowych ataków na Quality 2+ z AP(2), Deadly(3) i Takedown.',
  'unpredictable shooter': 'Podczas strzelania rzuć D6: na 1–3 zyskuje AP(+1), na 4–6 zyskuje +1 do trafienia.',
  'bounding aura': 'Ten model i jego oddział zyskują Bounding (dodatkowy ruch D3+1" przy aktywacji).',
  'bravery aura': 'Ten model i jego oddział otrzymują +1 do testów Morale.',
  'defensive growth aura': 'Ten model i jego oddział zyskują Defensive Growth (rosnąca premia do Defense co rundę).',
  'furious aura': 'Ten model i jego oddział zyskują Furious (+1 trafienie na 6 przy szarży).',
  'precision shooter aura': 'Ten model i jego oddział otrzymują +1 do trafienia podczas strzelania.',
  'shred in melee aura': 'Ten model i jego oddział zyskują Shred na broniach w walce wręcz.',
  'spell resistance aura': 'Ten model i jego oddział zyskują Spell Resistance (2+ na rany od czarów, 6+ na zwykłe).',
  infected: 'Strzelając/szarżując w najbliższy cel, każda niemodyfikowana 1 na Defense celu zadaje 1 dodatkową ranę.',
  'enhanced infected': 'Zasada Infected (dodatkowa rana na 1 w Defense celu) działa zawsze, nie tylko przeciw najbliższemu celowi.',
  'crossing strike': 'Raz na aktywację, przelatując przez wrogów, wybierz jednego i zaatakuj go tą bronią jak przy strzelaniu (jedyny sposób jej użycia).',
  deathstrike: 'Deathstrike(X): Jeśli model zginie w walce wręcz, atakujący go oddział otrzymuje X trafień.',
  decimate: 'Atakując cele mające ponad połowę rozmiaru lub Tough, cel musi przerzucić niemodyfikowane 6 na Defense.',
  'hit & run shooter': 'Raz na rundę model może przesunąć się o maks. 3" po strzelaniu.',
  'precision debuff': 'Raz na aktywację (przed atakiem) wybierz wroga w 18" i LoS — otrzymuje raz -1 do trafienia.',
  'precision growth': 'Dostaje 1 żeton na starcie rundy na stole (jeśli nie Shaken, maks. 4). Za każde 2 żetony zyskuje +1 do trafienia.',
  'regeneration buff': 'Raz na aktywację (przed atakiem) wybierz sojusznika w 12" — zyskuje raz Regeneration.',
  spawn: 'Spawn(X): Raz na grę podczas aktywacji wystaw nowy oddział X w 6" (nie może przejmować/kontestować celów w tej rundzie).',
  'enhanced infected aura': 'Ten model i jego oddział zyskują Enhanced Infected (dodatkowa rana na 1 w Defense zawsze).',
  'fast aura': 'Ten model i jego oddział poruszają się +2" przy Advance i +4" przy Rush/Charge.',
  'fortified aura': 'Ten model i jego oddział zyskują Fortified (trafienia w nich mają AP(-1), min. AP(0)).',
  'no retreat aura': 'Ten model i jego oddział zyskują zasadę No Retreat.',
  'thrust in melee aura': 'Ten model i jego oddział zyskują Thrust (+1 do trafienia i AP(+1) przy szarży) w walce wręcz.',
  'unpredictable shooter aura': 'Ten model i jego oddział zyskują Unpredictable Shooter (przy strzelaniu D6: 1–3 AP(+1), 4–6 +1 do trafienia).',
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
