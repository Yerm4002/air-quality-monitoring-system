const express = require('express');
const cors = require('cors');
require('dotenv').config();

// Route modules
const authRoutes = require('./src/routes/auth');
const stationRoutes = require('./src/routes/stations');
const measurementRoutes = require('./src/routes/measurements');
const pollutantRoutes = require('./src/routes/pollutants');
const alertRoutes = require('./src/routes/alerts');
const publicRoutes = require('./src/routes/public');
const forecastRoutes = require('./src/routes/forecast');
const statisticsRoutes = require('./src/routes/statistics');
const reportsRoutes = require('./src/routes/reports');
const userRoutes = require('./src/routes/users');
const documentsRoutes = require('./src/routes/documents');
const networksRoutes = require('./src/routes/networks');
const importLogsRoutes = require('./src/routes/importLogs');

const startLatestReadingsCollector = require('./src/services/latestReadingsCollector');

const app = express();
const ALLOWED_ORIGINS = process.env.CORS_ORIGINS
  ? process.env.CORS_ORIGINS.split(',').map(o => o.trim())
  : ['http://localhost:5173', 'http://localhost:5174', 'http://localhost:5175']
app.use(cors({ origin: ALLOWED_ORIGINS, credentials: true }));
app.use(express.json({ limit: '50mb' }));
app.use(express.urlencoded({ extended: true, limit: '50mb' }));

// Log every incoming request method and URL
app.use((req, res, next) => {
  console.log(`${req.method} ${req.url}`);
  next();
});

app.get('/', (req, res) => {
  res.json({ message: 'ISKZ API radi!' });
});

// Mount all API route groups
app.use('/api/auth', authRoutes);
app.use('/api/stations', stationRoutes);
app.use('/api/measurements', measurementRoutes);
app.use('/api/pollutants', pollutantRoutes);
app.use('/api/alerts', alertRoutes);
app.use('/api/public', publicRoutes);
app.use('/api/forecast', forecastRoutes);
app.use('/api/statistics', statisticsRoutes);
app.use('/api/reports', reportsRoutes);
app.use('/api/users', userRoutes);
app.use('/api/documents', documentsRoutes);
app.use('/api/networks', networksRoutes);
app.use('/api/import-logs', importLogsRoutes);

app.listen(process.env.PORT || 3000, () => {
  console.log(`Server radi na portu ${process.env.PORT || 3000}`);
  startLatestReadingsCollector().catch(err => console.error('[Collector] Fatalna greška:', err.message));
});
