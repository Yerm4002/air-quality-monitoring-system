import { useState, useEffect } from 'react'
import {
  ResponsiveContainer, ComposedChart, LineChart,
  Bar, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ReferenceLine,
} from 'recharts'
import { api } from '../api.js'
import './Page.css'
import './Podaci.css'

const POLLUTANTS = [
  { key: 'pm10', label: 'PM10',  unit: 'µg/m³', limit: 50,  apiName: 'PM10'  },
  { key: 'pm25', label: 'PM2.5', unit: 'µg/m³', limit: 25,  apiName: 'PM2.5' },
  { key: 'no2',  label: 'NO₂',   unit: 'µg/m³', limit: 200, apiName: 'NO2'   },
  { key: 'o3',   label: 'O₃',    unit: 'µg/m³', limit: 100, apiName: 'O3'    },
  { key: 'so2',  label: 'SO₂',   unit: 'µg/m³', limit: 350, apiName: 'SO2'   },
  { key: 'co',   label: 'CO',    unit: 'mg/m³',  limit: 10,  apiName: 'CO'    },
]

const VIEWS = [
  { key: 'hourly',  label: 'Satni'    },
  { key: 'daily',   label: 'Dnevni'   },
  { key: 'monthly', label: 'Mjesečni' },
  { key: 'yearly',  label: 'Godišnji' },
]

const MONTH_NAMES = ['Jan', 'Feb', 'Mar', 'Apr', 'Maj', 'Jun', 'Jul', 'Aug', 'Sep', 'Okt', 'Nov', 'Dec']

const EXPORT_TYPE_MAP = {
  hourly:  'hourly_raw',
  daily:   'daily_raw',
  monthly: 'monthly_raw',
  yearly:  'monthly_raw',
}

const BASE = 'http://localhost:3000'

// ── Charts ────────────────────────────────────────────────────────────────────

function HourlyChart({ rows, pollutant }) {
  return (
    <ResponsiveContainer width="100%" height={300}>
      <LineChart data={rows} margin={{ top: 8, right: 24, left: 0, bottom: 0 }}>
        <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
        <XAxis dataKey="label" tick={{ fontSize: 11 }} interval="preserveStartEnd" />
        <YAxis tick={{ fontSize: 11 }} unit={` ${pollutant.unit}`} width={72} />
        <Tooltip formatter={v => [`${v} ${pollutant.unit}`, pollutant.label]} />
        <ReferenceLine y={pollutant.limit} stroke="#e74c3c" strokeDasharray="5 5"
          label={{ value: `GV ${pollutant.limit}`, position: 'insideTopRight', fontSize: 11, fill: '#e74c3c' }} />
        <Line type="monotone" dataKey="value" stroke="#1a5491" strokeWidth={2}
          dot={false} name={pollutant.label} />
      </LineChart>
    </ResponsiveContainer>
  )
}

function AggregateChart({ rows, pollutant, xKey }) {
  return (
    <ResponsiveContainer width="100%" height={300}>
      <ComposedChart data={rows} margin={{ top: 8, right: 24, left: 0, bottom: 0 }}>
        <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
        <XAxis dataKey={xKey} tick={{ fontSize: 11 }} interval="preserveStartEnd" />
        <YAxis tick={{ fontSize: 11 }} unit={` ${pollutant.unit}`} width={72} />
        <Tooltip formatter={v => [`${v} ${pollutant.unit}`]} />
        <Legend />
        <ReferenceLine y={pollutant.limit} stroke="#e74c3c" strokeDasharray="5 5"
          label={{ value: `GV ${pollutant.limit}`, position: 'insideTopRight', fontSize: 11, fill: '#e74c3c' }} />
        <Bar dataKey="avg" name="Prosjek" fill="#1a5491" opacity={0.85} radius={[3, 3, 0, 0]} />
        <Line type="monotone" dataKey="max" name="Max" stroke="#e74c3c"
          strokeWidth={1.5} dot={false} strokeDasharray="4 3" />
        <Line type="monotone" dataKey="min" name="Min" stroke="#27ae60"
          strokeWidth={1.5} dot={false} strokeDasharray="4 3" />
      </ComposedChart>
    </ResponsiveContainer>
  )
}

// ── Stat cards ────────────────────────────────────────────────────────────────

