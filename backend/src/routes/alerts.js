const express = require('express');
const router = express.Router();
const pool = require('../db');
const authenticateToken = require('../middleware/auth');
const authorizeRoles = require('../middleware/roles');

// GET /api/alerts - svi autentifikovani korisnici
router.get('/', authenticateToken, async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT a.*, s.station_name, p.name AS pollutant_name
      FROM alerts a
      JOIN stations s ON a.station_id = s.station_id
      JOIN pollutants p ON a.pollutant_id = p.pollutant_id
      ORDER BY a.created_at DESC
    `);
    res.json({ alerts: result.rows });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Greška na serveru' });
  }
});

// GET /api/alerts/unresolved
router.get('/unresolved', authenticateToken, async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT a.*, s.station_name, p.name AS pollutant_name
      FROM alerts a
      JOIN stations s ON a.station_id = s.station_id
      JOIN pollutants p ON a.pollutant_id = p.pollutant_id
      WHERE a.is_resolved = FALSE
      ORDER BY a.created_at DESC
    `);
    res.json({ alerts: result.rows });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Greška na serveru' });
  }
});

// PUT /api/alerts/:id/resolve - samo admin
router.put('/:id/resolve', authenticateToken, authorizeRoles('admin'), async (req, res) => {
  try {
    const result = await pool.query(`
      UPDATE alerts SET is_resolved = TRUE WHERE alert_id = $1 RETURNING *
    `, [req.params.id]);

    if (!result.rows[0]) {
      return res.status(404).json({ error: 'Upozorenje nije pronađeno' });
    }

    res.json({ alert: result.rows[0] });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Greška na serveru' });
  }
});

module.exports = router;
