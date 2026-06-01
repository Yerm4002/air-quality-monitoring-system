import { useState, useMemo, useEffect } from 'react'
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid,
  Tooltip, ResponsiveContainer, Legend,
} from 'recharts'
import { MapContainer, TileLayer, CircleMarker, Tooltip as LeafletTooltip } from 'react-leaflet'
import 'leaflet/dist/leaflet.css'
import { api } from '../api.js'
import './Prognoza.css'



// ─── Constants from output_cols.json ──────────────────────────────────────────
// Derived from model output — only these stations/pollutants are predicted
const OUTPUT_COLS = [
  'Zenica1_PM10', 'Zenica1_NO2', 'Zenica1_SO2',
  'Zenica2_PM10', 'Zenica2_NO2', 'Zenica2_SO2',
  'Zenica3_NO2',  'Zenica3_SO2',
  'Zenica4_NO2',
  'Zenica5_SO2',
  'Visoko_PM10',  'Visoko_SO2',
  'Maglaj_PM10',
]

// Parse output cols → { Zenica1: ['PM10','NO2','SO2'], ... }
const STATION_POLLUTANTS = OUTPUT_COLS.reduce((acc, col) => {
  const [station, pollutant] = col.split('_')
  if (!acc[station]) acc[station] = []
  acc[station].push(pollutant)
  return acc
}, {})

// Stations with coordinates — only ones that have model output
const STATIONS = [
  { id: 1, code: 'Zenica1', name: 'Zenica-1', lat: 44.2034, lng: 17.9078 },
  { id: 2, code: 'Zenica2', name: 'Zenica-2', lat: 44.2150, lng: 17.9020 },
  { id: 3, code: 'Zenica3', name: 'Zenica-3', lat: 44.1900, lng: 17.8900 },
  { id: 4, code: 'Zenica4', name: 'Zenica-4', lat: 44.2200, lng: 17.9300 },
  { id: 5, code: 'Zenica5', name: 'Zenica-5', lat: 44.1800, lng: 17.9200 },
  { id: 6, code: 'Visoko',  name: 'Visoko',   lat: 44.0000, lng: 18.1800 },
  { id: 7, code: 'Maglaj',  name: 'Maglaj',   lat: 44.5500, lng: 18.0900 },
]

// AQI breakpoints for forecast pollutants
const EAQI_LEVELS = [
  { max: 20,  label: 'Dobar',                       color: '#00e400', text: '#000' },
  { max: 40,  label: 'Umjereno zagađen',             color: '#ffff00', text: '#000' },
  { max: 50,  label: 'Nezdrav za osjet. grupe',      color: '#ff7e00', text: '#000' },
  { max: 100, label: 'Nezdrav',                      color: '#ff0000', text: '#fff' },
  { max: 150, label: 'Vrlo nezdrav',                 color: '#8f3f97', text: '#fff' },
  { max: Infinity, label: 'Opasan',                  color: '#7e0023', text: '#fff' },
]

// EU daily limit values (µg/m³)
const LIMITS = { PM10: 50, NO2: 200, SO2: 350 }

// Per-pollutant EAQI breakpoints (µg/m³ → category index 0-5)
const BREAKPOINTS = {
  PM10: [0, 20, 40, 50, 100, 150],
  NO2:  [0, 40, 90, 120, 230, 340],
  SO2:  [0, 100, 200, 350, 500, 750],
}

function pollutantLevel(pollutant, value) {
  const bp = BREAKPOINTS[pollutant]
  if (!bp || value == null) return -1
  for (let i = bp.length - 1; i >= 0; i--) {
    if (value >= bp[i]) return i
  }
  return 0
}

function getEAQI(pm10, no2, so2, stationCode) {
  const missing = [
    pm10 == null ? 'PM10' : null,
    no2  == null ? 'NO2'  : null,
    so2  == null ? 'SO2'  : null,
  ].filter(Boolean)
  const incomplete = missing.length > 0

  // Compute on whatever is available
  const levels = [
    pm10 != null ? pollutantLevel('PM10', pm10) : -1,
    no2  != null ? pollutantLevel('NO2',  no2)  : -1,
    so2  != null ? pollutantLevel('SO2',  so2)  : -1,
  ].filter(l => l >= 0)

  if (!levels.length) {
    return { label: 'Nema podataka', color: '#cccccc', text: '#555', incomplete: true, missing, noIndex: true }
  }

  const worst = Math.max(...levels)
  const level = EAQI_LEVELS[worst] ?? EAQI_LEVELS[0]
  return { ...level, incomplete, missing, noIndex: false }
}

