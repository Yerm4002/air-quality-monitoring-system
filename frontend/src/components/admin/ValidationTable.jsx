<<<<<<< HEAD
import { useState } from 'react'

const INITIAL_MEASUREMENTS = [
  { id: 1, station: 'Zenica - Centar', pollutant: 'PM2.5', value: 120, unit: 'µg/m³', timestamp: '2025-05-04 13:00', anomaly: true, status: 'pending' },
  { id: 2, station: 'Kakanj - TE Kakanj', pollutant: 'SO2', value: 187, unit: 'µg/m³', timestamp: '2025-05-04 13:00', anomaly: false, status: 'pending' },
  { id: 3, station: 'Zenica - BH Steel', pollutant: 'NO2', value: 78, unit: 'µg/m³', timestamp: '2025-05-04 13:00', anomaly: false, status: 'pending' },
  { id: 4, station: 'Doboj - Centar', pollutant: 'PM10', value: 45, unit: 'µg/m³', timestamp: '2025-05-04 13:00', anomaly: false, status: 'pending' },
  { id: 5, station: 'Kakanj - Centar', pollutant: 'PM2.5', value: 48, unit: 'µg/m³', timestamp: '2025-05-04 13:00', anomaly: false, status: 'pending' },
]

function ValidationTable() {
  const [measurements, setMeasurements] = useState(INITIAL_MEASUREMENTS)
  const [filterStation, setFilterStation] = useState('All')
  const [filterPollutant, setFilterPollutant] = useState('All')
  const role = localStorage.getItem('role')
  const canCorrect = role === 'admin' || role === 'scientist'
=======
import { useState, useEffect } from 'react'
import { api } from '../../api.js'

function toRow(m) {
  return {
    id:        m.measurement_id,
    station:   m.stations?.station_name ?? '—',
    pollutant: m.pollutants?.name ?? '—',
    value:     m.value,
    unit:      m.pollutants?.unit ?? '',
    timestamp: m.timestamp ? new Date(m.timestamp).toLocaleString('bs-BA') : '—',
    anomaly:   false,
    status:    m.validation_status,
  }
}

function ValidationTable() {
  const [measurements, setMeasurements] = useState([])
  const [loading, setLoading] = useState(true)
  const [filterStation, setFilterStation] = useState('All')
  const [filterPollutant, setFilterPollutant] = useState('All')
  const role = localStorage.getItem('role')
  const canCorrect = role === 'admin' || role === 'verifier'

  useEffect(() => {
    api.get('/api/measurements')
      .then(data => { setMeasurements((data.measurements || []).map(toRow)); setLoading(false) })
      .catch(() => setLoading(false))
  }, [])
>>>>>>> 97ac83c09320221a00798467fe32ec5030356458
  const [modalOpen, setModalOpen] = useState(false)
  const [selectedM, setSelectedM] = useState(null)
  const [correctedValue, setCorrectedValue] = useState('')
  const [correctionNote, setCorrectionNote] = useState('')

<<<<<<< HEAD
  const stations = ['All', ...new Set(INITIAL_MEASUREMENTS.map(m => m.station))]
  const pollutants = ['All', ...new Set(INITIAL_MEASUREMENTS.map(m => m.pollutant))]
=======
  const stations = ['All', ...new Set(measurements.map(m => m.station))]
  const pollutants = ['All', ...new Set(measurements.map(m => m.pollutant))]
>>>>>>> 97ac83c09320221a00798467fe32ec5030356458

  const filtered = measurements.filter(m => {
    return (filterStation === 'All' || m.station === filterStation) &&
           (filterPollutant === 'All' || m.pollutant === filterPollutant)
  })

<<<<<<< HEAD
  const handleApprove = (id) => {
    setMeasurements(prev => prev.map(m =>
      m.id === id ? { ...m, status: 'accepted' } : m
    ))
  }

  const handleReject = (id) => {
    setMeasurements(prev => prev.map(m =>
      m.id === id ? { ...m, status: 'rejected' } : m
    ))
=======
  const handleApprove = async (id) => {
    try {
      await api.put(`/api/measurements/${id}/validate`, { validation_status: 'accepted' })
      setMeasurements(prev => prev.map(m => m.id === id ? { ...m, status: 'accepted' } : m))
    } catch { alert('Greška pri prihvatanju mjerenja') }
  }

  const handleReject = async (id) => {
    try {
      await api.put(`/api/measurements/${id}/validate`, { validation_status: 'rejected' })
      setMeasurements(prev => prev.map(m => m.id === id ? { ...m, status: 'rejected' } : m))
    } catch { alert('Greška pri odbijanju mjerenja') }
>>>>>>> 97ac83c09320221a00798467fe32ec5030356458
  }

  const handleOpenModal = (m) => {
    setSelectedM(m)
    setCorrectedValue(m.value)
    setCorrectionNote('')
    setModalOpen(true)
  }

<<<<<<< HEAD
  const handleCorrect = () => {
=======
  const handleCorrect = async () => {
>>>>>>> 97ac83c09320221a00798467fe32ec5030356458
    if (!correctedValue) return
    if (!correctionNote.trim()) {
      alert('Bilješka o korekciji je obavezna!')
      return
    }
<<<<<<< HEAD
    setMeasurements(prev => prev.map(m =>
      m.id === selectedM.id
        ? { ...m, status: 'corrected', value: Number(correctedValue), correctionNote }
        : m
    ))
    setModalOpen(false)
=======
    try {
      await api.put(`/api/measurements/${selectedM.id}/validate`, {
        validation_status: 'accepted',
        validated_value: Number(correctedValue)
      })
      setMeasurements(prev => prev.map(m =>
        m.id === selectedM.id
          ? { ...m, status: 'corrected', value: Number(correctedValue), correctionNote }
          : m
      ))
      setModalOpen(false)
    } catch { alert('Greška pri korekciji mjerenja') }
>>>>>>> 97ac83c09320221a00798467fe32ec5030356458
  }

  const statusBadge = (status) => {
    const styles = {
      pending: { background: '#fff3cd', color: '#856404' },
      accepted: { background: '#d4edda', color: '#155724' },
      rejected: { background: '#fdecea', color: '#c0392b' },
      corrected: { background: '#e8f0fe', color: '#1a5491' },
    }
    const labels = { pending: 'Pending', accepted: 'Prihvaćeno', rejected: 'Odbačeno', corrected: 'Korigovano' }
    return (
      <span style={{ ...styles[status], padding: '3px 10px', borderRadius: '12px', fontSize: '11px', fontWeight: '600' }}>
        {labels[status]}
      </span>
    )
  }

<<<<<<< HEAD
=======
  if (loading) return <div style={{ padding: '20px' }}>Učitavanje...</div>

>>>>>>> 97ac83c09320221a00798467fe32ec5030356458
  return (
    <div>
      <h2 style={{ fontSize: '20px', fontWeight: '700', color: '#1a5491', marginBottom: '20px' }}>
        Validacija mjerenja
      </h2>

      {/* Filteri */}
      <div style={{ display: 'flex', gap: '16px', marginBottom: '16px' }}>
        <div>
          <label style={{ fontSize: '12px', color: '#666', marginRight: '8px' }}>Postaja:</label>
          <select
            value={filterStation}
            onChange={e => setFilterStation(e.target.value)}
            style={{ padding: '6px 10px', borderRadius: '4px', border: '1px solid #ddd', fontSize: '13px' }}
          >
            {stations.map(s => <option key={s} value={s}>{s}</option>)}
          </select>
        </div>
        <div>
          <label style={{ fontSize: '12px', color: '#666', marginRight: '8px' }}>Polutant:</label>
          <select
            value={filterPollutant}
            onChange={e => setFilterPollutant(e.target.value)}
            style={{ padding: '6px 10px', borderRadius: '4px', border: '1px solid #ddd', fontSize: '13px' }}
          >
            {pollutants.map(p => <option key={p} value={p}>{p}</option>)}
          </select>
        </div>
      </div>

      {/* Tabela */}
      <div style={{ background: 'white', borderRadius: '8px', padding: '20px', boxShadow: '0 1px 4px rgba(0,0,0,0.08)' }}>
        <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '13px' }}>
          <thead>
            <tr style={{ background: '#f4f6f9' }}>
              <th style={{ padding: '10px', textAlign: 'left', borderBottom: '1px solid #e0e0e0' }}>Postaja</th>
              <th style={{ padding: '10px', textAlign: 'left', borderBottom: '1px solid #e0e0e0' }}>Polutant</th>
              <th style={{ padding: '10px', textAlign: 'left', borderBottom: '1px solid #e0e0e0' }}>Vrijednost</th>
              <th style={{ padding: '10px', textAlign: 'left', borderBottom: '1px solid #e0e0e0' }}>Timestamp</th>
              <th style={{ padding: '10px', textAlign: 'left', borderBottom: '1px solid #e0e0e0' }}>Anomalija</th>
              <th style={{ padding: '10px', textAlign: 'left', borderBottom: '1px solid #e0e0e0' }}>Status</th>
              <th style={{ padding: '10px', textAlign: 'left', borderBottom: '1px solid #e0e0e0' }}>Akcije</th>
            </tr>
          </thead>
          <tbody>
            {filtered.map((m) => (
              <tr key={m.id} style={{ borderBottom: '1px solid #f0f0f0' }}>
                <td style={{ padding: '10px' }}>{m.station}</td>
                <td style={{ padding: '10px' }}>{m.pollutant}</td>
                
                <td style={{ padding: '10px', color: m.anomaly ? '#c0392b' : '#333', fontWeight: m.anomaly ? '700' : '400' }}>
                {m.value} {m.unit}
                {m.anomaly && <span style={{ marginLeft: '6px', background: '#fdecea', color: '#c0392b', padding: '2px 6px', borderRadius: '10px', fontSize: '11px' }}>⚠ Anomalija</span>}
                {m.status === 'corrected' && m.correctionNote && (
                  <div style={{ fontSize: '11px', color: '#1a5491', marginTop: '4px', fontStyle: 'italic' }}>
                    Bilješka: {m.correctionNote}
                  </div>
                )}
              </td>
                <td style={{ padding: '10px' }}>{m.timestamp}</td>
                <td style={{ padding: '10px' }}>
                  {m.anomaly
                    ? <span style={{ color: '#c0392b', fontWeight: '600' }}>DA</span>
                    : <span style={{ color: '#27ae60', fontWeight: '600' }}>NE</span>}
                </td>
                <td style={{ padding: '10px' }}>{statusBadge(m.status)}</td>
                <td style={{ padding: '10px' }}>
                  {m.status === 'pending' && (
                    <div style={{ display: 'flex', gap: '6px' }}>
                      <button
                        onClick={() => handleApprove(m.id)}
                        style={{ padding: '5px 10px', background: '#27ae60', color: 'white', border: 'none', borderRadius: '4px', fontSize: '12px', cursor: 'pointer' }}>
                        Prihvati
                      </button>
                      <button
                        onClick={() => handleReject(m.id)}
                        style={{ padding: '5px 10px', background: '#c0392b', color: 'white', border: 'none', borderRadius: '4px', fontSize: '12px', cursor: 'pointer' }}>
                        Odbaci
                      </button>
                      {canCorrect && (
                        <button
                        onClick={() => handleOpenModal(m)}
                        style={{ padding: '5px 10px', background: '#e6a817', color: 'white', border: 'none', borderRadius: '4px', fontSize: '12px', cursor: 'pointer' }}>
                        Koriguj
                      </button>
                      )}
                    </div>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Modal */}
      {modalOpen && selectedM && (
        <div style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, background: 'rgba(0,0,0,0.5)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000 }}>
          <div style={{ background: 'white', borderRadius: '8px', padding: '28px', width: '420px', boxShadow: '0 4px 20px rgba(0,0,0,0.2)' }}>
            <h3 style={{ fontSize: '16px', fontWeight: '700', color: '#1a5491', marginBottom: '16px' }}>Korekcija mjerenja</h3>
            <div style={{ marginBottom: '12px', fontSize: '13px', color: '#555' }}>
              <div><strong>Postaja:</strong> {selectedM.station}</div>
              <div><strong>Polutant:</strong> {selectedM.pollutant}</div>
              <div><strong>Originalna vrijednost:</strong> {selectedM.value} {selectedM.unit}</div>
            </div>
            <div style={{ marginBottom: '12px' }}>
              <label style={{ fontSize: '12px', color: '#666', display: 'block', marginBottom: '4px' }}>Nova vrijednost ({selectedM.unit})</label>
              <input
                type="number"
                value={correctedValue}
                onChange={e => setCorrectedValue(e.target.value)}
                style={{ width: '100%', padding: '8px', border: '1px solid #ddd', borderRadius: '4px', fontSize: '13px' }}
              />
            </div>
              <div style={{ marginBottom: '20px' }}>
              <label style={{ fontSize: '12px', color: '#666', display: 'block', marginBottom: '4px' }}>
                Bilješka o korekciji <span style={{ color: '#c0392b' }}>*</span>
              </label>
              <textarea
                value={correctionNote}
                onChange={e => setCorrectionNote(e.target.value)}
                rows={3}
                style={{ 
                  width: '100%', padding: '8px', 
                  border: `1px solid ${correctionNote.trim() === '' ? '#c0392b' : '#ddd'}`, 
                  borderRadius: '4px', fontSize: '13px', resize: 'none' 
                }}
                placeholder="Razlog korekcije... (obavezno)"
              />
              {correctionNote.trim() === '' && (
                <span style={{ fontSize: '11px', color: '#c0392b' }}>Ovo polje je obavezno</span>
              )}
            </div>
            <div style={{ display: 'flex', gap: '10px', justifyContent: 'flex-end' }}>
              <button
                onClick={() => setModalOpen(false)}
                style={{ padding: '8px 16px', background: '#f4f6f9', color: '#333', border: '1px solid #ddd', borderRadius: '4px', fontSize: '13px', cursor: 'pointer' }}>
                Odustani
              </button>
              <button
                onClick={handleCorrect}
                style={{ padding: '8px 16px', background: '#1a5491', color: 'white', border: 'none', borderRadius: '4px', fontSize: '13px', cursor: 'pointer' }}>
                Spremi korekciju
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

export default ValidationTable