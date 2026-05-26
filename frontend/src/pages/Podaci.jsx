import { useState, useEffect } from 'react'
import {
  ResponsiveContainer, ComposedChart, AreaChart,
  Bar, Line, Area, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ReferenceLine, Cell,
} from 'recharts'
import { calculateEAQI, AQI_INFO } from '../utils/eaqi.js'
import { api } from '../api.js'
import './Page.css'
import './Podaci.css'

// GV po Pravilniku o graničnim vrijednostima (Sl.novine FBiH 1/12, EU Direktiva 2008/50/EC)
// limitHourly  = satna GV         (satni prikaz)
// limitDaily   = dnevna GV        (dnevni prikaz)
// limitAnnual  = godišnja/ciljna  (mjesečni i godišnji prikaz)
const POLLUTANTS = [
  { key: 'pm10', label: 'PM10',  unit: 'µg/m³', limitHourly: 50,  limitDaily: 50,  limitAnnual: 40,  apiName: 'PM10'  },
  { key: 'pm25', label: 'PM2.5', unit: 'µg/m³', limitHourly: 25,  limitDaily: 25,  limitAnnual: 25,  apiName: 'PM2.5' },
  { key: 'no2',  label: 'NO₂',   unit: 'µg/m³', limitHourly: 200, limitDaily: 40,  limitAnnual: 40,  apiName: 'NO2'   },
  { key: 'o3',   label: 'O₃',    unit: 'µg/m³', limitHourly: 120, limitDaily: 120, limitAnnual: 120, apiName: 'O3'    },
  { key: 'so2',  label: 'SO₂',   unit: 'µg/m³', limitHourly: 350, limitDaily: 125, limitAnnual: 20,  apiName: 'SO2'   },
  { key: 'co',   label: 'CO',    unit: 'mg/m³',  limitHourly: 10,  limitDaily: 10,  limitAnnual: 10,  apiName: 'CO'    },
]

function resolveLimit(p, dataType) {
  if (dataType === 'hourly')  return p.limitHourly
  if (dataType === 'daily')   return p.limitDaily
  return p.limitAnnual
}

const VIEWS = [
  { key: 'hourly',  label: 'Satni'    },
  { key: 'daily',   label: 'Dnevni'   },
  { key: 'monthly', label: 'Mjesečni' },
  { key: 'yearly',  label: 'Godišnji' },
]

const MONTH_NAMES = ['Jan', 'Feb', 'Mar', 'Apr', 'Maj', 'Jun', 'Jul', 'Aug', 'Sep', 'Okt', 'Nov', 'Dec']

// Blage pozadinske boje redova po mjesecu (Januar=0 … Decembar=11)
const MONTH_ROW_COLORS = [
  '#eef6ff', // Jan
  '#fff0ee', // Feb
  '#eefff4', // Mar
  '#fffbee', // Apr
  '#f3eeff', // Maj
  '#eefffd', // Jun
  '#fff0f8', // Jul
  '#f0fff3', // Aug
  '#fff5ee', // Sep
  '#eef2ff', // Okt
  '#fef9ee', // Nov
  '#eef9ff', // Dec
]

const EXPORT_TYPE_MAP = {
  hourly:  'hourly_raw',
  daily:   'daily_raw',
  monthly: 'monthly_raw',
  yearly:  'monthly_raw',
}

const BASE = 'http://localhost:3000'

const POLL_COLORS = {
  pm10: '#e67e22',
  pm25: '#c0392b',
  no2:  '#8e44ad',
  o3:   '#27ae60',
  so2:  '#d4ac0d',
  co:   '#2980b9',
}

function aqiColor(value, pollutantKey) {
  const level = calculateEAQI({ [pollutantKey]: value })
  return AQI_INFO[level]?.color ?? '#aaaaaa'
}

function aqiBadge(value, pollutantKey) {
  const level = calculateEAQI({ [pollutantKey]: value })
  return AQI_INFO[level] ?? AQI_INFO[0]
}

// ── Charts ────────────────────────────────────────────────────────────────────