// "n/d" cell with hover tooltip
function NdCell({ pollutant }) {
  return (
    <span className="prg-nd" title={`Podaci o ${pollutant} nisu bili dostupni za ovu stanicu u periodu treniranja modela`}>
      n/d <span className="prg-nd-icon">?</span>
    </span>
  )
}

const POLLUTANT_COLORS = {
  PM10: '#3b82f6',
  NO2:  '#f59e0b',
  SO2:  '#ef4444',
}

const DAY_LABELS = ['Dan +1', 'Dan +2', 'Dan +3']

// Extract day data from the 72-hour array (hourly), take hour 0, 24, 48
function extractDays(apiData, stationCode) {
  if (!apiData || !apiData.length) return []
  const pollutants = STATION_POLLUTANTS[stationCode] || []

  return [0, 24, 48].map((offset, i) => {
    const row = apiData[offset] || {}
    const vals = {}
    pollutants.forEach(p => {
      const key = `${stationCode}_${p}`
      vals[p] = row[key] != null ? Math.round(row[key] * 10) / 10 : null
    })
    return {
      label: DAY_LABELS[i],
      ...vals,
    }
  })
}

// ─── Custom Tooltip for chart ──────────────────────────────────────────────────
function CustomTooltip({ active, payload, label }) {
  if (!active || !payload?.length) return null
  return (
    <div className="prg-tooltip">
      <div className="prg-tooltip-title">{label}</div>
      {payload.map(p => (
        <div key={p.dataKey} className="prg-tooltip-row">
          <span className="prg-tooltip-dot" style={{ background: p.fill }} />
          <span>{p.dataKey}</span>
          <strong>{p.value != null ? `${p.value} µg/m³` : '—'}</strong>
        </div>
      ))}
    </div>
  )
}

