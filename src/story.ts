import {
  DIFFICULTY_INFO,
  SYSTEM_LABELS,
  TIME_OF_DAY_INFO,
  WEATHER_INFO,
} from './data.ts';
import type { GameState, MissionStory, QuestSystem, Rng, StoryAct } from './types.ts';

function pickStoryItem<T>(items: readonly T[], rng: Rng = Math.random): T {
  const raw = rng();
  const clamped = Number.isFinite(raw) ? Math.min(Math.max(raw, 0), 0.999999999) : 0;
  return items[Math.floor(clamped * items.length)];
}

interface SettingFlavor {
  operations: string[];
  locations: Array<{ name: string; desc: string }>;
  hooks: Record<string, string>;
  secondaryTwists: Record<string, string>;
  bossEscalations: string[];
  epilogues: string[];
  heroQuotes: string[];
}

const FLAVOR_BY_SYSTEM: Record<QuestSystem, SettingFlavor> = {
  star_quest: {
    operations: [
      'Operacja „Cichy Horyzont”',
      'Operacja „Popiół Syriusza”',
      'Operacja „Złamana Pieczęć”',
      'Operacja „Czarny Sygnał”',
      'Operacja „Ostatnia Wachta”',
      'Operacja „Krwawa Orbita”',
    ],
    locations: [
      {
        name: 'Stacja Wydobywcza Kael-9 (Pas Asteroid)',
        desc: 'Przez popękane iluminatory kopuły przemysłowej sączy się zimne światło odległej gwiazdy. Korytarze zasnute są parą z nieszczelnych przewodów chłodzących, a na podłodze wciąż widać wypalone ślady po niedawnym szturmie.',
      },
      {
        name: 'Ruiny Kolonii Prometeusz-IV',
        desc: 'Opuszczone moduły mieszkalne porasta agresywna, obca flora, a wiatr niesie pył z wypalonych lądowisk. Z uszkodzonych przekaźników radiowych co kilka sekund przebija się zniekształcony sygnał alarmowy.',
      },
      {
        name: 'Wrak Krążownika „Żelazny Prorok”',
        desc: 'Wewnątrz rozerwanego kadłuba grawitacja drży przy każdym wstrząsie reaktora. Cienie rzucane przez awaryjne lampy pulsują czerwienią, ukrywając wrogie patrole czające się za grodziami.',
      },
      {
        name: 'Posterunek Badawczy Sigma-7',
        desc: 'Zniszczone laboratoria ksenobiologiczne pachną ozonem i spalenizną. Za pancernymi szybami migoczą wygasające konsole, a każdy krok w głąb kompleksu zdradza, że teren został już przejęty przez przeciwnika.',
      },
    ],
    hooks: {
      P1: 'Wywiad orbitalny wykrył, że kluczowy zaszyfrowany nośnik danych znajduje się przy dowództwie nadciągającej fali posiłków. Musicie oczyścić strefę, dopaść pierwszą falę wsparcia i siłą wydrzeć dane z rąk ostatniego z napastników.',
      P2: 'W sektorze wciąż działa strategiczny węzeł przekaźnikowy. Waszym zadaniem jest uruchomić go ręcznie i utrzymać kontrolę nad perymetrem wystarczająco długo, by przesłać pełny pakiet telemetrii na orbitę.',
      P3: 'Na obrzeżach sektora spoczywa zaginiony zasobnik z krytycznym ładunkiem taktycznym. Trzeba go odnaleźć, zabezpieczyć w ogniu walki i wynieść bezpiecznie z powrotem do strefy zrzutu.',
      P4: 'Skanery wykryły dwa anomalne punkty z ukrytymi rejestrami wroga. Drużyna musi dotrzeć do obu lokalizacji, zgrać dane z uszkodzonych terminali i zatrzeć ślady obecności.',
      P5: 'W trzech punktach sektora ukryto skrytki z fragmentami klucza nawigacyjnego. Nie wiadomo, która z nich zawiera właściwy moduł — trzeba przeszukać kolejne punkty pod narastającą presją przeciwnika.',
      P6: 'Macie ze sobą ładunek zakłócający, który należy dostarczyć do dwóch wyznaczonych punktów na przeciwległych krańcach mapy. Każda zwłoka ściągnie na was kolejne oddziały pościgowe.',
    },
    secondaryTwists: {
      S1: 'Gdy tylko główny cel zostaje zabezpieczony, skanery przechwytują komunikację kolejnej fali posiłków. Ich łącznik niesie kody dostępu do całego sektora — zlikwidujcie ich i przesłuchajcie ocalały nośnik.',
      S2: 'Nagle w samym centrum pola bitwy budzi się zapasowy przekaźnik. Jeśli zdołacie go uruchomić i utrzymać przez trzy rundy, zdobędziecie bezcenne dane wywiadowcze przed ewakuacją.',
      S3: 'W centrum sektora odsłoniła się kapsuła z cennym artefaktem technologicznym. Wróg już wysłał po nią grupy przechwytujące — kto pierwszy ją chwyci i wyniesie do narożnika strefy, zgarnia premię.',
      S4: 'Czujniki wykryły rezerwowy generator tarcz w najdalszym krańcu sektora. Zanim znikniecie z planety, możecie go zsabotować i na długo sparaliżować siły wroga.',
      S5: 'W pobliżu waszych pozycji rozbił się dron zaopatrzeniowy, rozrzucając dwa zasobniki w najbliższych narożnikach. Szybki szaber może przynieść dodatkowe wsparcie, zanim wróg zamknie pierścień.',
      S6: 'W trakcie zamieszania do jednego z was dociera ocalały kurier z pilnym pakietem. Trzeba go osłonić i bezpiecznie przeprowadzić do punktu ewakuacyjnego na drugim końcu sektora.',
    },
    bossEscalations: [
      'Alarmy w całym sektorze wyją na pełnej mocy! Z ciężkich włazów desantowych wytacza się elitarna grupa uderzeniowa o podwójnej sile ognia — wróg rzuca wszystko, co ma, by nie wypuścić was żywych.',
      'Ziemia drży pod ciężarem nadciągającej głównej siły pościgowej. Koniec z podchodami: wróg zamyka wszystkie drogi odwrotu i rusza wprost na waszą drużynę.',
    ],
    epilogues: [
      'Prom ewakuacyjny odrywa się od powierzchni wśród smug ognia przeciwlotniczego. Cel operacji został osiągnięty, a w luku transportowym drużyna w ciszy opatruje rany i liczy zdobyte zasoby przed kolejnym skokiem przez Sektor Syriusza.',
      'Gdy opada dym nad polem bitwy, drużyna znika w wyznaczonym punkcie zbiórki. Wróg jeszcze długo będzie lizał rany po tym rajdzie, a reputacja waszego oddziału rośnie w całym sektorze.',
    ],
    heroQuotes: [
      '„Sprawdzić zamki i ogniwa. Nie wychodzimy stąd z pustymi rękami.”',
      '„Trzymać szyk i osłaniać skrzydła — to nie będzie zwykły zwiad.”',
      '„Skanery już wariują. Jeśli coś się ruszy w tamtym sektorze, najpierw strzelamy.”',
      '„Zróbmy swoje, zanim zlecą się ich posiłki. Czas działa na naszą niekorzyść.”',
    ],
  },
  aof_quest: {
    operations: [
      'Wyprawa „Cień Wielkiej Szczeliny”',
      'Wyprawa „Popioły Tyrii”',
      'Wyprawa „Zaginiona Relikwia”',
      'Wyprawa „Krwawy Szlak”',
      'Wyprawa „Zapomniana Krypta”',
      'Wyprawa „Ostatni Bastion”',
    ],
    locations: [
      {
        name: 'Ruiny Twierdzy Czarnego Grzbietu',
        desc: 'Spękane mury dawnego fortu spowija chłodna mgła ciągnąca od górskich przełęczy. Między przewróconymi posągami słychać brzęk oręża i chrapliwe okrzyki patroli, które założyły tu swoje leże.',
      },
      {
        name: 'Przeklęty Gaj Pogranicza',
        desc: 'Pokręcone konary starych drzew niemal całkowicie zasłaniają niebo, rzucając na ściółkę głębokie cienie. W powietrzu unosi się zapach dymu z ognisk i dzikiej magii sączącej się z pobliskich kurhanów.',
      },
      {
        name: 'Opuszczona Osada nad Rzeką Popiołów',
        desc: 'Spalone chaty i zapadnięte spichlerze stoją cicho wzdłuż błotnistego traktu. Zrujnowany rynek zamienił się w śmiertelną pułapkę, w której za każdym murkiem mogą kryć się łupieżcy.',
      },
      {
        name: 'Sanktuarium Złamanych Pieczęci',
        desc: 'Starożytne kamienne kręgi wciąż pulsują słabym, niespokojnym blaskiem runów. Kruki krążą nisko nad gruzowiskiem, zwiastując, że nie jesteście tu jedynymi poszukiwaczami.',
      },
    ],
    hooks: {
      P1: 'Zwiadowcy donoszą, że kluczowy artefakt spoczywa przy dowódcy pierwszej fali nadciągających posiłków. Musicie przebić się przez straże, rozbić pierwszą falę wroga i wyrwać relikwię z martwych rąk ostatniego napastnika.',
      P2: 'Pośród ruin wznosi się pradawny obelisk mocy. Trzeba go przebudzić próbą siły i utrzymać w kręgu przez sześć rund, zanim horda zdoła go zbezcześcić.',
      P3: 'Na skraju pobojowiska ukryto zaginioną skrzynię z cennym dziedzictwem. Musicie przedrzeć się do niej, podnieść ją w ferworze walki i bezpiecznie donieść z powrotem na wasz skraj pola.',
      P4: 'W dwóch różnych zakątkach tej krainy ukryto tajemne znaki i zapiski wroga. Drużyna musi dotrzeć do obu miejsc i dokładnie je zbadać, zanim zostaną zniszczone.',
      P5: 'W trzech punktach ruin kryją się ślady zaginionej ekspedycji. Nie wiadomo, który trop prowadzi do celu — trzeba przeszukać kolejne miejsca pod naporem wroga.',
      P6: 'Niesiecie ze sobą zapieczętowany ładunek runiczny, który należy dostarczyć do dwóch odległych punktów na krańcach pola bitwy, zanim wrogie bandy odetną wam drogę.',
    },
    secondaryTwists: {
      S1: 'Gdy główny cel zostaje osiągnięty, jeden z jeńców wyjawia, że kolejna nadciągająca fala niesie rozkazy samego wodza. Rozbijcie ich i przejmijcie wiadomość, zanim zniknie w mroku.',
      S2: 'W samym sercu ruin przebudził się starożytny krąg ochronny. Jeśli zdołacie go zabezpieczyć i utrzymać przez trzy rundy, zyskacie potężną przewagę na dalszy ciąg wyprawy.',
      S3: 'Pośrodku pobojowiska odsłoniła się zdobiona relikwia, której pożądają obie strony. Chwyćcie ją i wynieście na dowolny skraj pola, zanim przeciwnik zamknie pierścień.',
      S4: 'Na najdalszym krańcu ruin wróg wzniósł ołtarz wzmacniający jego hordę. Zanim opuścicie to miejsce, możecie go zburzyć i zadać przeciwnikowi dotkliwy cios.',
      S5: 'W pobliżu waszych pozycji zauważono porzucone wozy taborowe w dwóch najbliższych narożnikach. Szybkie przeszukanie może przynieść bogate łupy przed odwrotem.',
      S6: 'W zamieszaniu do jednego z Bohaterów dołącza ocalały zwiadowca z cenną przesyłką. Osłaniajcie go w drodze do bezpiecznego punktu na przeciwległym krańcu pola.',
    },
    bossEscalations: [
      'Z mroku rozlega się gromki ryk rogów bojowych! Na pole wkracza podwójna fala najsilniejszych wojowników wroga — teraz nie chodzi już o łupy, lecz o przetrwanie.',
      'Ziemia drży pod ciężkimi krokami głównej bandy pościgowej. Wróg odcina drogi ucieczki i rzuca wszystkie siły wprost na waszą drużynę!',
    ],
    epilogues: [
      'Gdy ostatni z bohaterów dociera na skraj pola, drużyna znika w cieniu traktów. Misja zakończyła się powodzeniem, a zdobyte doświadczenie i złoto pozwolą lepiej przygotować się do kolejnych wyzwań w Tyrii.',
      'Z pola bitwy unosi się dym, a okrzyki wroga cichną w oddali. Drużyna z dumą opuszcza ruiny — pieśni o tym starciu szybko rozniosą się po okolicy.',
    ],
    heroQuotes: [
      '„Dobyć broni i trzymać szyk. Niech bogowie mają nas dziś w opiece.”',
      '„Słyszycie to? Nie jesteśmy tu sami. Ruszajmy, zanim nas otoczą.”',
      '„Zróbmy to szybko i czysto — nie zamierzam zostawić tu kości.”',
      '„Oczy szeroko otwarte. Za tymi murami czai się więcej niż zwykła straż.”',
    ],
  },
};

