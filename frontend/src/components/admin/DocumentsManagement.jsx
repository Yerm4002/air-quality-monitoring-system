import { useState, useEffect, useRef } from 'react'
import { api } from '../../api.js'

const CATEGORIES = [
  { key: 'izvjestaji',   label: 'Godišnji izvještaji'      },
  { key: 'planovi',      label: 'Akcijski planovi'          },
  { key: 'studije',      label: 'Studije ekvivalencije'     },
  { key: 'kalibracija',  label: 'Kalibracija i održavanje' },
  { key: 'metodologija', label: 'Metodologija'              },
  { key: 'propisi',      label: 'Zakonodavstvo'             },
  { key: 'ostalo',       label: 'Ostalo'                    },
]

function formatDate(iso) {
  return new Date(iso).toLocaleDateString('bs-BA', { day: '2-digit', month: '2-digit', year: 'numeric' })
}

function DocumentsManagement() {
  const [docs, setDocs]           = useState([])
  const [loading, setLoading]     = useState(true)
  const [uploading, setUploading] = useState(false)
  const [error, setError]         = useState(null)
  const [success, setSuccess]     = useState(null)
  const [showForm, setShowForm]   = useState(false)

  const [title, setTitle]           = useState('')
  const [category, setCategory]     = useState('izvjestaji')
  const [isPublished, setPublished] = useState(true)
  const [file, setFile]             = useState(null)
  const fileRef = useRef()

  function loadDocs() {
    setLoading(true)
    api.get('/api/documents')
      .then(data => setDocs(data.documents ?? []))
      .catch(() => setError('Nije moguće učitati dokumente.'))
      .finally(() => setLoading(false))
  }

  useEffect(() => { loadDocs() }, [])

  async function handleUpload(e) {
    e.preventDefault()
    if (!title.trim()) return setError('Naslov je obavezan.')
    if (!file)         return setError('Odaberi PDF fajl.')

    setError(null)
    setSuccess(null)
    setUploading(true)

    try {
      // Read file as base64 so we can send as JSON (avoids multipart/multer issues)
      const file_base64 = await new Promise((resolve, reject) => {
        const reader = new FileReader()
        reader.onload  = () => resolve(reader.result.split(',')[1])
        reader.onerror = reject
        reader.readAsDataURL(file)
      })

      const data = await api.post('/api/documents', {
        title:       title.trim(),
        category,
        is_published: isPublished,
        file_base64,
        file_name:   file.name,
      })

      setSuccess(`Dokument "${data.document.title}" je uspješno dodan.`)
      setTitle('')
      setCategory('izvjestaji')
      setPublished(true)
      setFile(null)
      if (fileRef.current) fileRef.current.value = ''
      setShowForm(false)
      loadDocs()
    } catch (err) {
      setError(err.message)
    } finally {
      setUploading(false)
    }
  }

  async function handleDelete(doc) {
    if (!confirm(`Obrisati "${doc.title}"? Ova akcija se ne može poništiti.`)) return
    try {
      await api.del(`/api/documents/${doc.document_id}`)
      setDocs(prev => prev.filter(d => d.document_id !== doc.document_id))
      setSuccess('Dokument obrisan.')
    } catch {
      setError('Brisanje nije uspjelo.')
    }
  }

  async function handleTogglePublish(doc) {
    try {
      const updated = await api.put(`/api/documents/${doc.document_id}`, {
        is_published: !doc.is_published,
      })
      setDocs(prev => prev.map(d =>
        d.document_id === doc.document_id ? { ...d, is_published: updated.document.is_published } : d
      ))
    } catch {
      setError('Ažuriranje nije uspjelo.')
    }
  }

  return (
    <div className="dm-wrap">
      {/* toolbar */}
      <div className="dm-toolbar">
        <button className="dm-btn dm-btn--primary" onClick={() => { setShowForm(v => !v); setError(null); setSuccess(null) }}>
          {showForm ? '✕ Zatvori' : '+ Dodaj dokument'}
        </button>
      </div>

      {/* feedback */}
      {error   && <div className="dm-alert dm-alert--error">{error}</div>}
      {success && <div className="dm-alert dm-alert--success">{success}</div>}

      {/* upload form */}
      {showForm && (
        <form className="dm-form" onSubmit={handleUpload}>
          <h3 className="dm-form-title">Novi dokument</h3>

          <div className="dm-field">
            <label>Naslov *</label>
            <input
              type="text"
              value={title}
              onChange={e => setTitle(e.target.value)}
              placeholder="Npr. Godišnji izvještaj 2025"
              disabled={uploading}
            />
          </div>

          <div className="dm-row">
            <div className="dm-field">
              <label>Kategorija</label>
              <select value={category} onChange={e => setCategory(e.target.value)} disabled={uploading}>
                {CATEGORIES.map(c => <option key={c.key} value={c.key}>{c.label}</option>)}
              </select>
            </div>

            <div className="dm-field dm-field--check">
              <label>
                <input
                  type="checkbox"
                  checked={isPublished}
                  onChange={e => setPublished(e.target.checked)}
                  disabled={uploading}
                />
                Odmah objavi
              </label>
              <span className="dm-field-hint">Neobjavljen dokument nije vidljiv posjetiteljima</span>
            </div>
          </div>

          <div className="dm-field">
            <label>PDF fajl *</label>
            <input
              ref={fileRef}
              type="file"
              accept="application/pdf"
              onChange={e => setFile(e.target.files[0] ?? null)}
              disabled={uploading}
            />
            {file && <span className="dm-file-info">Odabrano: {file.name} ({(file.size / 1024).toFixed(0)} KB)</span>}
          </div>

          <button type="submit" className="dm-btn dm-btn--primary" disabled={uploading}>
            {uploading ? 'Uploading…' : '⬆ Dodaj dokument'}
          </button>
        </form>
      )}

      {/* documents table */}
      <div className="dm-table-wrap">
        {loading ? (
          <p className="dm-loading">Učitavanje…</p>
        ) : docs.length === 0 ? (
          <p className="dm-empty">Nema dokumenata. Dodajte prvi.</p>
        ) : (
          <table className="admin-table">
            <thead>
              <tr>
                <th>Naslov</th>
                <th>Kategorija</th>
                <th>Veličina</th>
                <th>Datum</th>
                <th>Status</th>
                <th>Akcije</th>
              </tr>
            </thead>
            <tbody>
              {docs.map(doc => (
                <tr key={doc.document_id}>
                  <td>
                    <a href={doc.file_url} target="_blank" rel="noopener noreferrer" className="dm-doc-link">
                      {doc.title}
                    </a>
                  </td>
                  <td>{CATEGORIES.find(c => c.key === doc.category)?.label ?? doc.category}</td>
                  <td>{doc.file_size ?? '—'}</td>
                  <td>{formatDate(doc.created_at)}</td>
                  <td>
                    <span className={`badge ${doc.is_published ? 'accepted' : 'pending'}`}>
                      {doc.is_published ? 'Objavljeno' : 'Draft'}
                    </span>
                  </td>
                  <td className="dm-actions">
                    <button
                      className="dm-btn dm-btn--sm dm-btn--ghost"
                      onClick={() => handleTogglePublish(doc)}
                      title={doc.is_published ? 'Sakrij' : 'Objavi'}
                    >
                      {doc.is_published ? '👁 Sakrij' : '✓ Objavi'}
                    </button>
                    <button
                      className="dm-btn dm-btn--sm dm-btn--danger"
                      onClick={() => handleDelete(doc)}
                    >
                      🗑 Obriši
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  )
}

export default DocumentsManagement
