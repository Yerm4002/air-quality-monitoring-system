import { BrowserRouter, Routes, Route } from 'react-router-dom'
import Navbar from './components/Navbar.jsx'
import Home from './components/Home.jsx'
import Mreze from './pages/Mreze.jsx'
import Podaci from './pages/Podaci.jsx'
import Obavijesti from './pages/Obavijesti.jsx'
import Dokumenti from './pages/Dokumenti.jsx'
import Prognoza from './pages/Prognoza.jsx'
import Login from './pages/Login.jsx'
import './App.css'

function App() {
  return (
    <BrowserRouter>
      <div className="app">
        <Navbar />
        <main className="main-content">
          <Routes>
            <Route path="/"           element={<Home />}       />
            <Route path="/mreze"      element={<Mreze />}      />
            <Route path="/podaci"     element={<Podaci />}     />
            <Route path="/obavijesti" element={<Obavijesti />} />
            <Route path="/dokumenti"  element={<Dokumenti />}  />
            <Route path="/prognoza"   element={<Prognoza />}   />
            <Route path="/login"      element={<Login />}      />
          </Routes>
        </main>
      </div>
    </BrowserRouter>
  )
}

export default App
