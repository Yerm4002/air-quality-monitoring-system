import { useState } from 'react'
import './Page.css'
import './Dokumenti.css'
<<<<<<< HEAD
=======
import fileLogo from '../assets/6811255.png'
import planIcon from '../assets/planning-icon.webp'
import calibrationLogo from '../assets/calibration-logo.png'
import methodologyIcon from '../assets/methodology-icon.jpg'
>>>>>>> 97ac83c09320221a00798467fe32ec5030356458

const DOCS = [
  { id: 1, title: 'Godišnji izvještaj o kvaliteti zraka ZDK 2025',       type: 'report',       date: '2026-01-15', size: '4.2 MB', category: 'izvjestaji' },
  { id: 2, title: 'Godišnji izvještaj o kvaliteti zraka ZDK 2024',       type: 'report',       date: '2025-02-10', size: '3.8 MB', category: 'izvjestaji' },
  { id: 3, title: 'Kantonalni akcijski plan zaštite zraka 2024–2028',     type: 'plan',         date: '2024-03-20', size: '1.1 MB', category: 'planovi'    },
  { id: 4, title: 'Lokalni plan upravljanja kvalitetom zraka – Zenica',   type: 'plan',         date: '2024-05-12', size: '0.9 MB', category: 'planovi'    },
  { id: 5, title: 'Studija ekvivalencije PM10 – Zenica Centar',           type: 'study',        date: '2024-08-01', size: '2.3 MB', category: 'studije'    },
  { id: 6, title: 'Zapisnik o kalibraciji – Zenica BH Steel (Q1 2026)',   type: 'calibration',  date: '2026-03-31', size: '0.3 MB', category: 'kalibracija'},
  { id: 7, title: 'Zapisnik o kalibraciji – Kakanj TE (Q1 2026)',         type: 'calibration',  date: '2026-03-28', size: '0.3 MB', category: 'kalibracija'},
  { id: 8, title: 'Metodologija mjerenja onečišćujućih tvari u zraku',    type: 'methodology',  date: '2023-11-05', size: '1.7 MB', category: 'metodologija'},
  { id: 9, title: 'Zakon o zaštiti zraka FBiH (Sl. novine FBiH 33/03)',  type: 'legislation',  date: '2003-01-01', size: '0.5 MB', category: 'propisi'    },
]

const CATEGORIES = [
  { key: 'all',         label: 'Svi dokumenti' },
  { key: 'izvjestaji',  label: 'Godišnji izvještaji' },
  { key: 'planovi',     label: 'Akcijski planovi' },
  { key: 'studije',     label: 'Studije ekvivalencije' },
  { key: 'kalibracija', label: 'Kalibracija i održavanje' },
  { key: 'metodologija',label: 'Metodologija' },
  { key: 'propisi',     label: 'Zakonodavstvo' },
]

const TYPE_ICONS = {
<<<<<<< HEAD
  report:      '📄',
  plan:        '📋',
  study:       '🔬',
  calibration: '🔧',
  methodology: '📘',
=======
  report:      <img src={fileLogo} alt="File logo" width={24} height={24}/>,
  plan:        <img src={planIcon} alt="File logo" width={24} height={24}/>,
  study:       '🔬',
  calibration:  <img src={calibrationLogo} alt="File logo" width={24} height={24}/>,
  methodology: <img src={ methodologyIcon} alt="File logo" width={40} height={40}/>,
>>>>>>> 97ac83c09320221a00798467fe32ec5030356458
  legislation: '⚖️',
}

function Dokumenti() {
  const [category, setCategory] = useState('all')
  const [search, setSearch] = useState('')

  const visible = DOCS.filter(d => {
    const matchCat  = category === 'all' || d.category === category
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

      <div className="doc-list">
        {visible.map(doc => (
          <div key={doc.id} className="doc-item">
            <span className="doc-icon">{TYPE_ICONS[doc.type]}</span>
            <div className="doc-info">
              <span className="doc-title">{doc.title}</span>
              <span className="doc-meta">{doc.date} · {doc.size}</span>
            </div>
            <button className="download-btn">⬇ Preuzmi</button>
          </div>
        ))}
        {visible.length === 0 && (
          <div className="empty-state">Nema dokumenata za odabrani filter.</div>
        )}
      </div>
    </div>
  )
}

export default Dokumenti
