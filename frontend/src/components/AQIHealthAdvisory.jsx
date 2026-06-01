import { useState, useEffect } from 'react'
import { api } from '../api.js'
import { AQI_INFO } from '../utils/eaqi.js'
import './AQIHealthAdvisory.css'

// Zdravstveni savjeti po BiH/FBiH AQI kategorijama
const ADVISORY = {
  1: {
    icon: '✓',
    title: 'Dobar kvalitet zraka',
    summary: 'Kvalitet zraka je zadovoljavajući i ne predstavlja rizik po zdravlje.',
    groups: null,
    tips: [],
  },
  2: {
    icon: '⚠',
    title: 'Umjereno zagađen zrak',
    summary: 'Prihvatljiv kvalitet, ali vrlo osjetljive osobe mogu imati blage smetnje.',
    groups: 'Osobe s teškim respiratornim ili kardiovaskularnim bolestima.',
    tips: [
      'Osjetljive osobe mogu razmotriti ograničavanje duge intenzivne aktivnosti vani.',
      'Astmatičari i alergičari trebaju imati lijek pri ruci.',
    ],
  },
  3: {
    icon: '⚠',
    title: 'Nezdrav za osjetljive grupe',
    summary: 'Osjetljive grupe mogu osjetiti zdravstvene tegobe.',
    groups: 'Stariji, djeca, trudnice i osobe s bolestima srca ili pluća.',
    tips: [
      'Osjetljive grupe trebaju ograničiti boravak i aktivnost na otvorenom.',
      'Razmislite o nošenju zaštitne maske pri dužem boravku vani.',
      'Pratite simptome — kašalj, otežano disanje — i po potrebi konsultujte ljekara.',
    ],
  },
  4: {
    icon: '⚠',
    title: 'Nezdrav zrak',
    summary: 'Moguća pojava zdravstvenih tegoba kod cjelokupne populacije.',
    groups: 'Svi, posebno djeca, stariji, trudnice i kronični bolesnici.',
    tips: [
      'Ograničite boravak na otvorenom — samo nužni izlasci.',
      'Osjetljive grupe trebaju ostati u zatvorenom prostoru.',
      'Zatvorite prozore i vrata kako biste smanjili ulazak zagađenog zraka.',
      'Izbjegavajte fizičku aktivnost na otvorenom.',
    ],
  },
  5: {
    icon: '🚨',
    title: 'Vrlo nezdrav zrak',
    summary: 'Ozbiljna upozorenja za cjelokupnu javnost.',
    groups: 'Sve osobe — posebno djeca, stariji, trudnice i kronični bolesnici.',
    tips: [
      'Ostanite u zatvorenom prostoru s zatvorenim prozorima i vratima.',
      'Ako morate izaći, nosite FFP2 ili N95 masku.',
      'Djeca ne smiju biti na otvorenom.',
      'Izbjegavajte svaku fizičku aktivnost vani.',
      'Pratite zvanična saopćenja lokalnih vlasti.',
    ],
  },
  6: {
    icon: '🚨',
    title: 'Opasno — vanredno zdravstveno stanje',
    summary: 'Ozbiljan rizik od vanrednih zdravstvenih stanja za sve građane.',
    groups: 'Sve osobe.',
    tips: [
      'OSTANITE KOD KUĆE — izbjegavajte svaki boravak na otvorenom.',
      'Zatvorite sve prozore, vrata i ventilacijske otvore.',
      'U slučaju nužde nosite FFP2 ili N95 masku.',
      'Pratite simptome: otežano disanje, bol u grudima, kašalj.',
      'U hitnom slučaju nazovite hitnu pomoć (124).',
    ],
  },
}

