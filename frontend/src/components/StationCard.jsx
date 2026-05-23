import { getAQIInfo } from '../utils/eaqi.js'

export { AQI_INFO } from '../utils/eaqi.js'

function StationRow({ station, onSelect, selected }) {
  const aqi = getAQIInfo(station)

  return (
    <tr
      className={`station-row${selected ? ' station-row--selected' : ''}`}
      onClick={() => onSelect?.(station)}
    >
      <td className="station-name-cell">
        <span className="station-name">{station.name}</span>
        <span className="station-zone">{station.zone}</span>
      </td>
      <td>
        <span className="aqi-badge" style={{ background: aqi.color, color: aqi.textColor }}>
          {aqi.label}
        </span>
      </td>
      <td>{station.pm10 != null ? station.pm10 : '—'}</td>
      <td>{station.pm25 != null ? station.pm25 : '—'}</td>
      <td>{station.no2  != null ? station.no2  : '—'}</td>
      <td>{station.o3   != null ? station.o3   : '—'}</td>
      <td>{station.so2  != null ? station.so2  : '—'}</td>
      <td>{station.co   != null ? station.co   : '—'}</td>
      <td className="updated-cell">{station.updated}</td>
    </tr>
  )
}

export default StationRow