// ─── Map component ─────────────────────────────────────────────────────────────
function ForecastMap({ apiData, selectedDay }) {
  return (
    <div className="prg-map-wrap">
      {/* Legend above map */}
      <div className="prg-map-legend">
        {EAQI_LEVELS.map(l => (
          <span key={l.label} className="prg-legend-chip" style={{ background: l.color, color: l.text }}>
            {l.label}
          </span>
        ))}
      </div>

      <MapContainer
        center={[44.25, 18.0]}
        zoom={9}
        className="prg-leaflet-map"
        scrollWheelZoom={false}
      >
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />
        {STATIONS.map(station => {
          const days = extractDays(apiData, station.code)
          const day = days[selectedDay]
          const pollutants = STATION_POLLUTANTS[station.code] || []
          const pm10 = day?.PM10 ?? null
          const no2  = day?.NO2  ?? null
          const so2  = day?.SO2  ?? null
          const level = getEAQI(pm10, no2, so2, station.code)

          return (
            <CircleMarker
              key={station.id}
              center={[station.lat, station.lng]}
              radius={10}
              pathOptions={{
                fillColor: level.color,
                fillOpacity: 0.6,
                color: level.color,
                weight: 2,
              }}
            >
              <LeafletTooltip>
                <div className="prg-map-tooltip">
                  <strong>{station.name}</strong>
                  <span className="prg-aqi-chip" style={{ background: level.color, color: level.text }}>
                    {level.label}
                  </span>
                  <table>
                    <tbody>
                      {pollutants.map(p => (
                        <tr key={p}>
                          <td>{p}</td>
                          <td>{day?.[p] != null ? `${day[p]} µg/m³` : <em>nema podatka</em>}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </LeafletTooltip>
            </CircleMarker>
          )
        })}
      </MapContainer>
    </div>
  )
}

// ─── Main Page ─────────────────────────────────────────────────────────────────
function Prognoza() {
  const [apiData, setApiData]       = useState(null)
  const [loading, setLoading]       = useState(true)
  const [error, setError]           = useState(null)
  const [selectedStation, setSelectedStation] = useState(STATIONS[0].code)
  const [mapDay, setMapDay]         = useState(0) // 0=Dan+1, 1=Dan+2, 2=Dan+3
  const [activeChart, setActiveChart] = useState('bar') // 'bar' | 'line'

  useEffect(() => {
    setLoading(true)
    api.get('/api/forecast')
      .then(data => {
        if (Array.isArray(data)) setApiData(data)
        else setError('Neočekivan format podataka')
      })
      .catch(() => setError('Nije moguće učitati prognozu. Provjeri da li Flask servis radi na portu 5000.'))
      .finally(() => setLoading(false))
  }, [])

  const stationDays = useMemo(() =>
    extractDays(apiData, selectedStation),
    [apiData, selectedStation]
  )

  const pollutants = STATION_POLLUTANTS[selectedStation] || []

  // Chart data — one bar group per day, each pollutant is a bar
  const chartData = stationDays.map(d => {
    const row = { dan: d.label }
    pollutants.forEach(p => { row[p] = d[p] })
    return row
  })

  const station = STATIONS.find(s => s.code === selectedStation)

  // ── Render states ──
  if (loading) return (
    <div className="page prg-loading">
      <div className="prg-spinner" />
      <p>Učitavanje ML prognoze...</p>
    </div>
  )

  if (error) return (
    <div className="page prg-error">
      <span className="prg-error-icon">⚠</span>
      <p>{error}</p>
      <small>Pokreni: <code>cd ml &amp;&amp; python app.py</code></small>
    </div>
  )

  return (
    <div className="page prg-page">
      {/* Header */}
      <div className="page-header">
        <div>
          <h1 className="page-title">Prognoza kvalitete zraka</h1>
          <p className="prg-subtitle">
            LSTM neuralna mreža · 72h unaprijed · {OUTPUT_COLS.length} varijabli
          </p>
        </div>
        <div className="prg-model-badge">
          <span className="prg-model-dot" />
          Model aktivan
        </div>
      </div>

      {/* Disclaimer */}
      <div className="prg-disclaimer">
        Prognoza se temelji na LSTM modelu treniranom na historijskim mjerenjima.
        Prikaz je informativnog karaktera. Meteorološki faktori nisu uključeni u trenutnoj verziji modela.
      </div>

      {/* Map section */}
      <div className="prg-section">
        <div className="prg-section-header">
          <h2 className="prg-section-title">Karta prognoze po stanicama</h2>
          <div className="prg-day-tabs">
            {[1, 2, 3].map((offset, i) => (
              <button
                key={i}
                className={`prg-day-tab ${mapDay === i ? 'prg-day-tab--active' : ''}`}
                onClick={() => setMapDay(i)}
              >
                Dan +{offset}
              </button>
            ))}
          </div>
        </div>
        <ForecastMap apiData={apiData} selectedDay={mapDay} />
      </div>

      {/* Station selector + table */}
      <div className="prg-section">
        <div className="prg-section-header">
          <h2 className="prg-section-title">Predviđene vrijednosti</h2>
          <div className="prg-control">
            <label>Mjerna postaja:</label>
            <select
              value={selectedStation}
              onChange={e => setSelectedStation(e.target.value)}
            >
              {STATIONS.map(s => (
                <option key={s.code} value={s.code}>{s.name}</option>
              ))}
            </select>
          </div>
        </div>

        {/* Summary cards */}
        <div className="prg-cards">
          {stationDays.map((day, i) => {
            const pm10 = day.PM10 ?? null
            const no2  = day.NO2  ?? null
            const so2  = day.SO2  ?? null
            const level = getEAQI(pm10, no2, so2, selectedStation)
            return (
              <div key={i} className="prg-card">
                <div className="prg-card-day">{day.label}</div>
                <div
                  className="prg-card-badge"
                  style={{ background: level.color, color: level.text }}
                >
                  {level.label}{level.incomplete ? ' *' : ''}
                </div>
                <div className="prg-card-vals">
                  {pollutants.map(p => (
                    <div key={p} className="prg-card-val-row">
                      <span
                        className="prg-card-dot"
                        style={{ background: POLLUTANT_COLORS[p] ?? '#999' }}
                      />
                      <span className="prg-card-pol">{p}</span>
                      <span className={`prg-card-num ${
                        day[p] != null && LIMITS[p] && day[p] > LIMITS[p] ? 'prg--exceeds' : ''
                      }`}>
                        {day[p] != null ? `${day[p]} µg/m³` : <NdCell pollutant={p} />}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )
          })}
        </div>

        {/* Table */}
        <table className="prg-table">
          <thead>
            <tr>
              <th>Dan</th>
              {pollutants.map(p => <th key={p}>{p} (µg/m³)</th>)}
              <th>Indeks</th>
            </tr>
          </thead>
          <tbody>
            {stationDays.map((day, i) => {
              const level = getEAQI(day.PM10, day.NO2, day.SO2, selectedStation)
              return (
                <tr key={i}>
                  <td><strong>{day.label}</strong></td>
                  {pollutants.map(p => (
                    <td
                      key={p}
                      className={day[p] != null && LIMITS[p] && day[p] > LIMITS[p] ? 'prg--exceeds' : ''}
                    >
                      {day[p] != null ? day[p] : <NdCell pollutant={p} />}
                    </td>
                  ))}
                  <td>
                    <span
                      className={`prg-table-badge ${level.incomplete ? 'prg-table-badge--incomplete' : ''}`}
                      style={{ background: level.color, color: level.text }}
                      title={level.incomplete ? `Nepotpuni podaci. Nedostaju: ${level.missing.join(', ')}` : ''}
                    >
                      {level.label}{level.incomplete ? ' *' : ''}
                    </span>
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>

        {/* Notes */}
        <div className="prg-notes">
          <p><span className="prg-note-dot prg-note-dot--red" /> prekoračenje EU granice &nbsp;·&nbsp; <span className="prg-nd" style={{cursor:'default', fontSize:11}}>n/d</span> nedostaju podaci za stanicu &nbsp;·&nbsp; <span className="prg-na">—</span> nije u modelu &nbsp;·&nbsp; <strong>*</strong> nepotpun indeks</p>
        </div>
      </div>

      {/* Chart section */}
      <div className="prg-section">
        <div className="prg-section-header">
          <h2 className="prg-section-title">Grafički prikaz — {station?.name}</h2>
        </div>

        {pollutants.length === 0 ? (
          <p className="prg-nodata">Ova stanica nema predviđenih polutanata u modelu.</p>
        ) : (
          <ResponsiveContainer width="100%" height={280}>
            <BarChart data={chartData} margin={{ top: 5, right: 20, left: 0, bottom: 5 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#eef2f7" />
              <XAxis dataKey="dan" tick={{ fontSize: 13, fill: '#555' }} />
              <YAxis
                tick={{ fontSize: 12, fill: '#555' }}
                label={{ value: 'µg/m³', angle: -90, position: 'insideLeft', offset: 10, style: { fontSize: 11, fill: '#888' } }}
              />
              <Tooltip content={<CustomTooltip />} />
              <Legend wrapperStyle={{ fontSize: 13 }} />
              {pollutants.map(p => (
                <Bar
                  key={p}
                  dataKey={p}
                  fill={POLLUTANT_COLORS[p] ?? '#999'}
                  radius={[4, 4, 0, 0]}
                  maxBarSize={60}
                />
              ))}
            </BarChart>
          </ResponsiveContainer>
        )}
      </div>

      {/* All stations overview table */}
      <div className="prg-section">
        <div className="prg-section-header">
          <h2 className="prg-section-title">Pregled svih stanica — Dan +{mapDay + 1}</h2>
          <div className="prg-day-tabs">
            {[1, 2, 3].map((offset, i) => (
              <button
                key={i}
                className={`prg-day-tab ${mapDay === i ? 'prg-day-tab--active' : ''}`}
                onClick={() => setMapDay(i)}
              >
                Dan +{offset}
              </button>
            ))}
          </div>
        </div>
        <table className="prg-table prg-overview-table">
          <thead>
            <tr>
              <th>Stanica</th>
              <th>PM10</th>
              <th>NO₂</th>
              <th>SO₂</th>
              <th>Indeks</th>
            </tr>
          </thead>
          <tbody>
            {STATIONS.map(s => {
              const days = extractDays(apiData, s.code)
              const day = days[mapDay]
              const pols = STATION_POLLUTANTS[s.code] || []
              // Only compute index if ALL pollutants for this station are present
              const level = getEAQI(day?.PM10, day?.NO2, day?.SO2, s.code)
              return (
                <tr key={s.code}>
                  <td><strong>{s.name}</strong></td>
                  <td>{pols.includes('PM10') ? (day?.PM10 != null ? day.PM10 : <NdCell pollutant="PM10" />) : <span className="prg-na">—</span>}</td>
                  <td>{pols.includes('NO2')  ? (day?.NO2  != null ? day.NO2  : <NdCell pollutant="NO2" />)  : <span className="prg-na">—</span>}</td>
                  <td>{pols.includes('SO2')  ? (day?.SO2  != null ? day.SO2  : <NdCell pollutant="SO2" />)  : <span className="prg-na">—</span>}</td>
                  <td>
                    <span
                      className="prg-table-badge"
                      style={{ background: level.color, color: level.text }}
                    >
                      {level.label}{level.incomplete ? ' *' : ''}
                    </span>
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
        <p className="prg-footnote">* Indeks izračunat na nepotpunim podacima — nisu dostupna mjerenja za sve polutante (PM10, NO₂, SO₂). Stvarne vrijednosti mogu biti lošije.</p>
      </div>
    </div>
  )
}

export default Prognoza
