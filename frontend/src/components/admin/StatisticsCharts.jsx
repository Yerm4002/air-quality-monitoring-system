import { useState, useEffect } from 'react'
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts'
<<<<<<< HEAD
=======
import { api } from '../../api.js'
>>>>>>> 97ac83c09320221a00798467fe32ec5030356458

function StatisticsCharts() {
  const [stations, setStations] = useState([])
  const [pollutants, setPollutants] = useState([])
  const [data, setData] = useState([])
  const [loading, setLoading] = useState(false)
  const [selectedStation, setSelectedStation] = useState('')
  const [selectedPollutant, setSelectedPollutant] = useState('')
  const [viewType, setViewType] = useState('daily')

<<<<<<< HEAD
  const token = localStorage.getItem('token')

  useEffect(() => {
    fetch('http://localhost:3000/api/stations')
      .then(res => res.json())
      .then(d => setStations(d.stations || []))

    fetch('http://localhost:3000/api/pollutants')
      .then(res => res.json())
      .then(d => setPollutants(d.pollutants || []))
=======
  useEffect(() => {
    api.get('/api/stations').then(d => setStations(d.stations || []))
    api.get('/api/pollutants').then(d => setPollutants(d.pollutants || []))
>>>>>>> 97ac83c09320221a00798467fe32ec5030356458
  }, [])

  const fetchData = () => {
    if (!selectedStation || !selectedPollutant) return
    setLoading(true)

    const url = viewType === 'daily'
<<<<<<< HEAD
      ? `http://localhost:3000/api/statistics/daily?station_id=${selectedStation}&pollutant_id=${selectedPollutant}`
      : `http://localhost:3000/api/statistics/monthly?station_id=${selectedStation}&pollutant_id=${selectedPollutant}`

    fetch(url, { headers: { 'Authorization': `Bearer ${token}` } })
      .then(res => res.json())
=======
      ? `/api/statistics/daily?station_id=${selectedStation}&pollutant_id=${selectedPollutant}`
      : `/api/statistics/monthly?station_id=${selectedStation}&pollutant_id=${selectedPollutant}`

    api.get(url)
>>>>>>> 97ac83c09320221a00798467fe32ec5030356458
      .then(d => {
        const raw = viewType === 'daily' ? d.daily_statistics : d.monthly_statistics
        const formatted = (raw || []).map(item => ({
          label: viewType === 'daily' ? item.date : `${item.month}/${item.year}`,
          avg: parseFloat(item.daily_average || item.monthly_average),
          min: parseFloat(item.daily_min || item.monthly_min),
          max: parseFloat(item.daily_max || item.monthly_max),
        })).reverse()
        setData(formatted)
        setLoading(false)
      })
      .catch(() => setLoading(false))
  }

  return (
    <div>
      <h2 style={{ fontSize: '20px', fontWeight: '700', color: '#1a5491', marginBottom: '20px' }}>
        Statistike i grafovi
      </h2>

      {/* Filteri */}
      <div style={{ background: 'white', borderRadius: '8px', padding: '20px', marginBottom: '20px', boxShadow: '0 1px 4px rgba(0,0,0,0.08)', display: 'flex', gap: '16px', flexWrap: 'wrap', alignItems: 'flex-end' }}>
        <div>
          <label style={{ fontSize: '12px', color: '#666', display: 'block', marginBottom: '4px' }}>Tip</label>
          <select value={viewType} onChange={e => setViewType(e.target.value)}
            style={{ padding: '6px 10px', borderRadius: '4px', border: '1px solid #ddd', fontSize: '13px' }}>
            <option value="daily">Dnevno</option>
            <option value="monthly">Mjesečno</option>
          </select>
        </div>
        <div>
          <label style={{ fontSize: '12px', color: '#666', display: 'block', marginBottom: '4px' }}>Postaja</label>
          <select value={selectedStation} onChange={e => setSelectedStation(e.target.value)}
            style={{ padding: '6px 10px', borderRadius: '4px', border: '1px solid #ddd', fontSize: '13px' }}>
            <option value="">Odaberi postaju</option>
            {stations.map(s => <option key={s.station_id} value={s.station_id}>{s.station_name}</option>)}
          </select>
        </div>
        <div>
          <label style={{ fontSize: '12px', color: '#666', display: 'block', marginBottom: '4px' }}>Polutant</label>
          <select value={selectedPollutant} onChange={e => setSelectedPollutant(e.target.value)}
            style={{ padding: '6px 10px', borderRadius: '4px', border: '1px solid #ddd', fontSize: '13px' }}>
            <option value="">Odaberi polutant</option>
            {pollutants.map(p => <option key={p.pollutant_id} value={p.pollutant_id}>{p.name}</option>)}
          </select>
        </div>
        <button onClick={fetchData}
          style={{ padding: '7px 20px', background: '#1a5491', color: 'white', border: 'none', borderRadius: '4px', fontSize: '13px', cursor: 'pointer' }}>
          Prikaži
        </button>
      </div>

      {/* Graf */}
      <div style={{ background: 'white', borderRadius: '8px', padding: '20px', boxShadow: '0 1px 4px rgba(0,0,0,0.08)' }}>
        {loading && <div style={{ textAlign: 'center', padding: '40px', color: '#888' }}>Učitavanje...</div>}
        {!loading && data.length === 0 && (
          <div style={{ textAlign: 'center', padding: '40px', color: '#888' }}>
            Odaberi postaju i polutant pa klikni Prikaži
          </div>
        )}
        {!loading && data.length > 0 && (
          <ResponsiveContainer width="100%" height={350}>
            <LineChart data={data}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="label" tick={{ fontSize: 11 }} />
              <YAxis tick={{ fontSize: 11 }} />
              <Tooltip />
              <Legend />
              <Line type="monotone" dataKey="avg" stroke="#1a5491" name="Prosjek" strokeWidth={2} dot={false} />
              <Line type="monotone" dataKey="max" stroke="#c0392b" name="Max" strokeWidth={1} dot={false} strokeDasharray="4 4" />
              <Line type="monotone" dataKey="min" stroke="#27ae60" name="Min" strokeWidth={1} dot={false} strokeDasharray="4 4" />
            </LineChart>
          </ResponsiveContainer>
        )}
      </div>
    </div>
  )
}

export default StatisticsCharts