const express = require('express');
require('dotenv').config();

const authRoutes = require('./src/routes/auth');
const stationRoutes = require('./src/routes/stations');
const measurementRoutes = require('./src/routes/measurements');
const pollutantRoutes = require('./src/routes/pollutants');
const alertRoutes = require('./src/routes/alerts');
const publicRoutes = require('./src/routes/public');
const startDataCollection = require('./src/jobs/collectData');
const forecastRoutes = require('./src/routes/forecast');

const app = express();
app.use(express.json());
app.use((req, res, next) => {
  console.log(`${req.method} ${req.url}`);
  next();
});

app.get('/', (req, res) => {
  res.json({ message: 'ISKZ API radi!' });
});

app.use('/api/auth', authRoutes);
app.use('/api/stations', stationRoutes);
app.use('/api/measurements', measurementRoutes);
app.use('/api/pollutants', pollutantRoutes);
app.use('/api/alerts', alertRoutes);
app.use('/api/public', publicRoutes);
app.use('/api/forecast', forecastRoutes);

app.listen(process.env.PORT || 3000, () => {
  console.log(`Server radi na portu ${process.env.PORT || 3000}`);
  startDataCollection();
});
