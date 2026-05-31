import { MapContainer, TileLayer, Circle, Tooltip } from 'react-leaflet'
import 'leaflet/dist/leaflet.css'
import { AQI_INFO, calculateEAQI } from '../utils/eaqi.js'

const MONTHS = ['januar','februar','mart','april','maj','juni','juli','august','septembar','oktobar','novembar','decembar']

function formatDate(date) {
  return `${date.getDate()}. ${MONTHS[date.getMonth()]} ${date.getFullYear()}.`
}

function getDayTabs() {
  const tabs = ['Danas']
  for (let d = 1; d <= 3; d++) {
    const date = new Date()
    date.setDate(date.getDate() + d)
    tabs.push(formatDate(date))
  }
  return tabs
}
const DAY_TABS = getDayTabs()

function ForecastMap({ allForecasts, selectedDay, onDayChange }) {
  return (
    <div className="forecast-map-section">
      <div className="forecast-map-header">
        <h2 className="section-title" style={{ margin: 0, border: 'none', paddingBottom: 0 }}>
          Karta prognoze po zonama
        </h2>
        <div className="forecast-day-tabs">
          {DAY_TABS.map((label, i) => (
            <button
              key={i}
              className={`day-tab ${selectedDay === i ? 'day-tab--active' : ''}`}
              onClick={() => onDayChange(i)}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      <MapContainer
        center={[44.35, 18.05]}
        zoom={9}
        className="forecast-leaflet-map"
        scrollWheelZoom
      >
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />

        {allForecasts.map(({ station, forecasts }) => {
          const dayData   = selectedDay === 0 ? null : forecasts[selectedDay - 1]
          const aqiLevel  = selectedDay === 0
            ? (calculateEAQI(station) || 1)
            : dayData.aqiLevel
          const aqiInfo   = AQI_INFO[aqiLevel] ?? AQI_INFO[0]
          const confidence = dayData?.confidence ?? null

          return (
            <CircleWrapper key={station.id} station={station} aqiLevel={aqiLevel} aqiInfo={aqiInfo} confidence={confidence} dayData={dayData} selectedDay={selectedDay} />
          )
        })}
      </MapContainer>

      <div className="forecast-map-legend">
        {Object.entries(AQI_INFO)
          .filter(([k]) => k !== '0')
          .map(([k, info]) => (
            <span key={k} className="legend-chip" style={{ background: info.color, color: info.textColor }}>
              {info.label}
            </span>
          ))}
      </div>
    </div>
  )
}

function CircleWrapper({ station, aqiLevel, aqiInfo, confidence, dayData, selectedDay }) {
  return (
    <Circle
      center={[station.lat, station.lng]}
      radius={11000}
      pathOptions={{
        fillColor: aqiInfo.color,
        fillOpacity: 0.45,
        color: aqiInfo.color,
        weight: 0,
      }}
    >
      <Tooltip>
        <div className="map-tooltip">
          <strong>{station.name}</strong>
          <span
            className="map-tooltip-aqi"
            style={{ background: aqiInfo.color, color: aqiInfo.textColor }}
          >
            {DAY_TABS[selectedDay]}: {aqiInfo.label}
          </span>
          {confidence != null && (
            <span style={{ fontSize: '0.8rem', color: '#555' }}>
              Pouzdanost: {confidence}%
            </span>
          )}
          {dayData && (
            <table className="map-tooltip-table">
              <tbody>
                <tr><td>PM10</td><td>{dayData.pollutants.pm10} µg/m³</td></tr>
                <tr><td>PM2.5</td><td>{dayData.pollutants.pm25} µg/m³</td></tr>
                <tr><td>NO₂</td><td>{dayData.pollutants.no2} µg/m³</td></tr>
                <tr><td>O₃</td><td>{dayData.pollutants.o3} µg/m³</td></tr>
                <tr><td>SO₂</td><td>{dayData.pollutants.so2} µg/m³</td></tr>
              </tbody>
            </table>
          )}
        </div>
      </Tooltip>
    </Circle>
  )
}

export default ForecastMap
