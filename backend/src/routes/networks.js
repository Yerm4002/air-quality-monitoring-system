const express = require('express');
const router = express.Router();
const supabase = require('../db');
const authenticateToken = require('../middleware/auth');
const authorizeRoles = require('../middleware/roles');

// Roles allowed to create, update, and delete networks
const MANAGE_ROLES = ['admin', 'data_admin', 'station_manager'];

// GET /api/networks — list all station networks
router.get('/', authenticateToken, async (req, res) => {
  try {
    const { data, error } = await supabase
      .from('station_networks')
      .select('*')
      .order('network_name');

    if (error) throw error;
    res.json({ networks: data });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Greška na serveru' });
  }
});

// GET /api/networks/:id — return a single network with all its member stations
router.get('/:id', authenticateToken, async (req, res) => {
  try {
    const { data: network, error: nError } = await supabase
      .from('station_networks')
      .select('*')
      .eq('network_id', req.params.id)
      .single();

    if (nError || !network) return res.status(404).json({ error: 'Mreža nije pronađena' });

    // Fetch all stations that belong to this network via the junction table
    const { data: members, error: mError } = await supabase
      .from('station_network_members')
      .select('stations(station_id, station_name, city, status)')
      .eq('network_id', req.params.id);

    if (mError) throw mError;

    const stations = members.map(m => m.stations);
    res.json({ network: { ...network, stations } });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Greška na serveru' });
  }
});

// POST /api/networks — create a new station network
// Required body: network_name
// Optional body: description
router.post('/', authenticateToken, authorizeRoles(...MANAGE_ROLES), async (req, res) => {
  const { network_name, description } = req.body;

  if (!network_name) {
    return res.status(400).json({ error: 'Naziv mreže je obavezan' });
  }

  try {
    const { data, error } = await supabase
      .from('station_networks')
      .insert({ network_name, description })
      .select()
      .single();

    if (error) throw error;
    res.status(201).json({ network: data });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Greška na serveru' });
  }
});

// PUT /api/networks/:id — update network name or description
router.put('/:id', authenticateToken, authorizeRoles(...MANAGE_ROLES), async (req, res) => {
  const { network_name, description } = req.body;

  try {
    const { data, error } = await supabase
      .from('station_networks')
      .update({ network_name, description })
      .eq('network_id', req.params.id)
      .select()
      .single();

    if (error || !data) return res.status(404).json({ error: 'Mreža nije pronađena' });
    res.json({ network: data });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Greška na serveru' });
  }
});

// DELETE /api/networks/:id — delete a network; admin only
router.delete('/:id', authenticateToken, authorizeRoles('admin'), async (req, res) => {
  try {
    const { error } = await supabase
      .from('station_networks')
      .delete()
      .eq('network_id', req.params.id);

    if (error) throw error;
    res.json({ message: 'Mreža obrisana' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Greška na serveru' });
  }
});

// POST /api/networks/:id/stations/:stationId — add a station to a network
router.post('/:id/stations/:stationId', authenticateToken, authorizeRoles(...MANAGE_ROLES), async (req, res) => {
  try {
    const { error } = await supabase
      .from('station_network_members')
      .insert({ network_id: req.params.id, station_id: req.params.stationId });

    if (error) throw error;
    res.status(201).json({ message: 'Stanica dodana u mrežu' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Greška na serveru' });
  }
});

// DELETE /api/networks/:id/stations/:stationId — remove a station from a network
router.delete('/:id/stations/:stationId', authenticateToken, authorizeRoles(...MANAGE_ROLES), async (req, res) => {
  try {
    const { error } = await supabase
      .from('station_network_members')
      .delete()
      .eq('network_id', req.params.id)
      .eq('station_id', req.params.stationId);

    if (error) throw error;
    res.json({ message: 'Stanica uklonjena iz mreže' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Greška na serveru' });
  }
});

module.exports = router;
