import { useMemo } from 'react'
import {
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ReferenceArea,
  PieChart,
  Pie,
  Cell,
  Legend,
} from 'recharts'
import { AQI_INFO } from './StationCard.jsx'
import './StationPanel.css'

const POLLUTANT_COLORS = {
  pm10: '#e74c3c',
  pm25: '#e67e22',
  no2: '#8e44ad',
  o3: '#2980b9',
  so2: '#27ae60',
  co: '#7f8c8d',
}

function seededRand(seed) {
  const x = Math.sin(seed) * 10000
  return x - Math.floor(x)
}

function generateWeekData(station) {
  const points = 42
  return Array.from({ length: points }, (_, i) => {
    const date = new Date(Date.now() - (points - i) * 4 * 60 * 60 * 1000)
    const label = date.toLocaleDateString('bs-BA', { day: 'numeric', month: 'numeric' })
    const vary = (base, seedOffset) =>
      Math.max(0, Math.round(base * (0.4 + seededRand(station.id * 7 + i + seedOffset) * 1.4)))
    return {
      time: i % 6 === 0 ? label : '',
      fullTime: label,
      o3:  vary(station.o3,  1),
      no2: vary(station.no2, 2),
      so2: vary(station.so2, 3),
    }
  })
}

const AQI_BANDS = [
  { y1: 0,   y2: 25,  fill: '#50f0e6' },
  { y1: 25,  y2: 50,  fill: '#50ccaa' },
  { y1: 50,  y2: 100, fill: '#f0e641' },
  { y1: 100, y2: 150, fill: '#ff5050' },
  { y1: 150, y2: 300, fill: '#960032' },
]

const PIE_DATA_KEYS = [
  { key: 'pm10',  label: 'PM10'  },
  { key: 'pm25',  label: 'PM2.5' },
  { key: 'no2',   label: 'NO₂'   },
  { key: 'o3',    label: 'O₃'    },
  { key: 'so2',   label: 'SO₂'   },
  { key: 'co',    label: 'CO'    },
]

function CustomLegend() {
  return (
    <div className="chart-legend">
      <span><svg width="20" height="10"><line x1="0" y1="5" x2="20" y2="5" stroke="#111" strokeWidth="2"/></svg> O₃</span>
      <span><svg width="20" height="10"><line x1="0" y1="5" x2="20" y2="5" stroke="#111" strokeWidth="2" strokeDasharray="4 3"/></svg> NO₂</span>
      <span><svg width="20" height="10"><line x1="0" y1="5" x2="20" y2="5" stroke="#111" strokeWidth="2" strokeDasharray="8 3"/></svg> SO₂</span>
    </div>
  )
}

function StationPanel({ station, onClose }) {
  const chartData = useMemo(() => generateWeekData(station), [station.id])
  const aqi = AQI_INFO[station.aqi] ?? AQI_INFO[0]

  const pieData = PIE_DATA_KEYS.map(({ key, label }) => ({
    name: label,
    value: station[key] ?? 0,
    color: POLLUTANT_COLORS[key],
  })).filter(d => d.value > 0)

  return (
    <div className="station-panel">
      <div className="panel-header">
        <div className="panel-header-left">
          <span className="panel-station-name">{station.name}</span>
          <span
            className="panel-aqi-badge"
            style={{ background: aqi.color, color: aqi.textColor }}
          >
            {aqi.label}
          </span>
        </div>
        <button className="panel-close" onClick={onClose}>✕</button>
      </div>

      <div className="panel-body">
        <div className="panel-readings">
          {PIE_DATA_KEYS.map(({ key, label }) => (
            <div key={key} className="reading-item">
              <span className="reading-dot" style={{ background: POLLUTANT_COLORS[key] }} />
              <span className="reading-label">{label}</span>
              <span className="reading-value">
                {station[key]} {key === 'co' ? 'mg/m³' : 'µg/m³'}
              </span>
            </div>
          ))}
        </div>

        <div className="panel-section">
          <h3 className="panel-section-title">Posljednjih tjedan dana</h3>
          <CustomLegend />
          <ResponsiveContainer width="100%" height={200}>
            <LineChart data={chartData} margin={{ top: 4, right: 16, left: -10, bottom: 0 }}>
              {AQI_BANDS.map((band) => (
                <ReferenceArea
                  key={band.y1}
                  y1={band.y1}
                  y2={band.y2}
                  fill={band.fill}
                  fillOpacity={0.35}
                  strokeOpacity={0}
                />
              ))}
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(0,0,0,0.08)" vertical={false} />
              <XAxis dataKey="time" tick={{ fontSize: 10 }} interval={0} />
              <YAxis tick={{ fontSize: 10 }} domain={[0, 'auto']} />
              <Tooltip
                formatter={(val, name) => [`${val} µg/m³`, name]}
                labelFormatter={(_, payload) => payload?.[0]?.payload?.fullTime ?? ''}
                contentStyle={{ fontSize: '0.78rem' }}
              />
              <Line type="monotone" dataKey="o3"  stroke="#111" strokeWidth={2}   dot={false} name="O₃"  />
              <Line type="monotone" dataKey="no2" stroke="#111" strokeWidth={1.5} dot={false} name="NO₂" strokeDasharray="5 3" />
              <Line type="monotone" dataKey="so2" stroke="#111" strokeWidth={1.5} dot={false} name="SO₂" strokeDasharray="9 3" />
            </LineChart>
          </ResponsiveContainer>
        </div>

        <div className="panel-section">
          <h3 className="panel-section-title">Raspodjela onečišćivača</h3>
          <ResponsiveContainer width="100%" height={220}>
            <PieChart>
              <Pie
                data={pieData}
                cx="50%"
                cy="50%"
                innerRadius={50}
                outerRadius={85}
                paddingAngle={3}
                dataKey="value"
              >
                {pieData.map((entry) => (
                  <Cell key={entry.name} fill={entry.color} />
                ))}
              </Pie>
              <Tooltip
                formatter={(val, name) => [`${val} µg/m³`, name]}
                contentStyle={{ fontSize: '0.78rem' }}
              />
              <Legend
                iconType="circle"
                iconSize={10}
                formatter={(value) => <span style={{ fontSize: '0.78rem' }}>{value}</span>}
              />
            </PieChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  )
}

export default StationPanel
