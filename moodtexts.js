// Rytm: the texts of the mood palette (31.12.2026). Made by build/tools/mood/build.py from the .txt files there — change those, not this file.
// feelings: 4 quarters (Y high energy + pleasant, G calm + pleasant, R high energy + unpleasant, B low energy + unpleasant), each 6 rows (energy) × 6 columns (pleasantness): [name, family, what it means]
(function (g) {
  "use strict";
  const T = {
 "feel": {
  "Y": [
   [
    "zaskoczenie",
    "zag",
    "coś poszło inaczej, niż zakładasz"
   ],
   [
    "adrenalina",
    "eks",
    "ciało gotowe do działania w sekundę"
   ],
   [
    "poruszenie",
    "eks",
    "coś mocno zadziałało na emocje"
   ],
   [
    "ekscytacja",
    "eks",
    "nie możesz się czegoś doczekać"
   ],
   [
    "ekstaza",
    "rad",
    "radość, która wypełnia wszystko"
   ],
   [
    "euforia",
    "rad",
    "bardzo mocna, krótka fala szczęścia"
   ],
   [
    "pobudzenie",
    "eks",
    "dużo energii, która szuka ujścia"
   ],
   [
    "mobilizacja",
    "eks",
    "zbierasz siły, bo to ważne"
   ],
   [
    "zapał",
    "eks",
    "chcesz zacząć od razu"
   ],
   [
    "entuzjazm",
    "eks",
    "wciąga cię to, co robisz"
   ],
   [
    "zachwyt",
    "rad",
    "coś jest piękne albo niezwykłe"
   ],
   [
    "uniesienie",
    "rad",
    "wszystko wydaje się możliwe"
   ],
   [
    "determinacja",
    "dum",
    "nie odpuścisz, nawet gdy jest trudno"
   ],
   [
    "energia",
    "eks",
    "siła do działania, bez napięcia"
   ],
   [
    "odwaga",
    "dum",
    "działasz mimo strachu"
   ],
   [
    "fascynacja",
    "cie",
    "nie możesz przestać o tym myśleć"
   ],
   [
    "triumf",
    "dum",
    "udało się coś trudnego"
   ],
   [
    "szczęście",
    "rad",
    "jest dobrze i to czujesz"
   ],
   [
    "zaciekawienie",
    "cie",
    "coś przyciąga uwagę"
   ],
   [
    "skupienie",
    "cie",
    "cała uwaga w jednym miejscu"
   ],
   [
    "motywacja",
    "eks",
    "wiesz, po co to robisz"
   ],
   [
    "inspiracja",
    "cie",
    "nowy pomysł aż prosi o działanie"
   ],
   [
    "duma",
    "dum",
    "cenisz to, co udało się zrobić"
   ],
   [
    "radość",
    "rad",
    "lekkie, ciepłe „jest super”"
   ],
   [
    "czujność",
    "cie",
    "zauważasz wszystko dookoła"
   ],
   [
    "figlarność",
    "rad",
    "masz ochotę żartować i się bawić"
   ],
   [
    "rozbawienie",
    "rad",
    "coś naprawdę cię śmieszy"
   ],
   [
    "pewność siebie",
    "dum",
    "wierzysz, że dasz radę"
   ],
   [
    "olśnienie",
    "cie",
    "nagle wszystko układa się w całość"
   ],
   [
    "zakochanie",
    "bli",
    "ktoś zajmuje prawie wszystkie myśli"
   ],
   [
    "ciekawość",
    "cie",
    "chcesz wiedzieć więcej"
   ],
   [
    "gotowość",
    "dum",
    "możesz zaczynać"
   ],
   [
    "optymizm",
    "nad",
    "zakładasz, że pójdzie dobrze"
   ],
   [
    "wesołość",
    "rad",
    "dobry humor bez powodu"
   ],
   [
    "nadzieja",
    "nad",
    "widzisz drogę do czegoś dobrego"
   ],
   [
    "miłość",
    "bli",
    "ktoś jest dla ciebie bardzo ważny"
   ]
  ],
  "G": [
   [
    "swoboda",
    "spo",
    "nie musisz nikogo udawać"
   ],
   [
    "satysfakcja",
    "dum",
    "robota skończona i dobra"
   ],
   [
    "sympatia",
    "bli",
    "dobrze ci w czyimś towarzystwie"
   ],
   [
    "życzliwość",
    "bli",
    "chcesz dla kogoś dobrze"
   ],
   [
    "wdzięczność",
    "bli",
    "widzisz dobro, które ktoś ci dał"
   ],
   [
    "spełnienie",
    "dum",
    "to, co robisz, ma sens"
   ],
   [
    "akceptacja",
    "spo",
    "bierzesz rzeczy takie, jakie są"
   ],
   [
    "zadowolenie",
    "rad",
    "wystarczy to, co jest"
   ],
   [
    "zaufanie",
    "bli",
    "możesz na kimś polegać"
   ],
   [
    "docenienie",
    "bli",
    "ktoś zauważył twój wysiłek"
   ],
   [
    "bliskość",
    "bli",
    "ktoś cię zna i jest obok"
   ],
   [
    "czułość",
    "bli",
    "delikatne ciepło do kogoś"
   ],
   [
    "zamyślenie",
    "cie",
    "myśli płyną spokojnie w głąb"
   ],
   [
    "wyrozumiałość",
    "bli",
    "dajesz komuś prawo do błędu"
   ],
   [
    "szacunek",
    "bli",
    "cenisz kogoś za to, jaki jest"
   ],
   [
    "bezpieczeństwo",
    "spo",
    "nic ci teraz nie grozi"
   ],
   [
    "troska",
    "bli",
    "zależy ci, żeby komuś było dobrze"
   ],
   [
    "przynależność",
    "bli",
    "to są twoi ludzie"
   ],
   [
    "otucha",
    "nad",
    "ktoś albo coś dodaje ci sił"
   ],
   [
    "równowaga",
    "spo",
    "niczego nie jest za dużo"
   ],
   [
    "ulga",
    "spo",
    "trudna rzecz już za tobą"
   ],
   [
    "komfort",
    "spo",
    "dobrze ci tu i teraz"
   ],
   [
    "lekkość",
    "spo",
    "jakby plecak spadł z ramion"
   ],
   [
    "harmonia",
    "spo",
    "wszystko do siebie pasuje"
   ],
   [
    "cierpliwość",
    "spo",
    "możesz spokojnie poczekać"
   ],
   [
    "pogodzenie",
    "spo",
    "już z tym nie walczysz"
   ],
   [
    "odprężenie",
    "spo",
    "napięcie powoli schodzi"
   ],
   [
    "spokój",
    "spo",
    "cicho w głowie i w ciele"
   ],
   [
    "ukojenie",
    "spo",
    "coś zabolało, ale już łagodnieje"
   ],
   [
    "błogość",
    "spo",
    "spokojne, pełne szczęście"
   ],
   [
    "nostalgia",
    "sam",
    "miłe wspomnienie z nutą smutku"
   ],
   [
    "rozleniwienie",
    "spo",
    "nic nie musisz i to jest miłe"
   ],
   [
    "wyciszenie",
    "spo",
    "świat na chwilę zwalnia"
   ],
   [
    "regeneracja",
    "spo",
    "siły powoli wracają"
   ],
   [
    "relaks",
    "spo",
    "odpoczywasz naprawdę"
   ],
   [
    "beztroska",
    "rad",
    "żadnych zmartwień na horyzoncie"
   ]
  ],
  "R": [
   [
    "furia",
    "zlo",
    "złość, nad którą trudno zapanować"
   ],
   [
    "panika",
    "lek",
    "strach przejmuje ster"
   ],
   [
    "przerażenie",
    "lek",
    "bardzo silny strach"
   ],
   [
    "wściekłość",
    "zlo",
    "złość na cały regulator"
   ],
   [
    "szok",
    "zag",
    "głowa nie nadąża za tym, co się stało"
   ],
   [
    "wzburzenie",
    "zlo",
    "wszystko w środku się gotuje"
   ],
   [
    "nienawiść",
    "zlo",
    "długa, twarda złość na kogoś"
   ],
   [
    "strach",
    "lek",
    "widzisz konkretne zagrożenie"
   ],
   [
    "złość",
    "zlo",
    "ktoś przekroczył twoją granicę"
   ],
   [
    "przytłoczenie",
    "str",
    "za dużo naraz"
   ],
   [
    "napięcie",
    "str",
    "ciało jest cały czas spięte"
   ],
   [
    "niecierpliwość",
    "zlo",
    "to trwa za długo"
   ],
   [
    "upokorzenie",
    "wst",
    "ktoś odebrał ci godność przy innych"
   ],
   [
    "oburzenie",
    "zlo",
    "to niesprawiedliwe"
   ],
   [
    "lęk",
    "lek",
    "boisz się czegoś, co może się stać"
   ],
   [
    "stres",
    "str",
    "wymagania są większe niż siły"
   ],
   [
    "frustracja",
    "zlo",
    "starasz się i dalej nie wychodzi"
   ],
   [
    "trema",
    "lek",
    "nerwy przed występem albo startem"
   ],
   [
    "pogarda",
    "zlo",
    "patrzysz na kogoś z góry"
   ],
   [
    "zazdrość",
    "zaz",
    "boisz się stracić to, co masz"
   ],
   [
    "zawiść",
    "zaz",
    "chcesz tego, co ma ktoś inny"
   ],
   [
    "presja",
    "str",
    "inni albo ty sam oczekujesz dużo"
   ],
   [
    "irytacja",
    "zlo",
    "drobiazg, a działa na nerwy"
   ],
   [
    "pośpiech",
    "str",
    "ciągle brakuje minut"
   ],
   [
    "wstręt",
    "zlo",
    "chcesz się od tego odsunąć"
   ],
   [
    "uraza",
    "zlo",
    "tamto dalej w tobie siedzi"
   ],
   [
    "obawa",
    "lek",
    "coś może pójść nie tak"
   ],
   [
    "nerwowość",
    "lek",
    "trudno usiedzieć w miejscu"
   ],
   [
    "rozdrażnienie",
    "zlo",
    "wszystko cię dziś denerwuje"
   ],
   [
    "rozproszenie",
    "str",
    "uwaga skacze z rzeczy na rzecz"
   ],
   [
    "poczucie winy",
    "wst",
    "żałujesz czegoś, co zrobiłeś"
   ],
   [
    "wstyd",
    "wst",
    "masz ochotę zniknąć"
   ],
   [
    "niepokój",
    "lek",
    "coś jest nie tak, ale nie wiesz co"
   ],
   [
    "zmartwienie",
    "lek",
    "jedna myśl ciągle wraca"
   ],
   [
    "zakłopotanie",
    "wst",
    "niezręcznie i trochę głupio"
   ],
   [
    "konsternacja",
    "zag",
    "nie wiesz, co o tym myśleć"
   ]
  ],
  "B": [
   [
    "odrzucenie",
    "sam",
    "ktoś nie chce cię blisko"
   ],
   [
    "rozgoryczenie",
    "smu",
    "miało być inaczej"
   ],
   [
    "rozczarowanie",
    "smu",
    "liczyłeś na więcej"
   ],
   [
    "niedosyt",
    "smu",
    "było dobrze, ale nie do końca"
   ],
   [
    "niepewność",
    "zag",
    "nie wiesz, jak to się skończy"
   ],
   [
    "zagubienie",
    "zag",
    "nie widzisz, w którą stronę iść"
   ],
   [
    "porażka",
    "wst",
    "nie wyszło i to boli"
   ],
   [
    "zranienie",
    "smu",
    "czyjeś słowa albo czyny zabolały"
   ],
   [
    "żal",
    "smu",
    "szkoda czegoś, co przepadło"
   ],
   [
    "niezrozumienie",
    "sam",
    "nikt nie łapie, o co ci chodzi"
   ],
   [
    "zwątpienie",
    "bez",
    "przestajesz wierzyć, że się uda"
   ],
   [
    "zniechęcenie",
    "bez",
    "nie chce ci się próbować znowu"
   ],
   [
    "rozpacz",
    "bez",
    "ból, od którego nie widać wyjścia"
   ],
   [
    "smutek",
    "smu",
    "coś ważnego jest nie tak"
   ],
   [
    "tęsknota",
    "sam",
    "brakuje ci kogoś albo czegoś"
   ],
   [
    "samotność",
    "sam",
    "brakuje kogoś, kto rozumie"
   ],
   [
    "przygaszenie",
    "smu",
    "mniej kolorów niż zwykle"
   ],
   [
    "nuda",
    "nud",
    "nic cię teraz nie wciąga"
   ],
   [
    "beznadzieja",
    "bez",
    "wydaje się, że nic się nie zmieni"
   ],
   [
    "bezsilność",
    "bez",
    "nie masz na to wpływu"
   ],
   [
    "przygnębienie",
    "smu",
    "smutek, który trwa dłużej"
   ],
   [
    "melancholia",
    "smu",
    "cichy smutek bez jednego powodu"
   ],
   [
    "obojętność",
    "nud",
    "wszystko ci jedno"
   ],
   [
    "monotonia",
    "nud",
    "każdy dzień wygląda tak samo"
   ],
   [
    "pustka",
    "bez",
    "w środku jakby nic nie było"
   ],
   [
    "bezradność",
    "bez",
    "nie wiesz, co jeszcze zrobić"
   ],
   [
    "osamotnienie",
    "sam",
    "zostajesz z tym sam"
   ],
   [
    "apatia",
    "nud",
    "brak siły, żeby czegoś chcieć"
   ],
   [
    "ospałość",
    "zme",
    "wszystko idzie wolniej"
   ],
   [
    "zmęczenie",
    "zme",
    "ciało prosi o przerwę"
   ],
   [
    "wypalenie",
    "zme",
    "to, co cieszyło, już tylko męczy"
   ],
   [
    "wyczerpanie",
    "zme",
    "bateria na zero"
   ],
   [
    "odrętwienie",
    "nud",
    "emocje jakby wyłączone"
   ],
   [
    "przemęczenie",
    "zme",
    "za długo bez odpoczynku"
   ],
   [
    "rezygnacja",
    "bez",
    "odpuszczasz, bo brak sił walczyć"
   ],
   [
    "senność",
    "zme",
    "oczy same się zamykają"
   ]
  ]
 },
 "fam": {
  "rad": {
   "n": "radość",
   "s": "Dobre emocje poszerzają uwagę: łatwiej wtedy o pomysły i o ludzi. Warto to wykorzystać.",
   "t": [
    "Zatrzymaj się na 20 sekund i nazwij, co dokładnie jest teraz dobre. Smakowanie chwili wydłuża radość.",
    "Opowiedz o tym komuś. Dzielenie się dobrą wiadomością zwykle wzmacnia dobry nastrój.",
    "Zapisz jedno zdanie o tym, co do tego doprowadziło. Przyda się w gorszy dzień.",
    "Wykorzystaj ten moment na coś, co zwykle odkładasz. W dobrym humorze łatwiej zacząć."
   ],
   "q": [
    "Co dziś najbardziej się do tego przyczyniło?",
    "Z kim możesz się tym podzielić?",
    "Jak możesz to powtórzyć w tym tygodniu?"
   ]
  },
  "eks": {
   "n": "energia",
   "s": "Masz sporo paliwa. Pobudzenie samo w sobie nie jest ani dobre, ani złe, liczy się, na co je skierujesz.",
   "t": [
    "Wybierz jedną rzecz i daj jej tę energię. Rozdzielona na pięć zadań szybko się rozmywa.",
    "Rusz się przez kilka minut. Ruch zamienia pobudzenie w coś przyjemnego.",
    "Zapisz pomysły, zanim uciekną, a zdecyduj o nich jutro na spokojnie.",
    "Zaplanuj też chwilę na wyciszenie, najlepiej godzinę przed snem."
   ],
   "q": [
    "Na co najbardziej chcesz wydać tę energię?",
    "Co możesz zrobić w ciągu najbliższych 10 minut?",
    "Po czym poznasz, że czas zwolnić?"
   ]
  },
  "dum": {
   "n": "duma i siła",
   "s": "Poczucie, że dajesz radę, buduje się z takich momentów. To one uczą głowę, że wysiłek działa.",
   "t": [
    "Nazwij konkretnie, co zrobiłeś dobrze. „Trzymałem plan” uczy więcej niż „udało się”.",
    "Zapisz to jako dowód. Gdy przyjdą wątpliwości, fakty działają lepiej niż pocieszanie.",
    "Pozwól sobie to poczuć, zanim ruszysz po następny cel.",
    "Podziękuj komuś, kto ci w tym pomógł. Duma i wdzięczność dobrze się uzupełniają."
   ],
   "q": [
    "Jaki twój wysiłek za tym stoi?",
    "Czego nauczyłeś się o sobie?",
    "Gdzie jeszcze przyda ci się ta siła?"
   ]
  },
  "cie": {
   "n": "ciekawość",
   "s": "Ciekawość to jeden z najlepszych stanów do nauki: pamiętasz wtedy więcej, i to mniejszym kosztem.",
   "t": [
    "Zapisz jedno pytanie, na które chcesz znać odpowiedź, i poszukaj jej przez 15 minut.",
    "Wycisz telefon na jedną krótką sesję. Ciekawość lubi ciągłość.",
    "Wytłumacz to komuś prostymi słowami. Od razu zobaczysz, co już rozumiesz.",
    "Połącz to z czymś, co już znasz. Tak wiedza zostaje na dłużej."
   ],
   "q": [
    "Co w tym najbardziej cię wciąga?",
    "Jaki jest następny mały krok, żeby dowiedzieć się więcej?",
    "Co cię w tym zaskoczyło?"
   ]
  },
  "bli": {
   "n": "bliskość",
   "s": "Dobre relacje to jeden z najmocniejszych czynników, od których zależy zadowolenie z życia.",
   "t": [
    "Powiedz tej osobie konkretnie, za co ją cenisz. Szczegół znaczy więcej niż „dzięki”.",
    "Odłóż telefon na czas rozmowy. Pełna uwaga to jeden z najprostszych sposobów na bliskość.",
    "Zapisz trzy rzeczy, za które jesteś dziś wdzięczny.",
    "Zrób dla kogoś małą rzecz bez okazji. Życzliwość poprawia nastrój obu stronom."
   ],
   "q": [
    "Kto dziś sprawił, że poczułeś się ważny?",
    "Komu dawno nie powiedziałeś „dziękuję”?",
    "Czego potrzebujesz od bliskich w tym tygodniu?"
   ]
  },
  "spo": {
   "n": "spokój",
   "s": "Spokój to nie brak życia, tylko moment, w którym ciało się odbudowuje.",
   "t": [
    "Zostań w tym jeszcze chwilę i zauważ, gdzie w ciele czujesz luz.",
    "Zapamiętaj, co cię tu doprowadziło: miejsce, muzyka, ludzie. To twoja recepta na później.",
    "Na spokojnie ułóż jedną rzecz, która zwykle cię stresuje.",
    "Zrób kilka wolnych oddechów z dłuższym wydechem. To pomaga ciału utrzymać ten stan."
   ],
   "q": [
    "Co pomogło ci się wyciszyć?",
    "Jak zrobić na to miejsce także jutro?",
    "Czego teraz nie musisz robić?"
   ]
  },
  "nad": {
   "n": "nadzieja",
   "s": "Nadzieja to nie samo życzenie: najmocniej działa, gdy masz cel i widzisz do niego choć jedną drogę.",
   "t": [
    "Zapisz jeden krok, który możesz zrobić już jutro, z godziną i miejscem.",
    "Pomyśl też, co może przeszkodzić, i przygotuj plan „jeśli to, to wtedy…”.",
    "Przypomnij sobie sytuację, która też wyglądała trudno, a skończyła się dobrze.",
    "Powiedz komuś o swoim planie. Łatwiej wtedy przy nim zostać."
   ],
   "q": [
    "Co musi się wydarzyć, żeby to się udało?",
    "Jaki najmniejszy znak pokaże ci, że idzie dobrze?",
    "Kto może ci w tym pomóc?"
   ]
  },
  "zlo": {
   "n": "złość",
   "s": "Złość zwykle mówi, że ktoś lub coś przekroczyło ważną dla ciebie granicę. Sama emocja jest w porządku, liczy się, co z nią zrobisz.",
   "t": [
    "Odczekaj, zanim odpiszesz albo odpowiesz. Po kilkunastu minutach ta sama wiadomość brzmi inaczej.",
    "Powiedz to zdaniem: „Złości mnie, gdy…, bo zależy mi na…”. Bez „ty zawsze”.",
    "Rozładuj ciało: szybki spacer albo oddech z długim wydechem. Wyżywanie się na rzeczach zwykle złość podtrzymuje.",
    "Spójrz na to jak kolega z boku: co by powiedział o tej sytuacji?"
   ],
   "q": [
    "Jaka granica została przekroczona?",
    "Na co w tej sprawie masz wpływ?",
    "Co chcesz, żeby się zmieniło?"
   ]
  },
  "lek": {
   "n": "lęk",
   "s": "Lęk to alarm: czasem słuszny, a czasem zbyt czuły. Ma cię ochronić, ale nie zawsze ma rację.",
   "t": [
    "Oddychaj wolno przez dwie minuty, z wydechem dłuższym niż wdech. To daje ciału sygnał bezpieczeństwa.",
    "Zapisz najgorszy, najlepszy i najbardziej prawdopodobny scenariusz. Zwykle ten trzeci jest znośny.",
    "Przed występem powiedz sobie „jestem podekscytowany” zamiast „muszę się uspokoić”. Ciało czuje podobnie, a głowa działa lepiej.",
    "Zrób mały krok w stronę tego, czego się boisz. Unikanie daje ulgę na chwilę, ale lęk potem rośnie."
   ],
   "q": [
    "Czego dokładnie się obawiasz?",
    "Jakie masz dowody, że tak będzie, a jakie, że nie?",
    "Co zrobisz, jeśli to jednak się wydarzy?"
   ]
  },
  "str": {
   "n": "stres",
   "s": "Stres rośnie, gdy wymagania wydają się większe niż siły. Możesz ruszyć obie strony: zdjąć coś z listy albo dodać sobie wsparcia.",
   "t": [
    "Wypisz wszystko z głowy na kartkę i zaznacz tylko jedną rzecz na teraz.",
    "Podziel zadanie na kawałek, który zajmie 10 minut, i zrób tylko ten kawałek.",
    "Zdecyduj, co dziś świadomie odpuszczasz. To też jest plan.",
    "Zrób prawdziwą przerwę: pięć minut bez ekranu, najlepiej w ruchu."
   ],
   "q": [
    "Co z tej listy naprawdę musi być dziś?",
    "O co możesz kogoś poprosić?",
    "Skąd bierze się ta presja: od innych czy od ciebie?"
   ]
  },
  "wst": {
   "n": "wstyd i wina",
   "s": "Wina mówi „zrobiłem coś źle”, a wstyd „jestem zły”. To pierwsze da się naprawić, a drugie zwykle nie jest prawdą.",
   "t": [
    "Porozmawiaj ze sobą tak, jak z dobrym kolegą w tej samej sytuacji.",
    "Jeśli coś da się naprawić, zrób jeden konkretny krok, np. przeproś jednym zdaniem.",
    "Oddziel fakt od oceny: „nie wyszedł mi sprawdzian” to nie to samo co „jestem do niczego”.",
    "Powiedz o tym komuś zaufanemu. Wstyd słabnie, gdy ktoś go wysłucha."
   ],
   "q": [
    "Co powiedziałbyś koledze, któremu się to przydarzyło?",
    "Co możesz naprawić, a co już tylko przyjąć?",
    "Czego nauczyła cię ta sytuacja?"
   ]
  },
  "zaz": {
   "n": "zazdrość",
   "s": "Zazdrość pokazuje, na czym ci zależy. Jest nieprzyjemna, ale bywa niezłą wskazówką.",
   "t": [
    "Nazwij dokładnie, czego zazdrościsz: rzeczy, uwagi czy efektu pracy. Dopiero wtedy da się coś zrobić.",
    "Porównaj się z sobą sprzed pół roku, a nie z cudzym najlepszym momentem.",
    "Odpocznij od ekranu, jeśli to stamtąd biorą się porównania.",
    "Zapytaj tę osobę, jak do tego doszła. Zazdrość może zamienić się w naukę."
   ],
   "q": [
    "Czego tak naprawdę ci brakuje?",
    "Co z tego jest w twoim zasięgu?",
    "Czego nie widać z zewnątrz w życiu tej osoby?"
   ]
  },
  "smu": {
   "n": "smutek",
   "s": "Smutek zwalnia, żeby było miejsce na to, co ważne. Nie trzeba go od razu naprawiać.",
   "t": [
    "Pozwól sobie na ten smutek przez chwilę, bez oceniania. Tłumiony zwykle wraca mocniejszy.",
    "Zrób jedną małą rzecz, która zwykle sprawia ci przyjemność, nawet jeśli dziś nie masz ochoty.",
    "Napisz o tym kilka zdań tylko dla siebie. Ułożenie tego w słowa pomaga zrozumieć.",
    "Odezwij się do kogoś bliskiego. Nie musisz mieć gotowego powodu ani rozwiązania."
   ],
   "q": [
    "Co straciłeś albo czego teraz brakuje?",
    "Co zwykle pomaga ci w takie dni?",
    "Kto mógłby o tym wiedzieć?"
   ]
  },
  "sam": {
   "n": "samotność",
   "s": "Samotność działa jak głód: przypomina, że potrzebujesz ludzi. To nie znaczy, że coś jest z tobą nie tak.",
   "t": [
    "Napisz do jednej osoby coś prostego, np. „co u ciebie?”. Ludzie zwykle cieszą się bardziej, niż zakładamy.",
    "Idź tam, gdzie są inni, choćby na chwilę: trening, biblioteka, kółko.",
    "Powiedz komuś wprost, czego potrzebujesz: rozmowy, rady czy po prostu towarzystwa.",
    "Zrób coś dla kogoś. Pomaganie też buduje więź."
   ],
   "q": [
    "Za kim albo za czym najbardziej tęsknisz?",
    "Do kogo możesz się dziś odezwać?",
    "Przy kim czujesz się naprawdę sobą?"
   ]
  },
  "zme": {
   "n": "zmęczenie",
   "s": "Zmęczony mózg ocenia wszystko surowiej. Zanim uznasz, że jest źle, sprawdź, czy po prostu nie brakuje ci snu.",
   "t": [
    "Połóż się dziś pół godziny wcześniej. To często pomaga bardziej niż kolejna przerwa z telefonem.",
    "Odłóż ważne decyzje do jutra. Po śnie zwykle wyglądają inaczej.",
    "Napij się wody, zjedz coś normalnego i wyjdź na 10 minut na światło dzienne.",
    "Skróć plan na dziś do dwóch rzeczy. Reszta może poczekać."
   ],
   "q": [
    "Kiedy ostatnio naprawdę odpocząłeś?",
    "Co zabiera ci teraz najwięcej sił?",
    "Z czego możesz zrezygnować w tym tygodniu?"
   ]
  },
  "nud": {
   "n": "nuda i obojętność",
   "s": "Nuda mówi, że to, co robisz, jest za łatwe, za trudne albo bez sensu. Każda z tych przyczyn ma inne rozwiązanie.",
   "t": [
    "Zmień jedną rzecz: miejsce, kolejność albo poziom trudności.",
    "Pozwól sobie na 10 minut nudy bez telefonu. Często wtedy przychodzą pomysły.",
    "Zacznij od dwóch minut czegoś, co kiedyś lubiłeś. Chęć często pojawia się dopiero po starcie.",
    "Wyznacz sobie małe wyzwanie z czasem albo wynikiem."
   ],
   "q": [
    "Czego ci teraz brakuje: wyzwania, sensu czy odpoczynku?",
    "Co ostatnio naprawdę cię wciągnęło?",
    "Co możesz dziś zrobić inaczej niż zwykle?"
   ]
  },
  "bez": {
   "n": "bezsilność",
   "s": "Bezsilność często mówi „nic się nie da”, ale to opis chwili, a nie całego życia. Nie musisz radzić sobie z tym sam.",
   "t": [
    "Poszukaj jednej, nawet małej rzeczy, na którą masz wpływ, i zrób tylko ją.",
    "Powiedz o tym komuś zaufanemu: rodzicowi, nauczycielowi, trenerowi albo psychologowi w szkole.",
    "Zadbaj dziś tylko o podstawy: sen, jedzenie, trochę ruchu. To naprawdę wystarczy na jeden dzień.",
    "Przypomnij sobie trudny okres, który minął. Wtedy też mogło się wydawać, że się nie skończy."
   ],
   "q": [
    "Co było choć trochę lepsze dziś niż wczoraj?",
    "Kto może być teraz przy tobie?",
    "Co odłożyłbyś z ramion jako pierwsze?"
   ]
  },
  "zag": {
   "n": "niepewność",
   "s": "Mózg nie lubi niewiadomych i często dopowiada sobie gorszą wersję. Brak odpowiedzi to jeszcze nie zła odpowiedź.",
   "t": [
    "Podziel sprawę na dwie listy: „wiem” i „nie wiem”. Sprawdź jedną rzecz z tej drugiej.",
    "Zdecyduj tylko o następnym kroku, a nie o całej drodze.",
    "Daj sobie czas. Po czymś nagłym pierwsza reakcja rzadko jest ostateczna.",
    "Zapytaj kogoś, kto już przez to przechodził."
   ],
   "q": [
    "Czego musisz się dowiedzieć, żeby ruszyć dalej?",
    "Która opcja jest zgodna z tym, co dla ciebie ważne?",
    "Co jest pewne, mimo tego wszystkiego?"
   ]
  }
 },
 "pair": {
  "rad-eks": "Radość z energią to moment, w którym wszystko idzie szybciej. Pilnuj tylko, żeby nie obiecać za dużo naraz.",
  "rad-dum": "Cieszysz się i wiesz, że to twoja zasługa. Taka radość zostaje dłużej niż ta z przypadku.",
  "rad-cie": "Radość i ciekawość razem to najlepszy stan do nauki i tworzenia.",
  "rad-bli": "Dobrze ci i masz z kim to dzielić. Wspólna radość zbliża ludzi mocniej niż wspólne narzekanie.",
  "rad-spo": "Ciche szczęście bez fajerwerków. Łatwo je przegapić, więc dobrze, że je zauważasz.",
  "rad-nad": "Jest dobrze i zapowiada się dobrze. To świetny moment na zaplanowanie czegoś większego.",
  "rad-zlo": "Radość i złość naraz? To możliwe: coś się udało, ale coś po drodze było nie w porządku. Jedno nie kasuje drugiego.",
  "rad-lek": "Cieszysz się i trochę się boisz. Tak bywa, gdy dzieje się coś ważnego i dobrego jednocześnie.",
  "rad-str": "Dużo się dzieje, ale to dobre rzeczy. Taki stres też męczy, więc odpoczynek dalej jest potrzebny.",
  "rad-wst": "Cieszysz się, ale coś szepcze, że nie powinieneś. Masz prawo do radości, nawet gdy nie wszystko jest idealne.",
  "rad-zaz": "Możesz cieszyć się swoim i jednocześnie zerkać na cudze. Zauważ, ile z tego dobrego już masz.",
  "rad-smu": "Słodko-gorzko: coś pięknego się kończy albo kogoś w tym brakuje. Obie emocje mówią, że to było ważne.",
  "rad-sam": "Jest dobrze, ale brakuje kogoś, komu można to opowiedzieć. Może warto po prostu do kogoś napisać.",
  "rad-zme": "Dobre zmęczenie: dużo się działo i było warto. Teraz pora na odpoczynek bez wyrzutów.",
  "rad-nud": "Trochę radości, trochę pustych przebiegów. Możliwe, że potrzebujesz więcej tego, co dziś dało ci uśmiech.",
  "rad-bez": "Nawet w ciężkim czasie pojawiło się coś dobrego. To nie zdrada smutku, tylko chwila oddechu.",
  "rad-zag": "Coś cię miło zaskoczyło i głowa jeszcze to układa. Nie musisz od razu wszystkiego rozumieć.",
  "eks-dum": "Energia i wiara w siebie to mieszanka na trudne zadania. Wybierz to, które naprawdę się liczy.",
  "eks-cie": "Pomysły pędzą. Złap je na papier, bo entuzjazm szybciej tworzy niż pamięta.",
  "eks-bli": "Ludzie cię dziś ładują. Dobry dzień na wspólny plan albo szczerą rozmowę.",
  "eks-spo": "Rzadkie i cenne: dużo siły bez napięcia. Tak często wygląda praca, w której znika poczucie czasu.",
  "eks-nad": "Chcesz działać i wierzysz, że to ma sens. Zamień to w jeden konkretny krok, zanim opadnie.",
  "eks-zlo": "Złość daje mnóstwo paliwa. Może napędzić dobrą zmianę, jeśli nie pozwolisz jej kierować.",
  "eks-lek": "Ekscytacja i lęk w ciele wyglądają prawie tak samo: szybkie serce, napięcie. Możesz nazwać to gotowością.",
  "eks-str": "Pracujesz na wysokich obrotach. To działa przez chwilę, ale nie jako stały tryb.",
  "eks-wst": "Rwiesz się do działania, a jakaś wpadka ciągnie w tył. Możesz ruszyć dalej, zanim poczujesz się w pełni pewnie.",
  "eks-zaz": "Cudzy wynik cię nakręca. To może być zdrowa motywacja, o ile ścigasz się o swój cel, a nie o cudzy.",
  "eks-smu": "Energia i smutek szarpią w dwie strony. Czasem ruch pomaga przejść przez smutek, a czasem tylko go zagłusza.",
  "eks-sam": "Masz w sobie dużo, a nie ma z kim tego przeżyć. Wspólna aktywność pomoże na oba te uczucia.",
  "eks-zme": "Głowa chce, ciało już nie. To typowe po długim dniu: chęć wróci po śnie, więc nic nie tracisz.",
  "eks-nud": "Jest energia, ale nie ma na co jej wydać. Nuda z paliwem to dobry moment na coś nowego.",
  "eks-bez": "Chcesz działać, a sytuacja trzyma cię w miejscu. Skieruj siłę na ten kawałek, który zależy od ciebie.",
  "eks-zag": "Dużo energii, mało kierunku. Mały eksperyment powie ci więcej niż długie zastanawianie się.",
  "dum-cie": "Wiesz, że umiesz, i chcesz umieć więcej. Tak wygląda rozwój od środka.",
  "dum-bli": "Ktoś cię docenia, a ty doceniasz siebie. To solidny fundament na gorsze dni.",
  "dum-spo": "Spokojna pewność: nie musisz nikomu nic udowadniać.",
  "dum-nad": "To, co już zrobiłeś, daje podstawy, by liczyć na więcej. Taka nadzieja opiera się na faktach.",
  "dum-zlo": "Stoisz przy swoim i czujesz złość. Możesz bronić granicy stanowczo i bez ataku.",
  "dum-lek": "Boisz się, a mimo to idziesz. Dokładnie na tym polega odwaga.",
  "dum-str": "Presja duża, ale wierzysz, że dasz radę. Gdy widzisz w stresie wyzwanie, a nie zagrożenie, łatwiej działać.",
  "dum-wst": "Jedna część ciebie jest dumna, a druga się wstydzi. Możesz cenić wysiłek i nadal chcieć coś poprawić.",
  "dum-zaz": "Masz swoje osiągnięcia, a cudze i tak kłują. To zwykły mechanizm porównań, a nie dowód, że masz mniej.",
  "dum-smu": "Udało się, ale coś przy tym zabolało albo się skończyło. Sukces nie musi być czystą radością.",
  "dum-sam": "Osiągnięcie bez świadków smakuje słabiej. Powiedz o nim choć jednej osobie.",
  "dum-zme": "Dałeś z siebie dużo i to czuć. Odpoczynek jest teraz częścią pracy, a nie nagrodą za nią.",
  "dum-nud": "Umiesz to już tak dobrze, że przestało wciągać. To znak, żeby podnieść poprzeczkę.",
  "dum-bez": "Wiesz, że jesteś silny, a teraz i tak brakuje wpływu. To mówi o sytuacji, a nie o tobie.",
  "dum-zag": "Wierzysz w siebie, choć nie znasz jeszcze drogi. To wystarczy, żeby zrobić pierwszy krok.",
  "cie-bli": "Ciekawią cię ludzie, a nie tylko tematy. Jedno dobre pytanie potrafi otworzyć świetną rozmowę.",
  "cie-spo": "Spokojna głowa i otwarta uwaga. W takim stanie najłatwiej coś naprawdę zrozumieć.",
  "cie-nad": "Widzisz możliwości i chcesz je sprawdzić. Zacznij od tej, którą da się przetestować najszybciej.",
  "cie-zlo": "Coś cię złości, ale chcesz to zrozumieć. Pytanie „skąd to się wzięło?” zwykle studzi emocje.",
  "cie-lek": "Boisz się i jednocześnie chcesz zajrzeć. Ciekawość to dobry sposób, by oswajać lęk po kawałku.",
  "cie-str": "Temat ciekawy, ale czasu mało. Wydziel krótki blok tylko na niego i resztę odłóż na bok.",
  "cie-wst": "Możesz podejść do wpadki jak badacz: co się stało i co zmienić? Bez wyroku na siebie.",
  "cie-zaz": "Ktoś umie coś, co cię kręci. Zamień „czemu on?” na „jak on to zrobił?”.",
  "cie-smu": "Smutek skłania do zadawania ważnych pytań. Nie na wszystkie trzeba odpowiedzieć dziś.",
  "cie-sam": "Masz pasję, której nikt obok nie rozumie. Gdzieś są ludzie z tym samym bzikiem, choćby w kółku albo na konkursie.",
  "cie-zme": "Chcesz wiedzieć więcej, a głowa już nie przyjmuje. Sen utrwala to, czego się dziś nauczyłeś.",
  "cie-nud": "Trochę nudy, a pod nią ciekawość, która szuka tematu. Daj jej wybrać coś zupełnie nowego.",
  "cie-bez": "Choć brakuje sił, coś cię dalej ciekawi. To dobra nitka, za którą można pociągnąć.",
  "cie-zag": "Nie wiesz i chcesz wiedzieć. Zagubienie z ciekawością to po prostu początek nauki.",
  "bli-spo": "Bezpiecznie przy ludziach. Takie chwile naprawdę obniżają stres, nawet gdy nic się nie dzieje.",
  "bli-nad": "Masz oparcie i patrzysz w przód. Razem łatwiej wierzyć, że się ułoży.",
  "bli-zlo": "Najbardziej złościmy się na tych, na których nam zależy. Złość w bliskiej relacji często znaczy „to dla mnie ważne”.",
  "bli-lek": "Gdy ktoś jest ważny, pojawia się też lęk o niego albo o relację. To cena bliskości, a nie znak, że coś się psuje.",
  "bli-str": "Dużo na głowie, ale nie jesteś z tym sam. Poproś o jedną konkretną rzecz.",
  "bli-wst": "Wstyd przy bliskich boli bardziej, ale to oni najczęściej przyjmą cię mimo wpadki.",
  "bli-zaz": "Zależy ci i boisz się, że ktoś zajmie twoje miejsce. Szczere „brakowało mi cię” działa lepiej niż sprawdzanie.",
  "bli-smu": "Smucisz się, bo kochasz albo ktoś jest dla ciebie ważny. Te dwa uczucia często chodzą razem.",
  "bli-sam": "Masz bliskich, a i tak czujesz się sam. Może brakuje nie ludzi, tylko rozmowy o tym, co naprawdę w tobie siedzi.",
  "bli-zme": "Dbanie o innych też męczy. Możesz kogoś kochać i jednocześnie potrzebować ciszy.",
  "bli-nud": "Dobrze wam razem, ale trochę w kółko to samo. Zaproponuj coś, czego jeszcze nie robiliście.",
  "bli-bez": "Chcesz komuś pomóc i nie możesz tego naprawić. Czasem samo bycie obok jest największą pomocą.",
  "bli-zag": "Ktoś jest ważny, ale nie wiesz, na czym stoicie. Pytanie zadane wprost bywa krótsze niż miesiąc domysłów.",
  "spo-nad": "Bez pośpiechu i z wiarą, że będzie dobrze. Dobry stan na decyzje.",
  "spo-zlo": "Na wierzchu spokój, a pod nim złość. Sprawdź, czy naprawdę minęło, czy tylko zostało przemilczane.",
  "spo-lek": "Mimo lęku znajdujesz w sobie spokojne miejsce. To umiejętność, którą da się ćwiczyć.",
  "spo-str": "Dookoła dużo się dzieje, a ty trzymasz tempo. Zadbaj, żeby ten spokój miał z czego się odnawiać.",
  "spo-wst": "Powoli godzisz się z tym, co poszło źle. Wybaczenie sobie nie znaczy, że to było bez znaczenia.",
  "spo-zaz": "Widzisz, co mają inni, i nie musisz tego gonić. To dojrzały rodzaj spokoju.",
  "spo-smu": "Łagodny smutek, który nie walczy. Często oznacza, że coś właśnie się w tobie układa.",
  "spo-sam": "Bycie samemu może koić albo ciążyć. Dziś masz trochę jednego i trochę drugiego.",
  "spo-zme": "Ciało schodzi z obrotów. Nie walcz z tym, to najlepszy moment na sen.",
  "spo-nud": "Nic się nie dzieje i jest w tym trochę ulgi, a trochę nudy. Nie każdy dzień musi być produktywny.",
  "spo-bez": "Odpuszczasz to, na co nie masz wpływu. To nie poddanie się, o ile dalej dbasz o to, co możesz zmienić.",
  "spo-zag": "Nie wiesz, co dalej, i da się z tym wytrzymać. Znoszenie niepewności to duża siła.",
  "nad-zlo": "Złość mówi „tak nie może być”, a nadzieja „może być lepiej”. Razem potrafią coś zmienić.",
  "nad-lek": "Boisz się i masz nadzieję, bo wynik jest jeszcze otwarty. Zrób swoje, a resztę zostaw czasowi.",
  "nad-str": "Ciężko, ale widzisz metę. Policz, ile konkretnie zostało, bo bliski koniec dodaje sił.",
  "nad-wst": "Popełniłeś błąd i wierzysz, że da się to naprawić. To najzdrowsza droga wyjścia z poczucia winy.",
  "nad-zaz": "Skoro komuś się udało, to znaczy, że się da. Potraktuj to jako mapę, a nie wyrok.",
  "nad-smu": "Smutno, ale widać światło. Możesz trzymać obie te rzeczy naraz.",
  "nad-sam": "Tęsknisz i wierzysz, że to się zmieni. Mały gest w stronę kogoś przyspieszy tę zmianę.",
  "nad-zme": "Sił mało, ale cel dalej ma sens. Teraz pomoże wolniejsze tempo, nie większy wysiłek.",
  "nad-nud": "Czekasz na coś dobrego, a teraz się dłuży. Wypełnij ten czas czymś małym i swoim.",
  "nad-bez": "Część ciebie nie widzi wyjścia, a część dalej wierzy. Posłuchaj dziś tej drugiej i zrób jeden mały krok.",
  "nad-zag": "Nie znasz drogi, ale wierzysz, że jest. Szukaj następnego kroku, a nie całej mapy.",
  "zlo-lek": "Pod złością często siedzi strach. Zapytaj siebie, co by się stało, gdyby było tak, jak nie chcesz.",
  "zlo-str": "Gdy wszystkiego jest za dużo, wybuchamy o drobiazgi. Możliwe, że problemem jest obciążenie, a nie ten drobiazg.",
  "zlo-wst": "Złość bywa tarczą dla wstydu. Łatwiej wściec się na innych niż przyznać, że coś zabolało.",
  "zlo-zaz": "To kłuje i wydaje się niesprawiedliwe. Oddziel, co naprawdę jest nie fair, od tego, czego po prostu chcesz.",
  "zlo-smu": "Złość i smutek często mówią o tym samym: coś ważnego poszło nie tak. Złość broni, a smutek przeżywa stratę.",
  "zlo-sam": "Zostałeś z tym sam i to cię złości. Masz prawo powiedzieć ludziom, że liczyłeś na ich wsparcie.",
  "zlo-zme": "Po złym śnie trudniej panować nad złością. Najpierw odpocznij, potem rozmawiaj.",
  "zlo-nud": "Znudzenie i irytacja często znaczą, że robisz coś, w czym nie widzisz sensu.",
  "zlo-bez": "Złość bez wpływu na sytuację pali w środku. Znajdź choć jeden ruch, który należy do ciebie.",
  "zlo-zag": "Coś cię wzburzyło i nie wiesz jeszcze, co o tym myśleć. Nie musisz odpowiadać dzisiaj.",
  "lek-str": "Wszystko pędzi, a w głowie „co, jeśli nie zdążę?”. Najpierw oddech, potem jedna rzecz z listy.",
  "lek-wst": "Boisz się oceny innych. Ludzie zwykle zauważają nasze wpadki dużo rzadziej, niż nam się wydaje.",
  "lek-zaz": "Boisz się, że coś stracisz albo zostaniesz w tyle. Sprawdź, ile z tego to fakty, a ile wyobraźnia.",
  "lek-smu": "Smutek patrzy w tył, a lęk w przód. Wróć na chwilę do tego, co jest tu i teraz.",
  "lek-sam": "Lęk rośnie, gdy zostaje się z nim samemu. Powiedzenie tego na głos często zmniejsza go od razu.",
  "lek-zme": "Niewyspany mózg widzi więcej zagrożeń, niż jest naprawdę. Oceń to jeszcze raz po dobrej nocy.",
  "lek-nud": "Czekanie i niepokój to męcząca para. Zajmij ręce czymś prostym, a głowa trochę odpuści.",
  "lek-bez": "Boisz się i nie widzisz wyjścia. To ciężkie połączenie, nie noś go samemu: powiedz dziś o tym komuś dorosłemu.",
  "lek-zag": "Niewiadoma karmi lęk. Każda sprawdzona informacja trochę go zmniejsza.",
  "str-wst": "Presja i poczucie, że nie dajesz rady. Możliwe, że poprzeczka jest zbyt wysoko, a nie ty zbyt słaby.",
  "str-zaz": "Ścigasz się z innymi i to kosztuje. Ustal, ile wystarczy tobie.",
  "str-smu": "Dużo obowiązków zostawia mało miejsca na przeżycie smutku. On poczeka, ale lepiej dać mu choć kwadrans.",
  "str-sam": "Dźwigasz dużo i sam. Podzielenie się jedną rzeczą to nie słabość, tylko dobra organizacja.",
  "str-zme": "Długi stres bez odpoczynku kończy się ścianą. Ciało już daje sygnał, więc skróć dziś listę.",
  "str-nud": "Dużo zadań, z których żadne nie wciąga. Zacznij od najkrótszego, żeby złapać rozpęd.",
  "str-bez": "Gdy jest za dużo i nic nie zależy od ciebie, głowa się wyłącza. Poproś kogoś, żeby pomógł ustalić, co jest naprawdę pilne.",
  "str-zag": "Za dużo spraw i brak planu. Pięć minut na ustalenie kolejności zwróci się kilka razy.",
  "wst-zaz": "Porównanie wypadło na twoją niekorzyść i zabolało. Pamiętaj, że widzisz cudze efekty, a swoje kulisy.",
  "wst-smu": "Boli i jeszcze się za to winisz. Najpierw współczucie, dopiero potem wnioski.",
  "wst-sam": "Wstyd każe się schować, a wtedy jest jeszcze samotniej. Jedna zaufana osoba wystarczy, żeby to przerwać.",
  "wst-zme": "Zmęczony człowiek jest dla siebie najsurowszym sędzią. Odłóż ten wyrok do rana.",
  "wst-nud": "Odkładanie, a potem wyrzuty sumienia, to znane koło. Przerywa je dwuminutowy start, a nie karanie się.",
  "wst-bez": "Masz poczucie, że zawiodłeś i że nic nie zmienisz. To mówi ból, a nie fakty. Porozmawiaj z kimś, komu ufasz.",
  "wst-zag": "Nie wiesz, czy zrobiłeś źle. Zapytaj tę osobę wprost, zamiast zgadywać jej myśli.",
  "zaz-smu": "Za zazdrością stoi czasem żal, że czegoś nie masz. Można go po prostu przeżyć, bez walki z kimś.",
  "zaz-sam": "Wygląda, jakby wszyscy mieli paczkę oprócz ciebie. Z zewnątrz prawie każdy tak myśli o innych.",
  "zaz-zme": "Gonienie innych męczy bardziej niż własna droga. Odpocznij od porównań choć na jeden dzień.",
  "zaz-nud": "Nudzisz się swoim, a cudze wydaje się ciekawsze. Co z tamtego możesz sprawdzić u siebie?",
  "zaz-bez": "Ktoś ma to, czego ty teraz nie możesz mieć. To trudne, i nie znaczy, że nigdy nie będziesz mógł.",
  "zaz-zag": "Nie wiesz, na czym stoisz, i dopowiadasz resztę. Sprawdź fakty, zanim uwierzysz domysłom.",
  "smu-sam": "Smutek i samotność wzmacniają się nawzajem. Krótka rozmowa albo spacer z kimś potrafi przerwać tę pętlę.",
  "smu-zme": "Smutek też zużywa siły. Dziś wystarczy zrobić mniej i położyć się wcześniej.",
  "smu-nud": "Mało co cieszy i mało co wciąga. Mała, konkretna aktywność często pomaga wcześniej niż czekanie na chęć.",
  "smu-bez": "Jest ciężko i nie widać końca. Jeśli to trwa dłużej, porozmawiaj z rodzicem, psychologiem albo kimś, komu ufasz.",
  "smu-zag": "Coś się skończyło, a nowe jeszcze nie ma kształtu. Taki czas pomiędzy bywa trudny, ale mija.",
  "sam-zme": "Nie masz siły na ludzi, a jednocześnie ich brakuje. Wybierz kogoś, przy kim nie trzeba się starać.",
  "sam-nud": "Czas się dłuży, gdy nie ma z kim go dzielić. Dobry moment, żeby odezwać się pierwszym.",
  "sam-bez": "Czujesz, że nikt nie pomoże. Ludzie często nie wiedzą, że jest źle, dopóki im nie powiesz. Powiedz choć jednej osobie.",
  "sam-zag": "Nowe miejsce albo nowa sytuacja, a obok nikogo znajomego. Więzi potrzebują czasu i powtarzanych spotkań.",
  "zme-nud": "Na wszystko brak ochoty? Najpierw sprawdź sen, bo zmęczenie świetnie udaje nudę.",
  "zme-bez": "Gdy baterie są puste, wszystko wygląda na niemożliwe. Najpierw odpoczynek, potem wnioski.",
  "zme-zag": "Na zmęczeniu trudno wybrać kierunek. Ta decyzja poczeka do jutra.",
  "nud-bez": "Obojętność bywa sposobem na przetrwanie, gdy jest za ciężko. Jeśli trwa dłużej niż dwa tygodnie, powiedz o tym komuś dorosłemu.",
  "nud-zag": "Nie wiesz, czego chcesz, i nic nie woła. Próbuj małych rzeczy, bo ochota często przychodzi po drodze.",
  "bez-zag": "Nie wiesz, co robić, i brakuje sił, żeby szukać. Poproś kogoś, żeby poszukał razem z tobą."
 }
};
  g.RytmMoodTexts = T;
  if (typeof module !== "undefined" && module.exports) module.exports = T;
})(typeof window !== "undefined" ? window : globalThis);
