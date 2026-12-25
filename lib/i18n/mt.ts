/**
 * Maltese UI copy — DRAFT. Every string needs a native-speaker review before launch.
 * Game words and glosses are never translated and never live here.
 */
export const mt = {
  // --- meta ---
  siteTagline: "Dizzjunarju tal-Malti u logħob, kuljum", // REVIEW (until 2026-12-23 the user's "Logħob bil-Malti, kuljum")
  doneForToday: "Lest għal-lum!", // REVIEW
  aboutLink: "Dwar Kelmtejn", // REVIEW
  contactLabel: "Kuntatt:", // REVIEW
  newGamesIn: "Logħob ġdid fi", // REVIEW
  siteDescription: "Dizzjunarju Malti–Ingliż b'xejn, u logħob tal-kliem bil-Malti kuljum: Kelma, Sellum, Għerq u Kobba.", // REVIEW
  // one search-result description per page (meta description), 110–160 characters
  seoDescriptions: {
    home: "Dizzjunarju Malti–Ingliż b'xejn ta' aktar minn 18,000 kelma, flimkien ma' logħob tal-kliem bil-Malti kuljum: Kelma, Sellum, Għerq u Kobba.", // REVIEW
    kelma: "Aqta' l-kelma Maltija tal-lum b'ħames ittri f'sitt tentattivi. Kelma ġdida kuljum, bit-tifsira tagħha bl-Ingliż meta tispiċċa.", // REVIEW
    how: "Kif tilgħab Kelma: x'ifissru l-kuluri tal-kaxxi, l-ittri doppji, u l-ittri Maltin GĦ u IE, li jieħdu żewġ kaxxi.", // REVIEW
    sellum: "Itla' minn kelma Maltija għal oħra f'erba' tarġiet, billi tibdel ittra waħda kull darba. Sellum ġdid kuljum, b'tliet ħajjiet.", // REVIEW
    sellumHow: "Kif taħdem Sellum: kif tikteb kelma, kif jaħdmu l-ħajjiet, u għaliex ħafna drabi hemm aktar minn triq waħda biex tasal.", // REVIEW
    gherq: "Sib il-kliem Malti li jikber minn għerq ta' tliet konsonanti, bħal K-T-B: kiteb, ktieb, kittieb. Għerq ġdid kuljum, b'punti u stilel.", // REVIEW
    gherqHow: "Kif taħdem Għerq: x'inhu għerq, liema kliem jgħodd, kif tiġbor il-punti u l-istilel, u kif jaħdmu l-ħjiliet.", // REVIEW
    fil: "Sib il-kliem Malti moħbi fil-grilja fuq it-tema tal-lum, fejn kull ittra tagħmel parti minn kelma. Kobba ġdida kuljum.", // REVIEW
    dizzjunarju: "Dizzjunarju Malti–Ingliż b'aktar minn 18,000 kelma, il-biċċa l-kbira minn Ġabra. Fittex bil-Malti jew bl-Ingliż, u ara l-għeruq u l-forom ta' kull kelma.", // REVIEW
    about: "Kif sar id-dizzjunarju ta' Kelmtejn u minn fejn ġej, l-idea wara kull logħba, u min hu wara s-sit.", // REVIEW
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
  settingsAria: "Issettjar", // REVIEW
  close: "Agħlaq", // REVIEW

  // --- home ---
  tagline: "6 tentattivi biex taqta' kelma b'ħames ittri", // REVIEW
  doneToday: "lesta llum", // REVIEW
  wordOfDayTitle: "Kelma tal-llum", // REVIEW (spelling as requested; standard would be "tal-lum")

  // --- game ---
  notEnough: "Mhux biżżejjed ittri", // REVIEW (wording from the user, 2026-12-10)
  notInList: "Mhux fil-lista", // REVIEW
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
  noPuzzleAfterBody: "Qed inħejju l-kelmiet li jmiss. Erġa' ara għada.", // REVIEW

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
  emptyStatsBody: "Hawn tara kemm rbaħt, is-sekwenza tiegħek u kemm-il tentattiv ħadt.", // REVIEW

  // --- settings ---
  settingsTitle: "Issettjar", // REVIEW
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
  howPlayBody: "Għandek 6 tentattivi biex taqta' kelma Maltija ta' ħames ittri. Wara kull tentattiv, il-kaxxi jinbidlu kulur biex juruk kemm qrib inti.", // REVIEW
  howExampleCorrect: "Il-B tinsab fil-kelma u fil-post it-tajjeb.", // REVIEW
  howExamplePresent: "Il-M tinsab fil-kelma, imma mhux f'dan il-post.", // REVIEW
  howExampleAbsent: "Il-O mhix fil-kelma xejn.", // REVIEW
  howDoublesTitle: "Ittri doppji", // REVIEW
  howDoublesBody: "Ittra tixgħel daqs kemm hemm kopji tagħha fil-kelma. Jekk tikteb żewġ A u l-kelma għandha A waħda biss, waħda biss tieħu l-kulur; l-oħra tibqa' griża.", // REVIEW
  howDoublesExample: "Jekk il-kelma hi SODDA, DAWRA tieħu A waħda biss: dik fil-post it-tajjeb. Id-D tixgħel isfar għax SODDA fiha D.", // REVIEW
  howLettersTitle: "L-ittri Maltin", // REVIEW
  howLettersDigraphs: "GĦ u IE jieħdu żewġ kaxxi: waħda għal kull ittra.", // REVIEW
  howLettersKeys: "Ġ, Ħ, Ż u Ċ tinsabhom fuq it-tastiera tal-iskrin, ħdejn l-ittri mingħajr tikka.", // REVIEW
  howLettersPhysical: "Fuq tastiera fiżika, jekk tikteb C toħroġ Ċ, għax il-Malti m'għandux C. Għal Ġ, Ħ u Ż uża t-tastiera tal-iskrin jew tastiera bil-layout Malti.", // REVIEW
  howDailyTitle: "Kelma ġdida kuljum", // REVIEW
  howDailyBody: "Il-kelma tinbidel f'nofsillejl, ħin Malta, u hi l-istess għal kulħadd.", // REVIEW
  howSourceTitle: "Id-dizzjunarju", // REVIEW
  howSourceBody: "Il-biċċa l-kbira tal-kliem u t-tifsiriet ġejjin minn Ġabra, il-lessiku Malti miftuħ tal-Università ta' Malta. Il-bqija nstab f'testi Maltin oħra, u t-tifsiriet tiegħu nkitbu bl-idejn.", // REVIEW
  howSourceLink: "Ġabra fuq GitHub", // REVIEW

  // --- Sellum (word ladder) ---
  sellumTagline: "Inżel is-sellum: ittra waħda kull darba", // REVIEW
  sellumPlay: "Ilgħab", // REVIEW
  changeOne: "Biddel ittra waħda biss", // REVIEW
  alreadyUsed: "Din diġà użajtha", // REVIEW
  deadEnd: "Kelma tajba, imma ma twasslekx", // REVIEW
  livesLeft: (n: number) => (n === 0 ? "Ma fadallek l-ebda ħajja" : n === 1 ? "Ħajja waħda fadal" : `${n} ħajjiet fadal`), // REVIEW
  lifeLost: (n: number) => (n === 0 ? "Tlift l-aħħar ħajja." : n === 1 ? "Tlift ħajja. Ħajja waħda fadal." : `Tlift ħajja. ${n} ħajjiet fadal.`), // REVIEW
  floorOf: (n: number, total: number) => `Ringiela ${n} minn ${total}`, // REVIEW
  galleryLocked: (i: number, letter: string) => `Ittra ${i}: ${letter}`, // REVIEW
  galleryClosed: "vojta", // REVIEW
  inPlace: "f'postha", // REVIEW
  wordAccepted: (w: string, row: number) => `${w}, tajba. Ringiela ${row}.`, // REVIEW
  sellumWon: "Prosit!", // REVIEW
  sellumLost: "Ir-rotta kienet…", // REVIEW
  yourLadder: "Is-sellum tiegħek", // REVIEW
  routesCount: (n: number) => `Kien hemm ${n} rotot`, // REVIEW
  otherRoute: "Rotta li ma ħadtx", // REVIEW
  formOf: (x: string) => `forma ta' ${x}`, // REVIEW
  playKelma: "Ilgħab Kelma", // REVIEW
  livesDist: "Riżultati", // REVIEW
  livesLost: "Tlift", // REVIEW
  sellumHelpIntro: "Mill-kelma ta' fuq sal-kelma t'isfel f'4 tarġiet. F'kull tarġa biddel ittra waħda għall-ittra tal-kelma t'isfel f'dak il-post.", // REVIEW
  sellumHelpEdit: "Ikteb il-kelma sħiħa, li tibdel ittra waħda biss mill-kelma ta' fuqha, u agħfas IKTEB.", // REVIEW
  sellumHelpLives: "Għandek 3 ħajjiet. Kelma li mhix fil-lista, jew kelma tajba li ma twasslekx, tiħdlok ħajja.", // REVIEW
  sellumHelpGreen: "Ittra ħadra tfisser li diġà qiegħda f'postha fil-kelma t'isfel.", // REVIEW
  sellumHowTitle: "Kif taħdem Sellum", // REVIEW
  sellumHowIntro: "Kuljum ikollok kelma fuq nett u kelma isfel nett. Mur minn waħda għall-oħra f'4 tarġiet eżatt, u f'kull tarġa biddel ittra waħda biss. Iż-żewġ kelmiet huma differenti f'4 postijiet, allura kull tarġa tqiegħed waħda mill-ittri tal-kelma t'isfel f'postha: qatt m'għandek bżonn ittra li m'għandhiex. Kull kelma li tuża trid tkun kelma Maltija.", // REVIEW
  sellumHowExample: "Eżempju: kull ringiela tibdel ittra waħda minn ta' fuqha.", // REVIEW
  sellumHowEditTitle: "Kif tikteb kelma", // REVIEW
  sellumHowEdit: "Kull ringiela tibda vojta. Ikteb il-kelma sħiħa, bl-istess ittri tal-kelma ta' fuqha ħlief waħda, u agħfas IKTEB. ⌫ tħassar l-aħħar ittra. Jekk tbiddel l-ebda ittra jew aktar minn waħda, il-ringiela titħawwad u ma titlifx ħajja.", // REVIEW
  sellumHowLivesTitle: "Il-ħajjiet", // REVIEW
  sellumHowLivesSlip: "Tbiddel l-ebda ittra, jew aktar minn waħda, jew terġa' tuża kelma: ma titlifx ħajja, erġa' pprova.", // REVIEW
  sellumHowLivesWord: "Kelma li mhix fil-lista: titlef ħajja.", // REVIEW
  sellumHowLivesDead: "Kelma tajba imma li minnha ma tistax tasal fit-tarġiet li fadal: titlef ħajja.", // REVIEW
  sellumHowLivesEnd: "Jekk titlef it-3 ħajjiet, il-logħba tispiċċa u naraw rotta sħiħa.", // REVIEW
  sellumHowRoutesTitle: "Aktar minn triq waħda", // REVIEW
  sellumHowRoutes: "Ma hemmx tweġiba waħda. Kull puzzle għandu mill-inqas 2 rotot, u kull rotta li taħdem tgħodd. Fl-aħħar naraw kemm kien hemm rotot.", // REVIEW
  sellumHowGreen: "Wara kull kelma, l-ittri li diġà qegħdin f'posthom fil-kelma t'isfel isiru ħodor, b'linja taħthom.", // REVIEW

  // --- Għerq (root words) ---
  gherqTagline: "Sib il-kliem kollu li jikber mill-għerq", // REVIEW
  gherqTypePrompt: "Ikteb kelma…", // REVIEW
  startedToday: "bdejt illum", // REVIEW
  alreadyFound: "Diġà sibtha", // REVIEW
  notFromRoot: "Mhux minn dan l-għerq", // REVIEW
  checkingWord: "Qed niċċekkja…", // REVIEW
  gherqCheckFailed: "Ma stajniex niċċekkjaw il-kelma. Aġġorna l-paġna: il-kliem li sibt jibqa' miżmum.", // REVIEW
  pointsOf: (e: number, t: number) => `${e} / ${t} punti`, // REVIEW
  bonusFound: "Kelma bonus! Ħarruba oħra fuq is-siġra", // REVIEW
  bonusTitle: "Kliem bonus", // REVIEW
  showBonus: "Uri l-kliem bonus", // REVIEW
  keepPlaying: "Kompli ilgħab", // REVIEW
  bonusLeft: (n: number) => (n === 1 ? "Fadlet kelma bonus oħra: sibha fil-logħba." : `Fadal ${n} kliem bonus: sibhom fil-logħba.`), // REVIEW
  gherqBonusRoundBody: (root: string) => `Kliem rari minn ${root}. Mhux meħtieġ: kull kelma li ssib iżżid ħarruba mas-siġra.`, // REVIEW
  gherqBonusRoundTitle: "Ħames stilel! Issa l-kliem bonus.", // REVIEW
  bonusCluesTitle: (found: number, total: number) => `Kliem bonus: ${found} / ${total} misjuba`, // REVIEW
  podsAria: (found: number, total: number) => `Ħarrub: sibt ${found} minn ${total}`, // REVIEW
  nextStar: (n: number) => (n === 1 ? "Stilla oħra b'punt wieħed" : `Stilla oħra fi ${n} punti`), // REVIEW
  firstStar: "Sib kelma għall-ewwel stilla", // REVIEW
  allStars: "Sibt il-kliem kollu!", // REVIEW
  starsOf: (n: number) => (n === 1 ? "Stilla waħda minn 5" : `${n} stilel minn 5`), // REVIEW
  cluesTitle: (found: number, total: number) => `Tifsiriet: ${found} / ${total} misjuba`, // REVIEW
  clueAria: (len: number, hint: { position: number; letter: string } | null) => (hint ? `Kelma ta' ${len} ittri; l-ittra numru ${hint.position} hija ${hint.letter}` : `Kelma ta' ${len} ittri`), // REVIEW
  hint: "Ħjiel", // REVIEW
  hintNone: "M'hemmx aktar ħjiliet", // REVIEW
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
  gherqAfterBody: "Qed inħejju l-għeruq li jmiss. Erġa' ara għada.", // REVIEW
  gherqNewRootReady: "L-għerq il-ġdid lest", // REVIEW
  giveUp: "Ċedi", // REVIEW
  giveUpConfirm: "Żgur? Tara l-kliem kollu u l-logħba tal-lum tieqaf hawn. L-istilel li ksibt jibqgħu.", // REVIEW
  giveUpYes: "Iva, uri kollox", // REVIEW
  cancel: "Le, nibqa' nilgħab", // REVIEW
  wordFound: (w: string, gloss: string, p: number) => `${w}: ${gloss}. ${p === 1 ? "Punt wieħed" : `${p} punti`}.`, // REVIEW
  pointsAria: (p: number) => (p === 1 ? "punt wieħed" : `${p} punti`), // REVIEW
  missed: "ma sibtiex", // REVIEW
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
  gherqHelpFree: "Tweġibiet ħżiena ma jiswewx xejn, u tista' terġa' tiġi aktar tard illum.", // REVIEW
  gherqHowTitle: "Kif taħdem Għerq", // REVIEW
  gherqHowRootTitle: "X'inhu għerq?", // REVIEW
  gherqHowRoot: "Ħafna kliem Malti jikber minn għerq, normalment ta' tliet konsonanti. Mill-għerq K-T-B jiġu KITEB, KTIEB, KITBA u KITTIEB. Kuljum ikollok għerq wieħed, u trid issib kemm tista' kliem li jikber minnu.", // REVIEW
  gherqHowExample: "Il-familja ta' K-T-B: kull kelma b'tifsirtha u l-punti tagħha.", // REVIEW
  gherqHowCountsTitle: "X'jgħodd", // REVIEW
  gherqHowCounts: "Kliem kif jidher fid-dizzjunarju biss: nomi, aġġettivi u verbi. KITEB jgħodd; KTIBT u JIKTEB ma jgħoddux, għax huma forom oħra tal-verb. Spelling alternattiv jgħodd bħala l-istess kelma.", // REVIEW
  gherqHowPointsTitle: "Punti u stilel", // REVIEW
  gherqHowPoints1: "Kliem komuni: punt wieħed", // REVIEW
  gherqHowPoints2: "Kliem inqas komuni: 2 punti", // REVIEW
  gherqHowPoints3: "Kliem rari ħafna: bonus. Ma jgħoddx għall-istilel, imma kull wieħed iżid ħarruba mas-siġra. It-tifsiriet tiegħu jidhru wara l-ħames stilla.", // REVIEW
  gherqHowStars: "L-ewwel kelma tagħtik stilla. Imbagħad tieħu stilla oħra meta tilħaq 25%, 50% u 75% tal-punti, u l-ħames stilla meta ssib il-kliem kollu li mhuwiex bonus.", // REVIEW
  gherqHowHintsTitle: "Ħjiliet", // REVIEW
  gherqHowHints: "It-tifsira ta' kull kelma tidher mill-bidu, b'kaxxa għal kull ittra. Il-buttuna Ħjiel timla ittra waħda ta' kelma: l-ewwel waħda li mhix ittra tal-għerq, għax dawk diġà tarahom. Il-ħjiliet jibdew mill-kelma l-aktar faċli u qasira. Tista' tużahom kemm trid; jingħaddu fir-riżultat.", // REVIEW
  gherqHowGiveUpTitle: "Ċedi", // REVIEW
  gherqHowGiveUp: "Ċedi juri l-familja kollha, bil-kliem li ma sibtx immarkat. L-istilel li ksibt jibqgħu. Jekk ma ċċedix, tista' tieqaf u terġa' tiġi aktar tard illum.", // REVIEW
  gherqHowFree: "Tweġibiet ħżiena ma jiswewx xejn: m'hemmx ħajjiet u lanqas limitu ta' ħin.", // REVIEW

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
  dictSourceBody: "Il-biċċa l-kbira tal-kliem u t-tifsiriet ġejjin minn Ġabra, il-lessiku Malti miftuħ tal-Università ta' Malta. Il-bqija nstab f'testi Maltin oħra u ġie ċċekkjat bl-idejn, bit-tifsiriet miktuba bl-idejn.", // REVIEW

  // --- dizzjunarju: the book ---
  dictSubtitle: "Aqleb il-paġni jew fittex kelma.", // REVIEW
  dictSearch: "Fittex kelma", // REVIEW
  dictRandom: "Kelma bl-addoċċ", // REVIEW
  dictPrev: "Paġna ta' qabel", // REVIEW
  dictNext: "Paġna li jmiss", // REVIEW
  dictJump: "Aqbeż għal ittra", // REVIEW
  dictLetter: (letter: string) => `Ittra ${letter}`, // REVIEW
  dictLevel: (n: number) => `Livell ${n} minn 5`, // REVIEW
  dictRoot: "għerq",
  dictEmptyTitle: "Ma sibniex din il-kelma", // REVIEW
  dictEmptyBody: "Il-qattus fittex paġna paġna. Ipprova kitba oħra.", // REVIEW
  dictRelated: "Kliem relatat", // REVIEW
  dictRelatedLoading: "Qed infittex kliem relatat…", // REVIEW
  dictDidYouMean: "Forsi ridt:", // REVIEW
  dictLoading: "Qed niftaħ id-dizzjunarju…", // REVIEW
  dictFrontBlurb: "Aktar minn 18,000 kelma Maltija, mill-A saż-Z.", // agreed with the user, 2026-12-23
  dictHowTitle: "Kif taqra kelma", // REVIEW
  dictSampleWord: "ktieb",
  dictSampleMeaning: "book; ledger",
  dictLegend: [
    ["n.", "nom"],
    ["n.m.", "nom maskil"],
    ["n.f.", "nom femminil"],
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
  dictLegendSource: "It-tifsiriet huma bl-Ingliż, l-aktar minn Ġabra; xi wħud miktuba bl-idejn.", // REVIEW
  dictCatAlt: "Il-qattus ta' Kelma", // REVIEW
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
  wordHandWritten: "Tifsira miktuba bl-idejn minn Kelmtejn", // REVIEW
  wordArchaic: "kelma arkajka", // REVIEW
  wordFromEnglish: "mill-Ingliż", // REVIEW
  wordPlural: "plural", // REVIEW
  wordFeminine: "femminil", // REVIEW
  wordDate: (day: number, month: string, year: number) => `${day} ta' ${month} ${year}`, // REVIEW
  wordSay: "Kif tinqara", // REVIEW
  wordVerbalNoun: ["nom verbali ta' ", ""], // REVIEW (the words before and after the verb, which is a link)
  wordExample: "Eżempju minn Ġabra", // REVIEW
  wordOtherForms: "Forom oħra", // REVIEW
  wordVerb: "Il-verb", // REVIEW
  wordPast: "Passat", // REVIEW
  wordPresent: "Preżent", // REVIEW
  wordImperative: "Imperattiv", // REVIEW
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
  dictCredit: "Il-biċċa l-kbira tal-kliem u t-tifsiriet minn Ġabra, Università ta' Malta; il-bqija minn testi Maltin oħra, bit-tifsiriet miktuba bl-idejn.", // REVIEW
  // The Dizzjunarju's section on the home page
  homeDictBlurb: "Aktar minn 18,000 kelma Maltija, bit-tifsira bl-Ingliż.", // REVIEW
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
  dictEmptySuggest: "Taħseb li għandha tkun fil-ktieb? Issuġġeriha", // REVIEW
  suggestTitle: "Sibt kelma nieqsa?",
  suggestBlurb: "Id-dizzjunarju mhux komplut. Għidilna xi kliem sibt neqsin u nirriveduhom. Is-suġġerimenti huma anonimi.",
  suggestWord: "Kelma", // REVIEW
  suggestWordHint: "Bil-Malti", // REVIEW
  suggestDescription: "Deskrizzjoni", // REVIEW
  suggestDescriptionHint: "Mhux obbligatorju: xi tfisser, jew fejn smajtha", // REVIEW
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
  filFoundAria: (n: number, total: number) => `Sibt ${n} minn ${total} kelmiet`, // REVIEW
  filClear: "Ħassar", // REVIEW
  filConfirm: "Ikkonferma", // REVIEW
  filHint: "Ħjiel", // REVIEW
  filHintAria: (have: number, need: number) => `Ħjiel: ${Math.min(have, need)} minn ${need} kelmiet`, // REVIEW
  filHintShown: (n: number) => `Ħjiel: kelma ta' ${n} ittri`, // REVIEW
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
  filHelpIntro: "Puzzle ġdid kull jum: 48 ittra, u kull waħda tagħmel parti minn kelma tat-tema. Sib il-kliem kollu.", // REVIEW
  filHelpTrace: "Kebbeb minn ittra għal oħra ħdejha (anki dijagonali), jew agħfas l-ittri waħda waħda u mbagħad Ikkonferma. Biex tmur lura, kebbeb fuq l-ittra ta' qabel.", // REVIEW
  filHelpHints: "Kull 2 kelmiet oħra ta' 4 ittri jew aktar li ma jagħmlux parti mit-tema jimlew il-buttuna Ħjiel. Il-ħjiel jimmarka l-ittri ta' kelma.", // REVIEW
  filHelpLetters: "GĦ u IE jieħdu żewġ kaxxi, bħal f'Kelma.", // REVIEW
  // --- Game history (/storja), added 2026-12-13 ---
  historyTitle: "L-istorja tiegħek", // REVIEW
  historyStreaks: "Jiem wara xulxin", // REVIEW
  historySummary: (days: number, words: number) => `${days === 1 ? "Jum wieħed" : days === 2 ? "Jumejn" : days <= 10 ? `${days} ijiem` : `${days} jum`} lgħabt · ${words === 1 ? "kelma waħda" : words === 2 ? "żewġ kelmiet" : words <= 10 ? `${words} kelmiet` : `${words} kelma`} rajt`, // REVIEW
  historyEmpty: "L-istorja tibda mal-ewwel logħba tiegħek. Ir-riżultati jinżammu fuq dan il-mowbajl jew kompjuter biss.", // REVIEW
  historyWeekdays: ["T", "T", "E", "Ħ", "Ġ", "S", "Ħ"], // REVIEW: It-Tnejn … Il-Ħadd
  historyPrevMonth: "Ix-xahar ta' qabel", // REVIEW
  historyNextMonth: "Ix-xahar ta' wara", // REVIEW
  historyPrevDay: "Il-jum ta' qabel", // REVIEW
  historyNextDay: "Il-jum ta' wara", // REVIEW
  historyToday: "Illum", // REVIEW
  historyKeyDone: "lesta", // REVIEW
  historyKeyTried: "ippruvajt", // REVIEW
  historyKeyNone: "ma lgħabtx", // REVIEW
  historyDayAria: (date: string, games: string) => `${date}: ${games || "ma lgħabtx"}`, // REVIEW
  historyNotPlayed: "Ma lgħabtx", // REVIEW
  historyNoPuzzle: "Ma kienx hemm logħba dan il-jum.", // REVIEW
  historyHidden: "Il-kliem jidher meta tlesti.", // REVIEW
  historyPlay: "Ilgħab", // REVIEW
  historyKelmaWon: (n: number) => `Qtajtha f'${n}`, // REVIEW
  historyKelmaLost: "Ma qtajtiex", // REVIEW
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
  sayFailed: "Il-ħoss ma nfetaħx. Erġa' pprova.", // REVIEW

  // --- My words (/kliemi): the words a reader has saved, added 2026-12-24 ---
  myTitle: "Kliemi", // REVIEW
  myKeep: (w: string) => `Żomm ${w} fi Kliemi`, // REVIEW
  myDrop: (w: string) => `Neħħi ${w} minn Kliemi`, // REVIEW
  myRemoved: "Neħħejt", // REVIEW: "Neħħejt qalb"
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
