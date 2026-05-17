import { MapContainer, TileLayer, CircleMarker, Tooltip } from 'react-leaflet'
import 'leaflet/dist/leaflet.css'
import { getAQIInfo } from '../utils/eaqi.js'
import './Map.css'

const STATION_COORDS = {
  1:  [44.1992, 17.9128],  // AMS-1 Zenica-Centar     44°11'57''N 17°54'46''E
  2:  [44.1953, 17.9319],  // AMS-2 Zenica-Radakovo   44°11'43''N 17°55'55''E
  3:  [44.2256, 17.8911],  // AMS-3 Zenica-Tetovo     44°13'32''N 17°53'28''E
  4:  [44.2022, 17.9006],  // AMS-4 Zenica-Brist      44°12'08''N 17°54'02''E
  5:  [44.2894, 17.9072],  // AMS-5 Vranduk           44°17'22''N 17°54'26''E
  6:  [44.1147, 18.1206],  // AMS-6 Kakanj-Doboj      44°06'53''N 18°07'14''E
  7:  [43.9947, 18.1756],  // AMS-7 Visoko            43°59'41''N 18°10'32''E
  8:  [44.5531, 18.0975],  // Maglaj (aproksimativno)
  9:  [44.6183, 17.9833],  // Tešanj (aproksimativno)
  10: [44.7308, 18.0842],  // Doboj  (aproksimativno)
}


function AQIMap({ stations, onStationClick }) {
  return (
    <div className="map-section">
      <div className="map-section-header">
        <h2 className="map-section-title">Karta mjernih postaja</h2>
        <span className="map-section-hint">Kliknite na postaju za detalje</span>
      </div>
      <MapContainer
        center={[44.35, 18.05]}
        zoom={9}
        minZoom={8}
        maxZoom={16}
        maxBounds={[[43.7, 17.2], [45.1, 18.9]]}
        maxBoundsViscosity={1.0}
        className="leaflet-map"
        scrollWheelZoom={true}
      >
        <TileLayer
          attribution='Tiles &copy; Esri &mdash; Source: Esri, i-cubed, USDA, USGS, AEX, GeoEye, Getmapping, Aerogrid, IGN, IGP, UPR-EGP, and the GIS User Community'
          url="https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}"
        />
        {stations.map((station) => {
          const coords = STATION_COORDS[station.id]
          if (!coords) return null
          const aqi = getAQIInfo(station)
          return (
            <CircleMarker
              key={station.id}
              center={coords}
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
