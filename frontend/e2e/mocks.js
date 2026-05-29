// Zajednički mock podaci za sve testove

export const MOCK_STATIONS = {
  stations: [
    {
      station_id: 1, station_name: 'Zenica - Centar',
      city: 'Zenica', latitude: '44.2036', longitude: '17.9078', status: 'active',
    },
    {
      station_id: 2, station_name: 'Kakanj - Centar',
      city: 'Kakanj', latitude: '44.1333', longitude: '18.1167', status: 'active',
    },
  ],
}

export const MOCK_READINGS = {
  readings: [
    {
      station_id: 1, value: '45.2', timestamp: new Date().toISOString(),
      pollutants: { name: 'PM10' },
    },
    {
      station_id: 1, value: '18.5', timestamp: new Date().toISOString(),
      pollutants: { name: 'PM2.5' },
    },
    {
      station_id: 1, value: '32.1', timestamp: new Date().toISOString(),
      pollutants: { name: 'NO2' },
    },
  ],
}

export const MOCK_MEASUREMENTS = {
  measurements: Array.from({ length: 12 }, (_, i) => ({
    station_id: 1,
    value: (20 + i * 2).toString(),
    timestamp: new Date(Date.now() - i * 3600000).toISOString(),
    pollutants: { name: 'PM10' },
  })),
}

export const MOCK_DAILY_STATS = {
  statistics: Array.from({ length: 30 }, (_, i) => {
    const d = new Date()
    d.setDate(d.getDate() - i)
    return {
      date: d.toISOString().split('T')[0],
      daily_average: (25 + Math.sin(i) * 10).toFixed(2),
      daily_min: '15.00',
      daily_max: '55.00',
      exceedance_count: i % 5 === 0 ? 2 : 0,
    }
  }),
}

export const MOCK_MONTHLY_STATS = {
  statistics: Array.from({ length: 12 }, (_, i) => ({
    year: 2025,
    month: i + 1,
    monthly_average: (20 + i * 1.5).toFixed(2),
    monthly_min: '10.00',
    monthly_max: '60.00',
  })),
}

export const MOCK_YEARLY_STATS = {
  statistics: [
    { year: 2024, yearly_average: 28.5, yearly_min: 5.2, yearly_max: 98.3, months_count: 12 },
    { year: 2025, yearly_average: 26.1, yearly_min: 4.8, yearly_max: 87.6, months_count: 12 },
  ],
}

export const MOCK_ALERTS = {
  alerts: [
    {
      alert_id: 1,
      alert_level: 'high',
      message: 'PM10 koncentracija iznosi 87.45 µg/m³, što premašuje graničnu vrijednost.',
      created_at: new Date().toISOString(),
      is_resolved: false,
      stations: { station_name: 'Zenica - Centar' },
      pollutants: { name: 'PM10' },
    },
    {
      alert_id: 2,
      alert_level: 'medium',
      message: 'NO2 koncentracija iznosi 45.123456 µg/m³.',
      created_at: new Date(Date.now() - 86400000).toISOString(),
      is_resolved: true,
      stations: { station_name: 'Kakanj - Centar' },
      pollutants: { name: 'NO2' },
    },
  ],
}

export const MOCK_DOCUMENTS = {
  documents: [
    {
      document_id: 1,
      title: 'Godišnji izvještaj 2024',
      category: 'izvjestaji',
      file_url: 'https://example.com/doc.pdf',
      file_name: 'izvjestaj_2024.pdf',
      file_size: '2.4 MB',
      created_at: new Date().toISOString(),
    },
    {
      document_id: 2,
      title: 'Akcijski plan zaštite zraka',
      category: 'planovi',
      file_url: 'https://example.com/plan.pdf',
      file_name: 'akcijski_plan.pdf',
      file_size: '1.1 MB',
      created_at: new Date().toISOString(),
    },
  ],
}

export const MOCK_POLLUTANTS = {
  pollutants: [
    { pollutant_id: 1, name: 'PM10',  limit_value: '50'  },
    { pollutant_id: 2, name: 'PM2.5', limit_value: '25'  },
    { pollutant_id: 3, name: 'NO2',   limit_value: '40'  },
    { pollutant_id: 4, name: 'O3',    limit_value: '120' },
    { pollutant_id: 5, name: 'SO2',   limit_value: '125' },
    { pollutant_id: 6, name: 'CO',    limit_value: '10'  },
  ],
}

// Postavi sve API mockove za datu stranicu
export async function setupMocks(page) {
  await page.route('**/api/public/stations',     r => r.fulfill({ json: MOCK_STATIONS }))
  await page.route('**/api/public/latest-readings**', r => r.fulfill({ json: MOCK_READINGS }))
  await page.route('**/api/public/measurements/**',   r => r.fulfill({ json: MOCK_MEASUREMENTS }))
  await page.route('**/api/public/statistics/daily**',   r => r.fulfill({ json: MOCK_DAILY_STATS }))
  await page.route('**/api/public/statistics/monthly**', r => r.fulfill({ json: MOCK_MONTHLY_STATS }))
  await page.route('**/api/public/statistics/yearly**',  r => r.fulfill({ json: MOCK_YEARLY_STATS }))
  await page.route('**/api/public/alerts',       r => r.fulfill({ json: MOCK_ALERTS }))
  await page.route('**/api/public/documents',    r => r.fulfill({ json: MOCK_DOCUMENTS }))
  await page.route('**/api/public/aqi',          r => r.fulfill({ json: { aqi: [] } }))
  await page.route('**/api/pollutants',          r => r.fulfill({ json: MOCK_POLLUTANTS }))
}
