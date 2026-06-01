import { HashRouter, Routes, Route, Navigate, useLocation } from 'react-router-dom'
import Navbar from './components/Navbar.jsx'
import Home from './components/Home.jsx'
import PrivateRoute from './components/PrivateRoute.jsx'
import AdminDashboard from './components/admin/AdminDashboard.jsx'
import Login from './components/Login.jsx'
import Mreze from './pages/Mreze.jsx'
import Podaci from './pages/Podaci.jsx'
import Obavijesti from './pages/Obavijesti.jsx'
import Dokumenti from './pages/Dokumenti.jsx'
import Prognoza from './pages/Prognoza.jsx'
import Kontakt from './pages/Kontakt.jsx'
import './App.css'

function AppContent() {
  const location = useLocation()
  const isAdmin = location.pathname.startsWith('/admin')
  return (
    <div className="app">
      <Navbar />
      <main className={isAdmin ? 'main-content main-content--admin' : 'main-content'}>
        <Routes>
            <Route path="/" element={<Home />} />
            <Route path="/mreze" element={<Mreze />} />
            <Route path="/podaci" element={<Podaci />} />
            <Route path="/obavijesti" element={<Obavijesti />} />
            <Route path="/prognoza"   element={<Prognoza />}   />

            <Route path="/kontakt" element={<Kontakt />} />
            <Route path="/dokumenti" element={<Dokumenti />} />
            <Route path="/login" element={<Login />} />
            <Route path="/unauthorized" element={<div>Nemate pristup.</div>} />
            <Route
              path="/admin/*"
              element={
                <PrivateRoute allowedRoles={['admin', 'data_admin', 'station_manager', 'verifier', 'authority']}>
                  <AdminDashboard />
                </PrivateRoute>
              }
            />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </main>
      </div>
  )
}

function App() {
  return (
    <HashRouter>
      <AppContent />
    </HashRouter>
  )
}

export default App