function HourlyChart({ rows, pollutant, color }) {
  const gradId = `grad-${pollutant.key}`
  return (
    <ResponsiveContainer width="100%" height={300}>
      <AreaChart data={rows} margin={{ top: 8, right: 24, left: 0, bottom: 0 }}>
        <defs>
          <linearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
            <stop offset="5%"  stopColor={color} stopOpacity={0.25} />
            <stop offset="95%" stopColor={color} stopOpacity={0.03} />
          </linearGradient>
        </defs>
        <CartesianGrid strokeDasharray="3 3" stroke="#eef2f8" />
        <XAxis dataKey="label" tick={{ fontSize: 11 }} interval="preserveStartEnd" />
        <YAxis tick={{ fontSize: 11 }} unit={` ${pollutant.unit}`} width={72} />
        <Tooltip formatter={v => [`${v} ${pollutant.unit}`, pollutant.label]}
          contentStyle={{ borderRadius: 8, fontSize: '0.82rem' }} />
        <ReferenceLine y={pollutant.limit} stroke="#e74c3c" strokeDasharray="5 5"
          label={{ value: `GV ${pollutant.limit}`, position: 'insideTopRight', fontSize: 11, fill: '#e74c3c' }} />
        <Area type="monotone" dataKey="value" stroke={color} strokeWidth={2.5}
          fill={`url(#${gradId})`} dot={false} name={pollutant.label} activeDot={{ r: 5, fill: color }} />
      </AreaChart>
    </ResponsiveContainer>
  )
}

function ColoredBarChart({ rows, pollutant }) {
  return (
    <ResponsiveContainer width="100%" height={260}>
      <ComposedChart data={rows} margin={{ top: 8, right: 16, left: 0, bottom: 0 }}>
        <CartesianGrid strokeDasharray="3 3" stroke="#eef2f8" />
        <XAxis dataKey="label" tick={{ fontSize: 11 }} interval="preserveStartEnd" />
        <YAxis tick={{ fontSize: 11 }} unit={` ${pollutant.unit}`} width={72} />
        <Tooltip formatter={v => [`${v} ${pollutant.unit}`, 'Prosjek']}
          contentStyle={{ borderRadius: 8, fontSize: '0.82rem' }} />
        <ReferenceLine y={pollutant.limit} stroke="#e74c3c" strokeDasharray="5 5"
          label={{ value: `GV ${pollutant.limit}`, position: 'insideTopRight', fontSize: 11, fill: '#e74c3c' }} />
        <Bar dataKey="avg" name="Prosjek" radius={[4, 4, 0, 0]} maxBarSize={40}>
          {rows.map((row, i) => (
            <Cell key={i} fill={aqiColor(row.avg, pollutant.key)} />
          ))}
        </Bar>
      </ComposedChart>
    </ResponsiveContainer>
  )
}

function TrendLineChart({ rows, pollutant, color }) {
  return (
    <ResponsiveContainer width="100%" height={260}>
      <ComposedChart data={rows} margin={{ top: 8, right: 16, left: 0, bottom: 0 }}>
        <CartesianGrid strokeDasharray="3 3" stroke="#eef2f8" />
        <XAxis dataKey="label" tick={{ fontSize: 11 }} interval="preserveStartEnd" />
        <YAxis tick={{ fontSize: 11 }} unit={` ${pollutant.unit}`} width={72} />
        <Tooltip formatter={v => [`${v} ${pollutant.unit}`]}
          contentStyle={{ borderRadius: 8, fontSize: '0.82rem' }} />
        <Legend wrapperStyle={{ fontSize: '0.8rem' }} />
        <ReferenceLine y={pollutant.limit} stroke="#e74c3c" strokeDasharray="5 5"
          label={{ value: 'GV', position: 'insideTopRight', fontSize: 11, fill: '#e74c3c' }} />
        <Line type="monotone" dataKey="min" name="Min" stroke="#27ae60"
          strokeWidth={1.5} dot={false} strokeDasharray="4 3" />
        <Line type="monotone" dataKey="avg" name="Prosjek" stroke={color}
          strokeWidth={2.5} dot={{ r: 3, fill: color }} activeDot={{ r: 5 }} />
        <Line type="monotone" dataKey="max" name="Max" stroke="#e74c3c"
          strokeWidth={1.5} dot={false} strokeDasharray="4 3" />
      </ComposedChart>
    </ResponsiveContainer>
  )
}

