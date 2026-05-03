const express = require('express');
const router = express.Router();
const pool = require('../db');
const authenticateToken = require('../middleware/auth');
const authorizeRoles = require('../middleware/roles');

// GET /api/measurements
router.get('/', authenticateToken, async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT m.*, s.station_name, p.name AS pollutant_name, p.unit
      FROM measurements m
      JOIN stations s ON m.station_id = s.station_id
      JOIN pollutants p ON m.pollutant_id = p.pollutant_id
      ORDER BY m.timestamp DESC
      LIMIT 100
    `);
    res.json({ measurements: result.rows });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Greška na serveru' });
  }
});

// GET /api/measurements/station/:stationId
router.get('/station/:stationId', authenticateToken, async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT m.*, s.station_name, p.name AS pollutant_name, p.unit
      FROM measurements m
      JOIN stations s ON m.station_id = s.station_id
      JOIN pollutants p ON m.pollutant_id = p.pollutant_id
      WHERE m.station_id = $1
      ORDER BY m.timestamp DESC
      LIMIT 100
    `, [req.params.stationId]);
    res.json({ measurements: result.rows });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Greška na serveru' });
  }
});

// POST /api/measurements - admin, scientist
router.post('/', authenticateToken, authorizeRoles('admin', 'scientist'), async (req, res) => {
  const { station_id, pollutant_id, value } = req.body;

  if (!station_id || !pollutant_id || value === undefined) {
    return res.status(400).json({ error: 'Sva polja su obavezna' });
  }

  try {
    const result = await pool.query(`
      INSERT INTO measurements (station_id, pollutant_id, value, validation_status)
      VALUES ($1, $2, $3, 'pending')
      RETURNING *
    `, [station_id, pollutant_id, value]);
    res.status(201).json({ measurement: result.rows[0] });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Greška na serveru' });
  }
});

// PUT /api/measurements/:id/validate - scientist, admin
router.put('/:id/validate', authenticateToken, authorizeRoles('admin', 'scientist'), async (req, res) => {
  const { validation_status, validated_value } = req.body;

  if (!['accepted', 'rejected'].includes(validation_status)) {
    return res.status(400).json({ error: 'Status mora biti accepted ili rejected' });
  }

  try {
    await pool.query(`
      INSERT INTO validations (measurement_id, validated_by, validated_value, validation_status)
      VALUES ($1, $2, $3, $4)
      ON CONFLICT (measurement_id) DO UPDATE
        SET validated_by = $2, validated_value = $3, validation_status = $4, validation_time = NOW()
    `, [req.params.id, req.user.id, validated_value || null, validation_status]);

    const result = await pool.query(`
      UPDATE measurements SET validation_status = $1 WHERE measurement_id = $2 RETURNING *
    `, [validation_status, req.params.id]);

    if (!result.rows[0]) {
      return res.status(404).json({ error: 'Mjerenje nije pronađeno' });
    }

    res.json({ measurement: result.rows[0] });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Greška na serveru' });
  }
});

module.exports = router;