const THREAT_DESCRIPTIONS: Record<1 | 2 | 3 | 4, string> = {
  1: 'niewielki patrol zwiadowczy',
  2: 'umiarkowane, dobrze zorganizowane siły',
  3: 'poważne, silnie uzbrojone zgrupowanie',
  4: 'przytłaczająca, legendarna potęga wroga',
};

export function cleanCollectionNameForStory(rawTitle: string): string {
  const withoutBrackets = rawTitle.replace(/\[[^\]]*\]/g, '').trim();
  if (!withoutBrackets) return 'nieznane siły wroga';
  // ArmyForge format: "<List Name> - <Army Book 1 (v3.6.1)>, <Army Book 2 (v3.6.1)>"
  const beforeDash = withoutBrackets.split(/\s+-\s+/)[0].trim();
  const withoutVersions = beforeDash.replace(/\(\s*v?\d+(?:\.\d+)*\s*\)/gi, '').trim();
  const withoutQuestTag = withoutVersions.replace(/\b(?:QUEST|AI)\b/gi, '').replace(/\s{2,}/g, ' ').trim();
  return withoutQuestTag || withoutVersions || 'nieznane siły wroga';
}

export function cleanUnitNameForStory(name: string): string {
  return name.replace(/\s*#\d+\s*$/, '').trim();
}

function formatPolishList(items: string[]): string {
  if (items.length === 0) return '';
  if (items.length === 1) return items[0];
  return `${items.slice(0, -1).join(', ')} i ${items[items.length - 1]}`;
}

function formatSearchTokensPolish(count: number): string {
  if (count === 1) return '1 punkt zwiadowczy';
  const mod10 = count % 10;
  const mod100 = count % 100;
  if (mod10 >= 2 && mod10 <= 4 && (mod100 < 12 || mod100 > 14)) {
    return `${count} punkty zwiadowcze`;
  }
  return `${count} punktów zwiadowczych`;
}

function describeEnemyIntel(state: GameState): string {
  const colName = cleanCollectionNameForStory(state.collectionTitle);
  const threat = THREAT_DESCRIPTIONS[state.difficulty];
  const sentries = state.enemies.filter((e) => e.waveNumber === 0);
  const bigThreats = sentries.filter((e) => e.toughValue >= 9 || e.casterLevel !== null);
  const rawNames = (bigThreats.length > 0 ? bigThreats : sentries).map((e) =>
    cleanUnitNameForStory(e.name),
  );
  const uniqueNames = Array.from(new Set(rawNames)).slice(0, 3);

  if (uniqueNames.length === 0) {
    return `Zwiad potwierdza obecność sił ${colName} — to ${threat} patrolujące okolicę.`;
  }

  return `Zwiad rozpoznał siły ${colName} — to ${threat}. W okolicy dostrzeżono już pierwszych wartowników (${formatPolishList(uniqueNames)}), a kolejne oddziały wroga pozostają w gotowości.`;
}

function describeConditions(state: GameState): string {
  const parts: string[] = [];
  if (state.challengesConfig.timeOfDayEnabled) {
    parts.push(`Pora dnia: ${TIME_OF_DAY_INFO[state.challenges.timeOfDay].label}`);
  }
  if (state.challengesConfig.weatherEnabled) {
    parts.push(`Pogoda: ${WEATHER_INFO[state.challenges.weather].label}`);
  }
  if (parts.length === 0) return '';
  return ` Warunki w terenie są wymagające (${parts.join(', ')}).`;
}

export function createEmptyStory(): MissionStory {
  return {
    operationName: '',
    location: '',
    act1: null,
    act2: null,
    act3: null,
  };
}

export function generateAct1Offline(state: GameState, rng: Rng = Math.random): MissionStory {
  const flavor = FLAVOR_BY_SYSTEM[state.system];
  const operationName = pickStoryItem(flavor.operations, rng);
  const loc = pickStoryItem(flavor.locations, rng);
  const primaryCode = state.primary?.code ?? 'P1';
  const hook = flavor.hooks[primaryCode] ?? flavor.hooks.P1;

  const partyNames =
    state.heroes.length > 0
      ? formatPolishList(state.heroes.map((h) => h.name))
      : 'Drużyna Bohaterów';
  const speaker = state.heroes.length > 0 ? pickStoryItem(state.heroes, rng) : null;
  const quoteText = pickStoryItem(flavor.heroQuotes, rng);
  const quote = speaker ? `${quoteText} — ${speaker.name}` : quoteText;

  const p1 = `${loc.desc}${describeConditions(state)} Na skraju strefy zbiórki zajmują pozycje ${partyNames}, gotowi wkroczyć na teren wroga.`;
  const p2 = `${hook} ${describeEnemyIntel(state)}`;
  const p3 = `W terenie rozrzucono ${formatSearchTokensPolish(state.searchTokens.length)}, które mogą kryć cenne zasoby albo śmiertelne pułapki. Każda runda zwłoki zwiększa czujność nieprzyjaciela — liczy się precyzja i tempo.`;

  return {
    operationName,
    location: loc.name,
    act1: {
      act: 1,
      title: `Akt I — ${operationName}`,
      location: loc.name,
      paragraphs: [p1, p2, p3],
      quote,
      source: 'offline',
    },
    act2: null,
    act3: null,
  };
}

export function generateAct2Offline(state: GameState, rng: Rng = Math.random): StoryAct {
  const flavor = FLAVOR_BY_SYSTEM[state.system];
  const secCode = state.secondary?.code ?? 'S1';
  const twist = flavor.secondaryTwists[secCode] ?? flavor.secondaryTwists.S1;
  const targetHero = state.secondary?.targetHeroName;
  const speaker = state.heroes.length > 0 ? pickStoryItem(state.heroes, rng) : null;

  const p1 = `Główny cel (${state.primary?.title ?? 'Primary'}) został zrealizowany, lecz alarm w ${state.story.location || 'sektorze'} natychmiast eskaluje (Alertness +3)!`;
  const p2 = `${twist}${targetHero ? ` Sytuacja skupia się wokół pozycji, na której znajduje się ${targetHero}.` : ''}`;
  const quote = speaker
    ? `„Możemy się wycofać teraz... albo zgarnąć pełną pulę, zanim zwalą nam się na głowy!” — ${speaker.name}`
    : '„Możemy się wycofać teraz... albo zgarnąć pełną pulę!”';

  return {
    act: 2,
    title: `Akt II — Zwrot Akcji (${state.secondary?.title ?? 'Secondary'})`,
    location: state.story.location,
    paragraphs: [p1, p2],
    quote,
    source: 'offline',
  };
}

export function generateAct3Offline(
  state: GameState,
  mode: 'boss' | 'epilogue',
  rng: Rng = Math.random,
): StoryAct {
  const flavor = FLAVOR_BY_SYSTEM[state.system];
  const speaker = state.heroes.length > 0 ? pickStoryItem(state.heroes, rng) : null;

  if (mode === 'boss') {
    const esc = pickStoryItem(flavor.bossEscalations, rng);
    const bossUnits = Array.from(
      new Set(
        state.enemies
          .filter((e) => e.isBossWave)
          .map((e) => cleanUnitNameForStory(e.name)),
      ),
    ).slice(0, 4);
    const p2 =
      bossUnits.length > 0
        ? `Na czele finałowego uderzenia kroczą: ${formatPolishList(bossUnits)}. Pokonanie całej fali zapewni podwójną nagrodę XP i zapisze ten bój w kronikach.`
        : 'To ostatnie, decydujące starcie — żadnych kolejnych posiłków, tylko wy i elita przeciwnika.';

    return {
      act: 3,
      title: 'Akt III — Finałowe Starcie (Boss Fight!)',
      location: state.story.location,
      paragraphs: [esc, p2],
      quote: speaker
        ? `„Niech przyjdą. Skończmy to raz na zawsze!” — ${speaker.name}`
        : '„Skończmy to raz na zawsze!”',
      source: 'offline',
    };
  }

  const epi = pickStoryItem(flavor.epilogues, rng);
  const completedSec = state.secondary?.completed
    ? `Udało się również zrealizować cel poboczny (${state.secondary.title}), maksymalizując zyski drużyny.`
    : 'Drużyna postawiła na bezpieczną ewakuację po wypełnieniu głównego rozkazu.';
  const unconscious = state.heroes.filter((h) => h.unconscious).map((h) => h.name);
  const woundedNote =
    unconscious.length > 0
      ? ` Ciężkie straty: ${unconscious.join(', ')} wymagają natychmiastowej reanimacji (rzut w tabeli Injuries).`
      : ' Wszyscy Bohaterowie dotarli do punktu ewakuacji o własnych siłach.';

  return {
    act: 3,
    title: 'Akt III — Epilog Misji',
    location: state.story.location,
    paragraphs: [epi, `${completedSec}${woundedNote}`],
    quote: speaker
      ? `„Kolejny dzień w tym przeklętym świecie — i wciąż żyjemy.” — ${speaker.name}`
      : '„Kolejna misja za nami.”',
    source: 'offline',
  };
}

export function buildLlmStoryPrompt(state: GameState, act: 1 | 2 | 3): string {
  const sys = SYSTEM_LABELS[state.system];
  const heroesList = state.heroes
    .map((h) => `${h.name} (broń: ${h.weapons})`)
    .join('; ');
  const enemiesList = Array.from(
    new Set(state.enemies.slice(0, 8).map((e) => cleanUnitNameForStory(e.name))),
  ).join(', ');
  const colName = cleanCollectionNameForStory(state.collectionTitle);

  const actInstruction =
    act === 1
      ? `Napisz AKT I (Briefing przed misją) dla celu głównego: ${state.primary?.code} ${state.primary?.title} (${state.primary?.description}).`
      : act === 2
        ? `Napisz AKT II (Zwrot akcji po ukończeniu celu głównego ${state.primary?.title}) wprowadzający cel poboczny: ${state.secondary?.code} ${state.secondary?.title} (${state.secondary?.description}).`
        : state.challenges.bossFightTriggered
          ? 'Napisz AKT III (Finałowa eskalacja — Boss Fight!) gdy na pole wchodzi podwójna fala elity przeciwnika.'
          : 'Napisz AKT III (Epilog po udanej ewakuacji drużyny z pola bitwy).';

  return [
    `Jesteś Mistrzem Gry dla bitewniaka ${sys.name}. Napisz klimatyczny raport fabularny po polsku (2–3 mięsiste akapity + krótki cytat jednego z Bohaterów na końcu).`,
    `Styl: mroczny ${state.system === 'star_quest' ? 'grimdark sci-fi (Sektor Syriusza)' : 'dark fantasy (Tyria)'}, bez zbędnego lania wody — gotowe do przeczytania na głos nad stołem.`,
    `Lokacja: ${state.story.location || 'losowa strefa działań'}.`,
    `Drużyna Bohaterów: ${heroesList || 'brak'}.`,
    `Przeciwnicy: ${colName} (obecnie na stole: ${enemiesList || 'brak'}).`,
    `Skala zagrożenia: ${THREAT_DESCRIPTIONS[state.difficulty]}.`,
    `Warunki: pora dnia=${TIME_OF_DAY_INFO[state.challenges.timeOfDay].label}, pogoda=${WEATHER_INFO[state.challenges.weather].label}.`,
    actInstruction,
    'Napisz po prostu gotowy tekst (2–3 akapity oddzielone pustą linią, a na końcu osobna linia z cytatem w cudzysłowie i imieniem Bohatera).',
  ].join('\n');
}

export function parsePastedStoryText(
  rawText: string,
  act: 1 | 2 | 3,
  fallbackTitle: string,
  location: string,
): StoryAct | null {
  const trimmed = rawText.trim();
  if (!trimmed) return null;

  // Support pasting JSON if someone still pastes JSON, otherwise plain paragraphs
  if (trimmed.startsWith('{') || trimmed.startsWith('```json')) {
    try {
      const cleaned = trimmed.replace(/^```json\s*|\s*```$/g, '').trim();
      const parsed = JSON.parse(cleaned) as {
        title?: string;
        paragraphs?: string[];
        quote?: string;
      };
      if (Array.isArray(parsed.paragraphs) && parsed.paragraphs.length > 0) {
        return {
          act,
          title: parsed.title?.trim() || fallbackTitle,
          location,
          paragraphs: parsed.paragraphs.map((p) => String(p).trim()).filter(Boolean),
          quote: parsed.quote?.trim() || '',
          source: 'custom',
        };
      }
    } catch {
      // fall through to plain text parsing
    }
  }

  const blocks = trimmed
    .replace(/\r\n/g, '\n')
    .split(/\n\s*\n/)
    .map((b) => b.trim())
    .filter(Boolean);

  if (blocks.length === 0) return null;

  let quote = '';
  let paragraphs = blocks;
  const last = blocks[blocks.length - 1];
  if (blocks.length > 1 && /^[„"']/.test(last)) {
    quote = last;
    paragraphs = blocks.slice(0, -1);
  }

  return {
    act,
    title: fallbackTitle,
    location,
    paragraphs,
    quote,
    source: 'custom',
  };
}
