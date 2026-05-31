const AQI_INFO = {
  1: { label: 'Dobro', color: '#10b981' },
  2: { label: 'Prihvatljivo', color: '#14b8a6' },
  3: { label: 'Umjereno', color: '#eab308' },
  4: { label: 'Loše', color: '#ef4444' },
  5: { label: 'Jako loše', color: '#dc2626' },
  6: { label: 'Izuzetno loše', color: '#9333ea' },
  0: { label: 'Nema podataka', color: '#94a3b8' },
}

function StationRow({ station }) {
  const aqi = AQI_INFO[station.aqi] ?? AQI_INFO[0]

  return (
    <tr className={`station-row aqi-row-${station.aqi ?? 0}`}>
      <td className="station-name-cell">
        <span className="station-name">{station.name}</span>
        <span className="station-zone">{station.zone}</span>
      </td>
      <td>
        <span className={`aqi-badge aqi-level-${station.aqi ?? 0}`}>
          {aqi.label}
        </span>
      </td>
      <td className="cell-value">{station.pm10 != null ? station.pm10 : '—'}</td>
      <td className="cell-value">{station.pm25 != null ? station.pm25 : '—'}</td>
      <td className="cell-value">{station.no2 != null ? station.no2 : '—'}</td>
      <td className="cell-value">{station.o3 != null ? station.o3 : '—'}</td>
      <td className="cell-value">{station.so2 != null ? station.so2 : '—'}</td>
      <td className="cell-value">{station.co != null ? station.co : '—'}</td>
      <td className="updated-cell">{station.updated}</td>
    </tr>
  )
}

export { AQI_INFO }
export default StationRow
