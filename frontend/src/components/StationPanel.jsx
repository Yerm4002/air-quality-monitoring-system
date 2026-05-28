import { useState, useEffect, useCallback } from 'react'
import {
  ResponsiveContainer, LineChart, Line, XAxis, YAxis,
  CartesianGrid, Tooltip, ReferenceLine,
  PieChart, Pie, Cell, Legend,
} from 'recharts'
import { getAQIInfo, calculateEAQI } from '../utils/eaqi.js'
import { api } from '../api.js'
import { lookupStationInfo, POLLUTANT_TAG_COLORS, ZONE_META } from '../data/stationInfo.js'
import { LIMITS, NETWORKS } from '../data/stations.js'
import './StationPanel.css'

// ── Health advisory data per AQI level ───────────────────────────────────────

const HEALTH_ADVISORY = {
  2: {
    icon: '⚠',
    title: 'Umjereno zagađen zrak',
    color: '#7a6000', bg: '#fffde7', border: '#cccc00',
    tips: [
      'Vrlo osjetljive osobe mogu imati blage smetnje pri boravku na otvorenom.',
      'Astmatičari i alergičari trebaju imati lijek pri ruci.',
    ],
  },
  3: {
    icon: '⚠',
    title: 'Nezdrav za osjetljive grupe',
    color: '#8b4000', bg: '#fff3e0', border: '#ff7e00',
    tips: [
      'Stariji, djeca, trudnice i osobe s bolestima srca i pluća trebaju ograničiti boravak vani.',
      'Osjetljive grupe trebaju izbjegavati naporne aktivnosti na otvorenom.',
      'Pratite simptome disanja i po potrebi konsultujte ljekara.',
    ],
  },
  4: {
    icon: '⚠',
    title: 'Nezdrav zrak — preporučuju se zaštitne mjere',
    color: '#8b0000', bg: '#fff0f0', border: '#ff0000',
    tips: [
      'Moguća pojava zdravstvenih tegoba kod cjelokupne populacije.',
      'Ograničite boravak na otvorenom — samo nužni izlasci.',
      'Djeca, stariji i trudnice trebaju ostati u zatvorenom prostoru.',
      'Zatvorite prozore kako biste smanjili ulazak zagađenog zraka.',
    ],
  },
  5: {
    icon: '🚨',
    title: 'Vrlo nezdrav zrak — ozbiljna upozorenja',
    color: '#5c1a6b', bg: '#f5e6ff', border: '#8f3f97',
    tips: [
      'Ozbiljna upozorenja za cjelokupnu javnost.',
      'Ostanite u zatvorenom prostoru s zatvorenim prozorima i vratima.',
      'Ako morate izaći, nosite FFP2 ili N95 masku.',
      'Izbjegavajte svaku fizičku aktivnost vani.',
    ],
  },
  6: {
    icon: '🚨',
    title: 'Opasno — vanredno zdravstveno stanje',
    color: '#4a0010', bg: '#fff0f2', border: '#7e0023',
    tips: [
      'Ozbiljan rizik od vanrednih zdravstvenih stanja za sve građane.',
      'OSTANITE KOD KUĆE — izbjegavajte svaki boravak na otvorenom.',
      'Zatvorite sve prozore, vrata i ventilacijske otvore.',
      'U hitnom slučaju nazovite hitnu pomoć (124).',
    ],
  },
}

// ── Constants ────────────────────────────────────────────────────────────────

const POLLUTANT_COLORS = {
  pm10: '#e74c3c', pm25: '#e67e22', no2: '#8e44ad',
  o3:   '#2980b9', so2:  '#27ae60', co:  '#7f8c8d',
}

const POLL_KEY_MAP = { 'O3': 'o3', 'NO2': 'no2', 'SO2': 'so2', 'PM10': 'pm10', 'PM2.5': 'pm25', 'CO': 'co' }

