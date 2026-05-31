import { useEffect } from 'react'
import { MapContainer, TileLayer, CircleMarker, Tooltip, useMap } from 'react-leaflet'
import 'leaflet/dist/leaflet.css'
import { getAQIInfo } from '../utils/eaqi.js'
import './Map.css'

function ZoneController({ zone, stations }) {
  const map = useMap()

  useEffect(() => {
    if (zone === 'Sve zone') {
      map.flyTo([44.35, 18.0], 10, { duration: 1.2 })
      return
    }
    const zoneStations = stations.filter(s => s.zone === zone && s.lat && s.lng)
    if (!zoneStations.length) return

    if (zoneStations.length === 1) {
      map.flyTo([zoneStations[0].lat, zoneStations[0].lng], 13, { duration: 1.2 })
    } else {
      const lats = zoneStations.map(s => s.lat)
      const lngs = zoneStations.map(s => s.lng)
      map.flyToBounds(
        [[Math.min(...lats) - 0.02, Math.min(...lngs) - 0.04],
         [Math.max(...lats) + 0.02, Math.max(...lngs) + 0.04]],
        { duration: 1.2, padding: [40, 40] }
      )
    }
  }, [zone, stations])

  return null
}

function AQIMap({ stations, onStationClick, zone }) {
  return (
    <div className="map-section">
      <div className="map-section-header">
        <h2 className="map-section-title">Karta mjernih stanica</h2>
        <span className="map-section-hint">Kliknite na stanicu za detalje</span>
      </div>
      <MapContainer
        center={[44.35, 18.0]}
        zoom={10}
        minZoom={10}
        maxZoom={16}
        maxBounds={[[43.85, 17.4], [44.85, 18.6]]}
        maxBoundsViscosity={1.0}
        className="leaflet-map"
        scrollWheelZoom={true}
      >
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />
        <ZoneController zone={zone} stations={stations} />
        {stations.map((station) => {
          if (!station.lat || !station.lng) return null
          const aqi = getAQIInfo(station)
          return (
            <CircleMarker
              key={station.id}
              center={[station.lat, station.lng]}
              radius={10}
              pathOptions={{
                fillColor: aqi.color,
                color: '#fff',
                weight: 2,
                opacity: 1,
                fillOpacity: 0.95,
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
                      <tr><td>PM10</td><td>{station.pm10 != null ? station.pm10 : '—'} µg/m³</td></tr>
                      <tr><td>PM2.5</td><td>{station.pm25 != null ? station.pm25 : '—'} µg/m³</td></tr>
                      <tr><td>NO₂</td><td>{station.no2 != null ? station.no2 : '—'} µg/m³</td></tr>
                      <tr><td>SO₂</td><td>{station.so2 != null ? station.so2 : '—'} µg/m³</td></tr>
                      <tr><td>O₃</td><td>{station.o3 != null ? station.o3 : '—'} µg/m³</td></tr>
                      <tr><td>CO</td><td>{station.co != null ? station.co : '—'} mg/m³</td></tr>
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
