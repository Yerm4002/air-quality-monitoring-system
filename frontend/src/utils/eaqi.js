const THRESHOLDS = {
  pm25: [0, 10, 20, 25, 50, 75, 800],
  pm10: [0, 20, 40, 50, 100, 150, 1200],
  no2:  [0, 40, 90, 120, 230, 340, 10000],
  o3:   [0, 50, 100, 130, 240, 380, 800],
  so2:  [0, 100, 200, 350, 500, 750, 1250],
}

export const AQI_INFO = {
  1: { label: 'Dobro',          color: '#50f0e6', textColor: '#000' },
  2: { label: 'Prihvatljivo',   color: '#50ccaa', textColor: '#000' },
  3: { label: 'Umjereno',       color: '#f0e641', textColor: '#000' },
  4: { label: 'Loše',           color: '#ff5050', textColor: '#fff' },
  5: { label: 'Jako loše',      color: '#960032', textColor: '#fff' },
  6: { label: 'Izuzetno loše',  color: '#7d2181', textColor: '#fff' },
  0: { label: 'Nema podataka',  color: '#aaaaaa', textColor: '#fff' },
}

function pollutantLevel(value, key) {
  const t = THRESHOLDS[key]
  if (!t || value == null) return 0
  for (let i = t.length - 2; i >= 0; i--) {
    if (value > t[i]) return i + 1
  }
  return 1
}

export function calculateEAQI(station) {
  const level = Math.max(
    pollutantLevel(station.pm25, 'pm25'),
    pollutantLevel(station.pm10, 'pm10'),
    pollutantLevel(station.no2,  'no2'),
    pollutantLevel(station.o3,   'o3'),
    pollutantLevel(station.so2,  'so2'),
  )
  return level || 0
}

export function getAQIInfo(station) {
  return AQI_INFO[calculateEAQI(station)] ?? AQI_INFO[0]
}