const POLL_COLS = [
  { key: 'pm10', label: 'PM10',  unit: 'µg/m³' },
  { key: 'pm25', label: 'PM2.5', unit: 'µg/m³' },
  { key: 'no2',  label: 'NO₂',   unit: 'µg/m³' },
  { key: 'so2',  label: 'SO₂',   unit: 'µg/m³' },
  { key: 'o3',   label: 'O₃',    unit: 'µg/m³' },
  { key: 'co',   label: 'CO',    unit: 'mg/m³'  },
]

// GV reference lines per polutantu (satne GV, BiH Pravilnik FBiH 1/12)
const GV_LINES = [
  { key: 'o3',  value: 120, label: 'GV O₃',  stroke: POLLUTANT_COLORS.o3  },
  { key: 'no2', value: 200, label: 'GV NO₂', stroke: POLLUTANT_COLORS.no2 },
  { key: 'so2', value: 350, label: 'GV SO₂', stroke: POLLUTANT_COLORS.so2 },
]

const PIE_DATA_KEYS = [
  { key: 'pm10', label: 'PM10'  },
  { key: 'pm25', label: 'PM2.5' },
  { key: 'no2',  label: 'NO₂'   },
  { key: 'o3',   label: 'O₃'    },
  { key: 'so2',  label: 'SO₂'   },
  { key: 'co',   label: 'CO'    },
]

const STATUS_LABELS = {
  active:      { label: 'Aktivna',    color: '#27ae60' },
  inactive:    { label: 'Neaktivna',  color: '#e74c3c' },
  maintenance: { label: 'Održavanje', color: '#f39c12' },
}

// ── Helpers ──────────────────────────────────────────────────────────────────

function pctColor(ratio) {
  return ratio >= 1 ? '#c0392b' : ratio >= 0.75 ? '#e67e22' : '#27ae60'
}

function transformMeasurements(measurements) {
  const map = {}
  measurements.forEach(m => {
    const key = POLL_KEY_MAP[m.pollutants?.name]
    if (!key) return
    const ts = m.timestamp
    if (!map[ts]) map[ts] = { timestamp: ts }
    map[ts][key] = parseFloat(m.value)
  })
  const sorted = Object.values(map).sort((a, b) => new Date(a.timestamp) - new Date(b.timestamp))
  const step = Math.max(1, Math.floor(sorted.length / 8))
  return sorted.map((point, i) => {
    const date = new Date(point.timestamp.endsWith('Z') ? point.timestamp : point.timestamp + 'Z')
    const dateLabel = date.toLocaleDateString('bs-BA', { day: 'numeric', month: 'numeric' })
    const timeLabel = date.toLocaleTimeString('bs-BA', { hour: '2-digit', minute: '2-digit' })
    return { ...point, time: i % step === 0 ? timeLabel : '', fullTime: `${dateLabel} ${timeLabel}` }
  })
}

// ── Pollutant card (section 2) ───────────────────────────────────────────────

function PollutantCard({ col, val }) {
  const limit   = LIMITS[col.key]?.value
  const ratio   = val != null && limit ? val / limit : null
  const color   = ratio != null ? pctColor(ratio) : '#b0bec8'
  const exceeds = ratio != null && ratio >= 1

  return (
    <div className={`sp-poll-card${exceeds ? ' sp-poll-card--exceeds' : ''}`}>
      <span className="sp-poll-name">{col.label}</span>
      <span className="sp-poll-value" style={{ color: val != null ? color : '#b0bec8' }}>
        {val != null ? val : '—'}
        {exceeds && <span className="sp-poll-warn"> ⚠</span>}
      </span>
      <span className="sp-poll-unit">{col.unit}</span>
      {val != null && ratio != null && (
        <div className="sp-poll-bar">
          <div
            className="sp-poll-bar-fill"
            style={{ width: `${Math.min(ratio * 100, 100)}%`, background: color }}
          />
        </div>
      )}
    </div>
  )
}

// ── Health advisory banner ────────────────────────────────────────────────────

function HealthAdvisory({ level }) {
  const adv = HEALTH_ADVISORY[level]
  if (!adv) return null
  return (
    <div className="sp-advisory" style={{ borderColor: adv.border }}>
      <span className="sp-advisory-icon">{adv.icon}</span>
      <span className="sp-advisory-title" style={{ color: adv.color }}>
        {adv.title} — {adv.tips[0]}
      </span>
    </div>
  )
}

