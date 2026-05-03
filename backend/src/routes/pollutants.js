const express = require('express');
const router = express.Router();
const pool = require('../db');

// GET /api/pollutants - svi korisnici
router.get('/', async (req, res) => {
  try {
    const result = await pool.query('SELECT * FROM pollutants ORDER BY pollutant_id');
    res.json({ pollutants: result.rows });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Greška na serveru' });
  }
});

module.exports = router;
