const express = require('express');
const router = express.Router();
const supabase = require('../db');
const authenticateToken = require('../middleware/auth');
const authorizeRoles = require('../middleware/roles');
const { sendAlertEmail } = require('../services/emailService');

// GET /api/alerts — returns all alerts ordered by most recent first
router.get('/', authenticateToken, async (req, res) => {
  try {
    const { data, error } = await supabase
      .from('alerts')
      .select('*, stations(station_id, station_name), pollutants(pollutant_id, name)')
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
    let allAlerts = []
    let from = 0
    const pageSize = 1000

    while (true) {
      const { data, error } = await supabase
        .from('alerts')
        .select('*, stations(station_id, station_name), pollutants(pollutant_id, name)')
        .eq('is_resolved', false)
        .order('created_at', { ascending: false })
        .range(from, from + pageSize - 1)

      if (error) throw error
      if (!data.length) break

      allAlerts.push(...data)

      if (data.length < pageSize) break

      from += pageSize
    }

    const ids = [...new Set(allAlerts.map(a => a.station_id))]
    

    res.json({ alerts: allAlerts })
  } catch (err) {
    console.error(err)
    res.status(500).json({ error: 'Greška na serveru' })
  }
})

// POST /api/alerts — manually create a new alert and send an email notification
// Required body: station_id, alert_level, message
// Optional body: pollutant_id
router.post('/', authenticateToken, authorizeRoles('admin', 'data_admin'), async (req, res) => {
  const { station_id, pollutant_id, alert_level, message } = req.body;

  if (!station_id || !alert_level || !message) {
    return res.status(400).json({ error: 'station_id, alert_level i message su obavezni' });
  }

  try {
    const { data, error } = await supabase
      .from('alerts')
      .insert({ station_id, pollutant_id: pollutant_id || null, alert_level, message, is_resolved: false })
      .select('*, stations(station_id, station_name), pollutants(pollutant_id, name)')
      .single();

    if (error) throw error;

    // Send email notification asynchronously — do not block the response
    sendAlertEmail({
      station_id,
      station_name: data.stations?.station_name,
      pollutant_id,
      pollutant_name: data.pollutants?.name,
      alert_level,
      message
    }).catch(err => console.error('[Alerts] Email error:', err.message));

    res.status(201).json({ alert: data });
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
// POST /api/alerts/:id/escalate — šalje email notifikaciju adminu
router.post('/:id/escalate', authenticateToken, authorizeRoles('admin', 'data_admin'), async (req, res) => {
  try {
    const { data: alert } = await supabase
      .from('alerts')
      .select('*, stations(station_id, station_name), pollutants(pollutant_id, name)')
      .eq('alert_id', req.params.id)
      .single()

    if (!alert) return res.status(404).json({ error: 'Alarm nije pronađen' })

    await sendAlertEmail({
      station_id: alert.station_id,
      station_name: alert.stations?.station_name,
      pollutant_name: alert.pollutants?.name,
      alert_level: alert.alert_level,
      message: alert.message
    })

    res.json({ ok: true })
  } catch (err) {
    console.error(err)
    res.status(500).json({ error: 'Greška pri slanju maila' })
  }
})
module.exports = router;