// ── Info tab ─────────────────────────────────────────────────────────────────

function InfoTab({ info, station }) {
  if (!info) {
    return (
      <div className="sp-info-cols">
        <div className="sp-info-col">
          <p className="sp-info-col-title">O stanici</p>
          <p className="sp-info-empty">Nema statičkih podataka za ovu stanicu.</p>
        </div>
        <div className="sp-info-col">
          <p className="sp-info-col-title">Dodatne informacije</p>
          <p className="sp-info-empty">Nema opisa.</p>
          <p className="sp-coords">{station.lat?.toFixed(4)}, {station.lng?.toFixed(4)}</p>
        </div>
      </div>
    )
  }

  const zoneMeta = Object.entries(ZONE_META).find(([k]) => info.zona?.startsWith(k))?.[1]
    ?? { icon: '📍', color: '#5d6d7e' }

  return (
    <div className="sp-info-cols">
      {/* Left column */}
      <div className="sp-info-col">
        <p className="sp-info-col-title">O stanici</p>

        <div className="info-location">
          <span className="info-location-icon">📌</span>
          <span>{info.lokacija}</span>
        </div>

        <div className="info-facts">
          <div className="info-fact">
            <span className="info-fact-label">U radu od</span>
            <span className="info-fact-value">{info.uRaduOd ?? '—'}</span>
          </div>
          <div className="info-fact">
            <span className="info-fact-label">Nadm. visina</span>
            <span className="info-fact-value">{info.nadmorskaVisina ?? '—'}</span>
          </div>
          <div className="info-fact">
            <span className="info-fact-label">Tip okoline</span>
            <span className="info-fact-value" style={{ color: zoneMeta.color }}>
              {zoneMeta.icon} {info.zona}
            </span>
          </div>
          {info.koordinate && (
            <>
              <div className="info-fact">
                <span className="info-fact-label">Geografska dužina</span>
                <span className="info-fact-value">{info.koordinate.E}</span>
              </div>
              <div className="info-fact">
                <span className="info-fact-label">Geografska širina</span>
                <span className="info-fact-value">{info.koordinate.N}</span>
              </div>
            </>
          )}
        </div>

        {info.polutanti?.length > 0 && (
          <div className="info-section">
            <h4 className="info-section-title">Mjereni polutanti</h4>
            <div className="info-tags">
              {info.polutanti.map(p => {
                const c = POLLUTANT_TAG_COLORS[p] ?? { bg: '#f2f3f4', text: '#555', border: '#aaa' }
                return (
                  <span key={p} className="info-tag" style={{ background: c.bg, color: c.text, borderColor: c.border }}>
                    {p}
                  </span>
                )
              })}
            </div>
          </div>
        )}

        {info.meteo?.length > 0 && (
          <div className="info-section">
            <h4 className="info-section-title">Meteorološki parametri</h4>
            <ul className="info-meteo">
              {info.meteo.map((m, i) => <li key={i}>{m}</li>)}
            </ul>
          </div>
        )}
      </div>

      {/* Right column */}
      <div className="sp-info-col">
        <p className="sp-info-col-title">Dodatne informacije</p>

        {info.mobilna && (
          <span className="info-mobile-badge">Mobilna / planirana mjerenja</span>
        )}

        <div className="info-section">
          <h4 className="info-section-title">O stanici</h4>
          <p className="info-desc">{info.opis ?? 'Nema opisa.'}</p>
        </div>

        {info.glavniIzvori?.length > 0 && (
          <div className="info-section">
            <h4 className="info-section-title">Glavni izvori zagađenja</h4>
            <ul className="info-sources">
              {info.glavniIzvori.map((s, i) => (
                <li key={i}><span className="info-source-icon">⚠️</span>{s}</li>
              ))}
            </ul>
          </div>
        )}

        {info.napomena && (
          <div className="info-note">
            <span className="info-note-icon">ℹ️</span>
            <em>{info.napomena}</em>
          </div>
        )}

        <p className="sp-coords">{station.lat?.toFixed(4)}, {station.lng?.toFixed(4)}</p>
      </div>
    </div>
  )
}