function StatCards({ rows, dataType, pollutant }) {
  if (!rows.length) return null

  if (dataType === 'hourly') {
    const vals    = rows.map(r => r.value)
    const avg     = (vals.reduce((s, v) => s + v, 0) / vals.length).toFixed(2)
    const min     = Math.min(...vals).toFixed(2)
    const max     = Math.max(...vals).toFixed(2)
    const exceeds = rows.filter(r => r.exceeds).length
    return (
      <div className="stats-row">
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
      <div className="stats-row">
        <StatCard label="Prosjek perioda" value={`${avgOfAvgs} ${pollutant.unit}`} />
        <StatCard label="Najgori dan" value={worst.label} sub={`${worst.avg} ${pollutant.unit}`} soft />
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
      <div className="stats-row">
        <StatCard label="Prosjek perioda" value={`${avgOfAvgs} ${pollutant.unit}`} />
        <StatCard label="Min / Max" value={`${overallMin} / ${overallMax}`} sub={pollutant.unit} />
        <StatCard label="Najgori mjesec" value={worst.label} sub={`${worst.avg} ${pollutant.unit}`} soft />
        <StatCard label="Mjeseci iznad GV" value={`${monthsOver} / ${rows.length}`}
          warn={monthsOver > 0} sub={`Granica: ${pollutant.limit} ${pollutant.unit}`} />
        <StatCard label="Prikazano mjeseci" value={rows.length} />
      </div>
    )
  }

  // yearly
  const worst      = rows.reduce((a, b) => a.avg > b.avg ? a : b)
  const yearsOver  = rows.filter(r => r.exceeds).length
  const avgOfAvgs  = (rows.reduce((s, r) => s + r.avg, 0) / rows.length).toFixed(2)
  return (
    <div className="stats-row">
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
          <th>Granična vrijednost</th>
          <th>Prekoračenje</th>
        </tr>
      </thead>
      <tbody>
        {rows.length === 0
          ? <tr><td colSpan="4" className="empty-cell">Nema podataka.</td></tr>
          : rows.map((r, i) => (
            <tr key={i} className={`station-row ${r.exceeds ? 'row--exceeds' : ''}`}>
              <td>{r.label}</td>
              <td><strong>{r.value}</strong></td>
              <td>{pollutant.limit} {pollutant.unit}</td>
              <td>{r.exceeds ? <span className="exceed-flag">⚠ DA</span> : '—'}</td>
            </tr>
          ))}
      </tbody>
    </table>
  )

  if (dataType === 'daily') return (
    <table className="stations-table">
      <thead>
        <tr>
          <th>Datum</th>
          <th>Prosjek ({pollutant.unit})</th>
          <th>Min ({pollutant.unit})</th>
          <th>Max ({pollutant.unit})</th>
          <th>Prekoračenja u danu</th>
          <th>Prosjek iznad GV</th>
        </tr>
      </thead>
      <tbody>
        {rows.length === 0
          ? <tr><td colSpan="6" className="empty-cell">Nema podataka.</td></tr>
          : rows.map((r, i) => (
            <tr key={i} className={`station-row ${r.exceeds ? 'row--exceeds' : ''}`}>
              <td>{r.label}</td>
              <td><strong>{r.avg}</strong></td>
              <td>{r.min}</td>
              <td>{r.max}</td>
              <td>{r.exceedanceCount > 0
                ? <span className="exceed-flag">⚠ {r.exceedanceCount}×</span>
                : <span style={{ color: '#27ae60' }}>—</span>}
              </td>
              <td>{r.exceeds ? <span className="exceed-flag">⚠ DA</span> : '—'}</td>
            </tr>
          ))}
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

  // yearly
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
    const pollutant = POLLUTANTS.find(p => p.key === pollutantKey)
    setLoadingData(true)
    setError(null)
    setRows([])

    let req
    if (dataType === 'hourly') {
      req = api.get(`/api/public/measurements/${stationId}`)
        .then(data => data.measurements
          .filter(m => m.pollutants?.name === pollutant.apiName)
          .map(m => ({
            label:   new Date(m.timestamp).toLocaleString('bs-BA', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' }),
            value:   parseFloat(parseFloat(m.value).toFixed(2)),
            exceeds: parseFloat(m.value) > pollutant.limit,
          }))
        )
    } else if (dataType === 'daily') {
      req = api.get(`/api/public/statistics/daily?station_id=${stationId}&pollutant_name=${pollutant.apiName}`)
        .then(data => data.statistics.map(r => ({
          label:          r.date,
          avg:            parseFloat(parseFloat(r.daily_average).toFixed(2)),
          min:            parseFloat(parseFloat(r.daily_min).toFixed(2)),
          max:            parseFloat(parseFloat(r.daily_max).toFixed(2)),
          exceedanceCount: r.exceedance_count ?? 0,
          exceeds:        parseFloat(r.daily_average) > pollutant.limit,
        })).reverse())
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

  const pollutant = POLLUTANTS.find(p => p.key === pollutantKey)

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

      {error && <p className="error-msg">{error}</p>}

      {/* Stat cards */}
      {!loadingData && <StatCards rows={rows} dataType={dataType} pollutant={pollutant} />}

      {/* Chart */}
      {!loadingData && rows.length > 0 && (
        <div className="chart-card">
          <div className="chart-title">
            {pollutant.label} — {VIEWS.find(v => v.key === dataType)?.label} pregled
          </div>
          {dataType === 'hourly'
            ? <HourlyChart rows={rows} pollutant={pollutant} />
            : <AggregateChart
                rows={rows}
                pollutant={pollutant}
                xKey="label"
              />
          }
        </div>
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
