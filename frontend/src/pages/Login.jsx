import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import './Login.css'

const ROLES = [
<<<<<<< HEAD
  { value: 'admin',      label: 'Administrator sustava' },
  { value: 'dataadmin',  label: 'Administrator podataka' },
  { value: 'verifier',   label: 'Verifikator podataka' },
  { value: 'officer',    label: 'Odgovorna osoba za postaju' },
  { value: 'supervisor', label: 'Nadležno tijelo' },
=======
  { value: 'admin',           label: 'Administrator sustava' },
  { value: 'data_admin',      label: 'Administrator podataka' },
  { value: 'verifier',        label: 'Verifikator podataka' },
  { value: 'station_manager', label: 'Upravljač postajom' },
  { value: 'authority',       label: 'Nadležno tijelo' },
>>>>>>> 97ac83c09320221a00798467fe32ec5030356458
]

function Login() {
  const [email, setEmail]       = useState('')
  const [password, setPassword] = useState('')
  const [error, setError]       = useState('')
  const navigate = useNavigate()

<<<<<<< HEAD
  function handleSubmit(e) {
=======
  async function handleSubmit(e) {
>>>>>>> 97ac83c09320221a00798467fe32ec5030356458
    e.preventDefault()
    if (!email || !password) {
      setError('Unesite e-mail i lozinku.')
      return
    }
<<<<<<< HEAD
    // placeholder — replace with real API call
    setError('Pogrešan e-mail ili lozinka.')
=======
    try {
      const res = await fetch('http://localhost:3000/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password })
      })
      const data = await res.json()
      if (!res.ok) {
        setError(data.error || 'Pogrešan e-mail ili lozinka.')
        return
      }
      localStorage.setItem('token', data.token)
      localStorage.setItem('role', data.user.role)
      localStorage.setItem('user', JSON.stringify(data.user))
      navigate('/admin')
    } catch {
      setError('Greška pri prijavi. Pokušajte ponovo.')
    }
>>>>>>> 97ac83c09320221a00798467fe32ec5030356458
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
