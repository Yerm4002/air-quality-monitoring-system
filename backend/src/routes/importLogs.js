const express = require('express');
const router = express.Router();
const supabase = require('../db');
const authenticateToken = require('../middleware/auth');
const authorizeRoles = require('../middleware/roles');

// GET /api/import-logs — returns the 100 most recent collector run logs; admin and data_admin only
router.get('/', authenticateToken, authorizeRoles('admin', 'data_admin'), async (req, res) => {
  try {
    const { data, error } = await supabase
  .from('collector_logs')
  .select('*, stations(station_name, city)')
  .order('run_at', { ascending: false })
  .limit(100);
    if (error) throw error;
    res.json({ logs: data });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Greška na serveru' });
  }
});

module.exports = router;
