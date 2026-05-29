import { useState, useEffect } from 'react'
import { NavLink } from 'react-router-dom'
import myImage from '../assets/institut-logo.jpg'
import './Navbar.css'

const NAV_ITEMS = [
  { label: 'Naslovna',   path: '/'           },
  { label: 'Mreže',      path: '/mreze'      },
  { label: 'Podaci',     path: '/podaci'     },
  { label: 'Obavijesti', path: '/obavijesti' },
  { label: 'Dokumenti',  path: '/dokumenti'  },
  { label: 'Prognoza',   path: '/prognoza'   },
  { label: 'Kontakt',    path: '/kontakt'    },
]

const ADMIN_ROLES = ['admin', 'data_admin', 'verifier', 'station_manager', 'authority']

const ROLE_LABELS = {
  admin:           'Administrator',
  data_admin:      'Administrator podataka',
  verifier:        'Verifikator',
  station_manager: 'Verifikator',
  authority:       'Nadležno tijelo',
}

function Navbar() {
  const [auth, setAuth] = useState(() => ({
    token: localStorage.getItem('token'),
    role:  localStorage.getItem('role'),
  }))

  useEffect(() => {
    const sync = () => setAuth({
      token: localStorage.getItem('token'),
      role:  localStorage.getItem('role'),
    })
    window.addEventListener('authChange', sync)
    window.addEventListener('storage', sync)
    return () => {
      window.removeEventListener('authChange', sync)
      window.removeEventListener('storage', sync)
    }
  }, [])

  const isAdminUser = !!auth.token && ADMIN_ROLES.includes(auth.role)

  return (
    <nav className="navbar">
      <div className="navbar-top">
        <div className="navbar-brand">
          <div className="navbar-logo"><img src={myImage} alt="logo" /></div>
          <div>
            <span className="navbar-title-main">Kvaliteta zraka u ZENIČKO-DOBOJSKOM KANTONU</span>
            <span className="navbar-title-sub">
              Mreža za praćenje kvalitete zraka – Zeničko-dobojski kanton
            </span>
          </div>
        </div>
        <div className="navbar-right">
          {isAdminUser ? (
            <NavLink to="/admin" className="admin-panel-btn">
              <span className="admin-panel-icon">⚙</span>
              {ROLE_LABELS[auth.role] ?? auth.role}
            </NavLink>
          ) : (
            <NavLink to="/login" className="login-btn">Prijava</NavLink>
          )}
          <div className="navbar-emblem">🇧🇦</div>
        </div>
      </div>

      <div className="navbar-menu">
        {NAV_ITEMS.map((item) => (
          <div key={item.label} className="nav-item">
            <NavLink
              to={item.path}
              className={({ isActive }) => `nav-button ${isActive ? 'nav-button--active' : ''}`}
            >
              {item.label}
            </NavLink>
          </div>
        ))}
      </div>
    </nav>
  )
}

export default Navbar
