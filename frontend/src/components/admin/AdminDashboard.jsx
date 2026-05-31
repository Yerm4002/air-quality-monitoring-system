import './AdminDashboard.css'
import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { api } from '../../api.js'
import ValidationTable    from './ValidationTable.jsx'
import StationManagement  from './StationManagement.jsx'
import AlertsPanel        from './AlertsPanel.jsx'
import StatisticsCharts   from './StatisticsCharts.jsx'
import UserManagement     from './UserManagement.jsx'
import DocumentsManagement from './DocumentsManagement.jsx'
import ImportLogs         from './ImportLogs.jsx'
import ReportsPanel       from './ReportsPanel.jsx'

const ROLE_LABELS = {
  admin:           'Administrator',
  data_admin:      'Administrator podataka',
  verifier:        'Verifikator',
  station_manager: 'Verifikator',
  authority:       'Nadležno tijelo',
}

// Sidebar menu definitions per role group
// admin       → all items including Users
// data_admin  → same as verifier (no Users)
// verifier    → same as data_admin (no Users)
const MENU_ITEMS = [
  { key: 'dashboard',   label: 'Dashboard',           icon: '◉', roles: ['admin', 'data_admin', 'verifier', 'station_manager', 'authority'] },
  { key: 'validation',  label: 'Validacija mjerenja',  icon: '✔', roles: ['admin', 'data_admin', 'verifier'] },
  { key: 'stations',    label: 'Stanice',               icon: '◎', roles: ['admin', 'data_admin', 'verifier', 'station_manager'] },
  { key: 'statistics',  label: 'Statistike',            icon: '▲', roles: ['admin', 'data_admin', 'verifier'] },
  { key: 'users',       label: 'Korisnici',             icon: '⊕', roles: ['admin'] },
  { key: 'reports',     label: 'Izvještaji',            icon: '≡', roles: ['admin', 'data_admin', 'verifier'] },
  { key: 'alerts',      label: 'Upozorenja',            icon: '⚠', roles: ['admin', 'data_admin', 'verifier', 'station_manager', 'authority'] },
  { key: 'documents',   label: 'Dokumenti',             icon: '▣', roles: ['admin', 'data_admin', 'verifier'] },
  { key: 'importlogs',  label: 'Import logovi',         icon: '↓', roles: ['admin', 'data_admin'] },
]

function getInitials(name) {
  if (!name) return '?'
  return name.split(' ').map(w => w[0]).join('').toUpperCase().slice(0, 2)
}

