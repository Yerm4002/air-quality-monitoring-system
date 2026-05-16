<<<<<<< HEAD
import { useState } from 'react'
import StationRow from './StationCard.jsx'
import AQIMap from './Map.jsx'
import StationPanel from './StationPanel.jsx'
import { STATIONS } from '../data/stations.js'
import { AQI_INFO } from '../utils/eaqi.js'
=======
import { useState, useEffect } from 'react'
import StationRow from './StationCard.jsx'
import AQIMap from './Map.jsx'
import StationPanel from './StationPanel.jsx'
import { AQI_INFO } from '../utils/eaqi.js'
import { api } from '../api.js'
>>>>>>> 97ac83c09320221a00798467fe32ec5030356458
import './Home.css'

const ZONES = ['Sve zone', 'Zenica', 'Kakanj', 'Doboj', 'Zavidovići', 'Žepče', 'Maglaj', 'Tešanj', 'Visoko']
const TIME_RANGES = ['1 sat', '2 sata', '4 sata', '8 sati', '12 sati', '24 sata', '48 sati']
const AQI_LEGEND = Object.entries(AQI_INFO).map(([level, info]) => ({ level: Number(level), ...info }))
<<<<<<< HEAD

function Home() {
  const [zone, setZone] = useState('Sve zone')
  const [timeRange, setTimeRange] = useState('1 sat')
  const [selectedStation, setSelectedStation] = useState(null)

  const filtered = zone === 'Sve zone' ? STATIONS : STATIONS.filter((s) => s.zone === zone)
=======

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
        ? new Date(latest).toLocaleTimeString('bs-BA', { hour: '2-digit', minute: '2-digit' })
        : '—',
      ...pollutants,
    }
  })
}

function Home() {
  const [zone, setZone]                   = useState('Sve zone')
  const [timeRange, setTimeRange]         = useState('1 sat')
  const [selectedStation, setSelectedStation] = useState(null)
  const [stations, setStations]           = useState([])
  const [loading, setLoading]             = useState(true)
  const [error, setError]                 = useState(null)

  useEffect(() => {
    Promise.all([
      api.get('/api/public/stations'),
      api.get('/api/public/latest-readings'),
    ])
      .then(([stationsData, readingsData]) => {
        setStations(mapStations(stationsData.stations, readingsData.readings))
      })
      .catch(() => setError('Nije moguće učitati podatke sa servera.'))
      .finally(() => setLoading(false))
  }, [])

  const filtered = zone === 'Sve zone' ? stations : stations.filter(s => s.zone === zone)
>>>>>>> 97ac83c09320221a00798467fe32ec5030356458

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
        <span className="legend-label">Indeks kvalitete zraka:</span>
        {AQI_LEGEND.map((item) => (
          <span key={item.level} className="legend-item"
            style={{ background: item.color, color: item.textColor }}>
            {item.label}
          </span>
        ))}
      </div>

      <div className="controls-bar">
        <div className="control-group">
          <label htmlFor="zone-select">Zona / područje:</label>
          <select id="zone-select" value={zone} onChange={(e) => setZone(e.target.value)}>
            {ZONES.map((z) => <option key={z} value={z}>{z}</option>)}
          </select>
        </div>
        <div className="control-group">
          <label htmlFor="time-select">Podaci prije:</label>
          <select id="time-select" value={timeRange} onChange={(e) => setTimeRange(e.target.value)}>
            {TIME_RANGES.map((t) => <option key={t} value={t}>{t}</option>)}
          </select>
        </div>
        <button className="export-btn">Export u Excel</button>
      </div>

<<<<<<< HEAD
      <AQIMap stations={STATIONS} onStationClick={setSelectedStation} />

      {selectedStation && (
        <StationPanel station={selectedStation} onClose={() => setSelectedStation(null)} />
      )}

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
            {filtered.map((station) => <StationRow key={station.id} station={station} />)}
          </tbody>
        </table>
      </div>
=======
      {loading && <p className="loading-msg">Učitavanje podataka…</p>}
      {error   && <p className="error-msg">{error}</p>}

      {!loading && !error && (
        <>
          <AQIMap stations={stations} onStationClick={setSelectedStation} />

          {selectedStation && (
            <StationPanel station={selectedStation} onClose={() => setSelectedStation(null)} />
          )}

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
                {filtered.map(station => <StationRow key={station.id} station={station} />)}
              </tbody>
            </table>
          </div>
        </>
      )}
>>>>>>> 97ac83c09320221a00798467fe32ec5030356458

      <p className="disclaimer">
        * Prikazani podaci nisu službeni podaci ispitnih laboratorija i mogu se promijeniti
        kroz postupak validacije. Podaci su informativnog karaktera.
      </p>
    </div>
  )
}

export default Home
