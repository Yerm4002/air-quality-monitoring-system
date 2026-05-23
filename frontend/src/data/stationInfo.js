export const STATION_INFO = {
  'zenica-1': {
    naziv: 'AMS-1 Zenica-Centar',
    lokacija: 'Maršala Tita 73, Zenica (krov robne kuće „Bosanka")',
    zona: 'Urbana',
    koordinate: { E: "17° 54' 46''", N: "44° 11' 57''" },
    nadmorskaVisina: '335 m n.v.',
    uRaduOd: 2013,
    mobilna: false,
    polutanti: ['SO₂', 'NOₓ', 'O₃', 'CO', 'PM10', 'benzen', 'toluen', 'etilbenzen', 'ksilen'],
    meteo: ['brzina vjetra', 'smjer vjetra', 'temperatura', 'relativna vlažnost', 'atmosferski pritisak'],
    opis:
      'Referentna urbana stanica smještena ~20 m iznad tla u centru Zenice. ' +
      'Namijenjena praćenju pozadinskih koncentracija u urbanoj sredini. ' +
      'Povezana s gradskim displayem koji prikazuje satne prosjeke SO₂ i PM10.',
    glavniIzvori: [
      'ArcelorMittal Zenica (integrirana željezara)',
      'RMU Zenica (rudnik uglja)',
      'Male ložišnice i promet',
    ],
    napomena: 'Opremljena analizatorima za 11 polutanata + sistem za uzorkovanje ambijentalnog zraka.',
  },

  'zenica-2': {
    naziv: 'AMS-2 Zenica-Radakovo',
    lokacija: 'M. Čauševića 1, Radakovo (krov OŠ „Skender Kulenović")',
    zona: 'Urbana',
    koordinate: { E: "17° 55' 55''", N: "44° 11' 43''" },
    nadmorskaVisina: '340 m n.v.',
    uRaduOd: 2013,
    mobilna: false,
    polutanti: ['SO₂', 'NOₓ', 'O₃', 'CO', 'PM10', 'benzen', 'toluen', 'etilbenzen', 'ksilen'],
    meteo: ['brzina vjetra', 'smjer vjetra', 'temperatura', 'relativna vlažnost', 'atmosferski pritisak'],
    opis:
      'Urbana stanica u naselju Radakovo. Prati kvalitet zraka u urbanoj ' +
      'sredini Zenice. Povezana s displayem na frontalnom zidu škole.',
    glavniIzvori: [
      'ArcelorMittal Zenica',
      'Promet i grijanje kućanstava',
    ],
    napomena: 'Opremljena analizatorima za 11 polutanata + sistem za uzorkovanje zraka.',
  },

  'zenica-3': {
    naziv: 'AMS-3 Zenica-Tetovo',
    lokacija: 'Tetovo bb, prigradsko naselje Tetovo',
    zona: 'Prigradska / industrijska',
    koordinate: { E: "17° 53' 28''", N: "44° 13' 32''" },
    nadmorskaVisina: '337 m n.v.',
    uRaduOd: 2013,
    mobilna: false,
    polutanti: ['SO₂', 'NOₓ', 'O₃', 'CO', 'PM10', 'benzen', 'toluen', 'etilbenzen', 'ksilen'],
    meteo: ['brzina vjetra', 'smjer vjetra', 'temperatura', 'relativna vlažnost', 'atmosferski pritisak'],
    opis:
      'Prigradska stanica u blizini industrijske zone s metalurškim postrojenjima. ' +
      'Namijenjena praćenju uticaja industrije na prigradsko područje. ' +
      'Displej se nalazi u prostorijama mjesne ambulante u Tetovu.',
    glavniIzvori: [
      'ArcelorMittal Zenica – metalurška postrojenja (koksara, visoke peći)',
      'RMU Zenica',
    ],
    napomena: 'Opremljena analizatorima za 11 polutanata.',
  },

  'zenica-4': {
    naziv: 'AMS-4 Zenica-Brist',
    lokacija: 'Nurije Pozderca bb, naselje Brist (lokacija Meteorološke stanice Zenica)',
    zona: 'Urbana / industrijska',
    koordinate: { E: "17° 54' 02''", N: "44° 12' 08''" },
    nadmorskaVisina: '341 m n.v.',
    uRaduOd: 2013,
    mobilna: false,
    polutanti: ['SO₂', 'NOₓ', 'O₃', 'PM10'],
    meteo: ['brzina vjetra', 'smjer vjetra', 'temperatura', 'relativna vlažnost', 'atmosferski pritisak'],
    opis:
      'Stanica na granici industrijske zone (rudnik RMU Zenica). ' +
      'Dio je Federalne mreže stanica kojom upravlja Federalni hidrometeorološki ' +
      'zavod Sarajevo (fhmzbih.gov.ba). Prati urbano i industrijsko područje.',
    glavniIzvori: [
      'RMU Zenica (rudnik uglja, neposredna blizina)',
      'ArcelorMittal Zenica',
    ],
    napomena: 'Mjeri 4 polutanta (manji obim od ostalih zeničkih stanica). Podaci dostupni na fhmzbih.gov.ba.',
  },

  'zenica-5': {
    naziv: 'AMS-5 Vranduk (pozadinska stanica)',
    lokacija: 'Zabrce bb, jugoistočno od Tvrđave Vranduk',
    zona: 'Ruralna (pozadinska)',
    koordinate: { E: "17° 54' 26''", N: "44° 17' 22''" },
    nadmorskaVisina: '357 m n.v.',
    uRaduOd: 2019,
    mobilna: false,
    polutanti: ['SO₂', 'O₃', 'PMtot', 'PM10', 'PM4', 'PM2.5', 'PM1'],
    meteo: ['brzina vjetra', 'smjer vjetra', 'temperatura', 'relativna vlažnost', 'atmosferski pritisak'],
    opis:
      'Pozadinska ruralna stanica smještena dovoljno daleko od industrijskih ' +
      'izvora. Služi za ocjenu pozadinskih koncentracija i utvrđivanje ' +
      'transporta zagađujućih materija iz zeničke kotline prema sjeveru. ' +
      'Podaci dostupni na ceok-zdk.ba i fhmzbih.gov.ba.',
    glavniIzvori: [
      'Transport zagađenja iz zeničke kotline (ArcelorMittal, koksara)',
      'Lokalna ložišta',
    ],
    napomena: 'Mjeri frakcije čestica PM10, PM4, PM2.5 i PM1 — jedina stanica u mreži s ovakvim obimom čestica.',
  },

  kakanj: {
    naziv: 'AMS-6 Kakanj-Doboj',
    lokacija: 'Doboj bb, prigradsko naselje Doboj, Kakanj',
    zona: 'Urbano-industrijska',
    koordinate: { E: "18° 07' 14''", N: "44° 06' 53''" },
    nadmorskaVisina: '381 m n.v.',
    uRaduOd: 2008,
    mobilna: false,
    polutanti: ['SO₂', 'NOₓ', 'CO', 'O₃', 'PM10'],
    meteo: ['brzina vjetra', 'smjer vjetra', 'temperatura', 'relativna vlažnost', 'atmosferski pritisak'],
    opis:
      'Smještena jugoistočno od Tvornice cementa Kakanj i sjeverno od ' +
      'Separacije RMU Kakanj i Termoelektrane Kakanj. ' +
      'Dio Federalne mreže (fhmzbih.gov.ba). Podaci su dostupni i na stranici ' +
      'Općine Kakanj (kakanj.gov.ba). Stanica prati kombinirano urbano-industrijsku zonu.',
    glavniIzvori: [
      'Termoelektrana Kakanj (TE Kakanj) – značajan emiter SO₂ i PM10',
      'Tvornica cementa Kakanj',
      'RMU Kakanj – Separacija',
      'Mala ložišta i kućanstva',
    ],
    napomena: 'Počela s radom 2008. kao mobilna stanica; stacionarna od marta 2015. godine.',
  },

  visoko: {
    naziv: 'AMS-7 Visoko',
    lokacija: 'Branilaca 24, centar grada Visoko (blizina SŠ „Hazim Šabanović")',
    zona: 'Urbana / industrijska',
    koordinate: { E: "18° 10' 32''", N: "43° 59' 41''" },
    nadmorskaVisina: '425 m n.v.',
    uRaduOd: 2019,
    mobilna: false,
    polutanti: ['SO₂', 'H₂S', 'O₃', 'PM10'],
    meteo: ['brzina vjetra', 'smjer vjetra', 'temperatura', 'relativna vlažnost', 'atmosferski pritisak'],
    opis:
      'Najnovija automatska stanica u mreži. Mjeri H₂S kao specifičan ' +
      'polutant koji se emituje iz pogona za preradu kože (Prevent-Leather). ' +
      'Registrirana su prekoračenja satnih konc. H₂S za 839 h i dnevnih za 35 dana. ' +
      'Podaci na ceok-zdk.ba i fhmzbih.gov.ba.',
    glavniIzvori: [
      'Prevent-Leather – prerada kože (glavni izvor H₂S)',
      'Mala ložišta na čvrsta goriva',
      'Promet',
    ],
    napomena: 'Jedina stanica u mreži koja mjeri H₂S. Registrovana prekoračenja SO₂, H₂S i PM10.',
  },

  maglaj: {
    naziv: 'AMS Maglaj (planirana / mobilna mjerenja)',
    lokacija: 'Urbano područje Maglaja',
    zona: 'Urbana / industrijska',
    koordinate: null,
    nadmorskaVisina: null,
    uRaduOd: null,
    mobilna: true,
    polutanti: [
      'SO₂', 'NO₂', 'CO', 'PM10', 'O₃', 'taložna materija',
      'H₂S', 'methyl mercaptan', 'ethyl mercaptan', 'DMS', 'DMDS', 'EDS',
    ],
    meteo: ['brzina vjetra', 'smjer vjetra', 'temperatura', 'relativna vlažnost', 'atmosferski pritisak'],
    opis:
      'Stacionarna automatska stanica u Maglaju planirana je za Q1 2020. ' +
      'Do tada su vršena periodična namjenska mjerenja mobilnom stanicom ' +
      '(prosinac 2016. – siječanj 2017.). Mjerenja su pokazala prekoračenja ' +
      'dnevnih SO₂ (3 dana) i PM10 (23 dana) u zimskom periodu.',
    glavniIzvori: [
      'Natron Hayat d.o.o. – proizvodnja ambalažnog papira (veliki emiter SO₂ i PM10)',
      'Mala ložišta na čvrsta goriva u zimskom periodu',
    ],
    napomena:
      'Obavezno uključiti mjerenje H₂S i organosumpornih jedinjenja (MM, EM, DMS, DMDS, EDS) iz procesa Natron Hayat. ' +
      'Stanica je bila planirana ali njen status u sistemu provjeri s timom.',
  },

  tesanj: {
    naziv: 'AMS Tešanj (planirana / mobilna mjerenja)',
    lokacija: 'Urbano područje Tešnja',
    zona: 'Urbana',
    koordinate: null,
    nadmorskaVisina: null,
    uRaduOd: null,
    mobilna: true,
    polutanti: ['SO₂', 'NO₂', 'CO', 'PM10', 'O₃', 'taložna materija'],
    meteo: ['brzina vjetra', 'smjer vjetra', 'temperatura', 'relativna vlažnost', 'atmosferski pritisak'],
    opis:
      'Periodična namjenska mjerenja vršena mobilnom stanicom u tri perioda: ' +
      'jun–aug 2016., jan–feb 2017. i sep–okt 2018. ' +
      'U 2017. registrirana su prekoračenja satnih SO₂ (52 sata), dnevnih SO₂ (14 dana) ' +
      'i PM10 (15 dana) u zimskom periodu. ' +
      'U 2016. i 2018. godini nisu utvrđena prekoračenja graničnih vrijednosti.',
    glavniIzvori: [
      'Mala ložišta na čvrsta goriva (dominantni izvor u zimskom periodu)',
      'Lokalna industrija i promet',
    ],
    napomena:
      'Stacionarna stanica planirana za uspostavu zajedno s maglajskom u sklopu proširenja kantonalne mreže na 9 stanica. ' +
      'Status provjeri s timom.',
  },
}

