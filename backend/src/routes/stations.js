const express = require('express');
const router = express.Router();
const pool = require('../db');
const authenticateToken = require('../middleware/auth');
const authorizeRoles = require('../middleware/roles');

// GET /api/stations - svi korisnici
router.get('/', async (req, res) => {
  try {
    const result = await pool.query('SELECT * FROM stations ORDER BY station_id');
    res.json({ stations: result.rows });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Greška na serveru' });
  }
});

// POST /api/stations - samo admin
router.post('/', authenticateToken, authorizeRoles('admin'), async (req, res) => {
  const { station_name, city, latitude, longitude, installation_date, status } = req.body;

  if (!station_name || !city || !latitude || !longitude || !installation_date) {
    return res.status(400).json({ error: 'Sva polja su obavezna' });
  }

  try {
    const result = await pool.query(
      `INSERT INTO stations (station_name, city, latitude, longitude, installation_date, status)
       VALUES ($1, $2, $3, $4, $5, $6)
       RETURNING *`,
      [station_name, city, latitude, longitude, installation_date, status || 'active']
    );
    res.status(201).json({ station: result.rows[0] });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Greška na serveru' });
  }
});

module.exports = router;
