function ValidationTable() {
  const measurements = [
    { id: 1, station: 'Zenica - Centar', pollutant: 'PM2.5', value: 120, unit: 'µg/m³', timestamp: '2025-05-04 13:00', anomaly: true },
    { id: 2, station: 'Kakanj - TE Kakanj', pollutant: 'SO2', value: 187, unit: 'µg/m³', timestamp: '2025-05-04 13:00', anomaly: false },
    { id: 3, station: 'Zenica - BH Steel', pollutant: 'NO2', value: 78, unit: 'µg/m³', timestamp: '2025-05-04 13:00', anomaly: false },
    { id: 4, station: 'Doboj - Centar', pollutant: 'PM10', value: 45, unit: 'µg/m³', timestamp: '2025-05-04 13:00', anomaly: false },
    { id: 5, station: 'Kakanj - Centar', pollutant: 'PM2.5', value: 48, unit: 'µg/m³', timestamp: '2025-05-04 13:00', anomaly: false },
  ]

  return (
    <div>
      <h2 style={{ fontSize: '20px', fontWeight: '700', color: '#1a5491', marginBottom: '20px' }}>
        Validacija mjerenja
      </h2>
      <div style={{ background: 'white', borderRadius: '8px', padding: '20px', boxShadow: '0 1px 4px rgba(0,0,0,0.08)' }}>
        <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '13px' }}>
          <thead>
            <tr style={{ background: '#f4f6f9' }}>
              <th style={{ padding: '10px', textAlign: 'left', borderBottom: '1px solid #e0e0e0' }}>Postaja</th>
              <th style={{ padding: '10px', textAlign: 'left', borderBottom: '1px solid #e0e0e0' }}>Polutant</th>
              <th style={{ padding: '10px', textAlign: 'left', borderBottom: '1px solid #e0e0e0' }}>Vrijednost</th>
              <th style={{ padding: '10px', textAlign: 'left', borderBottom: '1px solid #e0e0e0' }}>Timestamp</th>
              <th style={{ padding: '10px', textAlign: 'left', borderBottom: '1px solid #e0e0e0' }}>Anomalija</th>
              <th style={{ padding: '10px', textAlign: 'left', borderBottom: '1px solid #e0e0e0' }}>Akcije</th>
            </tr>
          </thead>
          <tbody>
            {measurements.map((m) => (
              <tr key={m.id} style={{ borderBottom: '1px solid #f0f0f0' }}>
                <td style={{ padding: '10px' }}>{m.station}</td>
                <td style={{ padding: '10px' }}>{m.pollutant}</td>
                <td style={{ padding: '10px', color: m.anomaly ? '#c0392b' : '#333', fontWeight: m.anomaly ? '700' : '400' }}>
                  {m.value} {m.unit}
                  {m.anomaly && <span style={{ marginLeft: '6px', background: '#fdecea', color: '#c0392b', padding: '2px 6px', borderRadius: '10px', fontSize: '11px' }}>⚠ Anomalija</span>}
                </td>
                <td style={{ padding: '10px' }}>{m.timestamp}</td>
                <td style={{ padding: '10px' }}>
                  {m.anomaly
                    ? <span style={{ color: '#c0392b', fontWeight: '600' }}>DA</span>
                    : <span style={{ color: '#27ae60', fontWeight: '600' }}>NE</span>}
                </td>
                <td style={{ padding: '10px' }}>
                  <div style={{ display: 'flex', gap: '6px' }}>
                    <button style={{ padding: '5px 10px', background: '#27ae60', color: 'white', border: 'none', borderRadius: '4px', fontSize: '12px', cursor: 'pointer' }}>
                      Prihvati
                    </button>
                    <button style={{ padding: '5px 10px', background: '#c0392b', color: 'white', border: 'none', borderRadius: '4px', fontSize: '12px', cursor: 'pointer' }}>
                      Odbaci
                    </button>
                    <button style={{ padding: '5px 10px', background: '#e6a817', color: 'white', border: 'none', borderRadius: '4px', fontSize: '12px', cursor: 'pointer' }}>
                      Koriguj
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}

export default ValidationTable