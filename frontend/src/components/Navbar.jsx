import { useState } from 'react'
import { useTheme } from '../context/ThemeContext.jsx'
import { NavIcon, IconSun, IconMoon } from './icons/NavIcons.jsx'
import myImage from '../assets/images.jpeg'
import './Navbar.css'

const NAV_ITEMS = [
  { label: 'Naslovna', submenu: [] },
  {
    label: 'Mreže',
    submenu: ['Državna mreža', 'Lokalne mreže', 'Manuelne postaje'],
  },
  {
    label: 'Podaci',
    submenu: ['Satni podaci', 'Dnevni podaci', 'Godišnji izvještaji', 'Export podataka'],
  },
  {
    label: 'Servisi',
    submenu: ['Prognoza kvalitete zraka', 'Upozorenja i alarmi', 'API pristup'],
  },
  {
    label: 'Obavijesti',
    submenu: ['Prekoračenja graničnih vrijednosti', 'Arhiva obavijesti'],
  },
  {
    label: 'Dokumenti',
    submenu: ['Godišnji izvještaji', 'Metodologija mjerenja', 'Zakonodavstvo'],
  },
]

function Navbar() {
  const [activeMenu, setActiveMenu] = useState(null)
  const { theme, toggleTheme } = useTheme()
  const isDark = theme === 'dark'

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
        <div className="navbar-actions">
          <button
            className="theme-switch"
            onClick={toggleTheme}
            role="switch"
            aria-checked={isDark}
            aria-label={isDark ? 'Uključi svijetli mod' : 'Uključi tamni mod'}
            title={isDark ? 'Svijetli mod' : 'Tamni mod'}
          >
            <span className="theme-switch-label">{isDark ? 'Tamno' : 'Svijetlo'}</span>
            <span className={`theme-switch-track ${isDark ? 'is-dark' : ''}`}>
              <span className="theme-switch-thumb">
                {isDark ? <IconMoon /> : <IconSun />}
              </span>
            </span>
          </button>
          <span className="navbar-actions-divider" aria-hidden="true" />
          <div className="navbar-emblem" title="Bosna i Hercegovina">🇧🇦</div>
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
            <button className="nav-button">
              <NavIcon label={item.label} />
              {item.label}
              {item.submenu.length > 0 && <span className="nav-arrow">▾</span>}
            </button>
            {activeMenu === item.label && item.submenu.length > 0 && (
              <ul className="nav-submenu">
                {item.submenu.map((sub) => (
                  <li key={sub} className="nav-submenu-item">
                    <button>{sub}</button>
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
