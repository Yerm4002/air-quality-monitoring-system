import { useState } from 'react'
import StationRow, { AQI_INFO } from './StationCard.jsx'
import AQIMap from './Map.jsx'
import StationPanel from './StationPanel.jsx'
import { IconExcel } from './icons/NavIcons.jsx'
import './Home.css'

const STATIONS = [
  { id: 1, name: 'Zenica - Centar', zone: 'Zenica', aqi: 4, pm10: 68, pm25: 42, no2: 35, o3: 12, so2: 28, co: 0.8, updated: '14:00' },
  { id: 2, name: 'Zenica - BH Steel', zone: 'Zenica', aqi: 5, pm10: 124, pm25: 89, no2: 78, o3: 8, so2: 145, co: 2.1, updated: '14:00' },
  { id: 3, name: 'Kakanj - Centar', zone: 'Kakanj', aqi: 4, pm10: 72, pm25: 48, no2: 29, o3: 18, so2: 52, co: 0.9, updated: '14:00' },
  { id: 4, name: 'Kakanj - TE Kakanj', zone: 'Kakanj', aqi: 5, pm10: 98, pm25: 67, no2: 45, o3: 6, so2: 187, co: 1.4, updated: '14:00' },
  { id: 5, name: 'Doboj - Centar', zone: 'Doboj', aqi: 3, pm10: 45, pm25: 28, no2: 22, o3: 35, so2: 12, co: 0.5, updated: '14:00' },
  { id: 6, name: 'Zavidovići', zone: 'Zavidovići', aqi: 2, pm10: 28, pm25: 18, no2: 15, o3: 42, so2: 8, co: 0.3, updated: '14:00' },
  { id: 7, name: 'Žepče', zone: 'Žepče', aqi: 2, pm10: 31, pm25: 21, no2: 18, o3: 38, so2: 11, co: 0.4, updated: '14:00' },
  { id: 8, name: 'Maglaj', zone: 'Maglaj', aqi: 1, pm10: 18, pm25: 11, no2: 9, o3: 55, so2: 5, co: 0.2, updated: '14:00' },
  { id: 9, name: 'Tešanj', zone: 'Tešanj', aqi: 1, pm10: 15, pm25: 9, no2: 7, o3: 60, so2: 4, co: 0.1, updated: '14:00' },
  { id: 10, name: 'Visoko', zone: 'Visoko', aqi: 3, pm10: 52, pm25: 34, no2: 27, o3: 22, so2: 18, co: 0.6, updated: '14:00' },
]

const ZONES = ['Sve zone', 'Zenica', 'Kakanj', 'Doboj', 'Zavidovići', 'Žepče', 'Maglaj', 'Tešanj', 'Visoko']
const TIME_RANGES = ['1 sat', '2 sata', '4 sata', '8 sati', '12 sati', '24 sata', '48 sati']

const AQI_LEGEND = [
  { level: 1, ...AQI_INFO[1] },
  { level: 2, ...AQI_INFO[2] },
  { level: 3, ...AQI_INFO[3] },
  { level: 4, ...AQI_INFO[4] },
  { level: 5, ...AQI_INFO[5] },
  { level: 6, ...AQI_INFO[6] },
  { level: 0, ...AQI_INFO[0] },
]

function Home() {
  const [zone, setZone] = useState('Sve zone')
  const [timeRange, setTimeRange] = useState('1 sat')
  const [selectedStation, setSelectedStation] = useState(null)

  const filtered = zone === 'Sve zone'
    ? STATIONS
    : STATIONS.filter((s) => s.zone === zone)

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
        <div className="legend-header">
          <span className="legend-title">Indeks kvalitete zraka</span>
          <span className="legend-desc">EU skala — niži indeks znači bolji zrak</span>
        </div>
        <div className="legend-scale">
          {AQI_LEGEND.map((item) => (
            <span
              key={item.level}
              className={`legend-item aqi-level-${item.level}`}
            >
              <span className="legend-dot" aria-hidden="true" />
              {item.label}
            </span>
          ))}
        </div>
      </div>

      <div className="controls-bar">
        <div className="control-group">
          <label htmlFor="zone-select">Zona / područje:</label>
          <select
            id="zone-select"
            value={zone}
            onChange={(e) => setZone(e.target.value)}
          >
            {ZONES.map((z) => (
              <option key={z} value={z}>{z}</option>
            ))}
          </select>
        </div>

        <div className="control-group">
          <label htmlFor="time-select">Podaci prije:</label>
          <select
            id="time-select"
            value={timeRange}
            onChange={(e) => setTimeRange(e.target.value)}
          >
            {TIME_RANGES.map((t) => (
              <option key={t} value={t}>{t}</option>
            ))}
          </select>
        </div>

        <button className="export-btn">
          <IconExcel />
          <span>Export u Excel</span>
        </button>
      </div>

      <AQIMap stations={STATIONS} onStationClick={setSelectedStation} />

      {selectedStation && (
        <StationPanel
          station={selectedStation}
          onClose={() => setSelectedStation(null)}
        />
      )}

      <div className="table-wrapper">
        <div className="table-toolbar">
          <div className="table-toolbar-left">
            <h2 className="table-title">Mjerne postaje</h2>
            <span className="table-subtitle">Satni prosjeci koncentracija</span>
          </div>
          <span className="table-count">{filtered.length} postaja</span>
        </div>
        <div className="table-scroll">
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
            {filtered.map((station) => (
              <StationRow key={station.id} station={station} />
            ))}
          </tbody>
        </table>
        </div>
      </div>

      <p className="disclaimer">
        * Prikazani podaci nisu službeni podaci ispitnih laboratorija i mogu se promijeniti
        kroz postupak validacije. Podaci su informativnog karaktera.
      </p>
    </div>
  )
}

export default Home
