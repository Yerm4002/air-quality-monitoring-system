import { useState, useEffect } from 'react'
import { api } from '../../api.js'
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, ReferenceLine, BarChart, Bar } from 'recharts'

const REPORT_TYPES = [
  { key: 'statistical', label: 'Statistički pregled' },
  { key: 'trends',      label: 'Trendovi' },
  { key: 'exceedances', label: 'Prekoračenja' },
  { key: 'yearly',      label: 'Godišnji izvještaj' },
  { key: 'aqi',         label: 'AQI pregled' },
]

const QUICK_RANGES = [
  { label: 'Zadnjih 7 dana', days: 7 },
  { label: 'Zadnjih 30 dana', days: 30 },
  { label: 'Zadnjih 90 dana', days: 90 },
  { label: 'Ova godina', days: 365 },
]

function getDateRange(days) {
  const to = new Date()
  const from = new Date()
  from.setDate(from.getDate() - days)
  return {
    from: from.toISOString().slice(0, 10),
    to: to.toISOString().slice(0, 10)
  }
}

function ReportsPanel() {
  const [stations, setStations] = useState([])
  const [pollutants, setPollutants] = useState([])
  const [reportType, setReportType] = useState('statistical')
  const [selectedStation, setSelectedStation] = useState('')
  const [selectedPollutant, setSelectedPollutant] = useState('')
  const [dateFrom, setDateFrom] = useState(getDateRange(30).from)
  const [dateTo, setDateTo] = useState(getDateRange(30).to)
  const [loading, setLoading] = useState(false)
  const [data, setData] = useState([])
  const [stats, setStats] = useState(null)
  const [pollutantLimit, setPollutantLimit] = useState(null)
  const [generated, setGenerated] = useState(false)

  useEffect(() => {
    api.get('/api/stations').then(d => setStations(d.stations || []))
    api.get('/api/pollutants').then(d => setPollutants(d.pollutants || []))
  }, [])

  const handleQuickRange = (days) => {
    const range = getDateRange(days)
    setDateFrom(range.from)
    setDateTo(range.to)
  }

  const fetchReport = async () => {
    if (!selectedStation || !selectedPollutant) {
      alert('Odaberi postaju i polutant')
      return
    }
    setLoading(true)
    setGenerated(false)

    try {
      const pollutant = pollutants.find(p => p.pollutant_id === parseInt(selectedPollutant))
      setPollutantLimit(pollutant?.limit_value || null)

      if (reportType === 'aqi') {
        const res = await api.get('/api/public/aqi')
        setData(res.aqi || [])
      } else {
        const res = await api.get(`/api/statistics/daily?station_id=${selectedStation}&pollutant_id=${selectedPollutant}`)
        let rows = (res.daily_statistics || [])
          .filter(r => r.date >= dateFrom && r.date <= dateTo)
          .sort((a, b) => a.date.localeCompare(b.date))

        setData(rows)

        if (rows.length > 0) {
          const avgs = rows.map(r => parseFloat(r.daily_average))
          const mins = rows.map(r => parseFloat(r.daily_min))
          const maxs = rows.map(r => parseFloat(r.daily_max))
          const exceedances = rows.reduce((sum, r) => sum + (r.exceedance_count || 0), 0)
          const total = rows.length

          setStats({
            avg: (avgs.reduce((a, b) => a + b, 0) / avgs.length).toFixed(2),
            min: Math.min(...mins).toFixed(2),
            max: Math.max(...maxs).toFixed(2),
            exceedances,
            validPercent: '100',
            count: total,
          })
        }
      }
      setGenerated(true)
    } catch (err) {
      console.error(err)
      alert('Greška pri generisanju izvještaja')
    } finally {
      setLoading(false)
    }
  }

  const handleCSV = () => {
    if (!data.length) return
    const headers = ['Datum', 'Postaja', 'Polutant', 'Prosjek', 'Min', 'Max', 'Prekoračenja']
    const stationName = stations.find(s => s.station_id === parseInt(selectedStation))?.station_name || ''
    const pollutantName = pollutants.find(p => p.pollutant_id === parseInt(selectedPollutant))?.name || ''

    const rows = data.map(r => [
      r.date, stationName, pollutantName,
      r.daily_average, r.daily_min, r.daily_max, r.exceedance_count
    ].join(','))

    const csv = [headers.join(','), ...rows].join('\n')
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' })
    const link = document.createElement('a')
    link.href = URL.createObjectURL(blob)
    const today = new Date().toISOString().slice(0, 10)
    link.download = `izvjestaj_${pollutantName}_${today}.csv`
    link.click()
  }

  const handlePDF = async () => {
    if (!data.length) return
    const { jsPDF } = await import('jspdf')
    const { default: autoTable } = await import('jspdf-autotable')

    const doc = new jsPDF()
    const stationName = stations.find(s => s.station_id === parseInt(selectedStation))?.station_name || ''
    const pollutantName = pollutants.find(p => p.pollutant_id === parseInt(selectedPollutant))?.name || ''
    const unit = pollutants.find(p => p.pollutant_id === parseInt(selectedPollutant))?.unit || ''
    const user = JSON.parse(localStorage.getItem('user') || '{}')

    doc.setFontSize(16)
    doc.setTextColor(26, 84, 145)
    doc.text('IZVJEŠTAJ O KVALITETI ZRAKA', 14, 20)

    doc.setFontSize(10)
    doc.setTextColor(100)
    doc.text(`Postaja: ${stationName}`, 14, 30)
    doc.text(`Polutant: ${pollutantName} (${unit})`, 14, 36)
    doc.text(`Period: ${dateFrom} — ${dateTo}`, 14, 42)
    doc.text(`Tip: ${REPORT_TYPES.find(r => r.key === reportType)?.label}`, 14, 48)
    doc.text(`Generisao: ${user.name || 'Admin'} | ${new Date().toLocaleString('bs-BA')}`, 14, 54)

    if (stats) {
      doc.setFontSize(11)
      doc.setTextColor(0)
      doc.text('Sažetak:', 14, 64)
      doc.setFontSize(10)
      doc.setTextColor(60)
      doc.text(`Prosjek: ${stats.avg} ${unit}`, 14, 71)
      doc.text(`Minimum: ${stats.min} ${unit}`, 14, 77)
      doc.text(`Maksimum: ${stats.max} ${unit}`, 14, 83)
      doc.text(`Prekoračenja: ${stats.exceedances}`, 14, 89)
      doc.text(`Broj dana: ${stats.count}`, 14, 95)
    }

    autoTable(doc, {
      startY: 105,
      head: [['Datum', 'Prosjek', 'Min', 'Max', 'Prekoračenja']],
      body: data.map(r => [r.date, r.daily_average, r.daily_min, r.daily_max, r.exceedance_count]),
      styles: { fontSize: 9 },
      headStyles: { fillColor: [26, 84, 145] },
    })

    doc.save(`izvjestaj_${pollutantName}_${new Date().toISOString().slice(0, 10)}.pdf`)
  }

  const chartData = data.map(r => ({
    label: r.date,
    avg: parseFloat(r.daily_average),
    min: parseFloat(r.daily_min),
    max: parseFloat(r.daily_max),
    exceedances: r.exceedance_count,
  }))

  const stationName = stations.find(s => s.station_id === parseInt(selectedStation))?.station_name || ''
  const pollutantName = pollutants.find(p => p.pollutant_id === parseInt(selectedPollutant))?.name || ''
  const unit = pollutants.find(p => p.pollutant_id === parseInt(selectedPollutant))?.unit || ''

  return (
    <div>
      <h2 style={{ fontSize: '20px', fontWeight: '700', color: '#1a5491', marginBottom: '4px' }}>Izvještaji</h2>
      <p style={{ fontSize: '13px', color: '#666', marginBottom: '16px' }}>
        Generišite statističke izvještaje o kvaliteti zraka po postaji, polutantu i periodu.
      </p>

      {/* Filter panel */}
      <div style={{ background: 'white', borderRadius: '8px', padding: '20px', marginBottom: '16px', boxShadow: '0 1px 4px rgba(0,0,0,0.08)' }}>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '16px', marginBottom: '16px' }}>
          <div>
            <label style={{ fontSize: '11px', color: '#666', fontWeight: '600', display: 'block', marginBottom: '4px' }}>Tip izvještaja</label>
            <select value={reportType} onChange={e => setReportType(e.target.value)}
              style={{ width: '100%', padding: '8px 10px', borderRadius: '4px', border: '1px solid #ddd', fontSize: '13px' }}>
              {REPORT_TYPES.map(r => <option key={r.key} value={r.key}>{r.label}</option>)}
            </select>
          </div>
          <div>
            <label style={{ fontSize: '11px', color: '#666', fontWeight: '600', display: 'block', marginBottom: '4px' }}>Postaja</label>
            <select value={selectedStation} onChange={e => setSelectedStation(e.target.value)}
              style={{ width: '100%', padding: '8px 10px', borderRadius: '4px', border: '1px solid #ddd', fontSize: '13px' }}>
              <option value="">Odaberi postaju</option>
              {stations.map(s => <option key={s.station_id} value={s.station_id}>{s.station_name}</option>)}
            </select>
          </div>
          <div>
            <label style={{ fontSize: '11px', color: '#666', fontWeight: '600', display: 'block', marginBottom: '4px' }}>Polutant</label>
            <select value={selectedPollutant} onChange={e => setSelectedPollutant(e.target.value)}
              style={{ width: '100%', padding: '8px 10px', borderRadius: '4px', border: '1px solid #ddd', fontSize: '13px' }}>
              <option value="">Odaberi polutant</option>
              {pollutants.map(p => <option key={p.pollutant_id} value={p.pollutant_id}>{p.name}</option>)}
            </select>
          </div>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr auto', gap: '16px', alignItems: 'flex-end' }}>
          <div>
            <label style={{ fontSize: '11px', color: '#666', fontWeight: '600', display: 'block', marginBottom: '4px' }}>Datum od</label>
            <input type="date" value={dateFrom} onChange={e => setDateFrom(e.target.value)}
              style={{ width: '100%', padding: '8px 10px', borderRadius: '4px', border: '1px solid #ddd', fontSize: '13px' }} />
          </div>
          <div>
            <label style={{ fontSize: '11px', color: '#666', fontWeight: '600', display: 'block', marginBottom: '4px' }}>Datum do</label>
            <input type="date" value={dateTo} onChange={e => setDateTo(e.target.value)}
              style={{ width: '100%', padding: '8px 10px', borderRadius: '4px', border: '1px solid #ddd', fontSize: '13px' }} />
          </div>
          <div style={{ display: 'flex', gap: '8px' }}>
            {QUICK_RANGES.map(r => (
              <button key={r.days} onClick={() => handleQuickRange(r.days)}
                style={{ padding: '6px 10px', background: '#f0f4f8', border: '1px solid #ddd', borderRadius: '4px', fontSize: '11px', cursor: 'pointer', whiteSpace: 'nowrap' }}>
                {r.label}
              </button>
            ))}
          </div>
        </div>

        <div style={{ display: 'flex', gap: '10px', marginTop: '16px', justifyContent: 'flex-end' }}>
          <button onClick={fetchReport} disabled={loading}
            style={{ padding: '8px 20px', background: '#1a5491', color: 'white', border: 'none', borderRadius: '4px', fontSize: '13px', cursor: 'pointer', fontWeight: '600' }}>
            {loading ? 'Generišem...' : '🟢 Prikaži'}
          </button>
          <button onClick={handleCSV} disabled={!generated}
            style={{ padding: '8px 16px', background: generated ? '#27ae60' : '#ccc', color: 'white', border: 'none', borderRadius: '4px', fontSize: '13px', cursor: generated ? 'pointer' : 'default' }}>
            📥 CSV
          </button>
          <button onClick={handlePDF} disabled={!generated}
            style={{ padding: '8px 16px', background: generated ? '#c0392b' : '#ccc', color: 'white', border: 'none', borderRadius: '4px', fontSize: '13px', cursor: generated ? 'pointer' : 'default' }}>
            📄 PDF
          </button>
        </div>

        {generated && (
          <div style={{ marginTop: '12px', fontSize: '12px', color: '#1a5491', fontWeight: '600' }}>
            {pollutantName} • {stationName} • {dateFrom} — {dateTo}
          </div>
        )}
      </div>

      {loading && (
        <div style={{ background: 'white', borderRadius: '8px', padding: '40px', textAlign: 'center', color: '#888', boxShadow: '0 1px 4px rgba(0,0,0,0.08)' }}>
          Generišem izvještaj...
        </div>
      )}

      {!loading && generated && data.length === 0 && (
        <div style={{ background: 'white', borderRadius: '8px', padding: '40px', textAlign: 'center', color: '#888', boxShadow: '0 1px 4px rgba(0,0,0,0.08)' }}>
          Nema podataka za odabrani period
        </div>
      )}

      {!loading && generated && data.length > 0 && (
        <>
          {/* Summary kartice */}
          {stats && (
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(5, 1fr)', gap: '12px', marginBottom: '16px' }}>
              {[
                { label: 'Prosjek', value: `${stats.avg} ${unit}`, color: '#1a5491' },
                { label: 'Minimum', value: `${stats.min} ${unit}`, color: '#27ae60' },
                { label: 'Maksimum', value: `${stats.max} ${unit}`, color: '#c0392b' },
                { label: 'Prekoračenja', value: stats.exceedances, color: '#e67e22' },
                { label: 'Broj dana', value: stats.count, color: '#8e44ad' },
              ].map(s => (
                <div key={s.label} style={{ background: 'white', borderRadius: '8px', padding: '16px', boxShadow: '0 1px 4px rgba(0,0,0,0.08)', textAlign: 'center' }}>
                  <div style={{ fontSize: '11px', color: '#888', marginBottom: '6px' }}>{s.label.toUpperCase()}</div>
                  <div style={{ fontSize: '20px', fontWeight: '700', color: s.color }}>{s.value}</div>
                </div>
              ))}
            </div>
          )}

          {/* Chart */}
          {reportType !== 'exceedances' ? (
            <div style={{ background: 'white', borderRadius: '8px', padding: '20px', marginBottom: '16px', boxShadow: '0 1px 4px rgba(0,0,0,0.08)' }}>
              <h3 style={{ fontSize: '14px', fontWeight: '600', color: '#2c3e50', marginBottom: '16px' }}>
                Trend — {pollutantName} ({stationName})
              </h3>
              <ResponsiveContainer width="100%" height={300}>
                <LineChart data={chartData}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="label" tick={{ fontSize: 10 }} interval={Math.floor(chartData.length / 10)} />
                  <YAxis tick={{ fontSize: 10 }} />
                  <Tooltip />
                  <Legend />
                  {pollutantLimit && (
                    <ReferenceLine y={parseFloat(pollutantLimit)} stroke="#c0392b" strokeDasharray="6 3" label={{ value: `Limit ${pollutantLimit}`, fill: '#c0392b', fontSize: 11 }} />
                  )}
                  <Line type="monotone" dataKey="avg" stroke="#1a5491" name="Prosjek" strokeWidth={2} dot={false} />
                  <Line type="monotone" dataKey="max" stroke="#c0392b" name="Max" strokeWidth={1} dot={false} strokeDasharray="4 4" />
                  <Line type="monotone" dataKey="min" stroke="#27ae60" name="Min" strokeWidth={1} dot={false} strokeDasharray="4 4" />
                </LineChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <div style={{ background: 'white', borderRadius: '8px', padding: '20px', marginBottom: '16px', boxShadow: '0 1px 4px rgba(0,0,0,0.08)' }}>
              <h3 style={{ fontSize: '14px', fontWeight: '600', color: '#2c3e50', marginBottom: '16px' }}>
                Prekoračenja — {pollutantName} ({stationName})
              </h3>
              <ResponsiveContainer width="100%" height={300}>
                <BarChart data={chartData}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="label" tick={{ fontSize: 10 }} interval={Math.floor(chartData.length / 10)} />
                  <YAxis tick={{ fontSize: 10 }} />
                  <Tooltip />
                  <Bar dataKey="exceedances" fill="#e67e22" name="Prekoračenja" />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}

          {/* Tabela */}
          <div style={{ background: 'white', borderRadius: '8px', padding: '20px', boxShadow: '0 1px 4px rgba(0,0,0,0.08)' }}>
            <h3 style={{ fontSize: '14px', fontWeight: '600', color: '#2c3e50', marginBottom: '16px' }}>Detalji po danu</h3>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '13px' }}>
              <thead>
                <tr style={{ background: '#f4f6f9' }}>
                  <th style={{ padding: '10px', textAlign: 'left', borderBottom: '1px solid #e0e0e0' }}>Datum</th>
                  <th style={{ padding: '10px', textAlign: 'left', borderBottom: '1px solid #e0e0e0' }}>Prosjek ({unit})</th>
                  <th style={{ padding: '10px', textAlign: 'left', borderBottom: '1px solid #e0e0e0' }}>Min</th>
                  <th style={{ padding: '10px', textAlign: 'left', borderBottom: '1px solid #e0e0e0' }}>Max</th>
                  <th style={{ padding: '10px', textAlign: 'left', borderBottom: '1px solid #e0e0e0' }}>Prekoračenja</th>
                  <th style={{ padding: '10px', textAlign: 'left', borderBottom: '1px solid #e0e0e0' }}>Status</th>
                </tr>
              </thead>
              <tbody>
                {data.slice(0, 50).map((r, i) => (
                  <tr key={i} style={{ borderBottom: '1px solid #f0f0f0' }}>
                    <td style={{ padding: '10px' }}>{r.date}</td>
                    <td style={{ padding: '10px', fontWeight: '600', color: r.exceedance_count > 0 ? '#c0392b' : '#333' }}>{r.daily_average}</td>
                    <td style={{ padding: '10px' }}>{r.daily_min}</td>
                    <td style={{ padding: '10px' }}>{r.daily_max}</td>
                    <td style={{ padding: '10px' }}>{r.exceedance_count}</td>
                    <td style={{ padding: '10px' }}>
                      <span style={{
                        padding: '2px 8px', borderRadius: '10px', fontSize: '11px', fontWeight: '600',
                        background: r.exceedance_count > 0 ? '#fdecea' : '#d4edda',
                        color: r.exceedance_count > 0 ? '#c0392b' : '#155724'
                      }}>
                        {r.exceedance_count > 0 ? '🔴 Prekoračenje' : '🟢 Uredu'}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            {data.length > 50 && (
              <p style={{ fontSize: '12px', color: '#888', marginTop: '10px', textAlign: 'center' }}>
                Prikazano 50 od {data.length} redova. Preuzmi CSV za kompletan izvještaj.
              </p>
            )}
          </div>
        </>
      )}
    </div>
  )
}

export default ReportsPanel