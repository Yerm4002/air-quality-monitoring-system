const express = require('express');
const router = express.Router();
const supabase = require('../db');

// GET /api/public/stations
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

// GET /api/public/aqi
router.get('/aqi', async (req, res) => {
  try {
    const { data, error } = await supabase
      .from('aqi_values')
      .select('*, stations(station_name, city)')
      .order('timestamp', { ascending: false })
      .limit(50);

    if (error) throw error;
    res.json({ aqi: data });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Greška na serveru' });
  }
});

// GET /api/public/measurements/:stationId
router.get('/measurements/:stationId', async (req, res) => {
  try {
    const since = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();

    const { data, error } = await supabase
      .from('measurements')
      .select('measurement_id, value, timestamp, pollutants(name, unit)')
      .eq('station_id', req.params.stationId)
      .eq('validation_status', 'accepted')
      .gte('timestamp', since)
      .order('timestamp', { ascending: false });

    if (error) throw error;
    res.json({ measurements: data });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Greška na serveru' });
  }
});

module.exports = router;