function AdvisoryBanner({ worstLevel, aqiInfo }) {
  const adv = ADVISORY[worstLevel] ?? ADVISORY[1]
  if (worstLevel <= 1) {
    return (
      <div className="adv-banner adv-banner--ok" style={{ borderColor: aqiInfo.color }}>
        <span className="adv-banner-icon" style={{ color: aqiInfo.color }}>✓</span>
        <div>
          <div className="adv-banner-title" style={{ color: aqiInfo.color }}>{adv.title}</div>
          <div className="adv-banner-summary">{adv.summary}</div>
        </div>
        <span className="adv-level-badge" style={{ background: aqiInfo.color, color: aqiInfo.textColor }}>
          {aqiInfo.label}
        </span>
      </div>
    )
  }
  return (
    <div className="adv-banner adv-banner--warn" style={{ borderColor: aqiInfo.color, background: aqiInfo.color + '18' }}>
      <span className="adv-banner-icon">{adv.icon}</span>
      <div className="adv-banner-body">
        <div className="adv-banner-title" style={{ color: aqiInfo.color === '#ffff00' ? '#7a6000' : aqiInfo.color }}>
          {adv.title}
        </div>
        <div className="adv-banner-summary">{adv.summary}</div>
        {adv.groups && (
          <div className="adv-groups">
            <strong>Posebno rizične grupe:</strong> {adv.groups}
          </div>
        )}
        <ul className="adv-tips">
          {adv.tips.map((tip, i) => <li key={i}>{tip}</li>)}
        </ul>
      </div>
      <span className="adv-level-badge" style={{ background: aqiInfo.color, color: aqiInfo.textColor }}>
        {aqiInfo.label}
      </span>

    </div>
  )
}

function StationAdvisoryCard({ station }) {
  const level   = station.aqi_value ?? 0
  const aqiInfo = AQI_INFO[level] ?? AQI_INFO[0]
  const adv     = ADVISORY[level]

  if (!adv || level <= 2) return null

  const isDark = level >= 4

  return (
    <div className="station-adv-card" style={{ borderLeftColor: aqiInfo.color }}>
      <div className="station-adv-header">
        <div>
          <div className="station-adv-name">{station.stations?.station_name}</div>
          <div className="station-adv-city">{station.stations?.city}</div>
        </div>
        <span
          className="adv-level-badge"
          style={{ background: aqiInfo.color, color: aqiInfo.textColor }}
        >
          {aqiInfo.label}
        </span>
      </div>
      {adv.groups && (
        <div className="station-adv-groups">
          <strong>Rizične grupe:</strong> {adv.groups}
        </div>
      )}
      <ul className="adv-tips adv-tips--compact">
        {adv.tips.slice(0, 3).map((tip, i) => <li key={i}>{tip}</li>)}
      </ul>
    </div>
  )
}

function AQIHealthAdvisory() {
  const [aqiData,  setAqiData]  = useState([])
  const [loading,  setLoading]  = useState(true)
  const [expanded, setExpanded] = useState(false)

  useEffect(() => {
    api.get('/api/public/aqi')
      .then(d => setAqiData(d.aqi ?? []))
      .catch(() => {})
      .finally(() => setLoading(false))
  }, [])

  if (loading || aqiData.length === 0) return null

  const worstLevel = Math.max(...aqiData.map(s => s.aqi_value ?? 0))
  const aqiInfo    = AQI_INFO[worstLevel] ?? AQI_INFO[0]
  const warned     = aqiData.filter(s => (s.aqi_value ?? 0) >= 3)
                            .sort((a, b) => (b.aqi_value ?? 0) - (a.aqi_value ?? 0))

  return (
    <div className="adv-section">
      <div className="adv-section-header" onClick={() => setExpanded(v => !v)}>
        <span className="adv-section-title">Zdravstvene preporuke</span>
        <span className="adv-section-sub">Na osnovu trenutnog kvaliteta zraka</span>
        <span className="adv-chevron">{expanded ? '▲' : '▼'}</span>
      </div>

      <AdvisoryBanner worstLevel={worstLevel} aqiInfo={aqiInfo} />

      {expanded && warned.length > 0 && (
        <div className="station-adv-grid">
          <div className="station-adv-grid-title">Postaje sa povišenim zagađenjem</div>
          {warned.map(s => (
            <StationAdvisoryCard key={s.station_id} station={s} />
          ))}
        </div>
      )}

      {expanded && warned.length === 0 && (
        <div className="adv-all-ok">
          Sve stanice bilježe prihvatljiv kvalitet zraka. Nema posebnih preporuka.
        </div>
      )}
    </div>
  )
}

export default AQIHealthAdvisory
