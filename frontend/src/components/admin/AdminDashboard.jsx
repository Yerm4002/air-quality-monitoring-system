import './AdminDashboard.css'
import { useState } from 'react'
import ValidationTable from './ValidationTable.jsx'
import StationManagement from './StationManagement.jsx'
import AlertsPanel from './AlertsPanel.jsx'
import StatisticsCharts from './StatisticsCharts.jsx'
import UserManagement from './UserManagement.jsx'
import DocumentsManagement from './DocumentsManagement.jsx'

function AdminDashboard() {
  const [activePage, setActivePage] = useState('dashboard')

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
            <li className={`sidebar-item ${activePage === 'dashboard' ? 'active' : ''}`} onClick={() => setActivePage('dashboard')}>Dashboard</li>
            <li className={`sidebar-item ${activePage === 'validation' ? 'active' : ''}`} onClick={() => setActivePage('validation')}>Validacija mjerenja</li>
            <li className={`sidebar-item ${activePage === 'stations' ? 'active' : ''}`} onClick={() => setActivePage('stations')}>Postaje</li>
            <li className={`sidebar-item ${activePage === 'statistics' ? 'active' : ''}`} onClick={() => setActivePage('statistics')}>Statistike</li>
            <li className={`sidebar-item ${activePage === 'users' ? 'active' : ''}`} onClick={() => setActivePage('users')}>Korisnici</li>
            <li className={`sidebar-item ${activePage === 'reports' ? 'active' : ''}`} onClick={() => setActivePage('reports')}>Izvještaji</li>
            <li className={`sidebar-item ${activePage === 'alerts' ? 'active' : ''}`} onClick={() => setActivePage('alerts')}>Alarmi</li>
            <li className={`sidebar-item ${activePage === 'documents' ? 'active' : ''}`} onClick={() => setActivePage('documents')}>Dokumenti</li>
          </ul>
        </nav>
        <div className="sidebar-footer">
          <button className="logout-btn">Odjava</button>
        </div>
      </aside>

      <main className="admin-main">
        <div className="admin-topbar">
          <h1 className="admin-page-title">
            {activePage === 'dashboard' && 'Dashboard'}
            {activePage === 'validation' && 'Validacija mjerenja'}
            {activePage === 'stations' && 'Postaje'}
            {activePage === 'statistics' && 'Statistike'}
            {activePage === 'statistics' && <StatisticsCharts />}
            {activePage === 'users' && 'Korisnici'}
            {activePage === 'reports' && 'Izvještaji'}
            {activePage === 'alerts' && 'Alarmi'}
            {activePage === 'documents' && 'Dokumenti'}
          </h1>
          <span className="admin-user">Admin korisnik</span>
        </div>

        {activePage === 'dashboard' && (
          <>
            <div className="stats-grid">
              <div className="stat-card">
                <span className="stat-label">Aktivne postaje</span>
                <span className="stat-value">10</span>
              </div>
              <div className="stat-card">
                <span className="stat-label">Pending mjerenja</span>
                <span className="stat-value pending">24</span>
              </div>
              <div className="stat-card">
                <span className="stat-label">Aktivni alarmi</span>
                <span className="stat-value danger">3</span>
              </div>
              <div className="stat-card">
                <span className="stat-label">Korisnici</span>
                <span className="stat-value">8</span>
              </div>
            </div>

            <div className="admin-sections">
              <div className="admin-card">
                <h2 className="card-title">Posljednja mjerenja — na čekanju</h2>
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
                    <tr>
                      <td>Zenica - Centar</td>
                      <td>PM2.5</td>
                      <td className="anomaly">120 µg/m³</td>
                      <td>2025-05-04 13:00</td>
                      <td><span className="badge pending">Pending</span></td>
                    </tr>
                    <tr>
                      <td>Kakanj - TE Kakanj</td>
                      <td>SO2</td>
                      <td>187 µg/m³</td>
                      <td>2025-05-04 13:00</td>
                      <td><span className="badge pending">Pending</span></td>
                    </tr>
                    <tr>
                      <td>Zenica - BH Steel</td>
                      <td>NO2</td>
                      <td>78 µg/m³</td>
                      <td>2025-05-04 13:00</td>
                      <td><span className="badge pending">Pending</span></td>
                    </tr>
                  </tbody>
                </table>
              </div>

              <div className="admin-card">
                <h2 className="card-title">Aktivni alarmi</h2>
                <ul className="alerts-list">
                  <li className="alert-item critical">
                    <span className="alert-level">KRITIČNO</span>
                    <span className="alert-msg">Zenica - BH Steel: PM2.5 premašio granicu (89 µg/m³)</span>
                  </li>
                  <li className="alert-item high">
                    <span className="alert-level">VISOKO</span>
                    <span className="alert-msg">Kakanj - TE Kakanj: SO2 premašio granicu (187 µg/m³)</span>
                  </li>
                  <li className="alert-item medium">
                    <span className="alert-level">SREDNJE</span>
                    <span className="alert-msg">Zenica - Centar: PM10 povišen (68 µg/m³)</span>
                  </li>
                </ul>
              </div>
            </div>
          </>
        )}

        {activePage === 'validation' && <ValidationTable />}
        {activePage === 'stations' && <StationManagement />}
        {activePage === 'users' && <UserManagement />}
        {activePage === 'reports' && <div>Izvještaji (TODO)</div>}
        {activePage === 'alerts' && <AlertsPanel />}
        {activePage === 'documents' && <DocumentsManagement />}
      </main>
    </div>
  )
}

export default AdminDashboard
