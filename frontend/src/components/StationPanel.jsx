import { useState, useEffect } from 'react'
import {
  ResponsiveContainer, LineChart, Line, XAxis, YAxis,
  CartesianGrid, Tooltip, ReferenceArea,
  PieChart, Pie, Cell, Legend,
} from 'recharts'
import { getAQIInfo } from '../utils/eaqi.js'
import { api } from '../api.js'
import { lookupStationInfo, POLLUTANT_TAG_COLORS, ZONE_META } from '../data/stationInfo.js'
import './StationPanel.css'

const POLLUTANT_COLORS = {
  pm10: '#e74c3c',
  pm25: '#e67e22',
  no2:  '#8e44ad',
  o3:   '#2980b9',
  so2:  '#27ae60',
  co:   '#7f8c8d',
}

const POLL_KEY_MAP = { 'O3': 'o3', 'NO2': 'no2', 'SO2': 'so2', 'PM10': 'pm10', 'PM2.5': 'pm25', 'CO': 'co' }

const AQI_BANDS = [
  { y1: 0,   y2: 25,  fill: '#50f0e6' },
  { y1: 25,  y2: 50,  fill: '#50ccaa' },
  { y1: 50,  y2: 100, fill: '#f0e641' },
  { y1: 100, y2: 150, fill: '#ff5050' },
  { y1: 150, y2: 300, fill: '#960032' },
]

const PIE_DATA_KEYS = [
  { key: 'pm10', label: 'PM10'  },
  { key: 'pm25', label: 'PM2.5' },
  { key: 'no2',  label: 'NO₂'   },
  { key: 'o3',   label: 'O₃'    },
  { key: 'so2',  label: 'SO₂'   },
  { key: 'co',   label: 'CO'    },
]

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
    const date = new Date(point.timestamp)
    const dateLabel = date.toLocaleDateString('bs-BA', { day: 'numeric', month: 'numeric' })
    const timeLabel = date.toLocaleTimeString('bs-BA', { hour: '2-digit', minute: '2-digit' })
    return { ...point, time: i % step === 0 ? dateLabel : '', fullTime: `${dateLabel} ${timeLabel}` }
  })
}

function CustomLegend() {
  return (
    <div className="chart-legend">
      <span><svg width="20" height="10"><line x1="0" y1="5" x2="20" y2="5" stroke={POLLUTANT_COLORS.o3}  strokeWidth="2"/></svg> O₃</span>
      <span><svg width="20" height="10"><line x1="0" y1="5" x2="20" y2="5" stroke={POLLUTANT_COLORS.no2} strokeWidth="2" strokeDasharray="4 3"/></svg> NO₂</span>
      <span><svg width="20" height="10"><line x1="0" y1="5" x2="20" y2="5" stroke={POLLUTANT_COLORS.so2} strokeWidth="2" strokeDasharray="8 3"/></svg> SO₂</span>
    </div>
  )
}

// ── Info tab ────────────────────────────────────────────────────────────────
function InfoTab({ info }) {
  if (!info) {
    return (
      <div className="info-empty">
        <p>Nema statičkih podataka za ovu stanicu.</p>
      </div>
    )
  }

  const zoneMeta = Object.entries(ZONE_META).find(([k]) => info.zona?.startsWith(k))?.[1]
    ?? { icon: '📍', color: '#5d6d7e' }

  return (
    <div className="info-tab">
      {/* zone + mobile badge */}
      <div className="info-badges-row">
        <span className="info-zone-badge" style={{ borderColor: zoneMeta.color, color: zoneMeta.color }}>
          {zoneMeta.icon} {info.zona}
        </span>
        {info.mobilna && (
          <span className="info-mobile-badge">Mobilna / planirana mjerenja</span>
        )}
      </div>

      {/* location */}
      <div className="info-location">
        <span className="info-location-icon">📌</span>
        <span>{info.lokacija}</span>
      </div>

      {/* key facts grid */}
      <div className="info-facts">
        <div className="info-fact">
          <span className="info-fact-label">U radu od</span>
          <span className="info-fact-value">{info.uRaduOd ?? '—'}</span>
        </div>
        <div className="info-fact">
          <span className="info-fact-label">Nadm. visina</span>
          <span className="info-fact-value">{info.nadmorskaVisina ?? '—'}</span>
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

      {/* pollutant tags */}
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

      {/* description */}
      <div className="info-section">
        <h4 className="info-section-title">O stanici</h4>
        <p className="info-desc">{info.opis}</p>
      </div>

      {/* main sources */}
      <div className="info-section">
        <h4 className="info-section-title">Glavni izvori zagađenja</h4>
        <ul className="info-sources">
          {info.glavniIzvori.map((s, i) => (
            <li key={i}><span className="info-source-icon">⚠️</span>{s}</li>
          ))}
        </ul>
      </div>

      {/* meteo */}
      <div className="info-section">
        <h4 className="info-section-title">Meteorološki parametri</h4>
        <ul className="info-meteo">
          {info.meteo.map((m, i) => <li key={i}>{m}</li>)}
        </ul>
      </div>

      {/* note */}
      {info.napomena && (
        <div className="info-note">
          <span className="info-note-icon">ℹ️</span>
          <em>{info.napomena}</em>
        </div>
      )}
    </div>
  )
}

