import Navbar from './components/Navbar.jsx'
import Home from './components/Home.jsx'
import './App.css'

function App() {
  return (
    <div className="app">
      <Navbar />
      <main className="main-content">
        <Home />
      </main>
    </div>
  )
}

export default App
