import { useState } from 'react'
import { api } from '../api.js'
import './Page.css'
import './Kontakt.css'

const ADMIN_EMAIL = 'admin@kvalitetazraka-zdk.ba'

const SUBJECTS = [
  'Tehnički problem sa stranicom',
  'Pogrešni podaci na stanici',
  'Zahtjev za pristup podacima',
  'Prijedlog za poboljšanje',
  'Ostalo',
]

const INITIAL = { name: '', email: '', subject: SUBJECTS[0], message: '' }

function Kontakt() {
  const [form, setForm]       = useState(INITIAL)
  const [errors, setErrors]   = useState({})
  const [status, setStatus]   = useState(null) // 'sending' | 'success' | 'error'

  function validate() {
    const e = {}
    if (!form.name.trim())    e.name    = 'Ime je obavezno.'
    if (!form.email.trim())   e.email   = 'E-mail je obavezan.'
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email))
                              e.email   = 'Unesite ispravnu e-mail adresu.'
    if (!form.message.trim()) e.message = 'Poruka ne može biti prazna.'
    return e
  }

  function handleChange(e) {
    const { name, value } = e.target
    setForm(prev => ({ ...prev, [name]: value }))
    if (errors[name]) setErrors(prev => ({ ...prev, [name]: undefined }))
  }

  async function handleSubmit(e) {
    e.preventDefault()
    const e2 = validate()
    if (Object.keys(e2).length) { setErrors(e2); return }

    setStatus('sending')
    try {
      await api.post('/api/public/contact', form)
      setStatus('success')
      setForm(INITIAL)
    } catch {
      setStatus('error')
    }
  }

  if (status === 'success') {
    return (
      <div className="page">
        <div className="page-header">
          <h1 className="page-title">Kontakt</h1>
        </div>
        <div className="ktk-success">
          <span className="ktk-success-icon">✓</span>
          <h2>Poruka je poslana!</h2>
          <p>Hvala vam. Administrator će odgovoriti na vašu e-mail adresu u najkraćem roku.</p>
          <button className="ktk-btn" onClick={() => setStatus(null)}>Pošalji novu poruku</button>
        </div>
      </div>
    )
  }

  return (
    <div className="page">
      <div className="page-header">
        <h1 className="page-title">Kontakt</h1>
        <p className="page-subtitle">
          Imate pitanje, primjedbu ili ste uočili grešku u podacima? Pošaljite nam poruku
          i odgovorićemo u najkraćem mogućem roku.
        </p>
      </div>

      <div className="ktk-layout">
        {/* ── Form ── */}
        <div className="ktk-form-card">
          {status === 'error' && (
            <div className="ktk-error-banner">
              <span>⚠ Slanje nije uspjelo.</span>
              <a href={`mailto:${ADMIN_EMAIL}?subject=${encodeURIComponent(form.subject)}&body=${encodeURIComponent(form.message)}`}>
                Pošaljite direktno e-mailom
              </a>
            </div>
          )}

          <form onSubmit={handleSubmit} noValidate>
            <div className="ktk-row-2">
              <div className="ktk-field">
                <label htmlFor="ktk-name">Ime i prezime <span className="ktk-req">*</span></label>
                <input
                  id="ktk-name"
                  name="name"
                  type="text"
                  value={form.name}
                  onChange={handleChange}
                  placeholder="Vaše ime"
                  className={errors.name ? 'ktk-input--error' : ''}
                  disabled={status === 'sending'}
                />
                {errors.name && <span className="ktk-field-error">{errors.name}</span>}
              </div>

              <div className="ktk-field">
                <label htmlFor="ktk-email">E-mail adresa <span className="ktk-req">*</span></label>
                <input
                  id="ktk-email"
                  name="email"
                  type="email"
                  value={form.email}
                  onChange={handleChange}
                  placeholder="vasa@email.com"
                  className={errors.email ? 'ktk-input--error' : ''}
                  disabled={status === 'sending'}
                />
                {errors.email && <span className="ktk-field-error">{errors.email}</span>}
              </div>
            </div>

            <div className="ktk-field">
              <label htmlFor="ktk-subject">Tema</label>
              <select
                id="ktk-subject"
                name="subject"
                value={form.subject}
                onChange={handleChange}
                disabled={status === 'sending'}
              >
                {SUBJECTS.map(s => <option key={s} value={s}>{s}</option>)}
              </select>
            </div>

            <div className="ktk-field">
              <label htmlFor="ktk-message">Poruka <span className="ktk-req">*</span></label>
              <textarea
                id="ktk-message"
                name="message"
                rows={6}
                value={form.message}
                onChange={handleChange}
                placeholder="Opišite vaš upit što detaljnije..."
                className={errors.message ? 'ktk-input--error' : ''}
                disabled={status === 'sending'}
              />
              {errors.message && <span className="ktk-field-error">{errors.message}</span>}
            </div>

            <button type="submit" className="ktk-btn" disabled={status === 'sending'}>
              {status === 'sending' ? 'Slanje…' : 'Pošalji poruku'}
            </button>
          </form>
        </div>

        {/* ── Info sidebar ── */}
        <div className="ktk-sidebar">
          <div className="ktk-info-card">
            <h3 className="ktk-info-title">Direktni kontakt</h3>
            <div className="ktk-info-item">
              <span className="ktk-info-icon">✉</span>
              <div>
                <span className="ktk-info-label">E-mail</span>
                <a href={`mailto:${ADMIN_EMAIL}`} className="ktk-info-value">{ADMIN_EMAIL}</a>
              </div>
            </div>
            <div className="ktk-info-item">
              <span className="ktk-info-icon">🕐</span>
              <div>
                <span className="ktk-info-label">Radno vrijeme</span>
                <span className="ktk-info-value">Pon – Pet, 08:00 – 16:00</span>
              </div>
            </div>
            <div className="ktk-info-item">
              <span className="ktk-info-icon">⏱</span>
              <div>
                <span className="ktk-info-label">Prosječno vrijeme odgovora</span>
                <span className="ktk-info-value">1–2 radna dana</span>
              </div>
            </div>
          </div>

          <div className="ktk-info-card">
            <h3 className="ktk-info-title">Česta pitanja</h3>
            <ul className="ktk-faq">
              <li>
                <strong>Podaci kasne ili nedostaju?</strong>
                <p>Provjerite status stanice na stranici Mreže. Kvarovi se uklanjaju u roku 24h.</p>
              </li>
              <li>
                <strong>Kako dobiti pristup historijskim podacima?</strong>
                <p>Pošaljite zahtjev putem forme uz navođenje svrhe i vremenskog perioda.</p>
              </li>
              <li>
                <strong>Ko upravlja mrežom?</strong>
                <p>Federalni hidrometeorološki zavod (FHMZ) i JP Elektroprivreda BiH.</p>
              </li>
            </ul>
          </div>
        </div>
      </div>
    </div>
  )
}

export default Kontakt
