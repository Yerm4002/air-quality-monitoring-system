const express = require('express');
const router = express.Router();
const supabase = require('../db');
const authenticateToken = require('../middleware/auth');
const authorizeRoles = require('../middleware/roles');

// GET /api/stations
router.get('/', async (req, res) => {
  try {
    const { data, error } = await supabase
      .from('stations')
      .select('*')
      .order('station_id');

    if (error) throw error;
    res.json({ stations: data });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Greška na serveru' });
  }
});

// POST /api/stations (admin only)
router.post('/', authenticateToken, authorizeRoles('admin'), async (req, res) => {
  const { station_name, city, latitude, longitude, installation_date, status } = req.body;

  if (!station_name || !city || !latitude || !longitude || !installation_date) {
    return res.status(400).json({ error: 'Sva polja su obavezna' });
  }

  try {
    const { data, error } = await supabase
      .from('stations')
      .insert({ station_name, city, latitude, longitude, installation_date, status: status || 'active' })
      .select()
      .single();

    if (error) throw error;
    res.status(201).json({ station: data });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Greška na serveru' });
  }
});

module.exports = router;
