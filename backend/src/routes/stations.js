const express = require('express');
const router = express.Router();
const supabase = require('../db');
const authenticateToken = require('../middleware/auth');
const authorizeRoles = require('../middleware/roles');
const { sendStationDowntimeEmail } = require('../services/emailService');

// Statuses that trigger an email notification to the operations team
const DOWNTIME_STATUSES = ['offline', 'maintenance'];

// Roles allowed to create, update and delete stations
const MANAGE_ROLES = ['admin', 'data_admin', 'station_manager'];

// GET /api/stations — returns all stations, no authentication required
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

// GET /api/stations/:id/log — returns the full status change history for a station
router.get('/:id/log', authenticateToken, async (req, res) => {
  try {
    const { data, error } = await supabase
      .from('station_status_log')
      .select('*, users(name, email)')
      .eq('station_id', req.params.id)
      .order('changed_at', { ascending: false });

    if (error) throw error;
    res.json({ log: data });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Greška na serveru' });
  }
});

// POST /api/stations — creates a new station and logs its initial status
router.post('/', authenticateToken, authorizeRoles(...MANAGE_ROLES), async (req, res) => {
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

    // Record the initial status in the audit log
    await supabase.from('station_status_log').insert({
      station_id: data.station_id,
      status: data.status,
      changed_by: req.user.id
    });

    res.status(201).json({ station: data });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Greška na serveru' });
  }
});

// PUT /api/stations/:id — updates a station; logs to audit trail only when status changes
router.put('/:id', authenticateToken, authorizeRoles(...MANAGE_ROLES), async (req, res) => {
  const { station_name, city, latitude, longitude, installation_date, status } = req.body;

  try {
    // Fetch current status before update to detect whether it changed
    const { data: current } = await supabase
      .from('stations')
      .select('status')
      .eq('station_id', req.params.id)
      .single();

    const { data, error } = await supabase
      .from('stations')
      .update({ station_name, city, latitude, longitude, installation_date, status })
      .eq('station_id', req.params.id)
      .select()
      .single();

    if (error || !data) return res.status(404).json({ error: 'Stanica nije pronađena' });

    // Only write a status log entry when the status value actually changed
    if (status && current && status !== current.status) {
      await supabase.from('station_status_log').insert({
        station_id: data.station_id,
        status: data.status,
        changed_by: req.user.id
      });

      // Send email notification when station goes offline or into maintenance
      if (DOWNTIME_STATUSES.includes(status)) {
        sendStationDowntimeEmail(data.station_name, status)
          .catch(err => console.error('[Stations] Email error:', err.message));
      }
    }

    res.json({ station: data });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Greška na serveru' });
  }
});

// DELETE /api/stations/:id — permanently removes a station record
router.delete('/:id', authenticateToken, authorizeRoles(...MANAGE_ROLES), async (req, res) => {
  try {
    const { error } = await supabase
      .from('stations')
      .delete()
      .eq('station_id', req.params.id);

    if (error) throw error;
    res.json({ message: 'Stanica obrisana' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Greška na serveru' });
  }
});

module.exports = router;