// Colour coding for pollutant badges
export const POLLUTANT_TAG_COLORS = {
  'SO₂':              { bg: '#fdecea', text: '#c0392b', border: '#e74c3c' },
  'NOₓ':              { bg: '#fef3e2', text: '#d35400', border: '#e67e22' },
  'NO₂':              { bg: '#fef3e2', text: '#d35400', border: '#e67e22' },
  'PM10':             { bg: '#fdecea', text: '#922b21', border: '#c0392b' },
  'PM2.5':            { bg: '#fdecea', text: '#922b21', border: '#c0392b' },
  'PMtot':            { bg: '#fdecea', text: '#922b21', border: '#c0392b' },
  'PM4':              { bg: '#fdecea', text: '#922b21', border: '#c0392b' },
  'PM1':              { bg: '#fdecea', text: '#922b21', border: '#c0392b' },
  'O₃':               { bg: '#e9f7ef', text: '#1e8449', border: '#27ae60' },
  'CO':               { bg: '#f2f3f4', text: '#5d6d7e', border: '#7f8c8d' },
  'H₂S':              { bg: '#f5eef8', text: '#7d3c98', border: '#8e44ad' },
  'benzen':           { bg: '#eaf0fb', text: '#1a5491', border: '#2980b9' },
  'toluen':           { bg: '#eaf0fb', text: '#1a5491', border: '#2980b9' },
  'etilbenzen':       { bg: '#eaf0fb', text: '#1a5491', border: '#2980b9' },
  'ksilen':           { bg: '#eaf0fb', text: '#1a5491', border: '#2980b9' },
  'taložna materija': { bg: '#f2f3f4', text: '#5d6d7e', border: '#95a5a6' },
  'methyl mercaptan': { bg: '#f4ecf7', text: '#6c3483', border: '#8e44ad' },
  'ethyl mercaptan':  { bg: '#f4ecf7', text: '#6c3483', border: '#8e44ad' },
  'DMS':              { bg: '#f4ecf7', text: '#6c3483', border: '#8e44ad' },
  'DMDS':             { bg: '#f4ecf7', text: '#6c3483', border: '#8e44ad' },
  'EDS':              { bg: '#f4ecf7', text: '#6c3483', border: '#8e44ad' },
}