// ── Mjerenja tab ─────────────────────────────────────────────────────────────

function CustomLegend() {
  return (
    <div className="chart-legend">
      <span><svg width="20" height="10"><line x1="0" y1="5" x2="20" y2="5" stroke={POLLUTANT_COLORS.o3}  strokeWidth="2"/></svg> O₃</span>
      <span><svg width="20" height="10"><line x1="0" y1="5" x2="20" y2="5" stroke={POLLUTANT_COLORS.no2} strokeWidth="2" strokeDasharray="4 3"/></svg> NO₂</span>
      <span><svg width="20" height="10"><line x1="0" y1="5" x2="20" y2="5" stroke={POLLUTANT_COLORS.so2} strokeWidth="2" strokeDasharray="8 3"/></svg> SO₂</span>
    </div>
  )
}

function MjerenjaTab({ station, hours, chartData, chartLoading }) {
  const pieData = PIE_DATA_KEYS.map(({ key, label }) => ({
    name: label, value: station[key] ?? 0, color: POLLUTANT_COLORS[key],
  })).filter(d => d.value > 0)

  return (
    <div className="sp-mjerenja">
      <div className="panel-section">
        <h3 className="panel-section-title">
          Podaci za posljednjih {hours ?? 24}{' '}
          {(hours ?? 24) === 1 ? 'sat' : (hours ?? 24) < 5 ? 'sata' : 'sati'}
        </h3>
        {chartLoading && <p className="panel-loading">Učitavanje…</p>}
        {!chartLoading && chartData.length === 0 && (
          <p className="panel-loading">Nema podataka za odabrani period.</p>
        )}
        {!chartLoading && chartData.length > 0 && (
          <>
            <CustomLegend />
            <ResponsiveContainer width="100%" height={220}>
              <LineChart data={chartData} margin={{ top: 4, right: 16, left: -10, bottom: 0 }}>
                {GV_LINES.map(gv => (
                  <ReferenceLine key={gv.key} y={gv.value} stroke={gv.stroke} strokeDasharray="5 3" strokeOpacity={0.6}
                    label={{ value: gv.label, position: 'insideTopRight', fontSize: 9, fill: gv.stroke, opacity: 0.8 }} />
                ))}
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(0,0,0,0.08)" vertical={false} />
                <XAxis dataKey="time" tick={{ fontSize: 10 }} interval={0} />
                <YAxis tick={{ fontSize: 10 }} domain={[0, 'auto']} />
                <Tooltip
                  formatter={(val, name) => [`${val} µg/m³`, name]}
                  labelFormatter={(_, payload) => payload?.[0]?.payload?.fullTime ?? ''}
                  contentStyle={{ fontSize: '0.78rem' }}
                />
                <Line type="monotone" dataKey="o3"  stroke={POLLUTANT_COLORS.o3}  strokeWidth={2}   dot={false} name="O₃"  />
                <Line type="monotone" dataKey="no2" stroke={POLLUTANT_COLORS.no2} strokeWidth={1.5} dot={false} name="NO₂" strokeDasharray="5 3" />
                <Line type="monotone" dataKey="so2" stroke={POLLUTANT_COLORS.so2} strokeWidth={1.5} dot={false} name="SO₂" strokeDasharray="9 3" />
              </LineChart>
            </ResponsiveContainer>
          </>
        )}
      </div>

      <div className="panel-section">
        <h3 className="panel-section-title">Raspodjela onečišćivača</h3>
        <ResponsiveContainer width="100%" height={240}>
          <PieChart>
            <Pie data={pieData} cx="50%" cy="50%" innerRadius={55} outerRadius={95} paddingAngle={3} dataKey="value">
              {pieData.map(entry => <Cell key={entry.name} fill={entry.color} />)}
            </Pie>
            <Tooltip formatter={(val, name) => [`${val} µg/m³`, name]} contentStyle={{ fontSize: '0.78rem' }} />
            <Legend iconType="circle" iconSize={10} formatter={value => <span style={{ fontSize: '0.78rem' }}>{value}</span>} />
          </PieChart>
        </ResponsiveContainer>
      </div>
    </div>
  )
}

