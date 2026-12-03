import { useMemo, useState } from 'react';
import { BookOpen, Compass } from 'lucide-react';
import { computeStageBalances } from '../data/pilgrimageData';
import { TtsAudioPlayer } from './TtsAudioPlayer';

const BASILICA_IMG = '/src/assets/images/santa_maria_maggiore_advent_1796237054930.jpg';
const SINAI_IMG = '/src/assets/images/sinai_golgotha_dawn_1796237055927.jpg';

export function TheologySection() {
  const [basilicaErr, setBasilicaErr] = useState(false);
  const [sinaiErr, setSinaiErr] = useState(false);

  const fullDescriptionText = useMemo(() => {
    const { rows, totals } = computeStageBalances();
    const stagesSummary = rows
      .map(
        (r) =>
          `Etap ${r.stage.roman}: ${r.stage.name}, od ${r.stage.dateRange}, ${r.daysRegular} dni, ${
            r.walkingKm > 0
              ? `${r.walkingKm} kilometrów pieszo`
              : r.seaKm > 0
                ? `przeprawa morska ${r.seaKm} kilometrów`
                : 'zatrzymanie fizyczne zero kilometrów'
          }. ${r.stage.theologicalNote}`
      )
      .join(' ');

    return [
      'Droga trzysta sześćdziesiąt pięć, Via Trinitatis trzysta sześćdziesiąt pięć. Część pierwsza: Architektura duchowa i symboliczna.',
      'Teologia Drogi, Dwa Rozmnożenia Chleba i Geometria Dwóch Trójkątów. Droga trzysta sześćdziesiąt pięć nie jest sumą przypadkowych etapów turystycznych, lecz spójną liturgią przestrzeni i czasu wpisaną w rytm słonecznych przesileń, ewangelicznych znaków chleba oraz trzech spotkań z punktem węzłowym w Kochłowicach.',
      'Rozdział pierwszy: Punkt węzłowy w Kochłowicach i struktura dwóch Trójkątów. Cała całoroczna pętla posiada jeden stały punkt odniesienia: kościół Trójcy Przenajświętszej w Kochłowicach w Rudzie Śląskiej. Pojawia się on w harmonogramie dokładnie trzy razy — jako znak Trójcy Świętej, która otwiera, podtrzymuje i wieńczy każdą drogę człowieka. Pierwsze wyjście następuje czternastego czerwca jako start Małego Trójkąta. Po piętnastu dniach marszu przez Jasną Górę i krakowskie Łagiewniki pielgrzym wraca do Kochłowic dwudziestego ósmego czerwca, by już następnego ranka, dwudziestego dziewiątego czerwca, w uroczystość świętych Piotra i Pawła, wyruszyć stąd na trzysta pięćdziesięciodniowy Duży Trójkąt przez Santiago de Compostela, Rzym, Egipt, Synaj i Ziemię Świętą. Trzecie i ostateczne wejście do Kochłowic zamyka pełny rok trzynastego czerwca roku następnego. Pielgrzymka zachowuje rygor zera procent transportu kołowego przy średnim tempie marszu około trzydziestu kilometrów dziennie. Jedynym dopuszczalnym przejściem niepieszym jest trzydniowa przeprawa morska z południa Włoch, z Brindisi do Port Said w Egipcie.',
      'Rozdział drugi: Dwa rozmnożenia chlebów i ryb w Ewangelii według świętego Mateusza. Oba rozmnożenia chlebów i ryb odpowiadają wyłącznie dwóm przerwom kalendarzowym pielgrzymki — Przerwie Letniej oraz Przerwie Zimowej. Pierwsze rozmnożenie z rozdziału czternastego — pięć chlebów, dwie ryby i dwanaście koszów — dokonuje się na zachodnim, żydowskim brzegu Jeziora Galilejskiego. Pięć chlebów wskazuje na Pięcioksiąg, a dwanaście koszów na dwanaście pokoleń Izraela. Symbolizuje zbawienie Izraela i na szlaku odpowiada wyłącznie siedmiodniowej Przerwie Letniej w ciszy od osiemnastego do dwudziestego czwartego czerwca, której kulminacją jest dwudziesty pierwszy czerwca na Pustyni Błędowskiej, a uwieńczeniem przed wejściem do Łagiewnik — pobyt w Ojcowie dwudziestego trzeciego czerwca w Dzień Ojca. Drugie rozmnożenie z rozdziału piętnastego — siedem chlebów, kilka rybek i siedem koszów — rozgrywa się na pogańskim wybrzeżu Dekapolu. Symbolizuje zbawienie pogan całego świata i pełnię powszechności Ewangelii na wszystkie narody. Na szlaku odpowiada wyłącznie ośmiodniowej Przerwie Zimowej w Watykanie i Rzymie od siedemnastego do dwudziestego czwartego grudnia, przy Świętym Żłóbku w Bazylice Matki Bożej Większej, z kulminacją w przesilenie zimowe dwudziestego pierwszego grudnia.',
      'Rozdział trzeci: Symbolika liczb, obu przesileń oraz dnia przestępnego dwudziestego dziewiątego lutego. Przerwa Letnia od osiemnastego do dwudziestego czwartego czerwca, trwająca siedem dni, jest znakiem Pierwszego Rozmnożenia Chleba i zbawienia Izraela. Przypada podczas pieszego przejścia z Jasnej Góry do Łagiewnik i nie jest zatrzymaniem fizycznym, lecz zanurzeniem w siedmiodniowej ciszy oraz zawieszeniem modlitwy różańcowej w marszu. Jej kulminacją astronomiczną i duchową jest dwudziesty pierwszy czerwca — przesilenie letnie przeżywane na Pustyni Błędowskiej, w pełnym słońcu pustynnych piasków, jako znak pustyni Izraela i zapowiedź Synaju. Dwa dni później, dwudziestego trzeciego czerwca, pielgrzym zatrzymuje się na pobyt w Ojcowie dokładnie w Dzień Ojca — w Dolinie Prądnika, w duchu zawierzenia Bogu Ojcu i ojcostwu. Przerwa Zimowa od siedemnastego do dwudziestego czwartego grudnia trwa osiem dni i jest znakiem Drugiego Rozmnożenia Chleba oraz zbawienia pogan całego świata. Oznacza całkowite zatrzymanie fizyczne, zero kilometrów dziennie, w Watykanie i Rzymie. Jej duchowym centrum jest Bazylika Matki Bożej Większej, Santa Maria Maggiore, z relikwiami Świętego Żłóbka, zwanego Betlejem Zachodu. Kulminacja przypada na dwudziesty pierwszy grudnia, przesilenie zimowe i antyfonę O Oriens — O Wschodzie, Słońce sprawiedliwości. Liczba osiem symbolizuje Ósmy Dzień — Zmartwychwstanie i nowy początek. W Boże Narodzenie, dwudziestego piątego grudnia, pielgrzym wyrusza w dalszą drogę w symbolice pasterzy i Trzech Króli ku Egiptowi i Ziemi Świętej. W roku przestępnym dzień dwudziesty dziewiąty lutego jest dniem specjalnego zatrzymania na Golgocie w Bazylice Grobu Pańskiego w Jerozolimie jako punkt zwrotny przed drogą powrotną do Kochłowic.',
      `Część druga: Podsumowanie dziewięciu etapów i bilans kilometrów. Łącznie trzysta sześćdziesiąt pięć dni w roku zwykłym lub trzysta sześćdziesiąt sześć w roku przestępnym, w tym ${totals.walkingDays} dni marszu i ${totals.walkingKm} kilometrów pieszo, ze średnią ${totals.avgKmPerWalkingDay} kilometra na dzień marszu, plus ${totals.seaKm} kilometrów przeprawy morskiej. ${stagesSummary}`,
    ].join('\n\n');
  }, []);

  return (
    <section id="teologia" className="py-16 md:py-24 border-b border-[#DFD8CA]">
      <div className="max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8">
        {/* Editorial Chapter Header */}
        <div className="mb-10 border-b border-[#DFD8CA] pb-8 space-y-6">
          <div>
            <p className="text-xs tracking-widest text-[#57534E] font-medium mb-3">
              Część I · Architektura duchowa i symboliczna
            </p>
            <h2 className="text-3xl sm:text-4xl lg:text-[2.75rem] font-serif font-semibold text-[#1C1917] leading-[1.12] max-w-3xl">
              Teologia Drogi, Dwa Rozmnożenia Chleba i Geometria Dwóch Trójkątów
            </h2>
            <p className="mt-4 text-base text-[#57534E] max-w-2xl leading-relaxed">
              Droga365 / Via Trinitatis 365 nie jest sumą przypadkowych etapów turystycznych, lecz spójną liturgią
              przestrzeni i czasu wpisaną w rytm słonecznych przesileń, ewangelicznych znaków chleba oraz trzech
              spotkań z punktem węzłowym w Kochłowicach.
            </p>
          </div>

          {/* Full Description Narration Player (AI TTS Online + Local Browser) */}
          <div className="no-print">
            <div className="text-xs font-medium text-[#57534E] mb-2">
              Odsłuchaj cały opis teologiczny i podsumowanie wszystkich etapów (Część I i II):
            </div>
            <TtsAudioPlayer
              text={fullDescriptionText}
              label="Odsłuchaj cały opis"
            />
          </div>
        </div>

        {/* Pattern D: Asymmetric Reading Canvas (70% essay / 30% archival margin notes) */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-start">
          {/* Main Narrative Column */}
          <div className="lg:col-span-8 space-y-12">
            {/* 1. Geometria Kochłowic */}
            <article className="space-y-4 max-w-prose">
              <h3 className="text-2xl font-serif font-semibold text-[#1C1917]">
                01. Punkt węzłowy w Kochłowicach i struktura dwóch Trójkątów
              </h3>
              <p className="editorial-dropcap text-[15.5px] leading-[1.8] text-[#292524]">
                Cała 365-dniowa pętla posiada jeden stały punkt odniesienia: kościół Trójcy Przenajświętszej w
                Kochłowicach (Ruda Śląska). Pojawia się on w harmonogramie dokładnie trzy razy — jako znak Trójcy
                Świętej, która otwiera, podtrzymuje i wieńczy każdą drogę człowieka. Pierwsze wyjście następuje{' '}
                <strong className="font-semibold text-[#1C1917]">14 czerwca</strong> (start Małego Trójkąta). Po
                piętnastu dniach marszu przez Jasną Górę i krakowskie Łagiewniki pielgrzym wraca do Kochłowic{' '}
                <strong className="font-semibold text-[#1C1917]">28 czerwca</strong>, by już następnego ranka —{' '}
                <strong className="font-semibold text-[#1C1917]">29 czerwca</strong> (w uroczystość św. Piotra i
                Pawła) — wyruszyć stąd na 350-dniowy Duży Trójkąt przez Santiago de Compostela, Rzym, Egipt, Synaj i
                Ziemię Świętą. Trzecie i ostateczne wejście do Kochłowic zamyka pełny rok{' '}
                <strong className="font-semibold text-[#1C1917]">13 czerwca</strong> roku następnego.
              </p>
              <p className="text-[15.5px] leading-[1.8] text-[#292524]">
                Pielgrzymka zachowuje rygor <strong className="font-semibold text-[#1C1917]">0% transportu kołowego</strong>{' '}
                przy średnim tempie marszu około 30–32 km dziennie. Jedynym dopuszczalnym przejściem niepieszym jest
                trzydniowa przeprawa morska z południa Włoch (Brindisi) do Egiptu (Port Said), nawiązująca do morskich
                podróży apostolskich św. Pawła i łącząca Europę z kontynentem afrykańskim oraz Azją.
              </p>
            </article>

            {/* 2. Dwa rozmnożenia chlebów i ryb */}
            <article className="space-y-6">
              <div className="max-w-prose space-y-3">
                <h3 className="text-2xl font-serif font-semibold text-[#1C1917]">
                  02. Dwa rozmnożenia chlebów i ryb w Ewangelii wg św. Mateusza
                </h3>
                <p className="text-[15.5px] leading-[1.8] text-[#292524]">
                  Biblijnym kluczem obu przerw kalendarzowych w Via Trinitatis 365 jest celowy paralelizm dwóch cudów
                  rozmnożenia chleba u św. Mateusza. <strong className="font-semibold text-[#1C1917]">Pierwsze i drugie
                  rozmnożenie chlebów odnoszą się wyłącznie do Przerwy Letniej i Przerwy Zimowej</strong> — pierwsze
                  ukazuje zbawienie Izraela, drugie zbawienie pogan całego świata.
                </p>
              </div>

              {/* Clean hairline exegetical comparison table — no card-in-card nesting */}
              <div className="border-t border-b border-[#DFD8CA] divide-y divide-[#DFD8CA] sm:divide-y-0 sm:grid sm:grid-cols-2 sm:divide-x">
                <div className="py-6 sm:pr-7 space-y-3">
                  <div className="text-xs font-mono text-[#8C3B1A] tracking-wide">
                    Mt 14,13–21 · Przerwa Letnia (18–24 VI)
                  </div>
                  <h4 className="text-xl font-serif font-semibold text-[#1C1917]">
                    Pierwsze rozmnożenie: zbawienie Izraela (5 chlebów, 2 ryby, 12 koszów)
                  </h4>
                  <p className="text-sm leading-relaxed text-[#44403C]">
                    Dokonuje się na zachodnim, żydowskim brzegu Jeziora Galilejskiego. Liczba{' '}
                    <strong>5 chlebów</strong> wskazuje na Pięcioksiąg Mojżesza (Torę), a{' '}
                    <strong>12 pełnych koszów</strong> (<em>kophinoi</em> — koszyków podróżnych Izraelitów) na
                    dwanaście pokoleń Izraela. Oznacza <strong>zbawienie Izraela</strong>, wierność Przymierzu i
                    zebranie okruchów obietnicy.
                  </p>
                  <p className="text-sm leading-relaxed text-[#1C1917] font-medium pt-1">
                    Odwzorowanie na szlaku: wyłącznie 7-dniowa Przerwa Letnia (18–24 VI, cisza w marszu z Jasnej Góry
                    do Łagiewnik) z kulminacją <strong>21 czerwca na Pustyni Błędowskiej</strong> oraz pobytem w{' '}
                    <strong>Ojcowie 23 czerwca w Dzień Ojca</strong>.
                  </p>
                </div>

                <div className="py-6 sm:pl-7 space-y-3">
                  <div className="text-xs font-mono text-[#1E3A8A] tracking-wide">
                    Mt 15,29–39 · Przerwa Zimowa (17–24 XII)
                  </div>
                  <h4 className="text-xl font-serif font-semibold text-[#1C1917]">
                    Drugie rozmnożenie: zbawienie pogan całego świata (7 chlebów, kilka rybek, 7 koszów)
                  </h4>
                  <p className="text-sm leading-relaxed text-[#44403C]">
                    Rozgrywa się na pogańskim, wschodnim wybrzeżu (Dekapol). Liczba <strong>7 chlebów</strong> i{' '}
                    <strong>7 wielkich koszów</strong> (<em>spyrides</em> — koszy używanych w świecie grecko-rzymskim,
                    w takim spuszczono św. Pawła z murów Damaszku) symbolizuje pełnię powszechności, siedemdziesiąt
                    narodów ziemi i <strong>zbawienie pogan całego świata</strong> (wszystkich kontynentów).
                  </p>
                  <p className="text-sm leading-relaxed text-[#1C1917] font-medium pt-1">
                    Odwzorowanie na szlaku: wyłącznie 8-dniowa Przerwa Zimowa w Watykanie i Rzymie (17–24 XII, 0 km,
                    Santa Maria Maggiore · <em>Sacra Culla</em>, przesilenie zimowe 21 XII).
                  </p>
                </div>
              </div>
            </article>

            {/* Pull Quote — subtle top/bottom hairlines, zero thick left bar */}
            <blockquote className="py-7 border-t border-b border-[#DFD8CA] my-8">
              <p className="text-2xl lg:text-[1.7rem] font-serif italic text-[#1C1917] leading-snug">
                „Przerwa Letnia niesie znak Pierwszego Rozmnożenia Chleba — zbawienia Izraela w siedmiu dniach ciszy w
                marszu; Przerwa Zimowa w Santa Maria Maggiore niesie znak Drugiego Rozmnożenia — zbawienia pogan całego
                świata w ośmiu dniach bezruchu przed Bożym Narodzeniem.”
              </p>
              <footer className="mt-3 text-xs tracking-wide text-[#57534E]">
                Klucz teologiczny obu przerw · 21 czerwca (Przesilenie Letnie · Mt 14) — 21 grudnia (O Oriens · Przesilenie Zimowe · Mt 15)
              </footer>
            </blockquote>

            {/* 3. Symbolika liczb, ciszy, przesileń i 29 lutego */}
            <article className="space-y-4 max-w-prose">
              <h3 className="text-2xl font-serif font-semibold text-[#1C1917]">
                03. Symbolika liczb, obu przesileń oraz dnia przestępnego (29 lutego)
              </h3>
              <p className="text-[15.5px] leading-[1.8] text-[#292524]">
                <strong className="font-semibold text-[#1C1917]">Przerwa Letnia (18–24 czerwca, 7 dni — Pierwsze
                rozmnożenie chleba: zbawienie Izraela)</strong>{' '}
                przypada w samym sercu Małego Trójkąta, podczas pieszego przejścia Szlakiem Orlich Gniazd z Jasnej Góry
                do krakowskich Łagiewnik. Nie jest to zatrzymanie ciała, lecz <em>zanurzenie w 7-dniowej ciszy</em> —
                świadome zawieszenie codziennej modlitwy różańcowej (zgodne z 7-dniową przerwą w cyklu Nowy RHZ365).
                Dokładnie w połowie tego tygodnia,{' '}
                <strong className="font-semibold text-[#1C1917]">21 czerwca na Pustyni Błędowskiej</strong>, przypada
                kulminacja przesilenia letniego — astronomiczny szczyt światła przeżywany pośród pustynnych piasków
                jako znak pustyni Izraela i zapowiedź Synaju. Dwa dni później,{' '}
                <strong className="font-semibold text-[#1C1917]">23 czerwca w Dzień Ojca</strong>, pielgrzym przeżywa
                pobyt w <strong className="font-semibold text-[#1C1917]">Ojcowie</strong> (Dolina Prądnika) — w duchu
                synostwa i zawierzenia Bogu Ojcu tuż przed wejściem do Sanktuarium Bożego Miłosierdzia. Liczba{' '}
                <strong>7</strong> oznacza pełnię stworzenia i odpocznienia w samym środku ludzkiego trudu i drogi.
              </p>
              <p className="text-[15.5px] leading-[1.8] text-[#292524]">
                <strong className="font-semibold text-[#1C1917]">Przerwa Zimowa (17–24 grudnia, 8 dni — Drugie
                rozmnożenie chleba: zbawienie pogan całego świata)</strong> jest
                jej dokładnym zwierciadlanym dopełnieniem: oznacza całkowite zatrzymanie fizyczne (0 km/dzień) w
                Watykanie i Rzymie. Jej duchowym ogniskiem pozostaje Bazylika Matki Bożej Większej (
                <em>Santa Maria Maggiore</em>), przechowująca relikwie Świętego Żłóbka (<em>Sacra Culla</em> —
                „Betlejem Zachodu”). Przez siedem dni rozbrzmiewają tam Wielkie Antyfony „O”, z punktem kulminacyjnym w
                dniu przesilenia zimowego <strong className="font-semibold text-[#1C1917]">21 grudnia</strong>{' '}
                (<em>O Oriens — O Wschodzie, Słońce sprawiedliwości</em>), a ósmy dzień — Wigilia — pieczętuje symbolikę{' '}
                <strong>Ósmego Dnia</strong> (dnia nowego stworzenia i Zmartwychwstania). W Boże Narodzenie{' '}
                <strong className="font-semibold text-[#1C1917]">25 grudnia</strong>, po Mszy św., pielgrzym wyrusza
                Via Appia na południe ku Egiptowi i Ziemi Świętej.
              </p>
              <p className="text-[15.5px] leading-[1.8] text-[#292524]">
                <strong className="font-semibold text-[#1C1917]">Rok przestępny (29 lutego)</strong> wnosi jeden
                nadliczbowy dzień czasu słonecznego. W architekturze Via Trinitatis 365 dzień ten nie przesuwa żadnej
                daty w kalendarzu: staje się całodziennym zatrzymaniem modlitewnym (0 km) na{' '}
                <strong className="font-semibold text-[#1C1917]">Golgocie</strong> (Bazylika Grobu Pańskiego w
                Jerozolimie) — jako kontemplacyjny zawias pomiędzy ewangeliczną wędrówką po Ziemi Świętej (do 28 II) a
                105-dniowym powrotem lądowym z posłaniem paschalnym do Kochłowic (1 III – 13 VI).
              </p>
            </article>
          </div>

          {/* Right Archival Margin Rail (30%) */}
          <aside className="lg:col-span-4 space-y-10 lg:border-l lg:border-[#DFD8CA] lg:pl-8">
            {/* Figure 1: Santa Maria Maggiore */}
            <figure>
              <div className="aspect-[4/3] overflow-hidden bg-[#EBE5DA] border border-[#DFD8CA]">
                {!basilicaErr ? (
                  <img
                    src={BASILICA_IMG}
                    alt="Wnętrze rzymskiej bazyliki Santa Maria Maggiore w adwentowym półmroku"
                    referrerPolicy="no-referrer"
                    onError={() => setBasilicaErr(true)}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div className="w-full h-full flex flex-col items-center justify-center p-6 text-center bg-[#EBE5DA] text-[#57534E]">
                    <BookOpen className="w-6 h-6 mb-2 text-[#8C3B1A]" />
                    <span className="font-serif text-base text-[#1C1917]">Santa Maria Maggiore · Sacra Culla</span>
                  </div>
                )}
              </div>
              <figcaption className="mt-2.5 text-xs font-serif italic text-[#57534E] leading-relaxed">
                Ryc. 1 — Bazylika Matki Bożej Większej w Rzymie („Betlejem Zachodu”), miejsce 8-dniowego zatrzymania
                adwentowego (17–24 XII) i kulminacji przesilenia zimowego 21 XII (<em>O Oriens</em>).
              </figcaption>
            </figure>

            {/* Margin Chronological Axis */}
            <div className="border-t border-[#DFD8CA] pt-6 space-y-4">
              <div className="text-xs tracking-widest text-[#57534E] font-medium">
                Oś liczb i przesileń
              </div>
              <dl className="space-y-3.5 text-sm">
                <div className="pb-3 border-b border-[#DFD8CA]/70">
                  <dt className="font-mono text-xs text-[#8C3B1A]">3× KOCHŁOWICE</dt>
                  <dd className="text-[#1C1917] mt-0.5">14 VI (Start I) · 28/29 VI (Zwornik) · 13 VI (Meta II)</dd>
                </div>
                <div className="pb-3 border-b border-[#DFD8CA]/70">
                  <dt className="font-mono text-xs text-[#8C3B1A]">7 DNI CISZY · 18–24 VI · I ROZMNOŻENIE (MT 14)</dt>
                  <dd className="text-[#1C1917] mt-0.5">
                    Zbawienie Izraela · Kulminacja <strong>21 VI na Pustyni Błędowskiej</strong> · Pobyt w{' '}
                    <strong>Ojcowie w Dzień Ojca (23 VI)</strong>
                  </dd>
                </div>
                <div className="pb-3 border-b border-[#DFD8CA]/70">
                  <dt className="font-mono text-xs text-[#1E3A8A]">8 DNI BEZRUCHU · 17–24 XII · II ROZMNOŻENIE (MT 15)</dt>
                  <dd className="text-[#1C1917] mt-0.5">
                    Zbawienie pogan całego świata · Ósmy Dzień w Rzymie (0 km) · Przesilenie zimowe 21 XII (<em>O Oriens</em>)
                  </dd>
                </div>
                <div>
                  <dt className="font-mono text-xs text-[#8C3B1A]">29 LUTEGO · ROK PRZESTĘPNY</dt>
                  <dd className="text-[#1C1917] mt-0.5">
                    Zatrzymanie na Golgocie (0 km) · Punkt zwrotny ku powrotowi do Kochłowic
                  </dd>
                </div>
              </dl>
            </div>

            {/* Figure 2: Mount Sinai */}
            <figure>
              <div className="aspect-[4/3] overflow-hidden bg-[#EBE5DA] border border-[#DFD8CA]">
                {!sinaiErr ? (
                  <img
                    src={SINAI_IMG}
                    alt="Kamienne schody pielgrzymie na Górę Synaj o świcie"
                    referrerPolicy="no-referrer"
                    onError={() => setSinaiErr(true)}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div className="w-full h-full flex flex-col items-center justify-center p-6 text-center bg-[#EBE5DA] text-[#57534E]">
                    <Compass className="w-6 h-6 mb-2 text-[#8C3B1A]" />
                    <span className="font-serif text-base text-[#1C1917]">Góra Synaj · Dżabal Musa</span>
                  </div>
                )}
              </div>
              <figcaption className="mt-2.5 text-xs font-serif italic text-[#57534E] leading-relaxed">
                Ryc. 2 — Kamienny trakt pielgrzymi na Górę Synaj (1 II), brama pomiędzy egipskim Szlakiem Świętej
                Rodziny a Ziemią Świętą i jerozolimską Golgotą.
              </figcaption>
            </figure>
          </aside>
        </div>
      </div>
    </section>
  );
}
