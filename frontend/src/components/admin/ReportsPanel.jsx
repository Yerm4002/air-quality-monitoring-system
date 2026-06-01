import { useState, useEffect, useRef } from 'react'
import { api } from '../../api.js'
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, ReferenceLine, BarChart, Bar } from 'recharts'



const REPORT_TYPES = [
  { key: 'statistical', label: 'Statistički pregled', desc: 'Prosjek, min, max i prekoračenja po danima za odabrani period.' },
  { key: 'trends',      label: 'Trendovi',            desc: 'Linijski trend kretanja polutanta kroz odabrani period.' },
  { key: 'exceedances', label: 'Prekoračenja',         desc: 'Dani kada je izmjerena vrijednost prešla zakonski limit.' },
  { key: 'yearly',      label: 'Godišnji izvještaj',   desc: 'Automatski obuhvata cijelu tekuću godinu. Period se ne može mijenjati.' },
  { key: 'aqi',         label: 'AQI pregled',          desc: 'Trenutni indeks kvalitete zraka po svim stanicama.' },
]

const QUICK_RANGES = [
  { label: '7 dana',  days: 7 },
  { label: '30 dana', days: 30 },
  { label: '90 dana', days: 90 },
]

function getDateRange(days) {
  const to = new Date()
  const from = new Date()
  from.setDate(from.getDate() - days)
  return { from: from.toISOString().slice(0, 10), to: to.toISOString().slice(0, 10) }
}

