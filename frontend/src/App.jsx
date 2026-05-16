import { HashRouter, Routes, Route, Navigate } from 'react-router-dom'
import Navbar from './components/Navbar.jsx'
import Home from './components/Home.jsx'
import PrivateRoute from './components/PrivateRoute.jsx'
import AdminDashboard from './components/admin/AdminDashboard.jsx'
import Login from './components/Login.jsx'
import Mreze from './pages/Mreze.jsx'
import Podaci from './pages/Podaci.jsx'
import Obavijesti from './pages/Obavijesti.jsx'
import Dokumenti from './pages/Dokumenti.jsx'
<<<<<<< HEAD
=======
import Prognoza from './pages/Prognoza.jsx'
>>>>>>> 97ac83c09320221a00798467fe32ec5030356458
import './App.css'

function App() {
  return (
    <HashRouter>
      <div className="app">
        <Navbar />
        <main className="main-content">
          <Routes>
            <Route path="/" element={<Home />} />
            <Route path="/mreze" element={<Mreze />} />
            <Route path="/podaci" element={<Podaci />} />
            <Route path="/obavijesti" element={<Obavijesti />} />
<<<<<<< HEAD
=======
            <Route path="/prognoza"   element={<Prognoza />}   />

>>>>>>> 97ac83c09320221a00798467fe32ec5030356458
            <Route path="/dokumenti" element={<Dokumenti />} />
            <Route path="/login" element={<Login />} />
            <Route path="/unauthorized" element={<div>Nemate pristup.</div>} />
            <Route
              path="/admin/*"
              element={
<<<<<<< HEAD
                <PrivateRoute allowedRoles={['admin', 'scientist', 'worker']}>
=======
                <PrivateRoute allowedRoles={['admin', 'data_admin', 'station_manager', 'verifier', 'authority']}>
>>>>>>> 97ac83c09320221a00798467fe32ec5030356458
                  <AdminDashboard />
                </PrivateRoute>
              }
            />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </main>
      </div>
    </HashRouter>
  )
}

export default App