import { useState, useEffect, useCallback } from 'react'
import { api } from '../../api.js'

const TOAST_STYLES = {
  success:  { background: '#166534', border: '#bbf7d0', icon: '✓' },
  error:    { background: '#991b1b', border: '#fecaca', icon: '✕' },
  warning:  { background: '#854d0e', border: '#fef08a', icon: '⚠' },
  info:     { background: '#1e3a5f', border: '#bfdbfe', icon: 'ℹ' },
}

function Toast({ toasts }) {
  return (
    <>
      <style>{`
        @keyframes slideInRight {
          from { transform: translateX(110%); opacity: 0; }
          to   { transform: translateX(0);    opacity: 1; }
        }
        @keyframes fadeOut {
          from { opacity: 1; }
          to   { opacity: 0; }
        }
        .vt-toast { animation: slideInRight 0.3s ease; }
        .vt-toast.leaving { animation: fadeOut 0.3s ease forwards; }
      `}</style>
      <div style={{ position: 'fixed', top: '24px', right: '24px', zIndex: 9999, display: 'flex', flexDirection: 'column', gap: '10px', pointerEvents: 'none' }}>
        {toasts.map(t => {
          const s = TOAST_STYLES[t.type] ?? TOAST_STYLES.info
          return (
            <div key={t.id} className={`vt-toast${t.leaving ? ' leaving' : ''}`}
              style={{ background: s.background, border: `1px solid ${s.border}`, color: 'white', padding: '14px 20px', borderRadius: '10px', display: 'flex', alignItems: 'center', gap: '12px', minWidth: '280px', maxWidth: '380px', boxShadow: '0 8px 24px rgba(0,0,0,0.25)', pointerEvents: 'auto' }}>
              <span style={{ fontSize: '18px', fontWeight: '700', flexShrink: 0 }}>{s.icon}</span>
              <span style={{ fontSize: '13px', fontWeight: '600', lineHeight: '1.4' }}>{t.message}</span>
            </div>
          )
        })}
      </div>
    </>
  )
}

function toRow(m) {
  return {
    id:        m.measurement_id,
    station:   m.stations?.station_name ?? '—',
    pollutant: m.pollutants?.name ?? '—',
    value:     m.value,
    unit:      m.pollutants?.unit ?? '',
    timestamp: m.timestamp ? new Date(m.timestamp).toLocaleString('bs-BA') : '—',
    status:    m.validation_status,
  }
}

