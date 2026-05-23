import { useState, useEffect } from 'react'
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid,
  Tooltip, Legend, ResponsiveContainer, Cell,
} from 'recharts'
import { NETWORKS, STATION_INFO, LIMITS } from '../data/stations.js'
import { getAQIInfo } from '../utils/eaqi.js'
import { api } from '../api.js'
import './Page.css'
import './Mreze.css'

const STATUS_LABELS = {
  active:      { label: 'Aktivna',    color: '#27ae60' },
  inactive:    { label: 'Neaktivna',  color: '#e74c3c' },
  maintenance: { label: 'Održavanje', color: '#f39c12' },
}

const TYPE_LABELS = {
  kantonalna:   'Kantonalna',
  lokalna:      'Lokalna',
  industrijska: 'Industrijska',
}

const NETWORK_COLORS = {
  kantonalna:   '#1a5491',
  lokalna:      '#27ae60',
  industrijska: '#e67e22',
}

const POLLUTANT_MAP = {
  'PM2.5': 'pm25', 'PM10': 'pm10', 'NO2': 'no2',
  'O3': 'o3', 'SO2': 'so2', 'CO': 'co',
}

const COLS = [
  { key: 'pm10', label: 'PM10',  unit: 'µg/m³' },
  { key: 'pm25', label: 'PM2.5', unit: 'µg/m³' },
  { key: 'no2',  label: 'NO₂',   unit: 'µg/m³' },
  { key: 'so2',  label: 'SO₂',   unit: 'µg/m³' },
  { key: 'o3',   label: 'O₃',    unit: 'µg/m³' },
  { key: 'co',   label: 'CO',    unit: 'mg/m³'  },
]

function stationInfo(name) {
  return STATION_INFO[name] ?? { networkId: null, type: '—' }
}

function pctColor(ratio) {
  return ratio >= 1 ? '#c0392b' : ratio >= 0.75 ? '#e67e22' : '#27ae60'
}

// Kept for potential reuse
function ValueCell({ val, limitKey }) {
  if (val == null) return <td className="val-cell">—</td>
  const limit = LIMITS[limitKey]?.value
  const ratio = limit ? val / limit : 0
  const color = pctColor(ratio)
  return (
    <td className="val-cell">
      <span style={{ color, fontWeight: ratio >= 1 ? '700' : '400' }}>{val}</span>
      {ratio >= 1 && <span className="exceed-flag"> ⚠</span>}
    </td>
  )
}

function InlinePollutantCell({ col, val }) {
  const limit = LIMITS[col.key]?.value
  const ratio = val != null && limit ? val / limit : null
  const color = ratio != null ? pctColor(ratio) : '#bbc8d4'
  return (
    <div className="mreze__inline-poll-cell">
      <span className="mreze__inline-poll-label">{col.label}</span>
      <span className="mreze__inline-poll-value" style={{ color: val != null ? color : '#bbc8d4', fontWeight: ratio != null && ratio >= 1 ? '700' : '600' }}>
        {val != null ? val : '—'}
        {ratio != null && ratio >= 1 && <span className="exceed-flag"> ⚠</span>}
      </span>
      <span className="mreze__inline-poll-unit">{col.unit}</span>
    </div>
  )
}

function PollutantCell({ col, val, large }) {
  const limit = LIMITS[col.key]?.value
  const ratio = val != null && limit ? val / limit : null
  const color = ratio != null ? pctColor(ratio) : '#bbc8d4'

  return (
    <div className={`mreze__pollutant-cell${large ? ' mreze__pollutant-cell--large' : ''}`}>
      <span className="mreze__poll-label">{col.label}</span>
      <span className="mreze__poll-value" style={{ color: val != null ? color : '#bbc8d4' }}>
        {val != null ? val : '—'}
        {ratio != null && ratio >= 1 && <span className="exceed-flag"> ⚠</span>}
      </span>
      <span className="mreze__poll-unit">{col.unit}</span>
      {val != null && (
        <div className="mreze__progress-bar">
          <div
            className="mreze__progress-fill"
            style={{ width: `${Math.min((ratio ?? 0) * 100, 100)}%`, background: color }}
          />
        </div>
      )}
    </div>
  )
}

