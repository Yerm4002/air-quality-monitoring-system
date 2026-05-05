/*import { Routes, Route, Navigate } from 'react-router-dom'
import Navbar from './components/Navbar.jsx'
import Home from './components/Home.jsx'
import PrivateRoute from './components/PrivateRoute.jsx'
import AdminDashboard from './components/admin/AdminDashboard.jsx'
import Login from './components/Login.jsx'
import './App.css'

function App() {
  return (
    <div className="app">
      <Navbar />
      <main className="main-content">
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/login" element={<Login />} />
          <Route path="/unauthorized" element={<div>Nemate pristup.</div>} />
          <Route
            path="/admin/*"
            element={
              <PrivateRoute allowedRoles={['admin', 'scientist', 'worker']}>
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

export default App */

import { HashRouter, Routes, Route, Navigate } from 'react-router-dom'
import Navbar from './components/Navbar.jsx'
import Home from './components/Home.jsx'
import PrivateRoute from './components/PrivateRoute.jsx'
import AdminDashboard from './components/admin/AdminDashboard.jsx'
import Login from './components/Login.jsx'
import './App.css'

function App() {
  return (
    <HashRouter>
      <div className="app">
        <Navbar />
        <main className="main-content">
          <Routes>
            <Route path="/" element={<Home />} />
            <Route path="/login" element={<Login />} />
            <Route path="/unauthorized" element={<div>Nemate pristup.</div>} />
            <Route
              path="/admin/*"
              element={
                <PrivateRoute allowedRoles={['admin', 'scientist', 'worker']}>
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