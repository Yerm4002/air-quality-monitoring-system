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

// GET /api/public/measurements/:stationId — returns measurements for the requested window (default 168h)
router.get('/measurements/:stationId', async (req, res) => {
  try {
    const hours = Math.min(Math.max(parseInt(req.query.hours) || 168, 1), 168);
    const since = new Date(Date.now() - hours * 60 * 60 * 1000).toISOString();

    const { data, error } = await supabase
      .from('measurements')
      .select('measurement_id, value, timestamp, pollutants(name, unit)')
      .eq('station_id', req.params.stationId)
      .gte('timestamp', since)
      .order('timestamp', { ascending: false });

    if (error) throw error;
    res.json({ measurements: data });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Greška na serveru' });
  }
});

// GET /api/public/statistics/daily — daily aggregates for one station + pollutant (last 90 days)
// Query params: station_id, pollutant_name
router.get('/statistics/daily', async (req, res) => {
  const { station_id, pollutant_name } = req.query;
  if (!station_id || !pollutant_name) {
    return res.status(400).json({ error: 'station_id i pollutant_name su obavezni' });
  }
  try {
    const { data: pollutant } = await supabase
      .from('pollutants')
      .select('pollutant_id, name, unit')
      .eq('name', pollutant_name)
      .single();

    if (!pollutant) return res.status(404).json({ error: 'Polutant nije pronađen' });

    const { data, error } = await supabase
      .from('daily_statistics')
      .select('date, daily_average, daily_min, daily_max, exceedance_count')
      .eq('station_id', station_id)
      .eq('pollutant_id', pollutant.pollutant_id)
      .order('date', { ascending: false })
      .limit(90);

    if (error) throw error;
    res.json({ statistics: data, pollutant });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Greška na serveru' });
  }
});

// GET /api/public/statistics/monthly — monthly aggregates for one station + pollutant (last 24 months)
// Query params: station_id, pollutant_name
router.get('/statistics/monthly', async (req, res) => {
  const { station_id, pollutant_name } = req.query;
  if (!station_id || !pollutant_name) {
    return res.status(400).json({ error: 'station_id i pollutant_name su obavezni' });
  }
  try {
    const { data: pollutant } = await supabase
      .from('pollutants')
      .select('pollutant_id, name, unit')
      .eq('name', pollutant_name)
      .single();

    if (!pollutant) return res.status(404).json({ error: 'Polutant nije pronađen' });

    const { data, error } = await supabase
      .from('monthly_statistics')
      .select('month, year, monthly_average, monthly_min, monthly_max')
      .eq('station_id', station_id)
      .eq('pollutant_id', pollutant.pollutant_id)
      .order('year', { ascending: false })
      .order('month', { ascending: false })
      .limit(24);

    if (error) throw error;
    res.json({ statistics: data, pollutant });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Greška na serveru' });
  }
});

// GET /api/public/statistics/yearly — yearly aggregates grouped from monthly_statistics
// Query params: station_id, pollutant_name
router.get('/statistics/yearly', async (req, res) => {
  const { station_id, pollutant_name } = req.query;
  if (!station_id || !pollutant_name) {
    return res.status(400).json({ error: 'station_id i pollutant_name su obavezni' });
  }
  try {
    const { data: pollutant } = await supabase
      .from('pollutants')
      .select('pollutant_id, name, unit')
      .eq('name', pollutant_name)
      .single();

    if (!pollutant) return res.status(404).json({ error: 'Polutant nije pronađen' });

    const { data, error } = await supabase
      .from('monthly_statistics')
      .select('year, monthly_average, monthly_min, monthly_max')
      .eq('station_id', station_id)
      .eq('pollutant_id', pollutant.pollutant_id)
      .order('year', { ascending: false });

    if (error) throw error;

    // Group by year and aggregate
    const byYear = {};
    for (const row of data) {
      if (!byYear[row.year]) byYear[row.year] = { avgs: [], mins: [], maxs: [] };
      byYear[row.year].avgs.push(parseFloat(row.monthly_average));
      byYear[row.year].mins.push(parseFloat(row.monthly_min));
      byYear[row.year].maxs.push(parseFloat(row.monthly_max));
    }

    const statistics = Object.entries(byYear)
      .map(([year, { avgs, mins, maxs }]) => ({
        year: parseInt(year),
        yearly_average: Math.round((avgs.reduce((a, b) => a + b, 0) / avgs.length) * 100) / 100,
        yearly_min: Math.min(...mins),
        yearly_max: Math.max(...maxs),
        months_count: avgs.length,
      }))
      .sort((a, b) => b.year - a.year);

    res.json({ statistics, pollutant });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Greška na serveru' });
  }
});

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

// GET /api/public/latest-readings — most recent measurement per pollutant per station
// Optional query param: hours (default 168 = 7 days)
router.get('/latest-readings', async (req, res) => {
  try {
    const hours = Math.min(Math.max(parseInt(req.query.hours) || 168, 1), 168);
    const since = new Date(Date.now() - hours * 60 * 60 * 1000).toISOString();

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

module.exports = router;
