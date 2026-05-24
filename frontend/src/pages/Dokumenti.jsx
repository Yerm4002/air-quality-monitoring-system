import { useState, useEffect } from 'react'
import { api } from '../api.js'
import './Page.css'
import './Dokumenti.css'
import imgDokument     from '../assets/docuemnt.png'
import imgPlan         from '../assets/plan.png'
import imgStudy        from '../assets/study.png'
import imgCalibration  from '../assets/Calibration.png'
import imgMethodology  from '../assets/methodology.png'
import imgLaw          from '../assets/law.png'

const CATEGORIES = [
  { key: 'all',          label: 'Svi dokumenti'            },
  { key: 'izvjestaji',   label: 'Godišnji izvještaji'       },
  { key: 'planovi',      label: 'Akcijski planovi'          },
  { key: 'studije',      label: 'Studije ekvivalencije'     },
  { key: 'kalibracija',  label: 'Kalibracija i održavanje' },
  { key: 'metodologija', label: 'Metodologija'              },
  { key: 'propisi',      label: 'Zakonodavstvo'             },
  { key: 'ostalo',       label: 'Ostalo'                    },
]

const CATEGORY_ICONS = {
  izvjestaji:   imgDokument,
  planovi:      imgPlan,
  studije:      imgStudy,
  kalibracija:  imgCalibration,
  metodologija: imgMethodology,
  propisi:      imgLaw,
  ostalo:       imgDokument,
}

function formatDate(iso) {
  if (!iso) return '—'
  return new Date(iso).toLocaleDateString('bs-BA', { day: '2-digit', month: '2-digit', year: 'numeric' })
}

function Dokumenti() {
  const [docs, setDocs]         = useState([])
  const [loading, setLoading]   = useState(true)
  const [error, setError]       = useState(null)
  const [category, setCategory] = useState('all')
  const [search, setSearch]     = useState('')

  useEffect(() => {
    api.get('/api/public/documents')
      .then(data => setDocs(data.documents ?? []))
      .catch(() => setError('Nije moguće učitati dokumente.'))
      .finally(() => setLoading(false))
  }, [])

  const visible = docs.filter(d => {
    const matchCat    = category === 'all' || d.category === category
    const matchSearch = d.title.toLowerCase().includes(search.toLowerCase())
    return matchCat && matchSearch
  })

  return (
    <div className="page">
      <div className="page-header">
        <h1 className="page-title">Dokumenti i izvještaji</h1>
        <p className="page-subtitle">
          Godišnji izvještaji, akcijski planovi, studije ekvivalencije, zapisnici o kalibraciji i zakonodavstvo.
        </p>
      </div>

      <div className="doc-filters">
        <div className="category-tabs">
          {CATEGORIES.map(c => (
            <button
              key={c.key}
              className={`cat-tab ${category === c.key ? 'cat-tab--active' : ''}`}
              onClick={() => setCategory(c.key)}
            >
              {c.label}
            </button>
          ))}
        </div>
        <input
          className="doc-search"
          placeholder="Pretraži dokumente..."
          value={search}
          onChange={e => setSearch(e.target.value)}
        />
      </div>

      {error && <p className="error-msg">{error}</p>}

      <div className="doc-list">
        {loading ? (
          <>
            {[1, 2, 3].map(i => <div key={i} className="doc-item doc-item--skeleton" />)}
          </>
        ) : visible.length === 0 ? (
          <div className="empty-state">
            {docs.length === 0 ? 'Još nema objavljenih dokumenata.' : 'Nema dokumenata za odabrani filter.'}
          </div>
        ) : (
          visible.map(doc => (
            <div key={doc.document_id} className="doc-item">
              <img className="doc-icon" src={CATEGORY_ICONS[doc.category] ?? imgDokument} alt="" />
              <div className="doc-info">
                <span className="doc-title">{doc.title}</span>
                <span className="doc-meta">
                  {formatDate(doc.created_at)}
                  {doc.file_size ? ` · ${doc.file_size}` : ''}
                  {doc.file_name ? ` · ${doc.file_name}` : ''}
                </span>
              </div>
              <a
                href={doc.file_url}
                target="_blank"
                rel="noopener noreferrer"
                className="download-btn"
                download
              >
                ⬇ Preuzmi
              </a>
            </div>
          ))
        )}
      </div>
    </div>
  )
}

export default Dokumenti
