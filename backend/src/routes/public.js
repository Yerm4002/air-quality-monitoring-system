const express = require('express');
const router = express.Router();
const supabase = require('../db');

// GET /api/public/stations — returns all active stations; no authentication required
router.get('/stations', async (req, res) => {
  try {
    const { data, error } = await supabase
      .from('stations')
      .select('station_id, station_name, city, latitude, longitude, status')
      .eq('status', 'active')
      .order('station_name');

    if (error) throw error;
    res.json({ stations: data });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Greška na serveru' });
  }
});

// GET /api/public/aqi — returns the most recent AQI row per station; no authentication required
// Supabase JS does not support DISTINCT ON, so deduplication is done in JavaScript
router.get('/aqi', async (req, res) => {
  try {
    // Fetch all rows ordered so the latest timestamp per station comes first
    const { data, error } = await supabase
      .from('aqi_values')
      .select('*, stations(station_name, city)')
      .order('station_id', { ascending: true })
      .order('timestamp', { ascending: false });

    if (error) throw error;

    // Keep only the first (latest) row encountered for each station_id
    const seen = new Set();
    const latest = data.filter(row => {
      if (seen.has(row.station_id)) return false;
      seen.add(row.station_id);
      return true;
    });

    res.json({ aqi: latest });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Greška na serveru' });
  }
});

<<<<<<< HEAD
// GET /api/public/measurements/:stationId — returns accepted measurements from the last 24 hours
router.get('/measurements/:stationId', async (req, res) => {
  try {
    // Calculate the timestamp 24 hours ago to use as the lower bound
    const since = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();
=======
// GET /api/public/measurements/:stationId — returns measurements from the last 7 days
router.get('/measurements/:stationId', async (req, res) => {
  try {
    const since = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString();
>>>>>>> 97ac83c09320221a00798467fe32ec5030356458

    const { data, error } = await supabase
      .from('measurements')
      .select('measurement_id, value, timestamp, pollutants(name, unit)')
      .eq('station_id', req.params.stationId)
<<<<<<< HEAD
      .eq('validation_status', 'accepted')
=======
>>>>>>> 97ac83c09320221a00798467fe32ec5030356458
      .gte('timestamp', since)
      .order('timestamp', { ascending: false });

    if (error) throw error;
    res.json({ measurements: data });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Greška na serveru' });
  }
});

<<<<<<< HEAD
=======
// GET /api/public/alerts — returns all alerts ordered by most recent first; no authentication required
router.get('/alerts', async (req, res) => {
  try {
    const { data, error } = await supabase
      .from('alerts')
      .select('alert_id, alert_level, message, is_resolved, created_at, stations(station_name), pollutants(name)')
      .order('created_at', { ascending: false });

    if (error) throw error;
    res.json({ alerts: data });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Greška na serveru' });
  }
});

// GET /api/public/latest-readings — most recent measurement per pollutant per station (last 7 days)
router.get('/latest-readings', async (req, res) => {
  try {
    const since = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString();

    const { data, error } = await supabase
      .from('measurements')
      .select('station_id, value, timestamp, pollutants(name, unit)')
      .gte('timestamp', since)
      .order('timestamp', { ascending: false });

    if (error) throw error;

    // Keep only the latest row per station + pollutant combination
    const seen = new Set();
    const latest = data.filter(row => {
      const key = `${row.station_id}:${row.pollutants?.name}`;
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    });

    res.json({ readings: latest });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Greška na serveru' });
  }
});

>>>>>>> 97ac83c09320221a00798467fe32ec5030356458
module.exports = router;