// ── Stat cards ────────────────────────────────────────────────────────────────

function StatCards({ rows, dataType, pollutant, color }) {
  if (!rows.length) return null

  if (dataType === 'hourly') {
    const vals    = rows.map(r => r.value)
    const avg     = (vals.reduce((s, v) => s + v, 0) / vals.length).toFixed(2)
    const min     = Math.min(...vals).toFixed(2)
    const max     = Math.max(...vals).toFixed(2)
    const exceeds = rows.filter(r => r.exceeds).length
    return (
      <div className="stats-row" style={{ '--poll-color': color }}>
        <StatCard label="Srednja vrijednost" value={`${avg} ${pollutant.unit}`} />
        <StatCard label="Minimum" value={`${min} ${pollutant.unit}`} />
        <StatCard label="Maksimum" value={`${max} ${pollutant.unit}`} />
        <StatCard label="Broj mjerenja" value={rows.length} />
        <StatCard label="Prekoračenja GV" value={`${exceeds} / ${rows.length}`}
          warn={exceeds > 0} sub={`Granica: ${pollutant.limit} ${pollutant.unit}`} />
      </div>
    )
  }

  if (dataType === 'daily') {
    const worst       = rows.reduce((a, b) => a.avg > b.avg ? a : b)
    const daysOver    = rows.filter(r => r.exceedanceCount > 0).length
    const totalExceed = rows.reduce((s, r) => s + r.exceedanceCount, 0)
    const avgOfAvgs   = (rows.reduce((s, r) => s + r.avg, 0) / rows.length).toFixed(2)
    return (
      <div className="stats-row" style={{ '--poll-color': color }}>
        <StatCard label="Prosjek perioda" value={`${avgOfAvgs} ${pollutant.unit}`} />
        <StatCard label="Najgori dan" value={worst.fullDate} sub={`${worst.avg} ${pollutant.unit}`} soft />
        <StatCard label="Dani s prekoračenjem" value={`${daysOver} / ${rows.length}`}
          warn={daysOver > 0} sub={`Granica: ${pollutant.limit} ${pollutant.unit}`} />
        <StatCard label="Ukupno prekoračenja" value={totalExceed}
          warn={totalExceed > 0} sub="satnih mjerenja iznad GV" />
        <StatCard label="Prikazano dana" value={rows.length} />
      </div>
    )
  }

  if (dataType === 'monthly') {
    const worst      = rows.reduce((a, b) => a.avg > b.avg ? a : b)
    const monthsOver = rows.filter(r => r.exceeds).length
    const avgOfAvgs  = (rows.reduce((s, r) => s + r.avg, 0) / rows.length).toFixed(2)
    const overallMin = Math.min(...rows.map(r => r.min)).toFixed(2)
    const overallMax = Math.max(...rows.map(r => r.max)).toFixed(2)
    return (
      <div className="stats-row" style={{ '--poll-color': color }}>
        <StatCard label="Prosjek perioda" value={`${avgOfAvgs} ${pollutant.unit}`} />
        <StatCard label="Min / Max" value={`${overallMin} / ${overallMax}`} sub={pollutant.unit} />
        <StatCard label="Najgori mjesec" value={worst.label} sub={`${worst.avg} ${pollutant.unit}`} soft />
        <StatCard label="Mjeseci iznad GV" value={`${monthsOver} / ${rows.length}`}
          warn={monthsOver > 0} sub={`Granica: ${pollutant.limit} ${pollutant.unit}`} />
        <StatCard label="Prikazano mjeseci" value={rows.length} />
      </div>
    )
  }

  const worst     = rows.reduce((a, b) => a.avg > b.avg ? a : b)
  const yearsOver = rows.filter(r => r.exceeds).length
  const avgOfAvgs = (rows.reduce((s, r) => s + r.avg, 0) / rows.length).toFixed(2)
  return (
    <div className="stats-row" style={{ '--poll-color': color }}>
      <StatCard label="Višegodišnji prosjek" value={`${avgOfAvgs} ${pollutant.unit}`} />
      <StatCard label="Najgora godina" value={worst.label} sub={`${worst.avg} ${pollutant.unit}`} soft />
      <StatCard label="Godine iznad GV" value={`${yearsOver} / ${rows.length}`}
        warn={yearsOver > 0} sub={`Granica: ${pollutant.limit} ${pollutant.unit}`} />
      <StatCard label="Prikazano godina" value={rows.length} />
    </div>
  )
}