function AdminDashboard() {
  const [activePage, setActivePage]           = useState('dashboard')
  const [validationFilter, setValidationFilter] = useState({ station: 'All', pollutant: 'All' })
  const [stats, setStats] = useState({
    activeStations: 0,
    pendingMeasurements: 0,
    activeAlerts: 0,
    users: 0,
  })
  const [recentMeasurements, setRecentMeasurements] = useState([])
  const [recentAlerts, setRecentAlerts]             = useState([])
  const [loadingStats, setLoadingStats]             = useState(true)
  const [lastUpdated, setLastUpdated]               = useState(null)
  const navigate = useNavigate()

  const user     = JSON.parse(localStorage.getItem('user') || '{}')
  const userRole = localStorage.getItem('role')
  const isAdmin  = userRole === 'admin'

  const effectiveRole = userRole === 'station_manager' ? 'verifier' : userRole
  const visibleMenu = MENU_ITEMS.filter(m => m.roles.includes(effectiveRole))

  useEffect(() => {
    if (activePage !== 'dashboard') return

    const fetchData = async () => {
      setLoadingStats(true)
      try {
        const calls = [
          api.get('/api/stations'),
          api.get('/api/measurements/pending/count'),
          api.get('/api/alerts/unresolved'),
          api.get('/api/measurements'),
        ]
        if (isAdmin) calls.push(api.get('/api/users'))

        const results = await Promise.all(calls)
        const [stationsData, countData, alertsData, measurementsData, usersData] = results

        setStats({
          activeStations:      (stationsData.stations   || []).filter(s => s.status === 'active').length,
          pendingMeasurements:  countData.count         || 0,
          activeAlerts:        (alertsData.alerts       || []).length,
          users:               (usersData?.users        || []).length,
        })
        setRecentMeasurements((measurementsData.measurements || []).filter(m => m.validation_status === 'pending').slice(0, 5))
        setRecentAlerts((alertsData.alerts || []).slice(0, 3))
      } catch (err) {
        console.error('Dashboard greška:', err)
      } finally {
        setLoadingStats(false)
        setLastUpdated(new Date().toLocaleTimeString('bs-BA'))
      }
    }

    fetchData()
    const interval = setInterval(fetchData, 5 * 60 * 1000)
    return () => clearInterval(interval)
  }, [activePage])

  const handleLogout = () => {
    localStorage.clear()
    window.dispatchEvent(new Event('authChange'))
    navigate('/login')
  }

  const activeTitle = MENU_ITEMS.find(m => m.key === activePage)?.label ?? 'Dashboard'

  return (
    <div className="admin-layout">
      <aside className="admin-sidebar">
        <div className="sidebar-header">
          <div className="sidebar-brand">
            <span className="sidebar-brand-dot" />
            <div>
              <span className="sidebar-title">{ROLE_LABELS[userRole] ?? userRole}</span>
              <span className="sidebar-sub">Kvalitet zraka ZDK</span>
            </div>
          </div>
        </div>

        <nav className="sidebar-nav">
          <div className="nav-section-label">NAVIGACIJA</div>
          <ul>
            {visibleMenu.map(item => (
              <li
                key={item.key}
                className={`sidebar-item ${activePage === item.key ? 'active' : ''}`}
                onClick={() => {
                  if (item.key === 'validation') setValidationFilter({ station: 'All', pollutant: 'All' })
                  setActivePage(item.key)
                }}
              >
                <span className="sidebar-icon">{item.icon}</span>
                <span className="sidebar-label">{item.label}</span>
                {item.key === 'validation' && stats.pendingMeasurements > 0 && (
                  <span className="sidebar-badge sidebar-badge--warn">
                    {stats.pendingMeasurements > 99 ? '99+' : stats.pendingMeasurements}
                  </span>
                )}
                {item.key === 'alerts' && stats.activeAlerts > 0 && (
                  <span className="sidebar-badge sidebar-badge--danger">
                    {stats.activeAlerts > 99 ? '99+' : stats.activeAlerts}
                  </span>
                )}
              </li>
            ))}
          </ul>
        </nav>

        <div className="sidebar-footer">
          <div className="sidebar-user">
            <div className="sidebar-avatar">{getInitials(user.name)}</div>
            <div className="sidebar-user-info">
              <span className="sidebar-user-name">{user.name || 'Korisnik'}</span>
              <span className="sidebar-user-role">{ROLE_LABELS[userRole] ?? userRole}</span>
            </div>
          </div>
          <button className="logout-btn" onClick={handleLogout}>Odjava</button>
        </div>
      </aside>

      <main className="admin-main">
        <div className="admin-topbar">
          <div>
            <span className="admin-topbar-crumb">Admin Panel</span>
            <span className="admin-topbar-sep"> / </span>
            <h1 className="admin-page-title">{activeTitle}</h1>
          </div>
          <div className="admin-topbar-right">
            {lastUpdated && activePage === 'dashboard' && (
              <span className="admin-last-updated">Ažurirano: {lastUpdated}</span>
            )}
            <span className="admin-role-badge">{ROLE_LABELS[userRole] ?? userRole}</span>
          </div>
        </div>

        {activePage === 'dashboard' && (
          <>
            <div className="stats-grid">
              <div className="stat-card stat-card--blue" onClick={() => setActivePage('stations')} style={{ cursor: 'pointer' }}>
                <span className="stat-icon">◎</span>
                <div className="stat-body">
                  <span className="stat-label">Aktivne stanice</span>
                  <span className="stat-value">{loadingStats ? '…' : stats.activeStations}</span>
                </div>
              </div>
              <div className="stat-card stat-card--warn" onClick={() => setActivePage('validation')} style={{ cursor: 'pointer' }}>
                <span className="stat-icon">✔</span>
                <div className="stat-body">
                  <span className="stat-label">Pending mjerenja</span>
                  <span className="stat-value">{loadingStats ? '…' : stats.pendingMeasurements}</span>
                </div>
              </div>
              <div className="stat-card stat-card--danger" onClick={() => setActivePage('alerts')} style={{ cursor: 'pointer' }}>
                <span className="stat-icon">⚠</span>
                <div className="stat-body">
                  <span className="stat-label">Aktivna upozorenja</span>
                  <span className="stat-value">{loadingStats ? '…' : stats.activeAlerts}</span>
                </div>
              </div>
              {isAdmin && (
                <div className="stat-card stat-card--green" onClick={() => setActivePage('users')} style={{ cursor: 'pointer' }}>
                  <span className="stat-icon">⊕</span>
                  <div className="stat-body">
                    <span className="stat-label">Korisnici</span>
                    <span className="stat-value">{loadingStats ? '…' : stats.users}</span>
                  </div>
                </div>
              )}
            </div>

            <div className="dashboard-sections">
              <div className="admin-card dashboard-card--full">
                <div className="card-title-row">
                  <h2 className="card-title">Posljednja mjerenja na čekanju</h2>
                  <button className="card-action-btn" onClick={() => setActivePage('validation')}>
                    Prikaži sve →
                  </button>
                </div>
                {loadingStats ? <p className="admin-loading">Učitavanje…</p> : (
                  <table className="admin-table">
                    <thead>
                      <tr>
                        <th>Stanica</th>
                        <th>Zagađivač</th>
                        <th>Vrijednost</th>
                        <th>Datum i vrijeme</th>
                        <th>Status</th>
                      </tr>
                    </thead>
                    <tbody>
                      {recentMeasurements.length === 0 ? (
                        <tr><td colSpan={5} className="admin-table-empty">Nema pending mjerenja ✅</td></tr>
                      ) : recentMeasurements.map(m => (
                        <tr key={m.measurement_id}>
                          <td><strong>{m.stations?.station_name ?? '—'}</strong></td>
                          <td>{m.pollutants?.name ?? '—'}</td>
                          <td><strong>{parseFloat(m.value).toFixed(2)}</strong> <span style={{ color: '#94a3b8', fontSize: '0.8rem' }}>{m.pollutants?.unit ?? ''}</span></td>
                          <td style={{ color: '#64748b' }}>
                            {new Date(m.timestamp).toLocaleString('bs-BA', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' })}
                          </td>
                          <td><span className="badge pending">Na čekanju</span></td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )}
              </div>

              <div className="admin-card dashboard-card--full">
                <div className="card-title-row">
                  <h2 className="card-title">Aktivna upozorenja</h2>
                  <button className="card-action-btn" onClick={() => setActivePage('alerts')}>
                    Prikaži sve →
                  </button>
                </div>
                {loadingStats ? <p className="admin-loading">Učitavanje…</p> : (
                  <ul className="alerts-list">
                    {recentAlerts.length === 0 ? (
                      <li className="alerts-empty">Nema aktivnih upozorenja ✅</li>
                    ) : recentAlerts.map(a => (
                      <li key={a.alert_id} className={`alert-item ${a.alert_level}`}>
                        <span className="alert-level">{a.alert_level.toUpperCase()}</span>
                        <div>
                          <div className="alert-msg">{a.stations?.station_name}: {a.message?.replace(/\d+\.\d{3,}/g, n => parseFloat(n).toFixed(2))}</div>
                          <div style={{ fontSize: '11px', color: '#94a3b8', marginTop: '3px' }}>
                            {new Date(a.created_at).toLocaleString('bs-BA', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' })}
                          </div>
                        </div>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </div>
          </>
        )}

        {activePage === 'validation'  && <ValidationTable key={`${validationFilter.station}-${validationFilter.pollutant}`} initialStation={validationFilter.station} initialPollutant={validationFilter.pollutant} />}
        {activePage === 'stations'    && <StationManagement />}
        {activePage === 'statistics'  && <StatisticsCharts />}
        {activePage === 'users'       && isAdmin && <UserManagement />}
        {activePage === 'reports'     && <ReportsPanel />}
        {activePage === 'alerts'      && <AlertsPanel onGoToValidation={(station, pollutant) => {
          setValidationFilter({ station: station ?? 'All', pollutant: pollutant ?? 'All' })
          setActivePage('validation')
        }} />}
        {activePage === 'documents'   && <DocumentsManagement />}
        {activePage === 'importlogs'  && <ImportLogs />}
      </main>
    </div>
  )
}

export default AdminDashboard