export const ZONE_META = {
  'Urbana':                    { icon: '🌆', color: '#1a5491' },
  'Urbana / industrijska':     { icon: '🏭', color: '#922b21' },
  'Urbano-industrijska':       { icon: '🏭', color: '#922b21' },
  'Prigradska / industrijska': { icon: '🏘️', color: '#d35400' },
  'Ruralna (pozadinska)':      { icon: '🌿', color: '#1e8449' },
}

// Match a station (name + zone/city) to its STATION_INFO key.
// Uses zone name first, then disambiguates Zenica stations by station name.
export function lookupStationInfo(stationName, zone) {
  const name = (stationName || '').toLowerCase()
  const z    = (zone || '').toLowerCase()

  if (z.includes('zenica')) {
    if (name.includes('centar')   || /ams.?1/.test(name)) return STATION_INFO['zenica-1']
    if (name.includes('radakovo') || /ams.?2/.test(name)) return STATION_INFO['zenica-2']
    if (name.includes('tetovo')   || /ams.?3/.test(name)) return STATION_INFO['zenica-3']
    if (name.includes('brist')    || /ams.?4/.test(name)) return STATION_INFO['zenica-4']
    if (name.includes('vranduk')  || /ams.?5/.test(name)) return STATION_INFO['zenica-5']
    return STATION_INFO['zenica-1']
  }
  if (z.includes('kakanj'))                               return STATION_INFO['kakanj']
  if (z.includes('visoko'))                               return STATION_INFO['visoko']
  if (z.includes('maglaj'))                               return STATION_INFO['maglaj']
  if (z.includes('tešanj') || z.includes('tesanj'))       return STATION_INFO['tesanj']
  return null
}
