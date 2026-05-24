import { useState, useEffect } from 'react'
import { api } from '../api.js'
import { AQI_INFO } from '../utils/eaqi.js'
import './AQIHealthAdvisory.css'

const ADVISORY = {
  1: {
    icon: '✓',
    title: 'Kvalitet zraka je dobar',
    summary: 'Nema posebnih zdravstvenih rizika. Uživajte na otvorenom.',
    groups: null,
    tips: [],
  },
  2: {
    icon: '✓',
    title: 'Kvalitet zraka je prihvatljiv',
    summary: 'Kvalitet zraka je zadovoljavajući za većinu osoba.',
    groups: 'Izuzetno osjetljive osobe s teškim respiratornim bolestima.',
    tips: [
      'Osjetljive osobe mogu razmotriti ograničavanje duge intenzivne aktivnosti vani.',
    ],
  },
  3: {
    icon: '⚠',
    title: 'Umjereno zagađenje zraka',
    summary: 'Osjetljive grupe mogu osjetiti zdravstvene smetnje.',
    groups: 'Djeca, stariji, trudnice i osobe s bolestima srca ili pluća.',
    tips: [
      'Osjetljive grupe trebaju ograničiti dugu intenzivnu aktivnost na otvorenom.',
      'Razmislite o nošenju zaštitne maske pri dužem boravku vani.',
      'Pratite simptome — kašalj, otežano disanje — i po potrebi konsultujte ljekara.',
    ],
  },
  4: {
    icon: '⚠',
    title: 'Loš kvalitet zraka',
    summary: 'Preporučuju se zaštitne mjere za sve stanovnike.',
    groups: 'Svi, posebno djeca, stariji, trudnice i kronični bolesnici.',
    tips: [
      'Nosite zaštitnu masku (FFP2 ili N95) na otvorenom.',
      'Ograničite boravak na otvorenom — samo nužni izlasci.',
      'Osjetljive grupe trebaju ostati u zatvorenom prostoru.',
      'Zatvorite prozore i vrata kako biste smanjili ulazak zagađenog zraka.',
      'Izbjegavajte fizičku aktivnost na otvorenom.',
    ],
  },
  5: {
    icon: '🚨',
    title: 'Jako loš kvalitet zraka',
    summary: 'Preporučuje se ostanak u zatvorenom prostoru.',
    groups: 'Sve osobe — posebno djeca, stariji, trudnice i kronični bolesnici.',
    tips: [
      'Ostanite u zatvorenom prostoru s zatvorenim prozorima i vratima.',
      'Ako morate izaći, nosite FFP2 ili N95 masku.',
      'Djeca ne smiju biti na otvorenom.',
      'Izbjegavajte svaku fizičku aktivnost vani.',
      'Upalite pročišćivač zraka ako ga imate.',
      'Pratite zvanična saopćenja lokalnih vlasti.',
    ],
  },
  6: {
    icon: '🚨',
    title: 'Izuzetno loš kvalitet zraka — hitno upozorenje',
    summary: 'Sve osobe su izložene riziku. Ostanite kod kuće.',
    groups: 'Sve osobe.',
    tips: [
      'OSTANITE KOD KUĆE — izbjegavajte svaki boravak na otvorenom.',
      'Zatvorite sve prozore, vrata i ventilacijske otvore.',
      'U slučaju nužde nosite FFP2 ili N95 masku.',
      'Upalite pročišćivač zraka s HEPA filterom ako ga imate.',
      'Pratite simptome: otežano disanje, bol u grudima, kašalj.',
      'U hitnom slučaju nazovite hitnu pomoć (124).',
    ],
  },
}

function AdvisoryBanner({ worstLevel, aqiInfo }) {
  const adv = ADVISORY[worstLevel] ?? ADVISORY[1]
  if (worstLevel <= 2) {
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
        <div className="adv-banner-title" style={{ color: aqiInfo.color === '#F0E641' ? '#7a6a00' : aqiInfo.color }}>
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
          Sve postaje bilježe prihvatljiv kvalitet zraka. Nema posebnih preporuka.
        </div>
      )}
    </div>
  )
}

export default AQIHealthAdvisory
