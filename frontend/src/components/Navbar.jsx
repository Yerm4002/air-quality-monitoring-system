import { useState } from 'react'
import { NavLink, useNavigate } from 'react-router-dom'
import myImage from '../assets/images.jpeg'
import './Navbar.css'

const NAV_ITEMS = [
  { label: 'Naslovna',   path: '/',           submenu: [] },
<<<<<<< HEAD
  { label: 'Mreže',      path: '/mreze',      submenu: ['Državna mreža', 'Lokalne mreže', 'Manuelne postaje'] },
  { label: 'Podaci',     path: '/podaci',     submenu: ['Satni podaci', 'Dnevni podaci', 'Godišnji izvještaji', 'Export podataka'] },
  { label: 'Servisi',    path: '/servisi',    submenu: ['Prognoza kvalitete zraka', 'Upozorenja i alarmi', 'API pristup'] },
  { label: 'Obavijesti', path: '/obavijesti', submenu: ['Prekoračenja graničnih vrijednosti', 'Arhiva obavijesti'] },
  { label: 'Dokumenti',  path: '/dokumenti',  submenu: ['Godišnji izvještaji', 'Metodologija mjerenja', 'Zakonodavstvo'] },
=======
  { label: 'Mreže',      path: '/mreze',      submenu: [] },
  { label: 'Podaci',     path: '/podaci',     submenu: [] },
  { label: 'Obavijesti', path: '/obavijesti', submenu: [] },
  { label: 'Dokumenti',  path: '/dokumenti',  submenu: [] },
  { label: 'Prognoza',   path: '/prognoza',   submenu: [] },
>>>>>>> 97ac83c09320221a00798467fe32ec5030356458
]

function Navbar() {
  const [activeMenu, setActiveMenu] = useState(null)
  const navigate = useNavigate()

  return (
    <nav className="navbar">
      <div className="navbar-top">
        <div className="navbar-brand">
          <div className="navbar-logo"><img src={myImage} alt="logo" /></div>
          <div>
            <span className="navbar-title-main">Kvaliteta zraka u ZDK</span>
            <span className="navbar-title-sub">
              Mreža za praćenje kvalitete zraka – Zeničko-dobojski kanton
            </span>
          </div>
        </div>
        <div className="navbar-right">
          <NavLink to="/login" className="login-btn">Prijava</NavLink>
          <div className="navbar-emblem">🇧🇦</div>
        </div>
      </div>

      <div className="navbar-menu">
        {NAV_ITEMS.map((item) => (
          <div
            key={item.label}
            className="nav-item"
            onMouseEnter={() => item.submenu.length > 0 && setActiveMenu(item.label)}
            onMouseLeave={() => setActiveMenu(null)}
          >
            <NavLink
              to={item.path}
              className={({ isActive }) => `nav-button ${isActive ? 'nav-button--active' : ''}`}
            >
              {item.label}
              {item.submenu.length > 0 && <span className="nav-arrow">▾</span>}
            </NavLink>
            {activeMenu === item.label && item.submenu.length > 0 && (
              <ul className="nav-submenu">
                {item.submenu.map((sub) => (
                  <li key={sub} className="nav-submenu-item">
                    <button onClick={() => navigate(item.path)}>{sub}</button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        ))}
      </div>
    </nav>
  )
}

export default Navbar
