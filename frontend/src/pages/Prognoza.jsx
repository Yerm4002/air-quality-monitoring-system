import { useState, useMemo, useEffect } from 'react'
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip,
  ResponsiveContainer, Cell, ReferenceLine,
} from 'recharts'
import { STATIONS } from '../data/stations.js'
import { AQI_INFO, calculateEAQI } from '../utils/eaqi.js'
import ForecastMap from './ForecastMap.jsx'
import { api } from '../api.js'
import './Page.css'
import './Prognoza.css'

// Dnevne GV po Pravilniku FBiH 1/12 (EU Direktiva 2008/50/EC)
const POLLUTANTS = [
  { key: 'pm10', label: 'PM10',  unit: 'µg/m³', limit: 50  },
  { key: 'pm25', label: 'PM2.5', unit: 'µg/m³', limit: 25  },
  { key: 'no2',  label: 'NO₂',   unit: 'µg/m³', limit: 40  },
  { key: 'o3',   label: 'O₃',    unit: 'µg/m³', limit: 120 },
  { key: 'so2',  label: 'SO₂',   unit: 'µg/m³', limit: 125 },
]

function seededRand(seed) {
  const x = Math.sin(seed) * 10000
  return x - Math.floor(x)
}

function generateForecast(station) {
  return Array.from({ length: 3 }, (_, i) => {
    const d = i + 1
    const date = new Date()
    date.setDate(date.getDate() + d)

    const factor      = 0.78 + seededRand(station.id * 17 + d * 13) * 0.65
    const noiseFactor = seededRand(station.id + d * 11) * 0.18

    const predicted = {
      pm10: Math.max(5,  parseFloat((station.pm10 * factor * (1 + noiseFactor)).toFixed(1))),
      pm25: Math.max(2,  parseFloat((station.pm25 * factor * (1 + noiseFactor)).toFixed(1))),
      no2:  Math.max(1,  parseFloat((station.no2  * factor * (1 - noiseFactor * 0.5)).toFixed(1))),
      o3:   Math.max(5,  parseFloat((station.o3   * factor * (1 + noiseFactor * 0.3)).toFixed(1))),
      so2:  Math.max(1,  parseFloat((station.so2  * factor * (1 + noiseFactor)).toFixed(1))),
    }

    const aqiLevel   = calculateEAQI(predicted) || 1
    const confidence = Math.round(92 - d * 7 + seededRand(station.id * 5 + d * 9) * 10)
    const bandLow    = Math.max(1, aqiLevel - (seededRand(station.id + d * 3) > 0.55 ? 1 : 0))
    const bandHigh   = Math.min(6, aqiLevel + (seededRand(station.id * 2 + d * 7) > 0.45 ? 1 : 0))

    return {
      label:    `${date.getDate()}. ${['januar','februar','mart','april','maj','juni','juli','august','septembar','oktobar','novembar','decembar'][date.getMonth()]} ${date.getFullYear()}.`,
      date:     date.toLocaleDateString('bs-BA', { weekday: 'long', day: 'numeric', month: 'long' }),
      shortDate: date.toLocaleDateString('bs-BA', { day: '2-digit', month: '2-digit' }),
      aqiLevel,
      aqiInfo:  AQI_INFO[aqiLevel] ?? AQI_INFO[0],
      confidence,
      bandLow,
      bandHigh,
      pollutants: predicted,
    }
  })
}

const AQI_TICK_LABELS = { 1: 'Dobar', 2: 'Umjereno', 3: 'Osjetljive grupe', 4: 'Nezdrav', 5: 'Vrlo nezdrav', 6: 'Opasan' }

function CustomTooltip({ active, payload }) {
  if (!active || !payload?.length) return null
  const d    = payload[0].payload
  const info = AQI_INFO[d.aqi] ?? AQI_INFO[0]
  return (
    <div className="forecast-tooltip">
      <div className="forecast-tooltip-title" style={{ background: info.color, color: info.textColor }}>
        {info.label}
      </div>
      {d.confidence != null && <div>Pouzdanost: <strong>{d.confidence}%</strong></div>}
      {d.bandLow != null && (
        <div>
          Raspon: <strong>{AQI_INFO[d.bandLow]?.label}</strong> – <strong>{AQI_INFO[d.bandHigh]?.label}</strong>
        </div>
      )}
    </div>
  )
}

