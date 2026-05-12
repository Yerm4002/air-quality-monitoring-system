const express = require('express');
const router = express.Router();
const supabase = require('../db');
const authenticateToken = require('../middleware/auth');

// GET /api/statistics/daily — returns daily statistics filtered by optional query params:
// station_id, pollutant_id, date
router.get('/daily', authenticateToken, async (req, res) => {
  const { station_id, pollutant_id, date } = req.query;

  try {
    let query = supabase
      .from('daily_statistics')
      .select('*, stations(station_name), pollutants(name, unit)')
      .order('date', { ascending: false });

    if (station_id)  query = query.eq('station_id', station_id);
    if (pollutant_id) query = query.eq('pollutant_id', pollutant_id);
    if (date)        query = query.eq('date', date);

    const { data, error } = await query;
    if (error) throw error;
    res.json({ daily_statistics: data });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Greška na serveru' });
  }
});

// GET /api/statistics/monthly — returns monthly statistics filtered by optional query params:
// station_id, pollutant_id, month, year
router.get('/monthly', authenticateToken, async (req, res) => {
  const { station_id, pollutant_id, month, year } = req.query;

  try {
    let query = supabase
      .from('monthly_statistics')
      .select('*, stations(station_name), pollutants(name, unit)')
      .order('year', { ascending: false })
      .order('month', { ascending: false });

    if (station_id)  query = query.eq('station_id', station_id);
    if (pollutant_id) query = query.eq('pollutant_id', pollutant_id);
    if (month)       query = query.eq('month', parseInt(month));
    if (year)        query = query.eq('year', parseInt(year));

    const { data, error } = await query;
    if (error) throw error;
    res.json({ monthly_statistics: data });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Greška na serveru' });
  }
});

module.exports = router;
