const express = require('express');
const router = express.Router();
const pool = require('../db');

// GET /api/public/stations - javno dostupno
router.get('/stations', async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT station_id, station_name, city, latitude, longitude, status
       FROM stations WHERE status = 'active' ORDER BY station_name`
    );
    res.json({ stations: result.rows });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Greška na serveru' });
  }
});

// GET /api/public/aqi - posljednje AQI vrijednosti po stanici
router.get('/aqi', async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT DISTINCT ON (a.station_id)
        a.aqi_id, a.station_id, s.station_name, s.city,
        a.aqi_value, a.aqi_category, a.timestamp
      FROM aqi_values a
      JOIN stations s ON a.station_id = s.station_id
      ORDER BY a.station_id, a.timestamp DESC
    `);
    res.json({ aqi: result.rows });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Greška na serveru' });
  }
});

// GET /api/public/measurements/:stationId - zadnjih 24h mjerenja za stanicu
router.get('/measurements/:stationId', async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT m.measurement_id, m.value, m.timestamp, p.name AS pollutant_name, p.unit
      FROM measurements m
      JOIN pollutants p ON m.pollutant_id = p.pollutant_id
      WHERE m.station_id = $1
        AND m.timestamp >= NOW() - INTERVAL '24 hours'
        AND m.validation_status = 'accepted'
      ORDER BY m.timestamp DESC
    `, [req.params.stationId]);
    res.json({ measurements: result.rows });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Greška na serveru' });
  }
});

module.exports = router;