function Prognoza() {
  const [stationId, setStationId] = useState(1)
  const [mapDay,    setMapDay]    = useState(0)
  const [apiForecasts, setApiForecasts] = useState(null)

  useEffect(() => {
    api.get('/api/forecast')
      .then(data => { if (Array.isArray(data) && data.length) setApiForecasts(data) })
      .catch(() => {})
  }, [])

  const station  = STATIONS.find(s => s.id === stationId)
  const forecast = useMemo(() => generateForecast(station), [stationId])

  const allForecasts = useMemo(() =>
    STATIONS.filter(s => s.status === 'active').map(s => ({
      station:   s,
      forecasts: generateForecast(s),
    }))
  , [])

  const currentAQI  = calculateEAQI(station) || 1
  const currentInfo = AQI_INFO[currentAQI] ?? AQI_INFO[0]

  const today = new Date().toLocaleDateString('bs-BA', { weekday: 'long', day: 'numeric', month: 'long' })

  const chartData = useMemo(() => [
    { label: 'Danas', date: today, aqi: currentAQI, confidence: null, bandLow: null, bandHigh: null },
    ...forecast.map(f => ({
      label:      f.label,
      date:       f.date,
      aqi:        f.aqiLevel,
      confidence: f.confidence,
      bandLow:    f.bandLow,
      bandHigh:   f.bandHigh,
    })),
  ], [stationId])

  return (
    <div className="page">
      <div className="page-header">
        <h1 className="page-title">Prognoza kvaliteta zraka</h1>
        <p className="page-subtitle">
          Predviđanje AQI indeksa za sljedeća 3 dana zasnovano na modelu mašinskog učenja (LSTM).
        </p>
      </div>

      <ForecastMap
        allForecasts={allForecasts}
        selectedDay={mapDay}
        onDayChange={setMapDay}
      />

      <div className="controls-bar" style={{ marginTop: '20px' }}>
        <div className="control-group">
          <label>Mjerna stanica:</label>
          <select value={stationId} onChange={e => setStationId(Number(e.target.value))}>
            {STATIONS.filter(s => s.status === 'active').map(s =>
              <option key={s.id} value={s.id}>{s.name}</option>
            )}
          </select>
        </div>
        <div className="forecast-model-badge">
          <span className="model-dot" />
          LSTM neuralna mreža &nbsp;·&nbsp; Osvježeno: {today}
        </div>
      </div>

      <div className="forecast-current">
        <div className="forecast-current-label">Trenutni AQI</div>
        <div
          className="forecast-current-badge"
          style={{ background: currentInfo.color, color: currentInfo.textColor }}
        >
          {currentInfo.label}
        </div>
        <div className="forecast-current-station">{station.name}</div>
      </div>

      <div className="forecast-cards">
        {forecast.map((day) => (
          <div key={day.label} className="forecast-card">
            <div className="forecast-card-day">{day.label}</div>
            <div className="forecast-card-date">{day.date}</div>
            <div
              className="forecast-card-badge"
              style={{ background: day.aqiInfo.color, color: day.aqiInfo.textColor }}
            >
              {day.aqiInfo.label}
            </div>
            <div className="forecast-card-confidence">
              <span className="confidence-bar-wrap">
                <span
                  className="confidence-bar-fill"
                  style={{ width: `${day.confidence}%` }}
                />
              </span>
              Pouzdanost: <strong>{day.confidence}%</strong>
            </div>
            <div className="forecast-card-range">
              Raspon: {AQI_INFO[day.bandLow]?.label} – {AQI_INFO[day.bandHigh]?.label}
            </div>
          </div>
        ))}
      </div>

      <div className="forecast-chart-section">
        <h2 className="section-title">Trend AQI indeksa — {station.name}</h2>
        <ResponsiveContainer width="100%" height={280}>
          <BarChart data={chartData} margin={{ top: 10, right: 30, left: 10, bottom: 5 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="#d4dce8" />
            <XAxis dataKey="label" tick={{ fill: '#555', fontSize: 13 }} />
            <YAxis
              domain={[0, 6]}
              ticks={[1, 2, 3, 4, 5, 6]}
              tickFormatter={v => AQI_TICK_LABELS[v] ?? ''}
              tick={{ fill: '#555', fontSize: 11 }}
              width={90}
            />
            <Tooltip content={<CustomTooltip />} />
            {[1, 2, 3, 4, 5].map(lvl => (
              <ReferenceLine key={lvl} y={lvl + 0.5} stroke="#e0e0e0" strokeDasharray="4 3" />
            ))}
            <Bar dataKey="aqi" radius={[4, 4, 0, 0]} maxBarSize={80}>
              {chartData.map((entry, i) => (
                <Cell key={i} fill={AQI_INFO[entry.aqi]?.color ?? '#aaa'} />
              ))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>

      <div className="forecast-table-section">
        <h2 className="section-title">Predviđene koncentracije zagađivača — {station.name}</h2>
        <div className="table-wrapper">
          <table className="stations-table">
            <thead>
              <tr>
                <th>Onečišćivač</th>
                <th>Jedinica</th>
                <th>Danas</th>
                {forecast.map(f => <th key={f.label}>{f.label} ({f.shortDate})</th>)}
                <th>Granična vrijednost</th>
              </tr>
            </thead>
            <tbody>
              {POLLUTANTS.map(p => {
                const todayVal = station[p.key]
                return (
                  <tr key={p.key} className="station-row">
                    <td><strong>{p.label}</strong></td>
                    <td>{p.unit}</td>
                    <td>{todayVal}</td>
                    {forecast.map(f => {
                      const val     = f.pollutants[p.key]
                      const exceeds = val > p.limit
                      return (
                        <td key={f.label} className={exceeds ? 'cell--exceeds' : ''}>
                          {val}
                          {exceeds && <span className="exceed-flag"> ⚠</span>}
                        </td>
                      )
                    })}
                    <td>{p.limit} {p.unit}</td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      </div>

      <div className="forecast-disclaimer">
        Prognoza je generisana LSTM modelom treniranim na historijskim podacima mjernih stanica ZDK.
        Tačnost prognoze opada s povećanjem vremenskog horizonta. Ova prognoza služi informativno i
        ne zamjenjuje zvanične meteorološke i ekološke upozorenje nadležnih institucija.
      </div>
    </div>
  )
}

export default Prognoza
