import { useState, useEffect } from 'react'
import StationRow from './StationCard.jsx'
import AQIMap from './Map.jsx'
import StationPanel from './StationPanel.jsx'
import { AQI_INFO } from '../utils/eaqi.js'
import { api } from '../api.js'
import './Home.css'

const ZONES = ['Sve zone', 'Zenica', 'Kakanj', 'Doboj', 'Zavidovići', 'Žepče', 'Maglaj', 'Tešanj', 'Visoko']
const TIME_RANGES = [
  { label: '1 sat',   hours: 1  },
  { label: '2 sata',  hours: 2  },
  { label: '4 sata',  hours: 4  },
  { label: '8 sati',  hours: 8  },
  { label: '12 sati', hours: 12 },
  { label: '24 sata', hours: 24 },
  { label: '48 sati', hours: 48 },
]
const AQI_RANGES = ['0–50', '51–100', '101–150', '151–200', '201–300', '300+']
const AQI_LEGEND = Object.entries(AQI_INFO)
  .map(([level, info]) => ({ level: Number(level), ...info }))
  .filter(item => item.level > 0)
  .map((item, i) => ({ ...item, range: AQI_RANGES[i] }))

const POLLUTANT_MAP = { 'PM2.5': 'pm25', 'PM10': 'pm10', 'NO2': 'no2', 'O3': 'o3', 'SO2': 'so2', 'CO': 'co' }

function mapStations(rawStations, readings) {
  return rawStations.map(s => {
    const sr = readings.filter(r => r.station_id === s.station_id)
    const pollutants = {}
    sr.forEach(r => {
      const key = POLLUTANT_MAP[r.pollutants?.name]
      if (key) pollutants[key] = parseFloat(r.value)
    })
    const latest = sr[0]?.timestamp
    return {
      id: s.station_id,
      name: s.station_name,
      zone: s.city,
      lat: parseFloat(s.latitude),
      lng: parseFloat(s.longitude),
      status: s.status,
      networkId: null,
      updated: latest
        ? new Date(latest.endsWith('Z') ? latest : latest + 'Z').toLocaleTimeString('bs-BA', { hour: '2-digit', minute: '2-digit' })
        : '—',
      ...pollutants,
    }
  })
}

function Home() {
  const [zone, setZone]                   = useState('Sve zone')
  const [timeRange, setTimeRange]         = useState(TIME_RANGES[0])
  const [selectedStation, setSelectedStation] = useState(null)
  const [stations, setStations]           = useState([])
  const [loading, setLoading]             = useState(true)
  const [error, setError]                 = useState(null)

  useEffect(() => {
    setLoading(true)
    setError(null)
    Promise.all([
      api.get('/api/public/stations'),
      api.get(`/api/public/latest-readings?hours=${timeRange.hours}`),
    ])
      .then(([stationsData, readingsData]) => {
        setStations(mapStations(stationsData.stations, readingsData.readings))
      })
      .catch(() => setError('Nije moguće učitati podatke sa servera.'))
      .finally(() => setLoading(false))
  }, [timeRange])

  const filtered = zone === 'Sve zone' ? stations : stations.filter(s => s.zone === zone)

  return (
    <div className="home">
      <div className="page-header">
        <h1 className="page-title">
          Podaci o izmjerenim koncentracijama onečišćujućih tvari u zraku
        </h1>
        <p className="page-subtitle">
          Podaci prikazuju srednje satne vrijednosti izmjerene na mjernim postajama na području
          Zeničko-dobojskog kantona.
        </p>
      </div>

      <div className="legend-bar">
        <span className="legend-label">Indeks kvaliteta zraka (IKZ):</span>
        {AQI_LEGEND.map((item) => (
          <span key={item.level} className="legend-item"
            style={{ background: item.color, color: item.textColor }}>
            {item.range} {item.label}
          </span>
        ))}
      </div>

      <div className="controls-bar">
        <div className="control-group">
          <label htmlFor="zone-select">Filtriraj tabelu po zoni:</label>
          <select id="zone-select" value={zone} onChange={(e) => setZone(e.target.value)}>
            {ZONES.map((z) => <option key={z} value={z}>{z}</option>)}
          </select>
        </div>
        <div className="control-group control-group--divider">
          <label htmlFor="time-select">Period u detaljima postaje:</label>
          <select id="time-select" value={timeRange.hours} onChange={(e) => setTimeRange(TIME_RANGES.find(t => t.hours === Number(e.target.value)))}>
            {TIME_RANGES.map((t) => <option key={t.hours} value={t.hours}>{t.label}</option>)}
          </select>
        </div>
      </div>

      {loading && <p className="loading-msg">Učitavanje podataka…</p>}
      {error   && <p className="error-msg">{error}</p>}

      {!loading && !error && (
        <>
          <AQIMap stations={stations} onStationClick={setSelectedStation} />

          {selectedStation && (
            <StationPanel
              station={selectedStation}
              onClose={() => setSelectedStation(null)}
              hours={timeRange.hours}
            />
          )}

          <div className="table-scroll-hint">
            <span>Tabela postaja</span>
            <svg className="scroll-arrow" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
              <polyline points="6 9 12 15 18 9" />
            </svg>
          </div>

          <div className="table-wrapper">
            <table className="stations-table">
              <thead>
                <tr>
                  <th>Mjerna postaja</th>
                  <th>Indeks</th>
                  <th>PM10<br /><span className="unit">µg/m³</span></th>
                  <th>PM2.5<br /><span className="unit">µg/m³</span></th>
                  <th>NO₂<br /><span className="unit">µg/m³</span></th>
                  <th>O₃<br /><span className="unit">µg/m³</span></th>
                  <th>SO₂<br /><span className="unit">µg/m³</span></th>
                  <th>CO<br /><span className="unit">mg/m³</span></th>
                  <th>Ažurirano</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map(station => (
                  <StationRow
                    key={station.id}
                    station={station}
                    onSelect={setSelectedStation}
                    selected={selectedStation?.id === station.id}
                  />
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}

      <p className="disclaimer">
        * Prikazani podaci nisu službeni podaci ispitnih laboratorija i mogu se promijeniti
        kroz postupak validacije. Podaci su informativnog karaktera.
      </p>
    </div>
  )
}

export default Home