function ValidationTable({ initialStation = 'All', initialPollutant = 'All' }) {
  const [measurements, setMeasurements] = useState([])
  const [loading, setLoading] = useState(true)
  const [filterStation, setFilterStation] = useState(initialStation)
  const [filterPollutant, setFilterPollutant] = useState(initialPollutant)
  const [filterStatus, setFilterStatus] = useState('pending')
  const [toasts, setToasts] = useState([])

  const showToast = useCallback((message, type = 'success') => {
    const id = Date.now()
    setToasts(prev => [...prev, { id, message, type, leaving: false }])
    setTimeout(() => setToasts(prev => prev.map(t => t.id === id ? { ...t, leaving: true } : t)), 2700)
    setTimeout(() => setToasts(prev => prev.filter(t => t.id !== id)), 3000)
  }, [])
  const [currentPage, setCurrentPage] = useState(1)
  const itemsPerPage = 20
  const role = localStorage.getItem('role')
  const canCorrect = role === 'admin' || role === 'verifier'

  const [modalOpen, setModalOpen] = useState(false)
  const [selectedM, setSelectedM] = useState(null)
  const [correctedValue, setCorrectedValue] = useState('')
  const [correctionNote, setCorrectionNote] = useState('')
  const [rejectModalOpen, setRejectModalOpen] = useState(false)
  const [rejectNote, setRejectNote] = useState('')
  const [rejectTarget, setRejectTarget] = useState(null)
  const [approvedId, setApprovedId] = useState(null)
  const [pendingCount, setPendingCount] = useState(0)
  const [sortOrder, setSortOrder] = useState('newest')

    useEffect(() => {
      api.get('/api/measurements/pending/count')
        .then(data => setPendingCount(data.count))
        .catch(() => {})
    }, [])

  useEffect(() => {
    setLoading(true)
    api.get('/api/measurements/pending')
      .then(data => { setMeasurements((data.measurements || []).map(toRow)); setLoading(false) })
      .catch(() => setLoading(false))
  }, [])

  const stations = ['All', ...new Set(measurements.map(m => m.station))]
  const pollutants = ['All', ...new Set(measurements.map(m => m.pollutant))]

  const filtered = measurements.filter(m => {
    return (filterStation === 'All' || m.station === filterStation) &&
           (filterPollutant === 'All' || m.pollutant === filterPollutant) &&
           (filterStatus === 'all' || m.status === filterStatus)
  }).sort((a, b) => {
    return sortOrder === 'newest'
      ? new Date(b.timestamp) - new Date(a.timestamp)
      : new Date(a.timestamp) - new Date(b.timestamp)
  })
  const handleBulkApprove = async () => {
    const pending = filtered.filter(m => m.status === 'pending')
    if (!window.confirm(`Prihvatiti svih ${pending.length} pending mjerenja?`)) return
    await Promise.all(pending.map(m =>
      api.put(`/api/measurements/${m.id}/validate`, { validation_status: 'accepted' }).catch(() => {})
    ))
    setMeasurements(prev => prev.map(m => pending.find(p => p.id === m.id) ? { ...m, status: 'accepted' } : m))
    showToast(`✓ ${pending.length} mjerenja su prihvaćena`, 'success')
  }

  const handleBulkReject = async () => {
    const note = window.prompt('Razlog odbijanja za sva mjerenja (obavezno):')
    if (!note?.trim()) return
    const pending = filtered.filter(m => m.status === 'pending')
    await Promise.all(pending.map(m =>
      api.put(`/api/measurements/${m.id}/validate`, { validation_status: 'rejected' }).catch(() => {})
    ))
    setMeasurements(prev => prev.map(m => pending.find(p => p.id === m.id) ? { ...m, status: 'rejected' } : m))
    showToast(`${pending.length} mjerenja su odbijena`, 'error')
  }
  const totalPages = Math.ceil(filtered.length / itemsPerPage)
  const displayed = filtered.slice((currentPage - 1) * itemsPerPage, currentPage * itemsPerPage)

  const handleApprove = async (id) => {
    setMeasurements(prev => prev.map(m => m.id === id ? { ...m, status: 'accepted' } : m))
    showToast('Mjerenje je uspješno prihvaćeno', 'success')
    try {
      await api.put(`/api/measurements/${id}/validate`, { validation_status: 'accepted' })
    } catch {
      setMeasurements(prev => prev.map(m => m.id === id ? { ...m, status: 'pending' } : m))
      showToast('Greška — promjena poništena', 'error')
    }
  }

  const handleReject = async () => {
    if (!rejectNote.trim()) { showToast('Bilješka o odbijanju je obavezna!', 'warning'); return }
    const targetId = rejectTarget.id
    setMeasurements(prev => prev.map(m => m.id === targetId ? { ...m, status: 'rejected' } : m))
    setRejectModalOpen(false)
    setRejectNote('')
    setRejectTarget(null)
    showToast('Mjerenje je odbačeno', 'error')
    try {
      await api.put(`/api/measurements/${targetId}/validate`, { validation_status: 'rejected' })
    } catch {
      setMeasurements(prev => prev.map(m => m.id === targetId ? { ...m, status: 'pending' } : m))
      showToast('Greška — promjena poništena', 'error')
    }
  }

  const handleOpenModal = (m) => {
    setSelectedM(m)
    setCorrectedValue(m.value)
    setCorrectionNote('')
    setModalOpen(true)
  }

  const handleCorrect = async () => {
    if (!correctedValue) return
    if (!correctionNote.trim()) { showToast('Bilješka o korekciji je obavezna!', 'warning'); return }
    const targetId    = selectedM.id
    const oldValue    = selectedM.value
    const newValue    = Number(correctedValue)
    const note        = correctionNote
    const unit        = selectedM.unit
    setMeasurements(prev => prev.map(m =>
      m.id === targetId ? { ...m, status: 'corrected', value: newValue, correctionNote: note } : m
    ))
    setModalOpen(false)
    showToast(`Mjerenje korigovano: ${oldValue} → ${newValue} ${unit}`, 'info')
    try {
      await api.put(`/api/measurements/${targetId}/validate`, {
        validation_status: 'accepted',
        validated_value: newValue
      })
    } catch {
      setMeasurements(prev => prev.map(m =>
        m.id === targetId ? { ...m, status: 'pending', value: oldValue } : m
      ))
      showToast('Greška — korekcija poništena', 'error')
    }
  }

  const statusBadge = (status) => {
    const styles = {
      pending:   { background: '#fff3cd', color: '#856404' },
      accepted:  { background: '#d4edda', color: '#155724' },
      rejected:  { background: '#fdecea', color: '#c0392b' },
      corrected: { background: '#e8f0fe', color: '#1a5491' },
    }
    const labels = { pending: 'Pending', accepted: 'Prihvaćeno', rejected: 'Odbačeno', corrected: 'Korigovano' }
    return (
      <span style={{ ...styles[status], padding: '3px 10px', borderRadius: '12px', fontSize: '11px', fontWeight: '600' }}>
        {labels[status] ?? status}
      </span>
    )
  }

  if (loading) return <div style={{ padding: '20px' }}>Učitavanje...</div>

  return (
    <div>
      <Toast toasts={toasts} />
      
      <p style={{ fontSize: '13px', color: '#666', marginBottom: '16px' }}>
        Pregled mjerenja koja čekaju validaciju. Prihvati, odbaci ili koriguj vrijednosti.
      </p>

      {/* Summary */}
      <div style={{ display: 'flex', gap: '12px', marginBottom: '16px' }}>
        <div style={{ background: 'white', borderRadius: '8px', padding: '10px 20px', boxShadow: '0 1px 4px rgba(0,0,0,0.08)', textAlign: 'center' }}>
          <div style={{ fontSize: '11px', color: '#888' }}>UKUPNO PENDING</div>
          <div style={{ fontSize: '22px', fontWeight: '700', color: '#1a5491' }}>{pendingCount}</div>
        </div>
        <div style={{ background: 'white', borderRadius: '8px', padding: '10px 20px', boxShadow: '0 1px 4px rgba(0,0,0,0.08)', textAlign: 'center' }}>
          <div style={{ fontSize: '11px', color: '#155724' }}>PRIHVAĆENO</div>
          <div style={{ fontSize: '22px', fontWeight: '700', color: '#155724' }}>{measurements.filter(m => m.status === 'accepted').length}</div>
        </div>
        <div style={{ background: 'white', borderRadius: '8px', padding: '10px 20px', boxShadow: '0 1px 4px rgba(0,0,0,0.08)', textAlign: 'center' }}>
          <div style={{ fontSize: '11px', color: '#c0392b' }}>ODBAČENO</div>
          <div style={{ fontSize: '22px', fontWeight: '700', color: '#c0392b' }}>{measurements.filter(m => m.status === 'rejected').length}</div>
        </div>
      </div>

      {/* Filteri */}
      <div style={{ background: 'white', borderRadius: '8px', padding: '16px', marginBottom: '16px', boxShadow: '0 1px 4px rgba(0,0,0,0.08)', display: 'flex', gap: '16px', flexWrap: 'wrap', alignItems: 'flex-end' }}>
        <div>
          <label style={{ fontSize: '11px', color: '#666', fontWeight: '600', display: 'block', marginBottom: '4px' }}>Postaja</label>
          <select value={filterStation} onChange={e => { setFilterStation(e.target.value); setCurrentPage(1) }}
            style={{ padding: '6px 10px', borderRadius: '4px', border: '1px solid #ddd', fontSize: '13px' }}>
            {stations.map(s => <option key={s} value={s}>{s}</option>)}
          </select>
        </div>
        <div>
          <label style={{ fontSize: '11px', color: '#666', fontWeight: '600', display: 'block', marginBottom: '4px' }}>Polutant</label>
          <select value={filterPollutant} onChange={e => { setFilterPollutant(e.target.value); setCurrentPage(1) }}
            style={{ padding: '6px 10px', borderRadius: '4px', border: '1px solid #ddd', fontSize: '13px' }}>
            {pollutants.map(p => <option key={p} value={p}>{p}</option>)}
          </select>
        </div>
        <div>
          <label style={{ fontSize: '11px', color: '#666', fontWeight: '600', display: 'block', marginBottom: '4px' }}>Status</label>
          <select value={filterStatus} onChange={e => { setFilterStatus(e.target.value); setCurrentPage(1) }}
            style={{ padding: '6px 10px', borderRadius: '4px', border: '1px solid #ddd', fontSize: '13px' }}>
            <option value="all">Svi</option>
            <option value="pending">Pending</option>
            <option value="accepted">Prihvaćeno</option>
            <option value="rejected">Odbačeno</option>
          </select>
        </div>
        <div style={{ fontSize: '12px', color: '#666', paddingBottom: '6px' }}>
          Prikazano: {displayed.length} od {filtered.length}
        </div>
        <div>
          <label style={{ fontSize: '11px', color: '#666', fontWeight: '600', display: 'block', marginBottom: '4px' }}>Sortiraj</label>
          <select value={sortOrder} onChange={e => setSortOrder(e.target.value)}
            style={{ padding: '6px 10px', borderRadius: '4px', border: '1px solid #ddd', fontSize: '13px' }}>
            <option value="newest">Najnoviji prvo</option>
            <option value="oldest">Najstariji prvo</option>
          </select>
        </div>
        <div style={{ display: 'flex', gap: '8px', alignItems: 'flex-end' }}>
          <button onClick={handleBulkApprove}
            style={{ padding: '6px 12px', background: '#27ae60', color: 'white', border: 'none', borderRadius: '4px', fontSize: '12px', cursor: 'pointer' }}>
            ✓ Prihvati sve
          </button>
          <button onClick={handleBulkReject}
            style={{ padding: '6px 12px', background: '#c0392b', color: 'white', border: 'none', borderRadius: '4px', fontSize: '12px', cursor: 'pointer' }}>
            ✕ Odbaci sve
          </button>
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
              <th style={{ padding: '10px', textAlign: 'left', borderBottom: '1px solid #e0e0e0' }}>Status</th>
              <th style={{ padding: '10px', textAlign: 'left', borderBottom: '1px solid #e0e0e0' }}>Akcije</th>
            </tr>
          </thead>
          <tbody>
            {displayed.length === 0 ? (
              <tr><td colSpan={6} style={{ textAlign: 'center', color: '#888', padding: '20px' }}>Nema mjerenja za odabrane filtere</td></tr>
            ) : displayed.map(m => (
              <tr key={m.id} style={{ borderBottom: '1px solid #f0f0f0' }}>
                <td style={{ padding: '10px' }}>{m.station}</td>
                <td style={{ padding: '10px' }}>{m.pollutant}</td>
                <td style={{ padding: '10px' }}>
                  {m.value} {m.unit}
                  {m.status === 'corrected' && m.correctionNote && (
                    <div style={{ fontSize: '11px', color: '#1a5491', marginTop: '4px', fontStyle: 'italic' }}>
                      Bilješka: {m.correctionNote}
                    </div>
                  )}
                </td>
                <td style={{ padding: '10px' }}>{m.timestamp}</td>
                <td style={{ padding: '10px' }}>{statusBadge(m.status)}</td>
                <td style={{ padding: '10px' }}>
                  {m.status === 'pending' && (
                    <div style={{ display: 'flex', gap: '6px' }}>
                      <button onClick={() => handleApprove(m.id)}
                        onMouseDown={e => e.currentTarget.style.opacity = '0.6'}
                        onMouseUp={e => e.currentTarget.style.opacity = '1'}
                        style={{ padding: '5px 10px', background: '#27ae60', color: 'white', border: 'none', borderRadius: '4px', fontSize: '12px', cursor: 'pointer' }}>
                        Prihvati
                      </button>
                      <button onClick={() => { setRejectTarget(m); setRejectNote(''); setRejectModalOpen(true) }}
                      onMouseDown={e => e.currentTarget.style.opacity = '0.6'}
                      onMouseUp={e => e.currentTarget.style.opacity = '1'}
                      style={{ padding: '5px 10px', background: '#c0392b', color: 'white', border: 'none', borderRadius: '4px', fontSize: '12px', cursor: 'pointer' }}>
                      Odbaci
                      </button>
                      {canCorrect && (
                        <button onClick={() => handleOpenModal(m)}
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

        {totalPages > 1 && (
          <div style={{ display: 'flex', justifyContent: 'center', gap: '6px', marginTop: '16px', alignItems: 'center' }}>
            <button onClick={() => setCurrentPage(p => Math.max(1, p - 1))} disabled={currentPage === 1}
              style={{ padding: '6px 12px', border: '1px solid #ddd', borderRadius: '4px', cursor: 'pointer', opacity: currentPage === 1 ? 0.5 : 1 }}>
              ← Prethodna
            </button>
            <span style={{ fontSize: '12px', color: '#666' }}>{currentPage} / {totalPages}</span>
            <button onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))} disabled={currentPage === totalPages}
              style={{ padding: '6px 12px', border: '1px solid #ddd', borderRadius: '4px', cursor: 'pointer', opacity: currentPage === totalPages ? 0.5 : 1 }}>
              Sljedeća →
            </button>
          </div>
        )}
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
              <input type="number" value={correctedValue} onChange={e => setCorrectedValue(e.target.value)}
                style={{ width: '100%', padding: '8px', border: '1px solid #ddd', borderRadius: '4px', fontSize: '13px' }} />
            </div>
            <div style={{ marginBottom: '20px' }}>
              <label style={{ fontSize: '12px', color: '#666', display: 'block', marginBottom: '4px' }}>
                Bilješka o korekciji <span style={{ color: '#c0392b' }}>*</span>
              </label>
              <textarea value={correctionNote} onChange={e => setCorrectionNote(e.target.value)} rows={3}
                style={{ width: '100%', padding: '8px', border: `1px solid ${correctionNote.trim() === '' ? '#c0392b' : '#ddd'}`, borderRadius: '4px', fontSize: '13px', resize: 'none' }}
                placeholder="Razlog korekcije... (obavezno)" />
              {correctionNote.trim() === '' && (
                <span style={{ fontSize: '11px', color: '#c0392b' }}>Ovo polje je obavezno</span>
              )}
            </div>
            <div style={{ display: 'flex', gap: '10px', justifyContent: 'flex-end' }}>
              <button onClick={() => setModalOpen(false)}
                style={{ padding: '8px 16px', background: '#f4f6f9', color: '#333', border: '1px solid #ddd', borderRadius: '4px', fontSize: '13px', cursor: 'pointer' }}>
                Odustani
              </button>
              <button onClick={handleCorrect}
                style={{ padding: '8px 16px', background: '#1a5491', color: 'white', border: 'none', borderRadius: '4px', fontSize: '13px', cursor: 'pointer' }}>
                Spremi korekciju
              </button>
            </div>
          </div>
        </div>
      )}
      {rejectModalOpen && rejectTarget && (
        <div style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, background: 'rgba(0,0,0,0.5)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000 }}>
          <div style={{ background: 'white', borderRadius: '8px', padding: '28px', width: '420px', boxShadow: '0 4px 20px rgba(0,0,0,0.2)' }}>
            <h3 style={{ fontSize: '16px', fontWeight: '700', color: '#c0392b', marginBottom: '16px' }}>Odbacivanje mjerenja</h3>
            <div style={{ marginBottom: '12px', fontSize: '13px', color: '#555' }}>
              <div><strong>Postaja:</strong> {rejectTarget.station}</div>
              <div><strong>Polutant:</strong> {rejectTarget.pollutant}</div>
              <div><strong>Vrijednost:</strong> {rejectTarget.value} {rejectTarget.unit}</div>
            </div>
            <div style={{ marginBottom: '20px' }}>
              <label style={{ fontSize: '12px', color: '#666', display: 'block', marginBottom: '4px' }}>
                Razlog odbijanja <span style={{ color: '#c0392b' }}>*</span>
              </label>
              <textarea value={rejectNote} onChange={e => setRejectNote(e.target.value)} rows={3}
                style={{ width: '100%', padding: '8px', border: `1px solid ${rejectNote.trim() === '' ? '#c0392b' : '#ddd'}`, borderRadius: '4px', fontSize: '13px', resize: 'none' }}
                placeholder="Razlog odbijanja... (obavezno)" />
              {rejectNote.trim() === '' && (
                <span style={{ fontSize: '11px', color: '#c0392b' }}>Ovo polje je obavezno</span>
              )}
            </div>
            <div style={{ display: 'flex', gap: '10px', justifyContent: 'flex-end' }}>
              <button onClick={() => setRejectModalOpen(false)}
                style={{ padding: '8px 16px', background: '#f4f6f9', color: '#333', border: '1px solid #ddd', borderRadius: '4px', fontSize: '13px', cursor: 'pointer' }}>
                Odustani
              </button>
              <button onClick={handleReject}
                style={{ padding: '8px 16px', background: '#c0392b', color: 'white', border: 'none', borderRadius: '4px', fontSize: '13px', cursor: 'pointer' }}>
                Odbaci mjerenje
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

export default ValidationTable