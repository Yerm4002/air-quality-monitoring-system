const express = require('express');
const router = express.Router();
const supabase = require('../db');
const authenticateToken = require('../middleware/auth');
const authorizeRoles = require('../middleware/roles');

// GET /api/alerts — returns all alerts ordered by most recent first
router.get('/', authenticateToken, async (req, res) => {
  try {
    const { data, error } = await supabase
      .from('alerts')
      .select('*, stations(station_name), pollutants(name)')
      .order('created_at', { ascending: false });

    if (error) throw error;
    res.json({ alerts: data });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Greška na serveru' });
  }
});

// GET /api/alerts/unresolved — returns only alerts that have not been resolved yet
router.get('/unresolved', authenticateToken, async (req, res) => {
  try {
    const { data, error } = await supabase
      .from('alerts')
      .select('*, stations(station_name), pollutants(name)')
      .eq('is_resolved', false)
      .order('created_at', { ascending: false });

    if (error) throw error;
    res.json({ alerts: data });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Greška na serveru' });
  }
});

// PUT /api/alerts/:id/resolve — marks an alert as resolved; admin and data_admin only
router.put('/:id/resolve', authenticateToken, authorizeRoles('admin', 'data_admin'), async (req, res) => {
  try {
    const { data, error } = await supabase
      .from('alerts')
      .update({ is_resolved: true })
      .eq('alert_id', req.params.id)
      .select()
      .single();

    if (error || !data) return res.status(404).json({ error: 'Upozorenje nije pronađeno' });

    res.json({ alert: data });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Greška na serveru' });
  }
});

module.exports = router;
