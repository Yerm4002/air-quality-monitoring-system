const express = require('express');
const router = express.Router();
const supabase = require('../db');

// GET /api/pollutants — returns all pollutants ordered by ID; no authentication required
router.get('/', async (req, res) => {
  try {
    const { data, error } = await supabase
      .from('pollutants')
      .select('*')
      .order('pollutant_id');

    if (error) throw error;
    res.json({ pollutants: data });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Greška na serveru' });
  }
});

module.exports = router;
