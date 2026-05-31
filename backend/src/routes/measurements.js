const express = require('express');
const router = express.Router();
const supabase = require('../db');
const authenticateToken = require('../middleware/auth');
const authorizeRoles = require('../middleware/roles');

// GET /api/measurements — returns the 100 most recent measurements across all stations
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

// GET /api/measurements/validations — full validation history, newest first; admin and verifier only
// NOTE: must be before /station/:stationId and /:id routes to avoid param conflict
router.get('/validations', authenticateToken, authorizeRoles('admin', 'verifier', 'station_manager'), async (req, res) => {
  try {
    const { data, error } = await supabase
      .from('validations')
      .select('*, measurements(measurement_id, value, timestamp, stations(station_name, city), pollutants(name, unit)), users(name, email)')
      .order('validation_time', { ascending: false });

    if (error) throw error;
    res.json({ validations: data });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Greška na serveru' });
  }
});

// GET /api/measurements/station/:stationId — returns the 100 most recent measurements for one station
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

// GET /api/measurements/:id/validation — validation record for a specific measurement; admin and verifier only
router.get('/:id/validation', authenticateToken, authorizeRoles('admin', 'verifier', 'station_manager'), async (req, res) => {
  try {
    const { data, error } = await supabase
      .from('validations')
      .select('*, measurements(measurement_id, value, timestamp, stations(station_name, city), pollutants(name, unit)), users(name, email)')
      .eq('measurement_id', req.params.id)
      .single();

    if (error || !data) return res.status(404).json({ error: 'Validacija nije pronađena' });
    res.json({ validation: data });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Greška na serveru' });
  }
});

// POST /api/measurements — manually inserts a new measurement; source is always 'manual'
router.post('/', authenticateToken, authorizeRoles('admin', 'data_admin'), async (req, res) => {
  const { station_id, pollutant_id, value } = req.body;

  if (!station_id || !pollutant_id || value === undefined) {
    return res.status(400).json({ error: 'Sva polja su obavezna' });
  }

  try {
    const { data, error } = await supabase
      .from('measurements')
      .insert({ station_id, pollutant_id, value, validation_status: 'pending', source: 'manual' })
      .select()
      .single();

    if (error) throw error;
    res.status(201).json({ measurement: data });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Greška na serveru' });
  }
});

// PUT /api/measurements/:id/validate — sets validation status to 'accepted' or 'rejected'
// Also writes a record to the validations audit table with the reviewer's identity
router.put('/:id/validate', authenticateToken, authorizeRoles('admin', 'verifier', 'station_manager'), async (req, res) => {
  const { validation_status, validated_value } = req.body;

  if (!['accepted', 'rejected'].includes(validation_status)) {
    return res.status(400).json({ error: 'Status mora biti accepted ili rejected' });
  }

  try {
    const [validationResult, measurementResult] = await Promise.all([
      supabase.from('validations').upsert({
        measurement_id:   req.params.id,
        validated_by:     req.user.id,
        validated_value:  validated_value || null,
        validation_status
      }),
      supabase.from('measurements')
        .update({ validation_status })
        .eq('measurement_id', req.params.id)
        .select()
        .single()
    ]);

    if (measurementResult.error || !measurementResult.data)
      return res.status(404).json({ error: 'Mjerenje nije pronađeno' });

    res.json({ measurement: measurementResult.data });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Greška na serveru' });
  }
});
// GET /api/measurements/pending — returns all pending measurements
router.get('/pending', authenticateToken, authorizeRoles('admin', 'verifier', 'data_admin', 'station_manager'), async (req, res) => {
  try {
    const { data, error } = await supabase
      .from('measurements')
      .select('*, stations(station_name), pollutants(name, unit)')
      .eq('validation_status', 'pending')
      .order('timestamp', { ascending: false })
      .limit(5000)



    if (error) throw error;
    res.json({ measurements: data })
  } catch (err) {
    console.error(err)
    res.status(500).json({ error: 'Greška na serveru' })
  }
});
router.get('/pending/count', authenticateToken, authorizeRoles('admin', 'verifier', 'data_admin', 'station_manager'), async (req, res) => {
  try {
    const { count, error } = await supabase
      .from('measurements')
      .select('*', { count: 'exact', head: true })
      .eq('validation_status', 'pending')

    if (error) throw error
    res.json({ count })
  } catch (err) {
    res.status(500).json({ error: 'Greška na serveru' })
  }
})
module.exports = router;

