const express = require('express');
const router = express.Router();
const supabase = require('../db');
const authenticateToken = require('../middleware/auth');
const authorizeRoles = require('../middleware/roles');

// GET /api/measurements
router.get('/', authenticateToken, async (req, res) => {
  try {
    const { data, error } = await supabase
      .from('measurements')
      .select('*, stations(station_name), pollutants(name, unit)')
      .order('timestamp', { ascending: false })
      .limit(100);

    if (error) throw error;
    res.json({ measurements: data });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Greška na serveru' });
  }
});

// GET /api/measurements/station/:stationId
router.get('/station/:stationId', authenticateToken, async (req, res) => {
  try {
    const { data, error } = await supabase
      .from('measurements')
      .select('*, stations(station_name), pollutants(name, unit)')
      .eq('station_id', req.params.stationId)
      .order('timestamp', { ascending: false })
      .limit(100);

    if (error) throw error;
    res.json({ measurements: data });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Greška na serveru' });
  }
});

// POST /api/measurements (admin, scientist)
router.post('/', authenticateToken, authorizeRoles('admin', 'scientist'), async (req, res) => {
  const { station_id, pollutant_id, value } = req.body;

  if (!station_id || !pollutant_id || value === undefined) {
    return res.status(400).json({ error: 'Sva polja su obavezna' });
  }

  try {
    const { data, error } = await supabase
      .from('measurements')
      .insert({ station_id, pollutant_id, value, validation_status: 'pending' })
      .select()
      .single();

    if (error) throw error;
    res.status(201).json({ measurement: data });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Greška na serveru' });
  }
});

// PUT /api/measurements/:id/validate (admin, scientist)
router.put('/:id/validate', authenticateToken, authorizeRoles('admin', 'scientist'), async (req, res) => {
  const { validation_status, validated_value } = req.body;

  if (!['accepted', 'rejected'].includes(validation_status)) {
    return res.status(400).json({ error: 'Status mora biti accepted ili rejected' });
  }

  try {
    await supabase
      .from('validations')
      .upsert({
        measurement_id: req.params.id,
        validated_by: req.user.id,
        validated_value: validated_value || null,
        validation_status
      });

    const { data, error } = await supabase
      .from('measurements')
      .update({ validation_status })
      .eq('measurement_id', req.params.id)
      .select()
      .single();

    if (error || !data) return res.status(404).json({ error: 'Mjerenje nije pronađeno' });

    res.json({ measurement: data });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Greška na serveru' });
  }
});

module.exports = router;
