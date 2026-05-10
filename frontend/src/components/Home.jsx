import { useState } from 'react'
import StationRow from './StationCard.jsx'
import AQIMap from './Map.jsx'
import StationPanel from './StationPanel.jsx'
import { STATIONS } from '../data/stations.js'
import { AQI_INFO } from '../utils/eaqi.js'
import './Home.css'

const ZONES = ['Sve zone', 'Zenica', 'Kakanj', 'Doboj', 'Zavidovići', 'Žepče', 'Maglaj', 'Tešanj', 'Visoko']
const TIME_RANGES = ['1 sat', '2 sata', '4 sata', '8 sati', '12 sati', '24 sata', '48 sati']
const AQI_LEGEND = Object.entries(AQI_INFO).map(([level, info]) => ({ level: Number(level), ...info }))

function Home() {
  const [zone, setZone] = useState('Sve zone')
  const [timeRange, setTimeRange] = useState('1 sat')
  const [selectedStation, setSelectedStation] = useState(null)

  const filtered = zone === 'Sve zone' ? STATIONS : STATIONS.filter((s) => s.zone === zone)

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

      <p className="disclaimer">
        * Prikazani podaci nisu službeni podaci ispitnih laboratorija i mogu se promijeniti
        kroz postupak validacije. Podaci su informativnog karaktera.
      </p>
    </div>
  )
}

export default Home