// ── Main component ───────────────────────────────────────────────────────────

function StationPanel({ station, onClose, hours, hideInfo }) {
  const [activeTab, setActiveTab]       = useState('mjerenja')
  const [chartData, setChartData]       = useState([])
  const [chartLoading, setChartLoading] = useState(true)

  const aqi     = getAQIInfo(station)
  const stInfo  = lookupStationInfo(station.name, station.zone)
  const status  = STATUS_LABELS[station.status] ?? STATUS_LABELS.inactive
  const network = NETWORKS.find(n => n.id === station.networkId)

  // Reload chart when station or time range changes
  useEffect(() => {
    setActiveTab('mjerenja')
    setChartLoading(true)
    api.get(`/api/public/measurements/${station.id}?hours=${hours ?? 24}`)
      .then(data => setChartData(transformMeasurements(data.measurements)))
      .catch(() => setChartData([]))
      .finally(() => setChartLoading(false))
  }, [station.id, hours])

  // Close on Escape
  const handleKey = useCallback(e => { if (e.key === 'Escape') onClose() }, [onClose])
  useEffect(() => {
    document.addEventListener('keydown', handleKey)
    return () => document.removeEventListener('keydown', handleKey)
  }, [handleKey])

  return (
    <div className="sp-backdrop" onClick={onClose}>
      <div className="sp-modal" onClick={e => e.stopPropagation()}>

        {/* ── Header ── */}
        <div className="sp-header">
          <div className="sp-header-left">
            <h2 className="sp-station-name">{station.name}</h2>
            <div className="sp-header-badges">
              {station.zone && <span className="sp-badge">{station.zone}</span>}
              {station.type && <span className="sp-badge">{station.type}</span>}
              {network      && <span className="sp-badge sp-badge--network">{network.abbr}</span>}
            </div>
          </div>
          <div className="sp-header-right">
            <span className="sp-aqi-large" style={{ background: aqi.color, color: aqi.textColor }}>
              {aqi.aqi != null ? `${aqi.aqi} — ` : ''}{aqi.label}
            </span>
            <div className="sp-status">
              <span className="sp-status-dot" style={{ background: status.color }} />
              <span>{status.label}</span>
            </div>
          </div>
          <button className="sp-close" onClick={onClose} aria-label="Zatvori">×</button>
        </div>

        {/* ── Scrollable body ── */}
        <div className="sp-body">

          {/* Health advisory — shown only when AQI >= 3 */}
          <HealthAdvisory level={calculateEAQI(station)} />

          {/* Tab bar */}
          <div className="sp-tabs">
            {!hideInfo && (
              <button
                className={`sp-tab${activeTab === 'info' ? ' sp-tab--active' : ''}`}
                onClick={() => setActiveTab('info')}
              >
                Info
              </button>
            )}
            <button
              className={`sp-tab${activeTab === 'mjerenja' ? ' sp-tab--active' : ''}`}
              onClick={() => setActiveTab('mjerenja')}
            >
              Mjerenja
            </button>
          </div>

          {/* Current pollutant readings — visible only on Mjerenja tab */}
          {activeTab === 'mjerenja' && (
            <div className="sp-readings-section">
              <p className="sp-section-label">Trenutne vrijednosti</p>
              <div className="sp-readings-grid">
                {POLL_COLS.map(col => (
                  <PollutantCard key={col.key} col={col} val={station[col.key] ?? null} />
                ))}
              </div>
            </div>
          )}

          {/* Tab content */}
          <div className="sp-tab-content">
            {activeTab === 'info'
              ? <InfoTab info={stInfo} station={station} />
              : <MjerenjaTab station={station} hours={hours} chartData={chartData} chartLoading={chartLoading} />
            }
          </div>

        </div>
      </div>
    </div>
  )
}

export default StationPanel
