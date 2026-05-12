import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import './Login.css'

const ROLES = [
  { value: 'admin',      label: 'Administrator sustava' },
  { value: 'dataadmin',  label: 'Administrator podataka' },
  { value: 'verifier',   label: 'Verifikator podataka' },
  { value: 'officer',    label: 'Odgovorna osoba za postaju' },
  { value: 'supervisor', label: 'Nadležno tijelo' },
]

function Login() {
  const [email, setEmail]       = useState('')
  const [password, setPassword] = useState('')
  const [error, setError]       = useState('')
  const navigate = useNavigate()

  function handleSubmit(e) {
    e.preventDefault()
    if (!email || !password) {
      setError('Unesite e-mail i lozinku.')
      return
    }
    // placeholder — replace with real API call
    setError('Pogrešan e-mail ili lozinka.')
  }

  return (
    <div className="login-page">
      <div className="login-card">
        <div className="login-header">
          <h2 className="login-title">Prijava u sustav</h2>
          <p className="login-subtitle">ISKZ ZDK — Informacijski sustav kvalitete zraka</p>
        </div>

        <form className="login-form" onSubmit={handleSubmit}>
          {error && <div className="login-error">{error}</div>}

          <div className="form-group">
            <label htmlFor="email">E-mail adresa</label>
            <input
              id="email"
              type="email"
              value={email}
              onChange={e => setEmail(e.target.value)}
              placeholder="korisnik@zdk.gov.ba"
              autoComplete="email"
            />
          </div>

          <div className="form-group">
            <label htmlFor="password">Lozinka</label>
            <input
              id="password"
              type="password"
              value={password}
              onChange={e => setPassword(e.target.value)}
              placeholder="••••••••"
              autoComplete="current-password"
            />
          </div>

          <button type="submit" className="login-submit">Prijavi se</button>
        </form>

        <div className="login-roles">
          <p className="roles-title">Korisničke uloge sustava:</p>
          <ul>
            {ROLES.map(r => <li key={r.value}>{r.label}</li>)}
          </ul>
        </div>
      </div>
    </div>
  )
}

export default Login