function StatCard({ label, value, sub, warn, soft }) {
  return (
    <div className={`stat-card ${warn ? 'stat-card--warn' : soft ? 'stat-card--warn-soft' : ''}`}>
      <span className="stat-label">{label}</span>
      <span className="stat-value">{value}</span>
      {sub && <span className="stat-limit">{sub}</span>}
    </div>
  )
}

// ── Table ─────────────────────────────────────────────────────────────────────

function DataTable({ rows, dataType, pollutant }) {
  if (dataType === 'hourly') return (
    <table className="stations-table">
      <thead>
        <tr>
          <th>Datum i vrijeme</th>
          <th>{pollutant.label} ({pollutant.unit})</th>
          <th>IKZ kategorija</th>
          <th>Granična vrijednost</th>
          <th>Prekoračenje</th>
        </tr>
      </thead>
      <tbody>
        {rows.length === 0
          ? <tr><td colSpan="5" className="empty-cell">Nema podataka.</td></tr>
          : rows.map((r, i) => {
              const badge = aqiBadge(r.value, pollutant.key)
              return (
                <tr key={i} className={`station-row ${r.exceeds ? 'row--exceeds' : ''}`}>
                  <td>{r.label}</td>
                  <td><strong>{r.value}</strong></td>
                  <td>
                    <span className="ikz-badge" style={{ background: badge.color, color: badge.textColor }}>
                      {badge.label}
                    </span>
                  </td>
                  <td>{pollutant.limit} {pollutant.unit}</td>
                  <td>{r.exceeds ? <span className="exceed-flag">⚠ DA</span> : '—'}</td>
                </tr>
              )
            })}
      </tbody>
    </table>
  )

  if (dataType === 'daily') return (
    <table className="stations-table">
      <thead>
        <tr>
          <th>Datum</th>
          <th>Prosjek ({pollutant.unit})</th>
          <th>IKZ kategorija</th>
          <th>Min ({pollutant.unit})</th>
          <th>Max ({pollutant.unit})</th>
        </tr>
      </thead>
      <tbody>
        {rows.length === 0
          ? <tr><td colSpan="5" className="empty-cell">Nema podataka.</td></tr>
          : rows.map((r, i) => {
              const badge = aqiBadge(r.avg, pollutant.key)
              const month = parseInt(r.label.split('-')[1], 10) - 1
              const rowStyle = r.exceeds ? {} : { background: MONTH_ROW_COLORS[month] }
              return (
                <tr key={i} className={`station-row ${r.exceeds ? 'row--exceeds' : ''}`} style={rowStyle}>
                  <td>{r.fullDate}</td>
                  <td><strong>{r.avg}</strong></td>
                  <td>
                    <span className="ikz-badge" style={{ background: badge.color, color: badge.textColor }}>
                      {badge.label}
                    </span>
                  </td>
                  <td>{r.min}</td>
                  <td>{r.max}</td>
                </tr>
              )
            })}
      </tbody>
    </table>
  )

  if (dataType === 'monthly') return (
    <table className="stations-table">
      <thead>
        <tr>
          <th>Period</th>
          <th>Prosjek ({pollutant.unit})</th>
          <th>Min ({pollutant.unit})</th>
          <th>Max ({pollutant.unit})</th>
          <th>Prosjek iznad GV</th>
        </tr>
      </thead>
      <tbody>
        {rows.length === 0
          ? <tr><td colSpan="5" className="empty-cell">Nema podataka.</td></tr>
          : rows.map((r, i) => (
            <tr key={i} className={`station-row ${r.exceeds ? 'row--exceeds' : ''}`}>
              <td>{r.label}</td>
              <td><strong>{r.avg}</strong></td>
              <td>{r.min}</td>
              <td>{r.max}</td>
              <td>{r.exceeds ? <span className="exceed-flag">⚠ DA</span> : '—'}</td>
            </tr>
          ))}
      </tbody>
    </table>
  )

  return (
    <table className="stations-table">
      <thead>
        <tr>
          <th>Godina</th>
          <th>Prosjek ({pollutant.unit})</th>
          <th>Min ({pollutant.unit})</th>
          <th>Max ({pollutant.unit})</th>
          <th>Broj mjeseci</th>
          <th>Prosjek iznad GV</th>
        </tr>
      </thead>
      <tbody>
        {rows.length === 0
          ? <tr><td colSpan="6" className="empty-cell">Nema podataka.</td></tr>
          : rows.map((r, i) => (
            <tr key={i} className={`station-row ${r.exceeds ? 'row--exceeds' : ''}`}>
              <td><strong>{r.label}</strong></td>
              <td><strong>{r.avg}</strong></td>
              <td>{r.min}</td>
              <td>{r.max}</td>
              <td>{r.monthsCount}</td>
              <td>{r.exceeds ? <span className="exceed-flag">⚠ DA</span> : '—'}</td>
            </tr>
          ))}
      </tbody>
    </table>
  )
}

