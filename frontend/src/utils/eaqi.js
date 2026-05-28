// BiH/FBiH Indeks kvaliteta zraka — 6 kategorija prema važećim pravilnicima
// Metodologija: EPA sub-index linearna interpolacija (ista kao Eko Akcija BiH)

// Concentration breakpoints [lo, hi] per AQI band [0-50, 51-100, 101-150, 151-200, 201-300, 301-500]
const BP = {
  pm25: [[0, 12.0], [12.1, 35.4], [35.5, 55.4], [55.5, 150.4], [150.5, 250.4], [250.5, 500.4]],
  pm10: [[0, 54],   [55, 154],    [155, 254],    [255, 354],    [355, 424],     [425, 604]],
  no2:  [[0, 100],  [101, 189],   [190, 677],    [678, 1221],   [1222, 2349],   [2350, 3853]],
  o3:   [[0, 118],  [119, 157],   [158, 197],    [198, 236],    [237, 393],     [394, 785]],
  so2:  [[0, 91],   [92, 196],    [197, 484],    [485, 795],    [796, 1579],    [1580, 2630]],
  co:   [[0, 4.4],  [4.5, 9.4],   [9.5, 12.4],   [12.5, 15.4], [15.5, 30.4],  [30.5, 50.4]],
}

const AQI_RANGES = [[0, 50], [51, 100], [101, 150], [151, 200], [201, 300], [301, 500]]

function subAQI(value, key) {
  if (value == null || value < 0) return null
  const bps = BP[key]
  if (!bps) return null
  for (let i = 0; i < bps.length; i++) {
    const [cLo, cHi] = bps[i]
    if (value <= cHi || i === bps.length - 1) {
      const [aLo, aHi] = AQI_RANGES[i]
      const cLoBand = i === 0 ? 0 : bps[i][0]
      return Math.round(((aHi - aLo) / (cHi - cLoBand)) * (value - cLoBand) + aLo)
    }
  }
  return 500
}

export function calculateAQI(station) {
  const values = [
    subAQI(station.pm25, 'pm25'),
    subAQI(station.pm10, 'pm10'),
    subAQI(station.no2,  'no2'),
    subAQI(station.o3,   'o3'),
    subAQI(station.so2,  'so2'),
    subAQI(station.co,   'co'),
  ].filter(v => v != null)
  return values.length ? Math.max(...values) : null
}

function aqiCategory(aqi) {
  if (aqi == null) return 0
  if (aqi <= 50)  return 1
  if (aqi <= 100) return 2
  if (aqi <= 150) return 3
  if (aqi <= 200) return 4
  if (aqi <= 300) return 5
  return 6
}

export const AQI_INFO = {
  0: { label: 'Nema podataka',                color: '#aaaaaa', textColor: '#fff' },
  1: { label: 'Dobar',                        color: '#00e400', textColor: '#000' },
  2: { label: 'Umjereno zagađen',             color: '#ffff00', textColor: '#000' },
  3: { label: 'Nezdrav za osjetljive grupe',  color: '#ff7e00', textColor: '#000' },
  4: { label: 'Nezdrav',                      color: '#ff0000', textColor: '#fff' },
  5: { label: 'Vrlo nezdrav',                 color: '#8f3f97', textColor: '#fff' },
  6: { label: 'Opasan',                       color: '#7e0023', textColor: '#fff' },
}

// Backward-compatible helpers
export function calculateEAQI(station) {
  return aqiCategory(calculateAQI(station))
}

export function getAQIInfo(station) {
  const aqi = calculateAQI(station)
  const cat = aqiCategory(aqi)
  return { ...(AQI_INFO[cat] ?? AQI_INFO[0]), aqi }
}
