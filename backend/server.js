const express = require('express');
require('dotenv').config();

// Route modules
const authRoutes = require('./src/routes/auth');
const stationRoutes = require('./src/routes/stations');
const measurementRoutes = require('./src/routes/measurements');
const pollutantRoutes = require('./src/routes/pollutants');
const alertRoutes = require('./src/routes/alerts');
const publicRoutes = require('./src/routes/public');
<<<<<<< HEAD
=======
const startDataCollection = require('./src/jobs/collectData');
>>>>>>> 97ac83c09320221a00798467fe32ec5030356458
const startLatestReadingsCollector = require('./src/services/latestReadingsCollector');
const forecastRoutes = require('./src/routes/forecast');
const statisticsRoutes = require('./src/routes/statistics');
const reportsRoutes = require('./src/routes/reports');
<<<<<<< HEAD

const app = express();
app.use(express.json());
const cors = require('cors');
app.use(cors());
=======
const userRoutes = require('./src/routes/users');

const cors = require('cors');

const app = express();
app.use(cors({ origin: ['http://localhost:5173', 'http://localhost:5174', 'http://localhost:5175'], credentials: true }));
app.use(express.json());
>>>>>>> 97ac83c09320221a00798467fe32ec5030356458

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
<<<<<<< HEAD

app.listen(process.env.PORT || 3000, () => {
  console.log(`Server radi na portu ${process.env.PORT || 3000}`);
=======
app.use('/api/users', userRoutes);

// Start the server and kick off the hourly data collection job
app.listen(process.env.PORT || 3000, () => {
  console.log(`Server radi na portu ${process.env.PORT || 3000}`);
  startDataCollection();
>>>>>>> 97ac83c09320221a00798467fe32ec5030356458
  startLatestReadingsCollector();
});
