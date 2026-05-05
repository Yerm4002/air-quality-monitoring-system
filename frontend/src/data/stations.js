export const STATIONS = [
  { id: 1,  name: 'Zenica - Centar',   zone: 'Zenica',      networkId: 1, pm10: 68,  pm25: 42, no2: 35, o3: 12, so2: 28,  co: 0.8, updated: '14:00', status: 'active',      lat: 44.2036, lng: 17.9078 },
  { id: 2,  name: 'Zenica - BH Steel', zone: 'Zenica',      networkId: 3, pm10: 124, pm25: 89, no2: 78, o3: 8,  so2: 145, co: 2.1, updated: '14:00', status: 'active',      lat: 44.1880, lng: 17.9320 },
  { id: 3,  name: 'Kakanj - Centar',   zone: 'Kakanj',      networkId: 1, pm10: 72,  pm25: 48, no2: 29, o3: 18, so2: 52,  co: 0.9, updated: '14:00', status: 'active',      lat: 44.1333, lng: 18.1167 },
  { id: 4,  name: 'Kakanj - TE Kakanj',zone: 'Kakanj',      networkId: 3, pm10: 98,  pm25: 67, no2: 45, o3: 6,  so2: 187, co: 1.4, updated: '14:00', status: 'active',      lat: 44.1180, lng: 18.1380 },
  { id: 5,  name: 'Doboj - Centar',    zone: 'Doboj',       networkId: 2, pm10: 45,  pm25: 28, no2: 22, o3: 35, so2: 12,  co: 0.5, updated: '14:00', status: 'active',      lat: 44.7308, lng: 18.0842 },
  { id: 6,  name: 'Zavidovići',        zone: 'Zavidovići',  networkId: 2, pm10: 28,  pm25: 18, no2: 15, o3: 42, so2: 8,   co: 0.3, updated: '14:00', status: 'active',      lat: 44.4442, lng: 18.1503 },
  { id: 7,  name: 'Žepče',             zone: 'Žepče',       networkId: 2, pm10: 31,  pm25: 21, no2: 18, o3: 38, so2: 11,  co: 0.4, updated: '14:00', status: 'maintenance', lat: 44.4253, lng: 18.0464 },
  { id: 8,  name: 'Maglaj',            zone: 'Maglaj',      networkId: 2, pm10: 18,  pm25: 11, no2: 9,  o3: 55, so2: 5,   co: 0.2, updated: '14:00', status: 'active',      lat: 44.5531, lng: 18.0975 },
  { id: 9,  name: 'Tešanj',            zone: 'Tešanj',      networkId: 2, pm10: 15,  pm25: 9,  no2: 7,  o3: 60, so2: 4,   co: 0.1, updated: '14:00', status: 'active',      lat: 44.6183, lng: 17.9833 },
  { id: 10, name: 'Visoko',            zone: 'Visoko',      networkId: 1, pm10: 52,  pm25: 34, no2: 27, o3: 22, so2: 18,  co: 0.6, updated: '14:00', status: 'inactive',    lat: 43.9917, lng: 18.1786 },
]

export const NETWORKS = [
  { id: 1, name: 'Kantonalna mreža ZDK',    abbr: 'KM-ZDK', type: 'kantonalna',   manager: 'Kantonalna uprava ZDK',  contact: 'info@zdk.gov.ba'       },
  { id: 2, name: 'Lokalna mreža ZDK',       abbr: 'LM-ZDK', type: 'lokalna',      manager: 'Lokalne općine ZDK',     contact: 'okolis@zdk.gov.ba'      },
  { id: 3, name: 'Industrijska mreža',      abbr: 'IM-ZDK', type: 'industrijska', manager: 'Industrijska postrojenja', contact: 'ekologija@bhsteel.ba'  },
]
