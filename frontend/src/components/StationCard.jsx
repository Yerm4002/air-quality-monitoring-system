const AQI_INFO = {
  1: { label: 'Dobro', color: '#50f0e6', textColor: '#000' },
  2: { label: 'Prihvatljivo', color: '#50ccaa', textColor: '#000' },
  3: { label: 'Umjereno', color: '#f0e641', textColor: '#000' },
  4: { label: 'Loše', color: '#ff5050', textColor: '#fff' },
  5: { label: 'Jako loše', color: '#960032', textColor: '#fff' },
  6: { label: 'Izuzetno loše', color: '#7d2181', textColor: '#fff' },
  0: { label: 'Nema podataka', color: '#aaaaaa', textColor: '#fff' },
}

function StationRow({ station }) {
  const aqi = AQI_INFO[station.aqi] ?? AQI_INFO[0]

  return (
    <tr className="station-row">
      <td className="station-name-cell">
        <span className="station-name">{station.name}</span>
        <span className="station-zone">{station.zone}</span>
      </td>
      <td>
        <span
          className="aqi-badge"
          style={{ background: aqi.color, color: aqi.textColor }}
        >
          {aqi.label}
        </span>
      </td>
      <td>{station.pm10 != null ? station.pm10 : '—'}</td>
      <td>{station.pm25 != null ? station.pm25 : '—'}</td>
      <td>{station.no2 != null ? station.no2 : '—'}</td>
      <td>{station.o3 != null ? station.o3 : '—'}</td>
      <td>{station.so2 != null ? station.so2 : '—'}</td>
      <td>{station.co != null ? station.co : '—'}</td>
      <td className="updated-cell">{station.updated}</td>
    </tr>
  )
}

export { AQI_INFO }
export default StationRow