function getYearRange() {
  const year = new Date().getFullYear()
  return { from: `${year}-01-01`, to: `${year}-12-31` }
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
  const [filterError, setFilterError] = useState('')
  const chartRef = useRef(null)

  const isYearly = reportType === 'yearly'
  const isAqi = reportType === 'aqi'
  const currentType = REPORT_TYPES.find(r => r.key === reportType)

  useEffect(() => {
    api.get('/api/stations').then(d => setStations(d.stations || []))
    api.get('/api/pollutants').then(d => setPollutants(d.pollutants || []))
  }, [])

  useEffect(() => {
    if (isYearly) {
      const yr = getYearRange()
      setDateFrom(yr.from)
      setDateTo(yr.to)
    }
    setGenerated(false)
    setData([])
    setStats(null)
    setFilterError('')
  }, [reportType])

  const handleQuickRange = (days) => {
    const range = getDateRange(days)
    setDateFrom(range.from)
    setDateTo(range.to)
  }
  
  const fetchReport = async () => {
    if (!isAqi && (!selectedStation || !selectedPollutant)) {
      setFilterError('Odaberi stanicu i polutant prije generisanja izvještaja.')
      return
    }
    setFilterError('')
    setLoading(true)
    setGenerated(false)

    try {
      const pollutant = pollutants.find(p => p.pollutant_id === parseInt(selectedPollutant))
      setPollutantLimit(pollutant?.limit_value || null)

      if (isAqi) {
        const res = await api.get('/api/public/aqi')
        setData(res.aqi || [])
      } else if (isYearly) {
        const yr = getYearRange()
        const res = await api.get(`/api/statistics/monthly?station_id=${selectedStation}&pollutant_id=${selectedPollutant}`)
        const rows = (res.monthly_statistics || [])
          .filter(r => r.year === new Date().getFullYear())
          .sort((a, b) => a.month - b.month)
        setData(rows)
        if (rows.length > 0) {
          const avgs = rows.map(r => parseFloat(r.monthly_average))
          setStats({
            avg: (avgs.reduce((a, b) => a + b, 0) / avgs.length).toFixed(2),
            min: Math.min(...rows.map(r => parseFloat(r.monthly_min))).toFixed(2),
            max: Math.max(...rows.map(r => parseFloat(r.monthly_max))).toFixed(2),
            exceedances: '—',
            count: rows.length,
          })
        }
      } else {
        const res = await api.get(`/api/statistics/daily?station_id=${selectedStation}&pollutant_id=${selectedPollutant}`)
        const rows = (res.daily_statistics || [])
          .filter(r => r.date >= dateFrom && r.date <= dateTo)
          .sort((a, b) => a.date.localeCompare(b.date))
        setData(rows)
        if (rows.length > 0) {
          const avgs = rows.map(r => parseFloat(r.daily_average))
          setStats({
            avg: (avgs.reduce((a, b) => a + b, 0) / avgs.length).toFixed(2),
            min: Math.min(...rows.map(r => parseFloat(r.daily_min))).toFixed(2),
            max: Math.max(...rows.map(r => parseFloat(r.daily_max))).toFixed(2),
            exceedances: rows.reduce((sum, r) => sum + (r.exceedance_count || 0), 0),
            count: rows.length,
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
    const stationName = stations.find(s => s.station_id === parseInt(selectedStation))?.station_name || ''
    const pollutantName = pollutants.find(p => p.pollutant_id === parseInt(selectedPollutant))?.name || ''

    let headers, rows
    if (isYearly) {
      headers = ['Mjesec', 'Postaja', 'Polutant', 'Prosjek', 'Min', 'Max']
      const MONTHS = ['Januar','Februar','Mart','April','Maj','Juni','Juli','August','Septembar','Oktobar','Novembar','Decembar']
      rows = data.map(r => [MONTHS[r.month-1], stationName, pollutantName, r.monthly_average, r.monthly_min, r.monthly_max].join(','))
    } else {
      headers = ['Datum', 'Postaja', 'Polutant', 'Prosjek', 'Min', 'Max', 'Prekoračenja']
      rows = data.map(r => [r.date, stationName, pollutantName, r.daily_average, r.daily_min, r.daily_max, r.exceedance_count].join(','))
    }

    const csv = [headers.join(','), ...rows].join('\n')
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' })
    const link = document.createElement('a')
    link.href = URL.createObjectURL(blob)
    link.download = `izvjestaj_${currentType?.label}_${stationName}_${new Date().toISOString().slice(0,10)}.csv`
    link.click()
  }

  const handlePDF = async () => {
    if (!data.length) return
    const { jsPDF } = await import('jspdf')
    const { default: autoTable } = await import('jspdf-autotable')
    const { default: html2canvas } = await import('html2canvas')
  
    const doc = new jsPDF()
    const stationName = stations.find(s => s.station_id === parseInt(selectedStation))?.station_name || ''
    const pollutantName = pollutants.find(p => p.pollutant_id === parseInt(selectedPollutant))?.name || ''
    const unit = pollutants.find(p => p.pollutant_id === parseInt(selectedPollutant))?.unit || ''
    const user = JSON.parse(localStorage.getItem('user') || '{}')
  
    // Header
    doc.setFontSize(16); doc.setTextColor(26, 84, 145)
    doc.text('IZVJESTAJ O KVALITETI ZRAKA', 14, 20)
    doc.setFontSize(10); doc.setTextColor(100)
    doc.text(`Postaja: ${stationName}`, 14, 30)
    doc.text(`Polutant: ${pollutantName} (${unit})`, 14, 36)
    doc.text(`Period: ${dateFrom} — ${dateTo}`, 14, 42)
    doc.text(`Tip: ${currentType?.label}`, 14, 48)
    doc.text(`Generisao: ${user.name || 'Admin'} | ${new Date().toLocaleString('bs-BA')}`, 14, 54)
  
    // Summary
    if (stats) {
      doc.setFontSize(11); doc.setTextColor(0)
      doc.text('Sažetak:', 14, 64)
      doc.setFontSize(10); doc.setTextColor(60)
      doc.text(`Prosjek: ${stats.avg} ${unit}`, 14, 71)
      doc.text(`Minimum: ${stats.min} ${unit}`, 14, 77)
      doc.text(`Maksimum: ${stats.max} ${unit}`, 14, 83)
      doc.text(`PrekoraCenja: ${stats.exceedances}`, 14, 89)
      doc.text(`Broj perioda: ${stats.count}`, 14, 95)
    }
  
    // Chart kao slika
    let chartY = 105
    if (chartRef.current) {
      const canvas = await html2canvas(chartRef.current, { scale: 1.5 })
      const imgData = canvas.toDataURL('image/png')
      const imgWidth = 180
      const imgHeight = (canvas.height * imgWidth) / canvas.width
      doc.addImage(imgData, 'PNG', 14, chartY, imgWidth, imgHeight)
      chartY += imgHeight + 10
    }
  
    // Tabela ovisno o tipu
if (reportType === 'aqi') {
  autoTable(doc, {
    startY: chartY,
    head: [['Stanica', 'Grad', 'AQI', 'Kategorija']],
    body: data.map(r => [r.stations?.station_name || '—', r.stations?.city || '—', r.aqi_value, r.aqi_category]),
    styles: { fontSize: 9 }, headStyles: { fillColor: [26, 84, 145] },
  })
} else if (reportType === 'exceedances') {
  const exceeded = data.filter(r => r.exceedance_count > 0)
  autoTable(doc, {
    startY: chartY,
    head: [['Datum', 'Prosjek', 'Max', 'Prekoracenja', 'Status']],
    body: exceeded.map(r => [r.date, r.daily_average, r.daily_max, r.exceedance_count, 'PREKORACENO']),
    styles: { fontSize: 9 }, headStyles: { fillColor: [192, 57, 43] },
  })
  if (exceeded.length === 0) {
    doc.setFontSize(11); doc.setTextColor(39, 174, 96)
    doc.text('Nema prekoracenja u odabranom periodu.', 14, chartY + 10)
  }
} else if (isYearly) {
  const MONTHS_FULL = ['Januar','Februar','Mart','April','Maj','Juni','Juli','August','Septembar','Oktobar','Novembar','Decembar']
  autoTable(doc, {
    startY: chartY,
    head: [['Mjesec', 'Prosjek', 'Min', 'Max']],
    body: data.map(r => [MONTHS_FULL[r.month-1], r.monthly_average, r.monthly_min, r.monthly_max]),
    styles: { fontSize: 9 }, headStyles: { fillColor: [26, 84, 145] },
  })
} else if (reportType === 'trends') {
  autoTable(doc, {
    startY: chartY,
    head: [['Datum', 'Prosjek', 'Min', 'Max']],
    body: data.map(r => [r.date, r.daily_average, r.daily_min, r.daily_max]),
    styles: { fontSize: 9 }, headStyles: { fillColor: [52, 152, 219] },
  })
} else {
  autoTable(doc, {
    startY: chartY,
    head: [['Datum', 'Prosjek', 'Min', 'Max', 'Prekoracenja']],
    body: data.map(r => [r.date, r.daily_average, r.daily_min, r.daily_max, r.exceedance_count]),
    styles: { fontSize: 9 }, headStyles: { fillColor: [26, 84, 145] },
  })
}

doc.save(`izvjestaj_${currentType?.label}_${stationName}_${new Date().toISOString().slice(0,10)}.pdf`)
  }

  const MONTHS = ['Jan','Feb','Mar','Apr','Maj','Jun','Jul','Aug','Sep','Okt','Nov','Dec']
  const chartData = isYearly
    ? data.map(r => ({ label: MONTHS[r.month-1], avg: parseFloat(r.monthly_average), min: parseFloat(r.monthly_min), max: parseFloat(r.monthly_max) }))
    : data.map(r => ({ label: r.date, avg: parseFloat(r.daily_average), min: parseFloat(r.daily_min), max: parseFloat(r.daily_max), exceedances: r.exceedance_count }))

  const stationName = stations.find(s => s.station_id === parseInt(selectedStation))?.station_name || ''
  const pollutantName = pollutants.find(p => p.pollutant_id === parseInt(selectedPollutant))?.name || ''
  const unit = pollutants.find(p => p.pollutant_id === parseInt(selectedPollutant))?.unit || ''

  return (
    <div>
      <p style={{ fontSize: '13px', color: '#666', marginBottom: '16px' }}>
        Generišite statističke izvještaje o kvaliteta zraka po stanici, polutantu i periodu.
      </p>

      {/* Filter panel */}
      <div style={{ background: 'white', borderRadius: '8px', padding: '20px', marginBottom: '16px', boxShadow: '0 1px 4px rgba(0,0,0,0.08)' }}>

        {/* Uputstvo */}
        <div style={{ background: '#e8f0fe', borderRadius: '6px', padding: '10px 14px', marginBottom: '16px', fontSize: '13px', color: '#1a5491' }}>
          <strong>Kako koristiti:</strong> Odaberi tip → stanicu → polutant → period → klikni Prikaži. CSV i PDF postaju dostupni nakon prikaza.
        </div>

        {/* Tip izvještaja */}
        <div style={{ marginBottom: '16px' }}>
          <label style={{ fontSize: '11px', color: '#666', fontWeight: '600', display: 'block', marginBottom: '4px' }}>Tip izvještaja</label>
          <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
            {REPORT_TYPES.map(r => (
              <button key={r.key} onClick={() => setReportType(r.key)}
              onMouseEnter={e => e.currentTarget.style.filter = 'brightness(0.9)'}
                onMouseLeave={e => e.currentTarget.style.filter = 'brightness(1)'}
                title={r.desc}
                style={{ padding: '7px 14px', borderRadius: '4px', border: `2px solid ${reportType === r.key ? '#1a5491' : '#ddd'}`, background: reportType === r.key ? '#1a5491' : 'white', color: reportType === r.key ? 'white' : '#333', fontSize: '13px', cursor: 'pointer', fontWeight: reportType === r.key ? '600' : '400' }}>
                {r.label}
              </button>
            ))}
          </div>
          <div style={{ fontSize: '12px', color: '#666', marginTop: '6px', fontStyle: 'italic' }}>
            {currentType?.desc}
          </div>
        </div>

        {/* Postaja i polutant */}
        {!isAqi && (
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px', marginBottom: '16px' }}>
            <div>
              <label style={{ fontSize: '11px', color: '#666', fontWeight: '600', display: 'block', marginBottom: '4px' }}>Stanica</label>
              <select value={selectedStation} onChange={e => setSelectedStation(e.target.value)}
                style={{ width: '100%', padding: '8px 10px', borderRadius: '4px', border: `1px solid ${filterError && !selectedStation ? '#c0392b' : '#ddd'}`, fontSize: '13px' }}>
                <option value="">Odaberi stanicu</option>
                {stations.map(s => <option key={s.station_id} value={s.station_id}>{s.station_name}</option>)}
              </select>
            </div>
            <div>
              <label style={{ fontSize: '11px', color: '#666', fontWeight: '600', display: 'block', marginBottom: '4px' }}>Polutant</label>
              <select value={selectedPollutant} onChange={e => setSelectedPollutant(e.target.value)}
                style={{ width: '100%', padding: '8px 10px', borderRadius: '4px', border: `1px solid ${filterError && !selectedPollutant ? '#c0392b' : '#ddd'}`, fontSize: '13px' }}>
                <option value="">Odaberi polutant</option>
                {pollutants.map(p => <option key={p.pollutant_id} value={p.pollutant_id}>{p.name}</option>)}
              </select>
            </div>
          </div>
        )}

        {/* Period */}
        {!isAqi && (
          <div style={{ marginBottom: '16px' }}>
            <label style={{ fontSize: '11px', color: '#666', fontWeight: '600', display: 'block', marginBottom: '4px' }}>
              Period {isYearly && <span style={{ color: '#27ae60', fontWeight: '400' }}>(automatski: cijela {new Date().getFullYear()}. godina)</span>}
            </label>
            {!isYearly && (
              <div style={{ display: 'flex', gap: '12px', alignItems: 'center', flexWrap: 'wrap' }}>
                <input type="date" value={dateFrom} onChange={e => setDateFrom(e.target.value)}
                  style={{ padding: '8px 10px', borderRadius: '4px', border: '1px solid #ddd', fontSize: '13px' }} />
                <span style={{ color: '#888' }}>—</span>
                <input type="date" value={dateTo} onChange={e => setDateTo(e.target.value)}
                  style={{ padding: '8px 10px', borderRadius: '4px', border: '1px solid #ddd', fontSize: '13px' }} />
                <div style={{ display: 'flex', gap: '6px' }}>
                  {QUICK_RANGES.map(r => (
                    <button key={r.days} onClick={() => handleQuickRange(r.days)}
                      onMouseEnter={e => e.currentTarget.style.filter = 'brightness(0.9)'}
                      onMouseLeave={e => e.currentTarget.style.filter = 'brightness(1)'}
                      style={{ padding: '6px 10px', background: '#f0f4f8', border: '1px solid #ddd', borderRadius: '4px', fontSize: '11px', cursor: 'pointer' }}>
                      {r.label}
                    </button>
                  ))}
                </div>
              </div>
            )}
            {isYearly && (
              <div style={{ padding: '8px 14px', background: '#f0f4f8', borderRadius: '4px', fontSize: '13px', color: '#555', display: 'inline-block' }}>
                {dateFrom} — {dateTo}
              </div>
            )}
          </div>
        )}

        {filterError && (
          <div style={{ background: '#fdecea', borderRadius: '6px', padding: '10px 14px', marginBottom: '12px', fontSize: '13px', color: '#c0392b', fontWeight: '600' }}>
            ⚠ {filterError}
          </div>
        )}

        <div style={{ display: 'flex', gap: '10px', justifyContent: 'flex-end', alignItems: 'center' }}>
          {generated && (
            <span style={{ fontSize: '12px', color: '#1a5491', fontWeight: '600', marginRight: 'auto' }}>
              {pollutantName} • {stationName} • {dateFrom} — {dateTo}
            </span>
          )}
          <button onClick={fetchReport} disabled={loading}
            style={{ padding: '8px 20px', background: '#1a5491', color: 'white', border: 'none', borderRadius: '4px', fontSize: '13px', cursor: 'pointer', fontWeight: '600' }}>
            {loading ? 'Generišem...' : '▶ Prikaži'}
          </button>
          <button onClick={handleCSV} disabled={!generated}
          onMouseEnter={e => e.currentTarget.style.filter = 'brightness(0.9)'}
          onMouseLeave={e => e.currentTarget.style.filter = 'brightness(1)'}
            title={!generated ? 'Prvo prikaži izvještaj' : 'Preuzmi CSV'}
            style={{ padding: '8px 16px', background: generated ? '#27ae60' : '#bdc3c7', color: 'white', border: 'none', borderRadius: '4px', fontSize: '13px', cursor: generated ? 'pointer' : 'not-allowed' }}>
            📥 CSV
          </button>
          <button onClick={handlePDF} disabled={!generated}
          onMouseEnter={e => e.currentTarget.style.filter = 'brightness(0.9)'}
          onMouseLeave={e => e.currentTarget.style.filter = 'brightness(1)'}
            title={!generated ? 'Prvo prikaži izvještaj' : 'Preuzmi PDF'}
            style={{ padding: '8px 16px', background: generated ? '#c0392b' : '#bdc3c7', color: 'white', border: 'none', borderRadius: '4px', fontSize: '13px', cursor: generated ? 'pointer' : 'not-allowed' }}>
            📄 PDF
          </button>
        </div>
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
    {isAqi ? (
      <div style={{ background: 'white', borderRadius: '8px', padding: '20px', boxShadow: '0 1px 4px rgba(0,0,0,0.08)' }}>
        <h3 style={{ fontSize: '14px', fontWeight: '600', color: '#2c3e50', marginBottom: '16px' }}>AQI pregled — sve stanice</h3>
        <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '13px' }}>
          <thead>
            <tr style={{ background: '#f4f6f9' }}>
              <th style={{ padding: '10px', textAlign: 'left', borderBottom: '1px solid #e0e0e0' }}>Stanica</th>
              <th style={{ padding: '10px', textAlign: 'left', borderBottom: '1px solid #e0e0e0' }}>Grad</th>
              <th style={{ padding: '10px', textAlign: 'left', borderBottom: '1px solid #e0e0e0' }}>AQI</th>
              <th style={{ padding: '10px', textAlign: 'left', borderBottom: '1px solid #e0e0e0' }}>Kategorija</th>
            </tr>
          </thead>
          <tbody>
            {data.map((r, i) => {
              const colors = { Good: '#27ae60', Fair: '#2ecc71', Moderate: '#f39c12', Poor: '#e67e22', VeryPoor: '#c0392b', ExtremelyPoor: '#8e44ad' }
              const color = colors[r.aqi_category] || '#888'
              return (
                <tr key={i} style={{ borderBottom: '1px solid #f0f0f0' }}>
                  <td style={{ padding: '10px', fontWeight: '600' }}>{r.stations?.station_name || '—'}</td>
                  <td style={{ padding: '10px' }}>{r.stations?.city || '—'}</td>
                  <td style={{ padding: '10px', fontWeight: '700', color }}>{r.aqi_value}</td>
                  <td style={{ padding: '10px' }}>
                    <span style={{ padding: '3px 10px', borderRadius: '10px', fontSize: '11px', fontWeight: '600', background: color + '22', color }}>
                      {r.aqi_category}
                    </span>
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>
    ) : (
      <>
        {stats && (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(5, 1fr)', gap: '12px', marginBottom: '16px' }}>
            {[
              { label: 'Prosjek', value: `${stats.avg} ${unit}`, color: '#1a5491' },
              { label: 'Minimum', value: `${stats.min} ${unit}`, color: '#27ae60' },
              { label: 'Maksimum', value: `${stats.max} ${unit}`, color: '#c0392b' },
              { label: 'Prekoračenja', value: stats.exceedances, color: '#e67e22' },
              { label: isYearly ? 'Broj mjeseci' : 'Broj dana', value: stats.count, color: '#8e44ad' },
            ].map(s => (
              <div key={s.label} style={{ background: 'white', borderRadius: '8px', padding: '16px', boxShadow: '0 1px 4px rgba(0,0,0,0.08)', textAlign: 'center' }}>
                <div style={{ fontSize: '11px', color: '#888', marginBottom: '6px' }}>{s.label.toUpperCase()}</div>
                <div style={{ fontSize: '20px', fontWeight: '700', color: s.color }}>{s.value}</div>
              </div>
            ))}
          </div>
        )}

        {reportType !== 'exceedances' ? (
          <div ref={chartRef} style={{ background: 'white', borderRadius: '8px', padding: '20px', marginBottom: '16px', boxShadow: '0 1px 4px rgba(0,0,0,0.08)' }}>
            <h3 style={{ fontSize: '14px', fontWeight: '600', color: '#2c3e50', marginBottom: '16px' }}>
              {isYearly ? 'Mjesečni pregled' : 'Trend'} — {pollutantName} ({stationName})
            </h3>
            <ResponsiveContainer width="100%" height={300}>
              <LineChart data={chartData}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="label" tick={{ fontSize: 10 }} interval={isYearly ? 0 : Math.floor(chartData.length / 10)} />
                <YAxis tick={{ fontSize: 10 }} />
                <Tooltip />
                <Legend />
                {pollutantLimit && !isYearly && (
                  <ReferenceLine y={parseFloat(pollutantLimit)} stroke="#c0392b" strokeDasharray="6 3" label={{ value: `Limit ${pollutantLimit}`, fill: '#c0392b', fontSize: 11 }} />
                )}
                <Line type="monotone" dataKey="avg" stroke="#1a5491" name="Prosjek" strokeWidth={2} dot={isYearly} />
                <Line type="monotone" dataKey="max" stroke="#c0392b" name="Max" strokeWidth={1} dot={false} strokeDasharray="4 4" />
                <Line type="monotone" dataKey="min" stroke="#27ae60" name="Min" strokeWidth={1} dot={false} strokeDasharray="4 4" />
              </LineChart>
            </ResponsiveContainer>
          </div>
        ) : (
          <div ref={chartRef} style={{ background: 'white', borderRadius: '8px', padding: '20px', marginBottom: '16px', boxShadow: '0 1px 4px rgba(0,0,0,0.08)' }}>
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

        <div style={{ background: 'white', borderRadius: '8px', padding: '20px', boxShadow: '0 1px 4px rgba(0,0,0,0.08)' }}>
          <h3 style={{ fontSize: '14px', fontWeight: '600', color: '#2c3e50', marginBottom: '16px' }}>
            {isYearly ? 'Detalji po mjesecu' : 'Detalji po danu'}
          </h3>
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '13px' }}>
            <thead>
              <tr style={{ background: '#f4f6f9' }}>
                <th style={{ padding: '10px', textAlign: 'left', borderBottom: '1px solid #e0e0e0' }}>{isYearly ? 'Mjesec' : 'Datum'}</th>
                <th style={{ padding: '10px', textAlign: 'left', borderBottom: '1px solid #e0e0e0' }}>Prosjek ({unit})</th>
                <th style={{ padding: '10px', textAlign: 'left', borderBottom: '1px solid #e0e0e0' }}>Min</th>
                <th style={{ padding: '10px', textAlign: 'left', borderBottom: '1px solid #e0e0e0' }}>Max</th>
                {!isYearly && <th style={{ padding: '10px', textAlign: 'left', borderBottom: '1px solid #e0e0e0' }}>Prekoračenja</th>}
                {!isYearly && <th style={{ padding: '10px', textAlign: 'left', borderBottom: '1px solid #e0e0e0' }}>Status</th>}
              </tr>
            </thead>
            <tbody>
              {(isYearly ? data : data.slice(0, 50)).map((r, i) => {
                const MONTHS_FULL = ['Januar','Februar','Mart','April','Maj','Juni','Juli','August','Septembar','Oktobar','Novembar','Decembar']
                return (
                  <tr key={i} style={{ borderBottom: '1px solid #f0f0f0' }}>
                    <td style={{ padding: '10px' }}>{isYearly ? MONTHS_FULL[r.month-1] : r.date}</td>
                    <td style={{ padding: '10px', fontWeight: '600', color: !isYearly && r.exceedance_count > 0 ? '#c0392b' : '#333' }}>
                      {isYearly ? r.monthly_average : r.daily_average}
                    </td>
                    <td style={{ padding: '10px' }}>{isYearly ? r.monthly_min : r.daily_min}</td>
                    <td style={{ padding: '10px' }}>{isYearly ? r.monthly_max : r.daily_max}</td>
                    {!isYearly && <td style={{ padding: '10px' }}>{r.exceedance_count}</td>}
                    {!isYearly && (
                      <td style={{ padding: '10px' }}>
                        <span style={{ padding: '2px 8px', borderRadius: '10px', fontSize: '11px', fontWeight: '600', background: r.exceedance_count > 0 ? '#fdecea' : '#d4edda', color: r.exceedance_count > 0 ? '#c0392b' : '#155724' }}>
                          {r.exceedance_count > 0 ? '🔴 Prekoračenje' : '🟢 Uredu'}
                        </span>
                      </td>
                    )}
                  </tr>
                )
              })}
            </tbody>
          </table>
          {!isYearly && data.length > 50 && (
            <p style={{ fontSize: '12px', color: '#888', marginTop: '10px', textAlign: 'center' }}>
              Prikazano 50 od {data.length} redova. Preuzmi CSV za kompletan izvještaj.
            </p>
          )}
        </div>
      </>
    )}
  </>
)}
    </div>
  )
}

export default ReportsPanel