// ── Measurements tab ─────────────────────────────────────────────────────────
function MjerenjaTab({ station, hours, chartData, chartLoading }) {
  const pieData = PIE_DATA_KEYS.map(({ key, label }) => ({
    name: label, value: station[key] ?? 0, color: POLLUTANT_COLORS[key],
  })).filter(d => d.value > 0)

  return (
    <>
      <div className="panel-readings">
        {PIE_DATA_KEYS.map(({ key, label }) => (
          <div key={key} className="reading-item" style={{ '--dot-color': POLLUTANT_COLORS[key] }}>
            <span className="reading-label">{label}</span>
            <span className="reading-value">{station[key] != null ? station[key] : '—'}</span>
            <span className="reading-unit">{key === 'co' ? 'mg/m³' : 'µg/m³'}</span>
          </div>
        ))}
      </div>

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
                {AQI_BANDS.map(band => (
                  <ReferenceArea key={band.y1} y1={band.y1} y2={band.y2} fill={band.fill} fillOpacity={0.35} strokeOpacity={0} />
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
    </>
  )
}

// ── Main component ───────────────────────────────────────────────────────────
function StationPanel({ station, onClose, hours }) {
  const [activeTab, setActiveTab]     = useState('info')
  const [chartData, setChartData]     = useState([])
  const [chartLoading, setChartLoading] = useState(true)

  const aqi        = getAQIInfo(station)
  const stationInfo = lookupStationInfo(station.name, station.zone)

  // Reset tab and reload chart when station changes
  useEffect(() => {
    setActiveTab('info')
    setChartLoading(true)
    api.get(`/api/public/measurements/${station.id}?hours=${hours ?? 24}`)
      .then(data => setChartData(transformMeasurements(data.measurements)))
      .catch(() => setChartData([]))
      .finally(() => setChartLoading(false))
  }, [station.id, hours])

  return (
    <div className="station-panel">
      <div className="panel-header">
        <div className="panel-header-left">
          <span className="panel-station-name">{station.name}</span>
          <span className="panel-aqi-badge" style={{ background: aqi.color, color: aqi.textColor }}>
            {aqi.label}
          </span>
        </div>
        <button className="panel-close" onClick={onClose}>✕</button>
      </div>

      <div className="panel-tabs">
        <button
          className={`panel-tab${activeTab === 'info' ? ' panel-tab--active' : ''}`}
          onClick={() => setActiveTab('info')}
        >
          Info
        </button>
        <button
          className={`panel-tab${activeTab === 'mjerenja' ? ' panel-tab--active' : ''}`}
          onClick={() => setActiveTab('mjerenja')}
        >
          Mjerenja
        </button>
      </div>

      <div className="panel-body">
        {activeTab === 'info'
          ? <InfoTab info={stationInfo} />
          : <MjerenjaTab station={station} hours={hours} chartData={chartData} chartLoading={chartLoading} />
        }
      </div>
    </div>
  )
}

export default StationPanel
