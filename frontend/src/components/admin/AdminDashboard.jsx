import './AdminDashboard.css'
import { useState, useEffect } from 'react'
import { api } from '../../api.js'
import ValidationTable from './ValidationTable.jsx'
import StationManagement from './StationManagement.jsx'
import AlertsPanel from './AlertsPanel.jsx'
import StatisticsCharts from './StatisticsCharts.jsx'
import UserManagement from './UserManagement.jsx'
import DocumentsManagement from './DocumentsManagement.jsx'
import ImportLogs from './ImportLogs.jsx'
import ReportsPanel from './ReportsPanel.jsx'

function AdminDashboard() {
  const [activePage, setActivePage] = useState('dashboard')
  const [stats, setStats] = useState({
    activeStations: 0,
    pendingMeasurements: 0,
    activeAlerts: 0,
    users: 0,
  })
  const [recentMeasurements, setRecentMeasurements] = useState([])
  const [recentAlerts, setRecentAlerts] = useState([])
  const [loadingStats, setLoadingStats] = useState(true)
  const [lastUpdated, setLastUpdated] = useState(null)

  useEffect(() => {
    if (activePage !== 'dashboard') return
  
    const fetchData = async () => {
      setLoadingStats(true)
      try {
        const [stationsData, countData, alertsData, usersData, measurementsData] = await Promise.all([
          api.get('/api/stations'),
          api.get('/api/measurements/pending/count'),
          api.get('/api/alerts/unresolved'),
          api.get('/api/users'),
          api.get('/api/measurements'),
        ])
    
        const stations = stationsData.stations || []
        const alerts = alertsData.alerts || []
        const users = usersData.users || []
        const userRole = localStorage.getItem('role')
        const isAdmin = userRole === 'admin'
        const isDataAdmin = userRole === 'data_admin'
        const isVerifier = userRole === 'verifier'
    
        setStats({
          activeStations: stations.filter(s => s.status === 'active').length,
          pendingMeasurements: countData.count || 0,
          activeAlerts: alerts.length,
          users: users.length,
        })
    
        setRecentMeasurements((measurementsData.measurements || []).filter(m => m.validation_status === 'pending').slice(0, 5))
        setRecentAlerts(alerts.slice(0, 3))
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

  const user = JSON.parse(localStorage.getItem('user') || '{}')
  const userRole = localStorage.getItem('role')
  const isAdmin = userRole === 'admin'
  const isDataAdmin = userRole === 'data_admin'
  const isVerifier = userRole === 'verifier'

  return (
    <div className="admin-layout">
      <aside className="admin-sidebar">
        <div className="sidebar-header">
          <span className="sidebar-title">Admin Panel</span>
          <span className="sidebar-sub">Kvaliteta zraka ZDK</span>
        </div>
        <nav className="sidebar-nav">
          <div className="nav-section-label">GLAVNI MENI</div>
          <ul>
            <li className={`sidebar-item ${activePage === 'dashboard' ? 'active' : ''}`} onClick={() => setActivePage('dashboard')}>
              Dashboard
            </li>
            <li className={`sidebar-item ${activePage === 'validation' ? 'active' : ''}`} onClick={() => setActivePage('validation')}>
              Validacija mjerenja
              {stats.pendingMeasurements > 0 && (
                <span style={{ marginLeft: '8px', background: '#e6a817', color: 'white', borderRadius: '10px', padding: '1px 7px', fontSize: '11px', fontWeight: '700' }}>
                  {stats.pendingMeasurements > 100 ? '100+' : stats.pendingMeasurements}
                </span>
              )}
            </li>
            <li className={`sidebar-item ${activePage === 'stations' ? 'active' : ''}`} onClick={() => setActivePage('stations')}>
              Postaje
            </li>
            {(isAdmin || isDataAdmin) && (
              <li className={`sidebar-item ${activePage === 'statistics' ? 'active' : ''}`} onClick={() => setActivePage('statistics')}>
                Statistike
              </li>
            )}
            {isAdmin && (
              <li className={`sidebar-item ${activePage === 'users' ? 'active' : ''}`} onClick={() => setActivePage('users')}>
                Korisnici
              </li>
            )}
            {(isAdmin || isDataAdmin) && (
              <li className={`sidebar-item ${activePage === 'reports' ? 'active' : ''}`} onClick={() => setActivePage('reports')}>
                Izvještaji
              </li>
            )}
            <li className={`sidebar-item ${activePage === 'alerts' ? 'active' : ''}`} onClick={() => setActivePage('alerts')}>
              Alarmi
              {stats.activeAlerts > 0 && (
                <span style={{ marginLeft: '8px', background: '#c0392b', color: 'white', borderRadius: '10px', padding: '1px 7px', fontSize: '11px', fontWeight: '700' }}>
                  {stats.activeAlerts > 100 ? '100+' : stats.activeAlerts}
                </span>
              )}
            </li>
            {(isAdmin || isDataAdmin) && (
              <li className={`sidebar-item ${activePage === 'documents' ? 'active' : ''}`} onClick={() => setActivePage('documents')}>
                Dokumenti
              </li>
            )}
            <li className={`sidebar-item ${activePage === 'importlogs' ? 'active' : ''}`} onClick={() => setActivePage('importlogs')}>
              Import logovi
            </li>
          </ul>
        </nav>
        <div className="sidebar-footer">
          <button className="logout-btn" onClick={() => {
            localStorage.clear()
            window.location.href = '/login'
          }}>Odjava</button>
        </div>
      </aside>

      <main className="admin-main">
        <div className="admin-topbar">
          <h1 className="admin-page-title">
            {activePage === 'dashboard' && 'Dashboard'}
            {activePage === 'validation' && 'Validacija mjerenja'}
            {activePage === 'stations' && 'Postaje'}
            {activePage === 'statistics' && 'Statistike'}
            {activePage === 'users' && 'Korisnici'}
            {activePage === 'reports' && 'Izvještaji'}
            {activePage === 'alerts' && 'Alarmi'}
            {activePage === 'documents' && 'Dokumenti'}
          </h1>
          <span className="admin-user">{user.name || 'Admin'} — {user.role || ''}</span>
        </div>

        {activePage === 'dashboard' && (
          <>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '12px' }}>
              <span style={{ fontSize: '12px', color: '#888' }}>
                {lastUpdated ? `Posljednje ažuriranje: ${lastUpdated}` : ''}
              </span>
              <span style={{ fontSize: '12px', color: '#888' }}>Auto-refresh: svakih 5 min</span>
            </div>

            <div className="stats-grid">
            <div className="stat-card" onClick={() => setActivePage('stations')} style={{ cursor: 'pointer' }}
              onMouseEnter={e => e.currentTarget.style.filter = 'brightness(0.95)'}
              onMouseLeave={e => e.currentTarget.style.filter = 'brightness(1)'}>
              <span className="stat-label">Aktivne postaje</span>
              <span className="stat-value">{loadingStats ? '...' : stats.activeStations}</span>
            </div>
            <div className="stat-card" onClick={() => setActivePage('validation')} style={{ cursor: 'pointer' }}
              onMouseEnter={e => e.currentTarget.style.filter = 'brightness(0.95)'}
              onMouseLeave={e => e.currentTarget.style.filter = 'brightness(1)'}>
              <span className="stat-label">Pending mjerenja</span>
              <span className="stat-value pending">{loadingStats ? '...' : stats.pendingMeasurements}</span>
            </div>
            <div className="stat-card" onClick={() => setActivePage('alerts')} style={{ cursor: 'pointer' }}
              onMouseEnter={e => e.currentTarget.style.filter = 'brightness(0.95)'}
              onMouseLeave={e => e.currentTarget.style.filter = 'brightness(1)'}>
              <span className="stat-label">Alarmi</span>
              <span className="stat-value danger">{loadingStats ? '...' : stats.activeAlerts}</span>
            </div>
            <div className="stat-card" onClick={() => setActivePage('users')} style={{ cursor: 'pointer' }}
              onMouseEnter={e => e.currentTarget.style.filter = 'brightness(0.95)'}
              onMouseLeave={e => e.currentTarget.style.filter = 'brightness(1)'}>
              <span className="stat-label">Korisnici</span>
              <span className="stat-value">{loadingStats ? '...' : stats.users}</span>
            </div>
          </div>

            <div className="admin-sections">
              <div className="admin-card">
                <h2 className="card-title">Posljednja mjerenja — na čekanju</h2>
                {loadingStats ? <p>Učitavanje...</p> : (
                  <table className="admin-table">
                    <thead>
                      <tr>
                        <th>Postaja</th>
                        <th>Polutant</th>
                        <th>Vrijednost</th>
                        <th>Timestamp</th>
                        <th>Status</th>
                      </tr>
                    </thead>
                    <tbody>
                      {recentMeasurements.length === 0 ? (
                        <tr><td colSpan={5} style={{ textAlign: 'center', color: '#888' }}>Nema pending mjerenja</td></tr>
                      ) : recentMeasurements.map(m => (
                        <tr key={m.measurement_id}>
                          <td>{m.stations?.station_name ?? '—'}</td>
                          <td>{m.pollutants?.name ?? '—'}</td>
                          <td>{m.value} {m.pollutants?.unit ?? ''}</td>
                          <td>{new Date(m.timestamp).toLocaleString('bs-BA')}</td>
                          <td><span className="badge pending">Pending</span></td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )}
              </div>

              <div className="admin-card">
                <h2 className="card-title">Aktivni alarmi</h2>
                {loadingStats ? <p>Učitavanje...</p> : (
                  <ul className="alerts-list">
                    {recentAlerts.length === 0 ? (
                      <li style={{ color: '#888', fontSize: '13px' }}>Nema aktivnih alarma ✅</li>
                    ) : recentAlerts.map(a => (
                      <li key={a.alert_id} className={`alert-item ${a.alert_level}`}>
                        <span className="alert-level">{a.alert_level.toUpperCase()}</span>
                        <span className="alert-msg">{a.stations?.station_name}: {a.message}</span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </div>
          </>
        )}

        {activePage === 'validation' && <ValidationTable />}
        {activePage === 'stations' && <StationManagement />}
        {activePage === 'statistics' && <StatisticsCharts />}
        {activePage === 'users' && <UserManagement />}
        {activePage === 'reports' && <ReportsPanel />}
        {activePage === 'alerts' && <AlertsPanel />}
        {activePage === 'documents' && <DocumentsManagement />}
        {activePage === 'importlogs' && <ImportLogs />}
      </main>
    </div>
  )
}

export default AdminDashboard