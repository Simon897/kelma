import { counted } from "../counted";
import { WORD_TOTAL } from "../site";

/** Where the meanings come from, said the same way everywhere (tests/sources.test.ts checks "about half"). */
const SOURCES = "Madwar nofs it-tifsiriet ġejjin minn Ġabra, il-lessiku Malti miftuħ tal-Università ta' Malta. Il-bqija żdiedu għal Kelmtejn u jista' jkun fihom xi żbalji. Jekk tinnota xi wieħed, jekk jogħġbok għidli.";

/**
 * Maltese UI copy. The user proofread the doubtful lines on 2026-12-25; a string still marked REVIEW
 * hasn't been read by a native speaker, and is assumed correct for now (docs/claude/maltese.md).
 * Game words and glosses are never translated and never live here.
 */
export const mt = {
  // --- meta ---
  siteTagline: "Dizzjunarju tal-Malti u logħob, kuljum", // REVIEW (until 2026-12-23 the user's "Logħob bil-Malti, kuljum")
  doneForToday: "Lest għall-lum!",
  aboutLink: "Dwar Kelmtejn", // REVIEW
  privacyLink: "Privatezza",
  contactLabel: "Kuntatt:", // REVIEW
  // the footer's columns (components/SiteFooter.tsx)
  footLabel: "Il-paġni tas-sit", // REVIEW ("the site's pages"; heard by screen readers only)
  footDictionary: "Dizzjunarju",
  footSearch: "Fittex kelma", // the user's yes, 2026-12-31
  footAllWords: "Il-kliem kollu", // the user's yes, 2026-12-31
  footGames: "Logħob", // the user's yes, 2026-12-31
  footLearn: "Tgħallem", // the user's yes, 2026-12-31
  footCommon: "100 common words", // not shown: the page is in English only
  footAbout: "Dwar Kelmtejn", // the user's yes, 2026-12-31
  newGamesIn: "Logħob ġdid fi", // REVIEW
  siteDescription: "Dizzjunarju Malti–Ingliż b'xejn, u logħob tal-kliem bil-Malti kuljum: Kelma, Sellum u Għerq.", // REVIEW
  // one search-result description per page (meta description), 110–160 characters
  seoDescriptions: {
    home: `Dizzjunarju Malti–Ingliż b'xejn ta' aktar minn ${WORD_TOTAL} kelma, flimkien ma' logħob tal-kliem bil-Malti kuljum: Kelma, Sellum u Għerq.`, // REVIEW
    kelma: "Aqta' l-kelma Maltija tal-lum b'ħames ittri f'sitt tentattivi. Kelma ġdida kuljum, bit-tifsira tagħha bl-Ingliż meta tispiċċa.", // REVIEW
    how: "Kif tilgħab Kelma: x'ifissru l-kuluri tal-kaxxi, l-ittri doppji, u l-ittri Maltin GĦ u IE, li jieħdu żewġ kaxxi.", // REVIEW
    sellum: "Inżel minn kelma Maltija għal oħra f'erba' tarġiet, billi tibdel ittra waħda kull darba. Sellum ġdid kuljum, b'tliet ħajjiet.",
    sellumHow: "Kif taħdem Sellum: kif tikteb kelma, kif jaħdmu l-ħajjiet, u għaliex ħafna drabi hemm aktar minn triq waħda biex tasal.", // REVIEW
    gherq: "Sib il-kliem Malti li jikber minn għerq ta' tliet konsonanti, bħal K-T-B: kiteb, ktieb, kittieb. Għerq ġdid kuljum, b'punti u stilel.", // REVIEW
    gherqHow: "Kif taħdem Għerq: x'inhu għerq, liema kliem jgħodd, kif tiġbor il-punti u l-istilel, u kif jaħdmu l-ħjilijiet.", // REVIEW
    fil: "Sib il-kliem Malti moħbi fil-grilja fuq it-tema tal-lum, fejn kull ittra tagħmel parti minn kelma. Kobba ġdida kuljum.", // REVIEW
    dizzjunarju: `Dizzjunarju Malti–Ingliż b'aktar minn ${WORD_TOTAL} kelma. Fittex bil-Malti jew bl-Ingliż, u ara l-għeruq u l-forom ta' kull kelma.`, // REVIEW
    about: "Kif sar id-dizzjunarju ta' Kelmtejn u minn fejn ġej, l-idea wara kull logħba, u min hu wara s-sit.", // REVIEW
    privacy: "Il-privatezza fuq Kelmtejn: is-sit ma jużax cookies, u ż-żjarat u r-riżultati tal-logħob jingħaddu mingħajr ma jinżamm min int.", // REVIEW
    malti: "Żewġ għodod għall-Malti tiegħek: ara kemm-il kelma Maltija taf, u ikteb bil-Malti biex tara xi tfisser kull kelma.", // REVIEW
    wordTest: "Kemm-il kelma Maltija taf? Se tara 50 kelma, uħud minnhom ivvintati. F'madwar żewġ minuti tkun taf bejn wieħed u ieħor kemm-il kelma taf.", // REVIEW
  },
  // the home page's title
  homeTitle: "Kelmtejn · Dizzjunarju tal-Malti u logħob, kuljum", // REVIEW
  howTitle: "Kif taħdem Kelma", // REVIEW

  // --- shared chrome ---
  switchLang: "Switch to English", // REVIEW (deliberately in English: it's for English readers)
  langShort: "EN", // REVIEW
  homeAria: "Lura d-dar", // REVIEW
  helpAria: "Kif tilgħab", // REVIEW
  statsAria: "Statistika u riżultat", // REVIEW
  settingsAria: "Preferenzi",
  close: "Agħlaq", // REVIEW

  // --- home ---
  tagline: "6 tentattivi biex taqta' kelma b'ħames ittri", // REVIEW
  doneToday: "lesta llum", // REVIEW
  wordOfDayTitle: "Kelma tal-lum",

  // --- game ---
  notEnough: "Mhux biżżejjed ittri", // REVIEW (wording from the user, 2026-12-10)
  notInList: "Mhix fil-lista",
  winToasts: ["Prosit!", "Prosit!", "Prosit!", "Prosit!", "Prosit!", "Prosit!"], // REVIEW
  lostToast: "Għal darb'oħra", // REVIEW
  enterKey: "IKTEB", // REVIEW
  enterAria: "Ikteb it-tentattiv", // REVIEW
  backspaceAria: "Ħassar ittra", // REVIEW
  boardAria: "Il-bord", // REVIEW
  keyboardAria: "Tastiera", // REVIEW
  stateCorrect: "f'postha", // REVIEW
  statePresent: "fil-kelma, f'post ieħor", // REVIEW
  stateAbsent: "mhux fil-kelma", // REVIEW
  stateEmpty: "vojta", // REVIEW
  guessAnnouncement: (n: number, detail: string) => `Tentattiv ${n}: ${detail}`, // REVIEW
  puzzleNumber: (n: number) => `Nru ${n}`, // REVIEW
  noPuzzleBeforeTitle: "Kelma għadha ma bdietx", // REVIEW
  noPuzzleBeforeBody: "L-ewwel kelma toħroġ f'nofsillejl, ħin Malta.", // REVIEW
  noPuzzleAfterTitle: "M'hemmx kelma llum", // REVIEW
  noPuzzleAfterBody: "Qed inħejju l-kelma li jmiss. Erġa' ara għada.",

  // --- end of game ---
  wordWas: "Il-kelma kienet", // REVIEW
  todaysWord: "Il-kelma tal-lum", // REVIEW
  rootLabel: "Għerq", // REVIEW
  didYouKnow: "Kont taf?", // REVIEW
  seeInDizzjunarju: "Ara fid-Dizzjunarju", // REVIEW (the link from a game's word to its page)
  nextWordIn: "Kelma ġdida fi", // REVIEW
  newWordReady: "Il-kelma l-ġdida lesta", // REVIEW
  playNew: "Ilgħab", // REVIEW
  share: "Aqsam", // REVIEW
  copied: "Ikkupjat. Waħħlu fejn trid.", // REVIEW
  copiedShort: "Ikkupjat", // REVIEW
  copyFailed: "Ma setax jiġi kkupjat", // REVIEW
  resultTitleWon: "Prosit!", // REVIEW
  seeResult: "Ir-riżultat", // REVIEW

  // --- stats ---
  statsFor: (mode: string) => `Statistika · ${mode}`, // REVIEW
  played: "Logħbiet", // REVIEW
  winPct: "% rebħ", // REVIEW
  streak: "Sekwenza", // REVIEW
  maxStreak: "L-aqwa sekwenza", // REVIEW
  distribution: "Riżultati", // REVIEW
  emptyStats: "Ilgħab l-ewwel logħba tiegħek", // REVIEW
  emptyStatsBody: "Hawn tara kemm rbaħt, is-sekwenza tiegħek u kemm-il tentattiv għamilt.",

  // --- settings ---
  settingsTitle: "Preferenzi",
  highContrast: "Kuntrast għoli", // REVIEW
  highContrastBody: "Oranġjo u blu minflok aħdar u isfar, għal min isibha iebsa jagħżel bejn il-kuluri.", // REVIEW

  // --- help modal (short) ---
  helpTitle: "Kif tilgħab", // REVIEW
  helpIntro: "Aqta' l-kelma f'6 tentattivi. Kull tentattiv irid ikun kelma Maltija ta' ħames ittri.", // REVIEW
  helpCorrect: "Aħdar: l-ittra fil-post it-tajjeb.", // REVIEW
  helpPresent: "Isfar: l-ittra fil-kelma, imma f'post ieħor.", // REVIEW
  helpAbsent: "Griż: l-ittra mhix fil-kelma.", // REVIEW
  helpMore: "Aktar dwar kif taħdem", // REVIEW
  gherqIntroTitle: (root: string) => `Sib il-kliem li jikber minn ${root}.`, // REVIEW
  gherqIntroBody: "Kull tifsira hawn taħt hija kelma: iktibha u agħfas IKTEB.", // REVIEW
  gherqIntroDismiss: "Aħbi din in-nota", // REVIEW

  // --- how it works page ---
  howHeading: "Kif taħdem", // REVIEW
  howPlayTitle: "Kif tilgħab", // REVIEW
  howPlayBody: "Għandek 6 tentattivi biex taqta' kelma Maltija ta' ħames ittri. Wara kull tentattiv, il-kaxxi jinbidlu kulur biex juruk kemm int qrib.",
  howExampleCorrect: "Il-B tinsab fil-kelma u fil-post it-tajjeb.", // REVIEW
  howExamplePresent: "L-M tinsab fil-kelma, imma mhux f'dan il-post.",
  howExampleAbsent: "L-O mhix fil-kelma.",
  howDoublesTitle: "Ittri doppji", // REVIEW
  howDoublesBody: "Ittra tixgħel daqs kemm hemm kopji tagħha fil-kelma. Jekk tikteb żewġ A u l-kelma għandha A waħda biss, waħda biss tieħu l-kulur; l-oħra tibqa' griża.", // REVIEW
  howDoublesExample: "Jekk il-kelma hi SODDA, DAWRA tieħu A waħda biss: dik fil-post it-tajjeb. Id-D tixgħel isfar għax SODDA fiha D.", // REVIEW
  howLettersTitle: "L-ittri Maltin", // REVIEW
  howLettersDigraphs: "GĦ u IE jieħdu żewġ kaxxi: waħda għal kull ittra.", // REVIEW
  howLettersKeys: "Ġ, Ħ, Ż u Ċ issibhom fuq it-tastiera tal-iskrin, ħdejn l-ittri mingħajr tikka.",
  howLettersPhysical: "Fuq tastiera fiżika, jekk tikteb C toħroġ Ċ, għax il-Malti m'għandux C. Għal Ġ, Ħ u Ż uża t-tastiera tal-iskrin jew tastiera bil-layout Malti.", // REVIEW
  howDailyTitle: "Kelma ġdida kuljum", // REVIEW
  howDailyBody: "Il-kelma tinbidel f'nofsillejl, ħin Malta, u hi l-istess għal kulħadd.", // REVIEW
  howSourceTitle: "Id-dizzjunarju", // REVIEW
  howSourceBody: SOURCES,
  howSourceLink: "Ġabra fuq GitHub", // REVIEW

  // --- Sellum (word ladder) ---
  sellumTagline: "Inżel is-sellum: ittra waħda kull darba", // REVIEW
  sellumPlay: "Ilgħab", // REVIEW
  changeOne: "Biddel ittra waħda biss", // REVIEW
  alreadyUsed: "Din diġà użajtha", // REVIEW
  deadEnd: "Kelma tajba, imma ma twasslekx", // REVIEW
  livesLeft: (n: number) => (n === 0 ? "Ma fadallek l-ebda ħajja" : n === 1 ? "Fadallek ħajja waħda" : `Fadallek ${n} ħajjiet`),
  lifeLost: (n: number) => (n === 0 ? "Tlift l-aħħar ħajja." : n === 1 ? "Tlift ħajja. Fadallek ħajja waħda." : `Tlift ħajja. Fadallek ${n} ħajjiet.`),
  floorOf: (n: number, total: number) => `Ringiela ${n} minn ${total}`, // REVIEW
  galleryLocked: (i: number, letter: string) => `Ittra ${i}: ${letter}`, // REVIEW
  galleryClosed: "vojta", // REVIEW
  inPlace: "f'postha", // REVIEW
  wordAccepted: (w: string, row: number) => `${w}, tajba. Ringiela ${row}.`, // REVIEW
  sellumWon: "Prosit!", // REVIEW
  sellumLost: "Ir-rotta kienet…", // REVIEW
  yourLadder: "Is-sellum tiegħek", // REVIEW
  routesCount: (n: number) => `Kien hemm ${counted(n, "rotot", "rotta")}`,
  otherRoute: "Rotta li ma ħadtx", // REVIEW
  formOf: (x: string) => `forma ta' ${x}`, // REVIEW
  playKelma: "Ilgħab Kelma", // REVIEW
  livesDist: "Riżultati", // REVIEW
  livesLost: "Tlift", // REVIEW
  sellumHelpIntro: "Mill-kelma ta' fuq sal-kelma t'isfel f'4 tarġiet. F'kull tarġa biddel ittra waħda għall-ittra tal-kelma t'isfel f'dak il-post.", // REVIEW
  sellumHelpEdit: "Ikteb il-kelma sħiħa, li tibdel ittra waħda biss mill-kelma ta' fuqha, u agħfas IKTEB.", // REVIEW
  sellumHelpLives: "Għandek 3 ħajjiet. Kelma li mhix fil-lista, jew kelma tajba li ma twasslekx, teħodlok ħajja.",
  sellumHelpGreen: "Ittra ħadra tfisser li diġà qiegħda f'postha fil-kelma t'isfel.", // REVIEW
  sellumHowTitle: "Kif taħdem Sellum", // REVIEW
  sellumHowIntro: "Kuljum ikollok kelma fuq nett u kelma isfel nett. Mur minn waħda għall-oħra f'4 tarġiet eżatt, u f'kull tarġa biddel ittra waħda biss. Iż-żewġ kelmiet huma differenti f'4 postijiet, allura kull tarġa tqiegħed waħda mill-ittri tal-kelma t'isfel f'postha: qatt m'għandek bżonn ittra li m'għandhiex. Kull kelma li tuża trid tkun kelma Maltija.", // REVIEW
  sellumHowExample: "Eżempju: kull ringiela tibdel ittra waħda minn ta' fuqha.", // REVIEW
  sellumHowEditTitle: "Kif tikteb kelma", // REVIEW
  sellumHowEdit: "Kull ringiela tibda vojta. Ikteb il-kelma sħiħa, bl-istess ittri tal-kelma ta' fuqha ħlief waħda, u agħfas IKTEB. ⌫ tħassar l-aħħar ittra. Jekk ma tbiddel l-ebda ittra, jew tbiddel aktar minn waħda, il-ringiela titheżżeż u ma titlifx ħajja.",
  sellumHowLivesTitle: "Il-ħajjiet", // REVIEW
  sellumHowLivesSlip: "Ma tbiddel l-ebda ittra, jew tbiddel aktar minn waħda, jew terġa' tuża kelma: ma titlifx ħajja, erġa' pprova.",
  sellumHowLivesWord: "Kelma li mhix fil-lista: titlef ħajja.", // REVIEW
  sellumHowLivesDead: "Kelma tajba imma li minnha ma tistax tasal fit-tarġiet li fadal: titlef ħajja.",
  sellumHowLivesEnd: "Jekk titlef it-3 ħajjiet, il-logħba tispiċċa u nuruk rotta sħiħa.",
  sellumHowRoutesTitle: "Aktar minn triq waħda", // REVIEW
  sellumHowRoutes: "M'hemmx tweġiba waħda. Kull puzzle għandu mill-inqas 2 rotot, u kull rotta li taħdem tgħodd. Fl-aħħar tara kemm kien hemm rotot.",
  sellumHowGreen: "Wara kull kelma, l-ittri li diġà qegħdin f'posthom fil-kelma t'isfel isiru ħodor, b'linja taħthom.", // REVIEW

  // --- Għerq (root words) ---
  gherqTagline: "Sib il-kliem kollu li jikber mill-għerq", // REVIEW
  gherqTypePrompt: "Ikteb kelma…", // REVIEW
  startedToday: "bdejt illum", // REVIEW
  alreadyFound: "Diġà sibtha", // REVIEW
  notFromRoot: "Mhux minn dan l-għerq", // REVIEW
  checkingWord: "Qed niċċekkja…", // REVIEW
  gherqCheckFailed: "Ma stajniex niċċekkjaw il-kelma. Aġġorna l-paġna: il-kliem li sibt jibqa' miżmum.", // REVIEW
  pointsOf: (e: number, t: number) => `${e} / ${counted(t, "punti", "punt")}`,
  bonusFound: "Kelma bonus! Ħarruba oħra fuq is-siġra", // REVIEW
  bonusTitle: "Kliem bonus", // REVIEW
  showBonus: "Uri l-kliem bonus", // REVIEW
  keepPlaying: "Kompli lgħab",
  bonusLeft: (n: number) => (n === 1 ? "Fadlet kelma bonus oħra: sibha fil-logħba." : `Fadal ${counted(n, "kelmiet", "kelma")} bonus: sibhom fil-logħba.`),
  gherqBonusRoundBody: (root: string) => `Kliem rari minn ${root}. Mhux meħtieġ: kull kelma li ssib iżżid ħarruba mas-siġra.`, // REVIEW
  gherqBonusRoundTitle: "Ħames stilel! Issa l-kliem bonus.", // REVIEW
  bonusCluesTitle: (found: number, total: number) => `Kliem bonus: ${found} / ${total} misjuba`, // REVIEW
  podsAria: (found: number, total: number) => `Ħarrub: sibt ${found} minn ${total}`, // REVIEW
  nextStar: (n: number) => (n === 1 ? "Stilla oħra b'punt wieħed" : `Stilla oħra fi ${counted(n, "punti", "punt")}`),
  firstStar: "Sib kelma għall-ewwel stilla", // REVIEW
  allStars: "Sibt il-kliem kollu!", // REVIEW
  starsOf: (n: number) => (n === 1 ? "Stilla waħda minn 5" : `${n} stilel minn 5`), // REVIEW
  cluesTitle: (found: number, total: number) => `Tifsiriet: ${found} / ${total} misjuba`, // REVIEW
  clueAria: (len: number, hint: { position: number; letter: string } | null) => (hint ? `Kelma ta' ${counted(len, "ittri", "ittra")}; l-ittra numru ${hint.position} hija ${hint.letter}` : `Kelma ta' ${counted(len, "ittri", "ittra")}`), // REVIEW
  hint: "Ħjiel", // REVIEW
  hintNone: "M'hemmx aktar ħjilijiet",
  hintAnnounce: (clue: string, position: number, letter: string) => `Ħjiel: ${letter} hija l-ittra numru ${position} ta' "${clue}"`, // REVIEW
  gherqNotAWord: "Mhux kelma tad-dizzjunarju", // REVIEW
  gherqNotToday: "Minn dan l-għerq, imma mhux fil-logħba tal-lum", // REVIEW
  gherqFormPlural: "Dik plural: ipprova s-singular", // REVIEW
  gherqFormFeminine: "Dik femminili: ipprova l-maskil", // REVIEW
  gherqFormVerb: "Dik forma tal-verb: ipprova l-passat ta' 'huwa', bħal KITEB", // REVIEW
  gherqEmptyStatsBody: "Hawn tara l-istilel u s-sekwenza tiegħek.", // REVIEW
  gherqBeforeTitle: "Għerq għadu ma bediex", // REVIEW
  gherqBeforeBody: "L-ewwel għerq joħroġ f'nofsillejl, ħin Malta.", // REVIEW
  gherqAfterTitle: "M'hemmx għerq illum", // REVIEW
  gherqAfterBody: "Qed inħejju l-għerq li jmiss. Erġa' ara għada.",
  gherqNewRootReady: "L-għerq il-ġdid lest", // REVIEW
  giveUp: "Ċedi", // REVIEW
  giveUpConfirm: "Żgur? Tara l-kliem kollu u l-logħba tal-lum tieqaf hawn. L-istilel li ksibt jibqgħu.", // REVIEW
  giveUpYes: "Iva, uri kollox", // REVIEW
  cancel: "Le, nibqa' nilgħab", // REVIEW
  wordFound: (w: string, gloss: string, p: number) => `${w}: ${gloss}. ${p === 1 ? "Punt wieħed" : counted(p, "punti", "punt")}.`, // REVIEW
  pointsAria: (p: number) => (p === 1 ? "punt wieħed" : counted(p, "punti", "punt")), // REVIEW
  missed: "ma sibthiex",
  posVerb: "Verbi", // REVIEW
  posNoun: "Nomi", // REVIEW
  posAdj: "Aġġettivi", // REVIEW
  gherqDone: "Prosit!", // REVIEW
  gherqRevealed: "Il-familja tal-għerq", // REVIEW
  starsDist: "Riżultati", // REVIEW
  avgStars: "Medja ta' stilel", // REVIEW
  playGame: (name: string) => `Ilgħab ${name}`, // REVIEW
  nextRootIn: "Għerq ġdid fi", // REVIEW
  gherqHelpIntro: "Kuljum ikollok għerq, bħal K-T-B. Sib il-kliem li jikber minnu: KITEB, KTIEB, KITBA… It-tifsira ta' kull kelma tidher mill-bidu, b'kaxxa għal kull ittra.", // REVIEW
  gherqHelpCounts: "Kliem tad-dizzjunarju biss: nomi, aġġettivi u verbi kif jidhru fid-dizzjunarju (KITEB, mhux JIKTEB).", // REVIEW
  gherqHelpPoints: "Kliem rari jiswa aktar punti. L-istilel jimtlew hekk kif tiġbor il-punti. Kliem rari ħafna huwa bonus: ma jgħoddx għall-istilel, imma kull kelma bonus iżżid ħarruba mas-siġra. Wara l-ħames stilla jidhrulek it-tifsiriet tagħhom.", // REVIEW
  gherqHelpFree: "Bi tweġibiet ħżiena ma titlef xejn, u tista' terġa' tiġi aktar tard illum.",
  gherqHowTitle: "Kif taħdem Għerq", // REVIEW
  gherqHowRootTitle: "X'inhu għerq?", // REVIEW
  gherqHowRoot: "Ħafna kliem Malti jikber minn għerq, normalment ta' tliet konsonanti. Mill-għerq K-T-B jiġu KITEB, KTIEB, KITBA u KITTIEB. Kuljum ikollok għerq wieħed, u trid issib kemm tista' kliem li jikber minnu.", // REVIEW
  gherqHowExample: "Il-familja ta' K-T-B: kull kelma b'tifsirtha u l-punti tagħha.", // REVIEW
  gherqHowCountsTitle: "X'jgħodd", // REVIEW
  gherqHowCounts: "Kliem kif jidher fid-dizzjunarju biss: nomi, aġġettivi u verbi. KITEB jgħodd; KTIBT u JIKTEB ma jgħoddux, għax huma forom oħra tal-verb. Kitba alternattiva tgħodd bħala l-istess kelma.",
  gherqHowPointsTitle: "Punti u stilel", // REVIEW
  gherqHowPoints1: "Kliem komuni: punt wieħed", // REVIEW
  gherqHowPoints2: "Kliem inqas komuni: 2 punti", // REVIEW
  gherqHowPoints3: "Kliem rari ħafna: bonus. Ma jgħoddx għall-istilel, imma kull waħda żżid ħarruba mas-siġra. It-tifsiriet tiegħu jidhru wara l-ħames stilla.",
  gherqHowStars: "L-ewwel kelma tagħtik stilla. Imbagħad tieħu stilla oħra meta tilħaq 25%, 50% u 75% tal-punti, u l-ħames stilla meta ssib il-kliem kollu li mhux bonus.",
  gherqHowHintsTitle: "Ħjilijiet", // REVIEW
  gherqHowHints: "It-tifsira ta' kull kelma tidher mill-bidu, b'kaxxa għal kull ittra. Il-buttuna Ħjiel timla ittra waħda ta' kelma: l-ewwel waħda li mhix ittra tal-għerq, għax dawk diġà tarahom. Il-ħjilijiet jibdew mill-kelma l-aktar faċli u qasira. Tista' tużahom kemm trid; jingħaddu fir-riżultat.", // REVIEW
  gherqHowGiveUpTitle: "Ċedi", // REVIEW
  gherqHowGiveUp: "Ċedi juri l-familja kollha, bil-kliem li ma sibtx immarkat. L-istilel li ksibt jibqgħu. Jekk ma ċċedix, tista' tieqaf u terġa' tiġi aktar tard illum.", // REVIEW
  gherqHowFree: "Bi tweġibiet ħżiena ma titlef xejn: m'hemmx ħajjiet u lanqas limitu ta' ħin.", // REVIEW

  // --- home carousel ---

  // --- 404 ---
  notFoundTitle: "Din il-paġna ma teżistix", // REVIEW
  notFoundHome: "Lura d-dar", // REVIEW

  // --- dizzjunarju ---
  dictTitle: "Dizzjunarju",
  dictIntro: [
    "“Tkellem bil-Malti” hija frażi li dan iż-żmien ta' spiss tintuża fuq il-midja soċjali, jew meta xi ħadd ikun qed jitkellem bil-Malti u jdaħħal kelma bl-Ingliż f'nofs sentenza.",
    "Din il-paġna hija ġabra ta' affarijiet li niltaqgħu magħhom fil-ħajja ta' kuljum, li però sar iktar frekwenti li tintuża l-kelma bl-Ingliż biex nirreferu għalihom, avolja jeżisti l-kliem bil-Malti.",
  ],
  dictCategory: { "herbs-spices": "Ħwawar", "fruit-vegetables": "Frott u ħaxix", "around-the-house": "Id-dar", "animals-birds": "Annimali u għasafar", "fish-seafood": "Ħut u frott tal-baħar" }, // REVIEW
  dictCarousel: (name: string) => `${name}: il-kliem kollu`, // REVIEW
  dictSourceBody: SOURCES,

  // --- dizzjunarju: the book ---
  dictSubtitle: "Aqleb il-paġni jew fittex kelma.", // REVIEW
  dictSearch: "Fittex bil-Malti jew bl-Ingliż",
  dictRandom: "Kelma bl-addoċċ", // REVIEW
  dictPrev: "Paġna ta' qabel", // REVIEW
  dictNext: "Paġna li jmiss", // REVIEW
  dictJump: "Aqbeż għal ittra", // REVIEW
  dictLetter: (letter: string) => `Ittra ${letter}`, // REVIEW
  dictLevel: (n: number) => `Livell ${n} minn 5`, // REVIEW
  dictRoot: "għerq",
  dictEmptyTitle: "Ma sibniex din il-kelma", // REVIEW
  dictEmptyBody: "Il-qattus fittex paġna paġna. Ipprova kitba oħra.", // REVIEW
  dictRelated: "Kliem relatati",
  dictRelatedLoading: "Qed infittex kliem relatati…",
  dictDidYouMean: "Forsi ridt:", // REVIEW
  dictLoading: "Qed niftaħ id-dizzjunarju…", // REVIEW
  dictFrontBlurb: `Aktar minn ${WORD_TOTAL} kelma Maltija, mill-A saż-Z.`, // agreed with the user, 2026-12-23
  dictHowTitle: "Kif taqra kelma", // REVIEW
  dictSampleWord: "ktieb",
  dictSampleMeaning: "book; ledger",
  dictLegend: [
    ["n.", "nom"],
    ["n.m.", "nom maskil"],
    ["n.f.", "nom femminili"],
    ["n.pl.", "nom fil-plural"],
    ["v.", "verb"],
    ["aġġ.", "aġġettiv"],
    ["avv.", "avverbju"],
    ["num.", "numru"],
    ["pron.", "pronom"],
    ["prep.", "prepożizzjoni"],
    ["konġ.", "konġunzjoni"],
    ["interj.", "interjezzjoni"],
  ], // REVIEW
  dictLegendNotes: [
    ["Numru żgħir (1, 2)", "kliem miktub l-istess b'tifsira differenti."],
    ["pl. · f. · komp. · sing.", "forom oħra tal-kelma: plural, femminil, komparattiv, waħda minn kollettiv."],
    ["ark.", "kelma arkajka: m'għadhiex tintuża fil-ħajja ta' kuljum."],
    ["għerq", "l-ittri li minnhom tikber il-kelma."],
    ["Tikek", "minn 1 (kelma ta' kuljum) sa 5 (kelma rari)."],
  ], // REVIEW
  dictLegendSource: "It-tifsiriet huma bl-Ingliż: madwar nofshom minn Ġabra, il-bqija miżjuda għal Kelmtejn.",
  dictCatAlt: "Il-qattus ta' Kelmtejn",
  dictEnd: "It-Tmiem", // REVIEW
  // Themes, and the bookshelf of special books (prototype)
  dictThemes: "Temi", // REVIEW
  dictEveryday: "Ta' kuljum", // REVIEW
  dictOwnTheme: "+ Tema oħra", // REVIEW
  dictThemeAll: "Kollha", // REVIEW
  dictWordClass: "Tip ta' kelma", // REVIEW
  dictNouns: "Nomi", // REVIEW
  dictVerbs: "Verbi", // REVIEW
  dictAdjectives: "Aġġettivi", // REVIEW
  dictOwnPlaceholder: "eż. beach, sand, swimming", // REVIEW
  dictOwnHint: "Ikteb ftit kliem bl-Ingliż, mifrud b'virgoli: it-tifsiriet huma bl-Ingliż. L-ewwel darba jitniżżel mudell żgħir (madwar 25 MB).", // REVIEW
  dictOwnGo: "Agħżel", // REVIEW
  dictOwnLoading: "Qed jitniżżel…", // REVIEW
  dictOwnOff: "Ma setax jitniżżel il-mudell. Iċċekkja l-konnessjoni.", // REVIEW
  dictShelf: "Kotba oħra", // REVIEW
  dictShelfBlurb: "Il-kliem tad-dizzjunarju, miġbur b'mod ieħor.", // REVIEW
  dictMainCount: (n: number) => `${n.toLocaleString("en-GB")} kelma`, // REVIEW
  dictRootsTitle: "Il-Għeruq", // REVIEW
  dictRootsBlurb: "Il-kliem miġbur skont l-għerq: kull familja ta' kliem flimkien, minn kiteb għal ktieb u kittieb.", // REVIEW
  dictRootsCount: (n: number) => `${n.toLocaleString("en-GB")} kelma f'familji ta' kliem`, // REVIEW
  dictOldTitle: "Kliem antik", // REVIEW
  dictOldBlurb: "Kliem li m'għadux jintuża ta' kuljum. Għadu ktieb irqiq: se jikber.", // REVIEW
  dictOldCount: (n: number) => `${n} kelma`, // REVIEW
  dictBackToMain: "Lura għad-Dizzjunarju", // REVIEW
  // A word's own page (PILOT, 2026-12-19; labels proposed by Codex)
  wordMeanings: "It-tifsiriet", // REVIEW
  wordFamily: "Il-familja tal-għerq", // REVIEW
  wordOnSite: "Fuq Kelmtejn", // REVIEW
  wordOpenBook: "Iftaħ fil-ktieb", // REVIEW
  wordPrev: "Kelma ta' qabel", // REVIEW
  wordNext: "Kelma li jmiss", // REVIEW
  wordHandWritten: "Tifsira miżjuda għal Kelmtejn",
  wordArchaic: "kelma arkajka", // REVIEW
  wordFromEnglish: "mill-Ingliż", // REVIEW
  wordPlural: "plural", // REVIEW
  wordFeminine: "femminili",
  wordDate: (day: number, month: string, year: number) => `${day} ta' ${month} ${year}`, // REVIEW
  wordSay: "Kif tinqara", // REVIEW
  wordVerbalNoun: ["nom verbali ta' ", ""], // REVIEW (the words before and after the verb, which is a link)
  wordExample: "Eżempju minn Ġabra", // REVIEW
  wordOtherForms: "Forom oħra", // REVIEW
  wordVerb: "Il-verb", // REVIEW
  wordPast: "Passat", // REVIEW
  wordPresent: "Preżent", // REVIEW
  wordImperative: "Imperattiv", // REVIEW
  wordFuture: "Futur", // REVIEW
  wordPersons: { "p1 sg": "jien", "p2 sg": "inti", "p3 sg m": "hu", "p3 sg f": "hi", "p1 pl": "aħna", "p2 pl": "intom", "p3 pl": "huma" } as Record<string, string>, // REVIEW
  wordSameMeaning: "Bl-istess tifsira", // REVIEW
  wordNear: "Kliem relatati", // REVIEW (the user's wording, 2026-12-20)
  // word pages, site-wide (2026-12-20)
  wordCrumbs: "Fejn inti", // REVIEW (the breadcrumb trail's label for screen readers: "where you are")
  wordAround: "Fil-ktieb", // REVIEW (label of the previous / open in the book / next links)
  wordSpeltSame: "Kliem miktub l-istess", // REVIEW (from dictLegendNotes)
  // the A–Z index of every word, linked from every page's footer (2026-12-20)
  allWords: "Il-kliem kollu", // REVIEW ("all the words")
  wordGames: { kelma: "Kelma", sellum: "Sellum", gherq: "Għerq", fil: "Kobba" }, // the games' names (the word of the day is wordOfDayTitle)
  dictEndAlt: "Il-qattus rieqed fuq munzell kotba, b'marki ta' saqajh bil-linka mal-paġna.", // REVIEW
  dictCredit: SOURCES,
  // The Dizzjunarju's section on the home page
  homeDictBlurb: `Aktar minn ${WORD_TOTAL} kelma Maltija, bit-tifsira bl-Ingliż.`, // REVIEW
  homeDictGo: "Fittex", // REVIEW
  homeDictOpen: "Id-dizzjunarju sħiħ", // chosen by the user, 2026-12-23
  homeFullPage: "Il-paġna sħiħa", // REVIEW
  homeNone: "Ma sibna xejn. Ipprova kelma oħra.", // REVIEW
  homeNoneMore: "Fittex fid-dizzjunarju kollu", // REVIEW
  homeFailed: "Id-dizzjunarju ma nfetaħx. Ara l-konnessjoni u erġa' pprova.", // REVIEW
  homeSameRoot: "Mill-istess għerq", // REVIEW
  homeAlso: "Ukoll", // REVIEW
  homeGames: "Il-logħob tal-lum", // REVIEW
  gameOf: (i: number, n: number, name: string) => `Logħba ${i} minn ${n}: ${name}`, // REVIEW
  prevGame: "Il-logħba ta' qabel", // REVIEW
  nextGame: "Il-logħba li jmiss", // REVIEW
  gherqTodayRoot: (root: string) => `Illum: ${root}`, // REVIEW
  homeRecentWords: "Kliem ġdid fid-dizzjunarju", // REVIEW
  // --- the word test (/kemm-taf). The user read these lines on 2026-12-26; those marked REVIEW came after ---
  // the learners page and its reader
  homeMaltiAsk: "Qed titgħallem il-Malti?", // the user's idea in English, "Learning Maltese?"; they read this Maltese on 2026-12-26
  homeMaltiLink: "Ipprova l-Malti tiegħek", // the user's choice, 2026-12-26
  mlTitle: "Il-Malti tiegħek", // the user's yes, 2026-12-26
  rdTitle: "Aqra bil-Malti", // REVIEW
  rdInfo: "Ikteb sentenza bil-Malti.", // the user's words, 2026-12-26
  rdField: "Ikteb bil-Malti", // the user's words, 2026-12-26
  rdGo: "Aqra", // REVIEW
  rdPrivate: "Il-kitba tiegħek tibqa' fuq dan l-apparat.", // "il-kitba" instead of "it-test": the user, 2026-12-26
  rdEmpty: "L-ewwel ikteb xi ħaġa bil-Malti.", // the user's yes, 2026-12-26
  rdEdit: "Ibdel din il-kitba", // the user read it on 2026-12-26, and wanted one link here, not two
  rdYours: "Il-kitba tiegħek", // REVIEW
  rdCardEmpty: "Il-kelma li tagħfas tidher hawn.", // REVIEW
  rdPrev: "Il-kelma ta' qabel", // REVIEW
  rdNext: "Il-kelma li jmiss", // REVIEW
  rdMany: "Taqbel aktar minn kelma waħda. Din hija l-aktar probabbli:", // REVIEW
  rdOthers: (n: number) => (n === 1 ? "L-oħra" : `L-oħrajn (${n})`), // REVIEW
  rdSpelt: "Fid-dizzjunarju tinkiteb ftit differenti. Tista' tkun:", // REVIEW
  rdSimilar: "Mhix fid-dizzjunarju b'din l-ortografija. Dawn jistgħu jkunu kliem ieħor:", // REVIEW
  rdName: "Din tidher li hija isem. Id-dizzjunarju m'għandux ismijiet ta' nies jew postijiet.", // REVIEW
  rdNone: "Din il-kelma mhix fid-dizzjunarju, u għalhekk m'hemmx tifsira x'nuru.", // REVIEW
  rdFound: (n: number, total: number) => `Kliem li hemm fid-dizzjunarju: ${n} minn ${total}`, // REVIEW
  rdKeyMany: "taqbel aktar minn kelma waħda", // REVIEW
  rdKeyGuess: "kelma simili biss", // REVIEW
  rdKeyNone: "mhux fid-dizzjunarju", // REVIEW
  rdKeyName: "probabbilment ismijiet", // REVIEW
  rdTapped: "Kliem li għafast", // REVIEW
  rdWritten: (w: string) => `Is-soltu tinkiteb “${w}”`, // the user's yes, 2026-12-26
  rdNot: (meaning: string) => `Hawn tfisser “not ${meaning}”.`, // the user's yes, 2026-12-28
  rdEnds: (what: string) => `it-tarf iżid “${what}”`, // REVIEW
  rdKinds: { pl: "plural", f: "femminil", m: "maskil", one: "waħda minnhom", dual: "tnejn minnhom", coll: "it-tip kollu", comp: "aktar, l-aktar" }, // REVIEW
  rdTimes: { past: (who: string) => `${who}, fil-passat`, present: (who: string) => `${who}, fil-preżent`, order: () => "ordni" }, // REVIEW
  rdWho: { "1s": "jien", "2s": "inti", "3s": "hu jew hi", "3sm": "hu", "3sf": "hi", "1p": "aħna", "2p": "intom", "3p": "huma" }, // REVIEW
  rdOr: " jew ", // REVIEW
  wtTitle: "Kemm-il kelma Maltija taf?",
  wtTag: "50 kelma, xi wħud ivvintati.",
  wtIntro: "Se tara 50 kelma, waħda waħda. Xi wħud ivvintajniehom aħna, għalhekk agħżel “Nafha” biss meta tkun taf il-kelma. Iddum madwar żewġ minuti.",
  wtStart: "Ibda",
  wtYes: "Nafha",
  wtNo: "Ma nafhiex",
  wtUndo: "Erġa' lura",
  wtStop: "Ieqaf",
  wtOf: (i: number, n: number) => `${i} / ${n}`,
  wtAbout: "Bejn wieħed u ieħor taf",
  wtWords: "kelma",
  wtRange: (low: string, high: string) => `Mill-aktar probabbli bejn ${low} u ${high}`,
  wtLast: (n: string) => `L-aħħar darba: ${n}`,
  // after the figure, which stands large on its own: from 11 on, Maltese counts with -il and the singular
  wtFooled: (n: number) => (n === 1 ? "kelma ivvintata qarrqet bik." : n > 10 ? "-il kelma ivvintata qarrqu bik." : "kelmiet ivvintati qarrqu bik."), // REVIEW (over 10)
  wtOutOf: (n: number) => `Minn ${n}.`,
  wtLowered: "In-numru tiegħek naqas.",
  wtClean: "L-ebda kelma ivvintata ma qarrqet bik.",
  wtLost: "Għedt li taf wisq kliem ivvintat biex noħorġu numru. Erġa' pprova, u agħżel “Nafha” biss għal kliem li taf.",
  wtAgain: "Erġa' pprova",
  wtMissedTitle: "Kliem ġdid għalik",
  wtMissed: "Il-kliem veru li ma kontx taf, l-aktar komuni l-\u2060ewwel.",
  wtMetTitle: "Ġodda fil-ktieb tiegħek",
  wtMet: "Qabel ma kontx tafhom, u issa iva:",
  wtBook: "Il-ktieb tal-kliem tiegħek",
  wtRound: "Rawnd qasir",
  wtRoundInfo: "Rawnd qasir idum inqas minn minuta. Xi kliem li ma kontx taf jerġa' jidher, u bi kliem ġdid in-numru jsir aktar preċiż.",
  wtShare: "Aqsam ir-riżultat tiegħek",
  wtMessage: (n: string, fooled: number) => `Naf madwar ${n} kelma Maltija${fooled === 0 ? "" : fooled === 1 ? ", u kelma ivvintata qarrqet bija" : `, u ${fooled} kelmiet ivvintati qarrqu bija`}.`,
  wtKnown: (n: string) => `Taf madwar ${n} kelma`,
  wtBack: "Xi kliem li ma kontx taf jerġa' jidher.", // "taf": the user, 2026-12-26
  wtFailed: "Il-kliem ma nfetaħx. Ara l-konnessjoni u erġa' pprova.", // REVIEW
  dictEmptySuggest: "Taħseb li għandha tkun fil-ktieb? Issuġġeriha", // REVIEW
  wordReport: "Sibt żball?",
  suggestTitle: "Sibt żball jew kelma nieqsa?",
  suggestBlurb: "Id-dizzjunarju mhux komplut u jista' jkun fih l-\u2060iżbalji. Għidilna x'sibt u nirreveduh. Is-\u2060suġġerimenti huma anonimi.",
  suggestWord: "Kelma", // REVIEW
  suggestWordHint: "Bil-Malti", // REVIEW
  suggestDescription: "Deskrizzjoni", // REVIEW
  suggestDescriptionHint: "Mhux obbligatorju: x'inhu ħażin, xi tfisser, jew fejn smajtha",
  suggestSend: "Ibgħat", // REVIEW
  suggestSending: "Qed tintbagħat…", // REVIEW
  suggestThanks: (word: string) => `Grazzi! Ħadna nota ta' “${word}”.`, // REVIEW
  suggestAnother: "Issuġġerixxi kelma oħra", // REVIEW
  suggestError: "Ma ntbagħtitx. Iċċekkja l-konnessjoni u erġa' pprova.", // REVIEW
  suggestBusy: "Hemm ħafna suġġerimenti bħalissa. Erġa' pprova fi ftit minuti.", // REVIEW
  // --- Kobba, code name Fil (daily theme word search) ---
  filTagline: "Sib il-kliem moħbi tat-tema", // REVIEW
  filThemeLabel: "It-tema", // REVIEW
  filFound: (n: number, total: number) => `${n}/${total}`, // REVIEW
  filFoundAria: (n: number, total: number) => `Sibt ${n} minn ${counted(total, "kelmiet", "kelma")}`, // REVIEW
  filClear: "Ħassar", // REVIEW
  filConfirm: "Ikkonferma", // REVIEW
  filHint: "Ħjiel", // REVIEW
  filHintAria: (have: number, need: number) => `Ħjiel: ${Math.min(have, need)} minn ${need} kelmiet`, // REVIEW
  filHintShown: (n: number) => `Ħjiel: kelma ta' ${counted(n, "ittri", "ittra")}`, // REVIEW
  filTooShort: "Qasira wisq", // REVIEW
  filNotWord: "Mhix fil-lista", // REVIEW
  filAlready: "Diġà sibtha", // REVIEW
  filBonusList: (list: string) => `Kliem ieħor: ${list}`, // REVIEW
  filBonus: (w: string) => `${w}: mhux fit-tema, imma tgħodd għall-ħjiel`, // REVIEW
  filFoundWord: (w: string) => `${w} ✓`, // REVIEW
  filSelected: (w: string) => `Magħżula: ${w}`, // REVIEW
  filTileAria: (letter: string, row: number, col: number) => `${letter}, ringiela ${row}, kolonna ${col}`, // REVIEW
  filDone: "Prosit! Sibt il-kliem kollu.", // REVIEW
  filWordsTitle: "Il-kliem", // REVIEW
  filNoPuzzleTitle: "Għad m'hemmx puzzle", // REVIEW
  filNoPuzzleBody: "L-ewwel Kobba toħroġ dalwaqt.", // REVIEW
  filHelpIntro: "Puzzle ġdid kuljum: 48 ittra, u kull waħda tagħmel parti minn kelma tat-tema. Sib il-kliem kollu.",
  filHelpTrace: "Għaddi subgħajk minn ittra għal oħra ħdejha (anki dijagonali), jew agħfas l-ittri waħda waħda u mbagħad Ikkonferma. Biex tmur lura, għaddi subgħajk fuq l-ittra ta' qabel.",
  filHelpHints: "Kull 2 kelmiet oħra ta' 4 ittri jew aktar li ma jagħmlux parti mit-tema jimlew il-buttuna Ħjiel. Il-ħjiel jimmarka l-ittri ta' kelma.", // REVIEW
  filHelpLetters: "GĦ u IE jieħdu żewġ kaxxi, bħal f'Kelma.", // REVIEW
  // --- Game history (/storja), added 2026-12-13 ---
  historyTitle: "L-istorja tiegħek", // REVIEW
  historyStreaks: "Jiem wara xulxin", // REVIEW
  historySummary: (days: number, words: number) => `${days === 1 ? "Jum wieħed" : days === 2 ? "Jumejn" : counted(days, "ijiem", "jum")} lgħabt · ${words === 1 ? "kelma waħda" : words === 2 ? "żewġ kelmiet" : counted(words, "kelmiet", "kelma")} rajt`, // REVIEW
  historyEmpty: "L-istorja tibda mal-ewwel logħba tiegħek. Ir-riżultati jinżammu fuq dan il-mowbajl jew kompjuter biss.", // REVIEW
  historyWeekdays: ["T", "T", "E", "Ħ", "Ġ", "S", "Ħ"], // REVIEW: It-Tnejn … Il-Ħadd
  historyPrevMonth: "Ix-xahar ta' qabel", // REVIEW
  historyNextMonth: "Ix-xahar ta' wara", // REVIEW
  historyPrevDay: "Il-jum ta' qabel", // REVIEW
  historyNextDay: "Il-jum ta' wara", // REVIEW
  historyToday: "Illum", // REVIEW
  historyKeyDone: "lesta", // REVIEW
  historyKeyTried: "ipprovajt",
  historyKeyNone: "ma lgħabtx", // REVIEW
  historyDayAria: (date: string, games: string) => `${date}: ${games || "ma lgħabtx"}`, // REVIEW
  historyNotPlayed: "Ma lgħabtx", // REVIEW
  historyNoPuzzle: "Dakinhar ma kienx hemm logħba.",
  historyHidden: "Il-kliem jidher meta tlesti.", // REVIEW
  historyPlay: "Ilgħab", // REVIEW
  historyKelmaWon: (n: number) => `Qtajtha f'${n}`, // REVIEW
  historyKelmaLost: "Ma qtajthiex",
  historySellumWon: (lives: number) => `Wasalt · ${lives} ${lives === 1 ? "ħajja" : "ħajjiet"}`, // REVIEW
  historySellumLost: "Ma wasaltx", // REVIEW
  historyGherq: (found: number, total: number) => `${found} minn ${total}`, // REVIEW
  historyGherqRevealed: "Rajt it-tweġibiet", // REVIEW
  historyFilSolved: "Lesta", // REVIEW
  historyFilPart: (found: number, total: number) => `${found} minn ${total}`, // REVIEW
  historySellumRoute: "Triq waħda:", // REVIEW
  historyShowAll: (n: number) => `Uri kollha (${n})`, // REVIEW
  historyShowFewer: "Uri inqas", // REVIEW
  historyIosTip: "Fuq l-iPhone, żid Kelmtejn mal-iskrin ewlieni (Share → Add to Home Screen): Safari jħassar l-istorja ta' siti li ma tiftaħx għal ġimgħa.", // REVIEW

  // --- The listen button (SayButton), added 2026-12-25 ---
  say: (w: string) => `Isma' "${w}" (leħen tal-kompjuter)`, // REVIEW
  sayFailed: "Il-ħoss ma ħadimx. Erġa' pprova.",

  // --- My words (/kliemi): the words a reader has saved, added 2026-12-24 ---
  myTitle: "Kliemi", // REVIEW
  myKeep: (w: string) => `Żomm ${w} fi Kliemi`, // REVIEW
  myDrop: (w: string) => `Neħħi ${w} minn Kliemi`, // REVIEW
  myRemoved: "Tneħħiet",
  myUndo: "Erġa' żommha", // REVIEW
  myTurn: "Agħfas il-karta biex iddawwarha", // REVIEW
  myPrev: "Il-kelma ta' qabel", // REVIEW
  myNext: "Il-kelma li jmiss", // REVIEW
  myFirst: ["Malti l-ewwel", "Ingliż l-ewwel"], // REVIEW: which side of the card is up
  myList: "Il-kliem li żammejt", // REVIEW
  myEmpty: "Għad m'hawn xejn", // REVIEW
  myEmptyBody: "Agħfas iż-żigarella ħdejn kelma fid-Dizzjunarju, u ssibha hawn.", // REVIEW
  myGone: "Din il-kelma m'għadhiex fid-Dizzjunarju.", // REVIEW
  myDevice: "Kliemek jinżammu fuq dan il-mowbajl jew kompjuter biss.", // REVIEW (the last words as in historyEmpty)
  myIosTip: "Fuq l-iPhone, żid Kelmtejn mal-iskrin ewlieni (Share → Add to Home Screen): Safari jħassar il-kliem li żżomm f'siti li ma tiftaħx għal ġimgħa.", // REVIEW
};