// ── Main component ────────────────────────────────────────────────────────────

function Podaci() {
  const [stations, setStations]               = useState([])
  const [stationId, setStationId]             = useState(null)
  const [pollutantKey, setPollutant]          = useState('pm10')
  const [dataType, setDataType]               = useState('hourly')
  const [rows, setRows]                       = useState([])
  const [loadingStations, setLoadingStations] = useState(true)
  const [loadingData, setLoadingData]         = useState(false)
  const [error, setError]                     = useState(null)
  const [pollutantIdMap, setPollutantIdMap]   = useState({})
  const [exportLoading, setExportLoading]     = useState(false)
  const [exportError, setExportError]         = useState(null)

  useEffect(() => {
    api.get('/api/pollutants')
      .then(data => {
        const map = {}
        ;(data.pollutants ?? data).forEach(p => { map[p.name] = p.pollutant_id })
        setPollutantIdMap(map)
      })
      .catch(() => {})
  }, [])

  useEffect(() => {
    api.get('/api/public/stations')
      .then(data => {
        setStations(data.stations)
        if (data.stations.length > 0) setStationId(data.stations[0].station_id)
      })
      .catch(() => setError('Nije moguće učitati listu postaja.'))
      .finally(() => setLoadingStations(false))
  }, [])

  function handleExport() {
    const token = localStorage.getItem('token')
    if (!token) {
      setExportError('Morate biti prijavljeni da biste eksportovali podatke.')
      return
    }

    const pollutant   = POLLUTANTS.find(p => p.key === pollutantKey)
    const pollutantId = pollutantIdMap[pollutant.apiName]
    const exportType  = EXPORT_TYPE_MAP[dataType]

    const params = new URLSearchParams({ type: exportType, token })
    if (stationId)   params.set('station_id', stationId)
    if (pollutantId) params.set('pollutant_ids', pollutantId)

    setExportError(null)
    setExportLoading(true)

    fetch(`${BASE}/api/reports/export?${params}`)
      .then(res => {
        if (!res.ok) return res.text().then(text => {
          let msg = `Greška (${res.status})`
          try { msg = JSON.parse(text).error ?? msg } catch {}
          throw new Error(msg)
        })
        return res.blob()
      })
      .then(blob => {
        const url = URL.createObjectURL(blob)
        const a   = document.createElement('a')
        a.href     = url
        a.download = `export_${exportType}_${pollutant.key}_${Date.now()}.xlsx`
        a.style.display = 'none'
        document.body.appendChild(a)
        a.click()
        setTimeout(() => {
          document.body.removeChild(a)
          URL.revokeObjectURL(url)
        }, 200)
      })
      .catch(err => setExportError(err.message))
      .finally(() => setExportLoading(false))
  }

  useEffect(() => {
    if (!stationId) return
    const pollutantBase = POLLUTANTS.find(p => p.key === pollutantKey)
    const pollutant = { ...pollutantBase, limit: resolveLimit(pollutantBase, dataType) }
    setLoadingData(true)
    setError(null)
    setRows([])

    let req
    if (dataType === 'hourly') {
      req = api.get(`/api/public/measurements/${stationId}?hours=12`)
        .then(data => data.measurements
          .filter(m => m.pollutants?.name === pollutant.apiName)
          .map(m => ({
            label:   new Date(m.timestamp.endsWith('Z') ? m.timestamp : m.timestamp + 'Z')
                       .toLocaleString('bs-BA', { hour: '2-digit', minute: '2-digit' }),
            value:   parseFloat(parseFloat(m.value).toFixed(2)),
            exceeds: parseFloat(m.value) > pollutant.limit,
          }))
          .reverse()
        )
    } else if (dataType === 'daily') {
      req = api.get(`/api/public/statistics/daily?station_id=${stationId}&pollutant_name=${pollutant.apiName}`)
        .then(data => data.statistics.map(r => {
          const [year, month, day] = r.date.split('-')
          return {
            label:           `${day}.${month}.`,
            fullDate:        `${day}.${month}.${year}.`,
            avg:             parseFloat(parseFloat(r.daily_average).toFixed(2)),
            min:             parseFloat(parseFloat(r.daily_min).toFixed(2)),
            max:             parseFloat(parseFloat(r.daily_max).toFixed(2)),
            exceedanceCount: r.exceedance_count ?? 0,
            exceeds:         parseFloat(r.daily_average) > pollutant.limit,
          }
        }).slice(0, 30).reverse())
    } else if (dataType === 'monthly') {
      req = api.get(`/api/public/statistics/monthly?station_id=${stationId}&pollutant_name=${pollutant.apiName}`)
        .then(data => data.statistics.map(r => ({
          label:   `${MONTH_NAMES[r.month - 1]} ${r.year}`,
          avg:     parseFloat(parseFloat(r.monthly_average).toFixed(2)),
          min:     parseFloat(parseFloat(r.monthly_min).toFixed(2)),
          max:     parseFloat(parseFloat(r.monthly_max).toFixed(2)),
          exceeds: parseFloat(r.monthly_average) > pollutant.limit,
        })).reverse())
    } else {
      req = api.get(`/api/public/statistics/yearly?station_id=${stationId}&pollutant_name=${pollutant.apiName}`)
        .then(data => data.statistics.map(r => ({
          label:       String(r.year),
          avg:         parseFloat(r.yearly_average.toFixed(2)),
          min:         parseFloat(r.yearly_min.toFixed(2)),
          max:         parseFloat(r.yearly_max.toFixed(2)),
          monthsCount: r.months_count,
          exceeds:     r.yearly_average > pollutant.limit,
        })).reverse())
    }

    req
      .then(setRows)
      .catch(() => setError('Nije moguće učitati podatke.'))
      .finally(() => setLoadingData(false))
  }, [stationId, pollutantKey, dataType])

  const pollutantBase = POLLUTANTS.find(p => p.key === pollutantKey)
  const pollutant  = { ...pollutantBase, limit: resolveLimit(pollutantBase, dataType) }
  const pollColor  = POLL_COLORS[pollutantKey]
  const viewLabel  = VIEWS.find(v => v.key === dataType)?.label

  return (
    <div className="page">
      <div className="page-header">
        <h1 className="page-title">Pregled mjernih podataka</h1>
        <p className="page-subtitle">
          Pretraživanje izmjerenih koncentracija po postaji, onečišćujućoj tvari i vremenskom periodu.
        </p>
      </div>

      {/* Filters */}
      <div className="controls-bar">
        <div className="control-group">
          <label>Mjerna postaja:</label>
          <select value={stationId ?? ''} onChange={e => setStationId(Number(e.target.value))} disabled={loadingStations}>
            {stations.map(s => <option key={s.station_id} value={s.station_id}>{s.station_name}</option>)}
          </select>
        </div>
        <div className="control-group">
          <label>Onečišćujuća tvar:</label>
          <select value={pollutantKey} onChange={e => setPollutant(e.target.value)}>
            {POLLUTANTS.map(p => <option key={p.key} value={p.key}>{p.label}</option>)}
          </select>
        </div>
        <button
          className="export-btn"
          onClick={handleExport}
          disabled={exportLoading || !stationId}
        >
          {exportLoading ? 'Exportujem…' : 'Export u Excel'}
        </button>
      </div>
      {exportError && <p className="error-msg" style={{ marginTop: 0 }}>{exportError}</p>}

      {/* View type tabs */}
      <div className="view-tabs">
        {VIEWS.map(v => (
          <button
            key={v.key}
            className={`view-tab ${dataType === v.key ? 'view-tab--active' : ''}`}
            onClick={() => setDataType(v.key)}
          >
            {v.label}
          </button>
        ))}
      </div>

      {/* Scroll hint */}
      {stationId && (
        <div className="scroll-hint">
          <span className="scroll-hint-text">Grafovi i tabela ispod</span>
          <span className="scroll-hint-arrow">↓</span>
        </div>
      )}

      {error && <p className="error-msg">{error}</p>}

      {/* Stat cards */}
      {!loadingData && (
        <StatCards rows={rows} dataType={dataType} pollutant={pollutant} color={pollColor} />
      )}

      {/* Charts */}
      {!loadingData && rows.length > 0 && (
        dataType === 'hourly' ? (
          <div className="chart-card">
            <div className="chart-card-header">
              <span className="chart-card-dot" style={{ background: pollColor }} />
              <span className="chart-title">
                {pollutant.label} — {viewLabel} pregled
              </span>
              <span className="chart-card-unit">{pollutant.unit}</span>
            </div>
            <HourlyChart rows={rows} pollutant={pollutant} color={pollColor} />
          </div>
        ) : (
          <div className="charts-grid">
            <div className="chart-card">
              <div className="chart-card-header">
                <span className="chart-card-dot" style={{ background: pollColor }} />
                <span className="chart-title">Prosječne vrijednosti — {viewLabel}</span>
                <span className="chart-legend-hint">
                  <span className="clh-dot" style={{ background: '#00e400' }} />dobar
                  <span className="clh-dot" style={{ background: '#ffff00', border: '1px solid #ccc' }} />umjereno
                  <span className="clh-dot" style={{ background: '#ff7e00' }} />osjetljive grupe
                  <span className="clh-dot" style={{ background: '#ff0000' }} />nezdrav
                  <span className="clh-dot" style={{ background: '#8f3f97' }} />vrlo nezdrav
                  <span className="clh-dot" style={{ background: '#7e0023' }} />opasno
                </span>
              </div>
              <ColoredBarChart rows={rows} pollutant={pollutant} />
            </div>
            <div className="chart-card">
              <div className="chart-card-header">
                <span className="chart-card-dot" style={{ background: pollColor }} />
                <span className="chart-title">Trend: min / prosjek / max</span>
                <span className="chart-card-unit">{pollutant.unit}</span>
              </div>
              <TrendLineChart rows={rows} pollutant={pollutant} color={pollColor} />
            </div>
          </div>
        )
      )}

      {/* Table */}
      <div className="table-wrapper">
        {loadingData
          ? <p className="loading-msg">Učitavanje podataka…</p>
          : <DataTable rows={rows} dataType={dataType} pollutant={pollutant} />
        }
      </div>
    </div>
  )
}

export default Podaci
