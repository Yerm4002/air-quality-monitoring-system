import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { api } from '../api.js'
import './Login.css'

const ADMIN_ROLES = ['admin', 'data_admin', 'verifier', 'station_manager', 'authority']

function Login() {
  const [email,    setEmail]    = useState('')
  const [password, setPassword] = useState('')
  const [error,    setError]    = useState('')
  const [loading,  setLoading]  = useState(false)
  const navigate = useNavigate()

  const handleLogin = async (e) => {
    e.preventDefault()
    setLoading(true)
    setError('')

    try {
      const data = await api.post('/api/auth/login', { email, password })

      localStorage.setItem('token', data.token)
      localStorage.setItem('role',  data.user.role)
      localStorage.setItem('user',  JSON.stringify(data.user))
      window.dispatchEvent(new Event('authChange'))

      if (ADMIN_ROLES.includes(data.user.role)) {
        navigate('/admin')
      } else {
        navigate('/')
      }
    } catch (err) {
      setError(err.message || 'Greška pri prijavi')
      setLoading(false)
    }
  }

  return (
    <div className="login-page">
      <div className="login-card">
        <div className="login-header">
          <h1 className="login-title">Prijava u sistem</h1>
          <p className="login-sub">Kvaliteta zraka ZDK — Admin panel</p>
        </div>

        {error && <div className="login-error">{error}</div>}

        <form onSubmit={handleLogin} className="login-form">
          <div className="form-group">
            <label>Email adresa</label>
            <input
              type="email"
              value={email}
              onChange={e => setEmail(e.target.value)}
              placeholder="vasa@email.com"
              required
            />
          </div>

          <div className="form-group">
            <label>Lozinka</label>
            <input
              type="password"
              value={password}
              onChange={e => setPassword(e.target.value)}
              placeholder="••••••••"
              required
            />
          </div>

          <button type="submit" className="login-btn" disabled={loading}>
            {loading ? 'Prijava u toku...' : 'Prijavi se'}
          </button>
        </form>
      </div>
    </div>
  )
}

export default Login