function SkeletonCard() {
  return (
    <div className="mreze__skeleton-card">
      <div className="mreze__skeleton-line mreze__skeleton-line--title" />
      <div className="mreze__skeleton-line mreze__skeleton-line--sub" />
      <div className="mreze__skeleton-poll-grid">
        {Array.from({ length: 6 }).map((_, i) => (
          <div key={i} className="mreze__skeleton-cell" />
        ))}
      </div>
    </div>
  )
}

function StationDetail({ station, onClose }) {
  const aqi    = getAQIInfo(station)
  const status = STATUS_LABELS[station.status] ?? STATUS_LABELS.inactive

  const chartData = COLS.map(c => {
    const val   = station[c.key]
    const limit = LIMITS[c.key]?.value
    const pct   = val != null && limit ? Math.round((val / limit) * 100) : 0
    return { name: c.label, Izmjereno: pct, GV: 100, pct }
  })

  const yMax = Math.max(150, ...chartData.map(d => d.Izmjereno + 20))

  return (
    <div className="mreze__detail-panel">
      <div className="mreze__detail-header">
        <div className="mreze__detail-title-row">
          <div>
            <h2 className="mreze__detail-name">{station.name}</h2>
            <span className="mreze__detail-zone">{station.zone}</span>
          </div>
          <div className="mreze__detail-header-right">
            <span className="aqi-badge" style={{ background: aqi.color, color: aqi.textColor }}>
              {aqi.label}
            </span>
            <button className="mreze__close-btn" onClick={onClose} aria-label="Zatvori">×</button>
          </div>
        </div>
        <div className="mreze__detail-meta">
          <span className="status-dot" style={{ background: status.color }} />
          <span className="status-label">{status.label}</span>
          <span className="mreze__detail-sep">·</span>
          <span className="type-badge">{station.type}</span>
          <span className="mreze__detail-sep">·</span>
          <span className="mreze__detail-coords">{station.lat.toFixed(4)}, {station.lng.toFixed(4)}</span>
        </div>
      </div>

      <div className="mreze__detail-body">
        <div className="mreze__detail-readings">
          <h3 className="mreze__detail-section-title">Trenutne vrijednosti</h3>
          <div className="mreze__detail-pollutants-grid">
            {COLS.map(c => (
              <PollutantCell key={c.key} col={c} val={station[c.key] ?? null} large />
            ))}
          </div>
        </div>

        <div className="mreze__detail-charts">
          <div className="mreze__chart-block">
            <h3 className="mreze__detail-section-title">Izmjereno vs granična vrijednost (%)</h3>
            <ResponsiveContainer width="100%" height={220}>
              <BarChart data={chartData} margin={{ top: 8, right: 16, left: 0, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#eef2f7" />
                <XAxis dataKey="name" tick={{ fontSize: 11 }} />
                <YAxis
                  domain={[0, yMax]}
                  tickFormatter={v => `${v}%`}
                  tick={{ fontSize: 11 }}
                  width={46}
                />
                <Tooltip formatter={(value, name) => [`${value}%`, name]} />
                <Legend wrapperStyle={{ fontSize: 12 }} />
                <Bar dataKey="GV" fill="#dde5ef" radius={[3, 3, 0, 0]} />
                <Bar dataKey="Izmjereno" radius={[3, 3, 0, 0]}>
                  {chartData.map((entry, i) => (
                    <Cell key={i} fill={pctColor(entry.pct / 100)} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>

          <div className="mreze__chart-block">
            <h3 className="mreze__detail-section-title">Historijski trend</h3>
            <div className="mreze__chart-placeholder">
              <span className="mreze__chart-placeholder-icon">📈</span>
              <p className="mreze__chart-placeholder-text">
                Historijski podaci nisu dostupni u realnom vremenu
              </p>
              <p className="mreze__chart-placeholder-sub">
                Ova sekcija prikazivat će trendove kada API podrži historijske upite.
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

function Mreze() {
  const [selectedNetwork, setSelectedNetwork] = useState(null)
  const [selectedStation, setSelectedStation] = useState(null)
  const [filtering, setFiltering]             = useState(false)
  const [stations, setStations]               = useState([])
  const [loading, setLoading]                 = useState(true)
  const [error, setError]                     = useState(null)

  // UNCHANGED: data fetching, API calls, state management
  useEffect(() => {
    Promise.all([
      api.get('/api/public/stations'),
      api.get('/api/public/latest-readings'),
    ])
      .then(([stationsData, readingsData]) => {
        const mapped = stationsData.stations.map(s => {
          const sr = readingsData.readings.filter(r => r.station_id === s.station_id)
          const pollutants = {}
          sr.forEach(r => {
            const key = POLLUTANT_MAP[r.pollutants?.name]
            if (key) pollutants[key] = parseFloat(r.value)
          })
          const info = stationInfo(s.station_name)
          return {
            id:        s.station_id,
            name:      s.station_name,
            zone:      s.city,
            lat:       parseFloat(s.latitude),
            lng:       parseFloat(s.longitude),
            status:    s.status,
            networkId: info.networkId,
            type:      info.type,
            ...pollutants,
          }
        })
        setStations(mapped)
      })
      .catch(() => setError('Nije moguće učitati podatke sa servera.'))
      .finally(() => setLoading(false))
  }, [])

  const grouped = NETWORKS.map(net => ({
    ...net,
    municipalities: Object.entries(
      stations
        .filter(s => s.networkId === net.id)
        .reduce((acc, s) => {
          ;(acc[s.zone] = acc[s.zone] || []).push(s)
          return acc
        }, {})
    ).map(([zone, stationList]) => ({ zone, stations: stationList })),
  }))

  const visibleNetworks = selectedNetwork
    ? grouped.filter(n => n.id === selectedNetwork)
    : grouped

  function handleCardClick(s) {
    setSelectedStation(prev => prev?.id === s.id ? null : s)
  }

  function handleNetworkFilter(netId) {
    const next = selectedNetwork === netId ? null : netId
    setSelectedStation(null)
    setFiltering(true)
    setTimeout(() => {
      setSelectedNetwork(next)
      setFiltering(false)
    }, 380)
  }

  return (
    <div className="page">
      <div className="page-header">
        <h1 className="page-title">Mreže mjernih stanica</h1>
        <p className="page-subtitle">
          Pregled mjernih mreža i stanica na području Zeničko-dobojskog kantona.
          Granične vrijednosti prema Pravilniku o graničnim vrijednostima zagađujućih
          materija u zraku (Sl. novine FBiH 1/12, EU Direktiva 2008/50/EC).
        </p>
      </div>

      <div className="network-filter-pills">
        <button
          className={`filter-pill ${selectedNetwork === null ? 'filter-pill--active' : ''}`}
          onClick={() => handleNetworkFilter(null)}
          disabled={filtering}
        >
          Sve mreže
        </button>
        {NETWORKS.map(net => (
          <button
            key={net.id}
            className={`filter-pill ${selectedNetwork === net.id ? 'filter-pill--active' : ''}`}
            onClick={() => handleNetworkFilter(net.id)}
            disabled={filtering}
          >
            {net.abbr}
          </button>
        ))}
      </div>

      {(loading || filtering) && (
        <>
          <div className="mreze__loading-bar">
            <div className="mreze__loading-bar-fill" />
          </div>
          <div className="mreze__skeleton-top-grid">
            <SkeletonCard /><SkeletonCard /><SkeletonCard />
          </div>
        </>
      )}

      {error && (
        <div className="mreze__error-box">
          <span className="mreze__error-icon">⚠</span>
          <div>
            <strong>Greška pri učitavanju</strong>
            <p>{error}</p>
          </div>
        </div>
      )}

      {!loading && !filtering && !error && (
        <div key={selectedNetwork ?? 'all'} className="networks-list">
          {visibleNetworks.map(net => {
            const netColor = NETWORK_COLORS[net.type] ?? '#1a5491'
            return (
              <div
                key={net.id}
                className="mreze__network-section"
                style={{ '--net-color': netColor }}
              >
                <div className="mreze__network-header">
                  <div className="mreze__network-header-left">
                    <span className="network-abbr">{net.abbr}</span>
                    <span className="mreze__network-name">{net.name}</span>
                    <span className={`network-type network-type--${net.type}`}>
                      {TYPE_LABELS[net.type]}
                    </span>
                  </div>
                  <div className="mreze__network-header-right">
                    <span className="mreze__network-manager">Upravitelj: {net.manager}</span>
                    <span className="network-legal">{net.legal}</span>
                  </div>
                </div>

                {net.municipalities.length === 0 ? (
                  <p className="no-stations-msg">Nema postaja u ovoj mreži.</p>
                ) : (
                  <>
                    <div className="mreze__municipalities-grid">
                      {net.municipalities.map(({ zone, stations: zoneStations }) => (
                        <div key={zone} className="mreze__municipality-group">
                          <div className="mreze__municipality-header">
                            <span className="mreze__muni-pin">📍</span>
                            <span className="mreze__muni-name">{zone}</span>
                            <span className="municipality-count">
                              {zoneStations.length} postaj{zoneStations.length === 1 ? 'a' : zoneStations.length < 5 ? 'e' : 'a'}
                            </span>
                          </div>

                          <div className="mreze__table-scroll">
                            <table className="mreze__muni-table">
                              <thead>
                                <tr>
                                  <th>Stanica</th>
                                  <th>Status</th>
                                  <th>AQI</th>
                                  {COLS.map(c => (
                                    <th key={c.key}>
                                      {c.label}<br />
                                      <span className="mreze__unit-sub">{c.unit}</span>
                                    </th>
                                  ))}
                                </tr>
                              </thead>
                              <tbody>
                                {zoneStations.map(s => {
                                  const aqi    = getAQIInfo(s)
                                  const status = STATUS_LABELS[s.status] ?? STATUS_LABELS.inactive
                                  const isSelected = selectedStation?.id === s.id
                                  return (
                                    <tr
                                      key={s.id}
                                      className={`mreze__table-row${isSelected ? ' mreze__table-row--selected' : ''}`}
                                      onClick={() => handleCardClick(s)}
                                    >
                                      <td className="mreze__td-name">{s.name}</td>
                                      <td className="mreze__td-status">
                                        <span className="status-dot" style={{ background: status.color }} />
                                        <span>{status.label}</span>
                                      </td>
                                      <td>
                                        <span className="aqi-badge" style={{ background: aqi.color, color: aqi.textColor }}>
                                          {aqi.label}
                                        </span>
                                      </td>
                                      {COLS.map(c => (
                                        <ValueCell key={c.key} val={s[c.key] ?? null} limitKey={c.key} />
                                      ))}
                                    </tr>
                                  )
                                })}
                              </tbody>
                            </table>
                          </div>
                        </div>
                      ))}
                    </div>

                    {selectedStation &&
                      net.municipalities.some(m => m.stations.some(s => s.id === selectedStation.id)) && (
                        <div className="mreze__detail-wrapper">
                          <StationDetail
                            station={selectedStation}
                            onClose={() => setSelectedStation(null)}
                          />
                        </div>
                    )}
                  </>
                )}
              </div>
            )
          })}
        </div>
      )}

      {!loading && !error && (
        <div className="pravilnik-note">
          Granične vrijednosti (GV) i ciljne vrijednosti (CV) prema Pravilniku o graničnim
          vrijednostima zagađujućih materija u zraku (Sl. novine FBiH, br. 1/12).
          ⚠ označava prekoračenje granične vrijednosti.
        </div>
      )}
    </div>
  )
}

export default Mreze
