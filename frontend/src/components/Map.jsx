import { MapContainer, TileLayer, CircleMarker, Tooltip } from 'react-leaflet'
import 'leaflet/dist/leaflet.css'
import { AQI_INFO } from './StationCard.jsx'
import './Map.css'

const STATION_COORDS = {
  1:  [44.2036, 17.9078],
  2:  [44.1880, 17.9320],
  3:  [44.1333, 18.1167],
  4:  [44.1180, 18.1380],
  5:  [44.7308, 18.0842],
  6:  [44.4442, 18.1503],
  7:  [44.4253, 18.0464],
  8:  [44.5531, 18.0975],
  9:  [44.6183, 17.9833],
  10: [43.9917, 18.1786],
}

function AQIMap({ stations, onStationClick }) {
  return (
    <div className="map-section">
      <div className="map-section-header">
        <h2 className="map-section-title">Karta mjernih postaja</h2>
        <span className="map-section-hint">Kliknite na postaju za statistiku</span>
      </div>
      <MapContainer
        center={[44.35, 18.05]}
        zoom={9}
        className="leaflet-map"
        scrollWheelZoom={true}
      >
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />
        {stations.map((station) => {
          const coords = STATION_COORDS[station.id]
          if (!coords) return null
          const aqi = AQI_INFO[station.aqi] ?? AQI_INFO[0]
          return (
            <CircleMarker
              key={station.id}
              center={coords}
              radius={13}
              pathOptions={{
                fillColor: aqi.color,
                color: '#fff',
                weight: 2.5,
                opacity: 1,
                fillOpacity: 0.92,
              }}
              eventHandlers={{ click: () => onStationClick(station) }}
            >
              <Tooltip>
                <div className="map-tooltip">
                  <strong>{station.name}</strong>
                  <span
                    className="map-tooltip-aqi"
                    style={{ background: aqi.color, color: aqi.textColor }}
                  >
                    {aqi.label}
                  </span>
                  <table className="map-tooltip-table">
                    <tbody>
                      <tr><td>PM10</td><td>{station.pm10} µg/m³</td></tr>
                      <tr><td>PM2.5</td><td>{station.pm25} µg/m³</td></tr>
                      <tr><td>NO₂</td><td>{station.no2} µg/m³</td></tr>
                      <tr><td>SO₂</td><td>{station.so2} µg/m³</td></tr>
                      <tr><td>O₃</td><td>{station.o3} µg/m³</td></tr>
                      <tr><td>CO</td><td>{station.co} mg/m³</td></tr>
                    </tbody>
                  </table>
                  <span className="map-tooltip-time">Ažurirano: {station.updated}</span>
                </div>
              </Tooltip>
            </CircleMarker>
          )
        })}
      </MapContainer>
    </div>
  )
}

export default AQIMap
