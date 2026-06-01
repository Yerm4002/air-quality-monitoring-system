const express = require('express');
const router = express.Router();
const XLSX = require('xlsx');
const supabase = require('../db');

// GET /api/public/stations — returns all active stations; no authentication required
router.get('/stations', async (req, res) => {
  try {
    const { data, error } = await supabase
      .from('stations')
      .select('station_id, station_name, city, latitude, longitude, status')
      .eq('status', 'active')
      .order('station_name');

    if (error) throw error;
    res.json({ stations: data });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Greška na serveru' });
  }
});

// GET /api/public/aqi — returns the most recent AQI row per station; no authentication required
// Supabase JS does not support DISTINCT ON, so deduplication is done in JavaScript
router.get('/aqi', async (req, res) => {
  try {
    // Fetch all rows ordered so the latest timestamp per station comes first
    const { data, error } = await supabase
      .from('aqi_values')
      .select('*, stations(station_name, city)')
      .order('station_id', { ascending: true })
      .order('timestamp', { ascending: false })
      .limit(5000);

    if (error) throw error;

    // Keep only the first (latest) row encountered for each station_id
    const seen = new Set();
    const latest = data.filter(row => {
      if (seen.has(row.station_id)) return false;
      seen.add(row.station_id);
      return true;
    });

    res.json({ aqi: latest });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Greška na serveru' });
  }
});

// GET /api/public/measurements/:stationId — returns measurements for the requested window (default 168h)
router.get('/measurements/:stationId', async (req, res) => {
  try {
    const hours = Math.min(Math.max(parseInt(req.query.hours) || 168, 1), 168);
    const since = new Date(Date.now() - hours * 60 * 60 * 1000).toISOString();

    const { data, error } = await supabase
      .from('measurements')
      .select('measurement_id, value, timestamp, pollutants(name, unit)')
      .eq('station_id', req.params.stationId)
      .gte('timestamp', since)
      .order('timestamp', { ascending: false });

    if (error) throw error;
    res.json({ measurements: data });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Greška na serveru' });
  }
});

// GET /api/public/statistics/daily — daily aggregates for one station + pollutant (last 90 days)
// Query params: station_id, pollutant_name
router.get('/statistics/daily', async (req, res) => {
  const { station_id, pollutant_name } = req.query;
  if (!station_id || !pollutant_name) {
    return res.status(400).json({ error: 'station_id i pollutant_name su obavezni' });
  }
  try {
    const { data: pollutant } = await supabase
      .from('pollutants')
      .select('pollutant_id, name, unit')
      .eq('name', pollutant_name)
      .single();

    if (!pollutant) return res.status(404).json({ error: 'Polutant nije pronađen' });

    const { data, error } = await supabase
      .from('daily_statistics')
      .select('date, daily_average, daily_min, daily_max, exceedance_count')
      .eq('station_id', station_id)
      .eq('pollutant_id', pollutant.pollutant_id)
      .order('date', { ascending: false })
      .limit(90);

    if (error) throw error;
    res.json({ statistics: data, pollutant });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Greška na serveru' });
  }
});

// GET /api/public/statistics/monthly — monthly aggregates for one station + pollutant (last 24 months)
// Query params: station_id, pollutant_name
router.get('/statistics/monthly', async (req, res) => {
  const { station_id, pollutant_name } = req.query;
  if (!station_id || !pollutant_name) {
    return res.status(400).json({ error: 'station_id i pollutant_name su obavezni' });
  }
  try {
    const { data: pollutant } = await supabase
      .from('pollutants')
      .select('pollutant_id, name, unit')
      .eq('name', pollutant_name)
      .single();

    if (!pollutant) return res.status(404).json({ error: 'Polutant nije pronađen' });

    const { data, error } = await supabase
      .from('monthly_statistics')
      .select('month, year, monthly_average, monthly_min, monthly_max')
      .eq('station_id', station_id)
      .eq('pollutant_id', pollutant.pollutant_id)
      .order('year', { ascending: false })
      .order('month', { ascending: false })
      .limit(24);

    if (error) throw error;
    res.json({ statistics: data, pollutant });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Greška na serveru' });
  }
});

// GET /api/public/statistics/yearly — yearly aggregates grouped from monthly_statistics
// Query params: station_id, pollutant_name
router.get('/statistics/yearly', async (req, res) => {
  const { station_id, pollutant_name } = req.query;
  if (!station_id || !pollutant_name) {
    return res.status(400).json({ error: 'station_id i pollutant_name su obavezni' });
  }
  try {
    const { data: pollutant } = await supabase
      .from('pollutants')
      .select('pollutant_id, name, unit')
      .eq('name', pollutant_name)
      .single();

    if (!pollutant) return res.status(404).json({ error: 'Polutant nije pronađen' });

    const { data, error } = await supabase
      .from('monthly_statistics')
      .select('year, monthly_average, monthly_min, monthly_max')
      .eq('station_id', station_id)
      .eq('pollutant_id', pollutant.pollutant_id)
      .order('year', { ascending: false });

    if (error) throw error;

    // Group by year and aggregate
    const byYear = {};
    for (const row of data) {
      if (!byYear[row.year]) byYear[row.year] = { avgs: [], mins: [], maxs: [] };
      byYear[row.year].avgs.push(parseFloat(row.monthly_average));
      byYear[row.year].mins.push(parseFloat(row.monthly_min));
      byYear[row.year].maxs.push(parseFloat(row.monthly_max));
    }

    const statistics = Object.entries(byYear)
      .map(([year, { avgs, mins, maxs }]) => ({
        year: parseInt(year),
        yearly_average: Math.round((avgs.reduce((a, b) => a + b, 0) / avgs.length) * 100) / 100,
        yearly_min: Math.min(...mins),
        yearly_max: Math.max(...maxs),
        months_count: avgs.length,
      }))
      .sort((a, b) => b.year - a.year);

    res.json({ statistics, pollutant });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Greška na serveru' });
  }
});

// GET /api/public/documents — returns all published documents; no authentication required
router.get('/documents', async (req, res) => {
  try {
    const { data, error } = await supabase
      .from('documents')
      .select('document_id, title, category, file_url, file_name, file_size, created_at')
      .eq('is_published', true)
      .eq('type', 'document')
      .order('created_at', { ascending: false });

    if (error) throw error;
    res.json({ documents: data });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Greška na serveru' });
  }
});

// GET /api/public/alerts — returns active (unresolved) alerts from the last 7 days
router.get('/alerts', async (req, res) => {
  try {
    const sevenDaysAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString()
    const { data, error } = await supabase
      .from('alerts')
      .select('alert_id, alert_level, message, is_resolved, created_at, stations(station_name), pollutants(name)')
      .eq('is_resolved', false)
      .gte('created_at', sevenDaysAgo)
      .order('created_at', { ascending: false })
      .limit(200)

    if (error) throw error;
    res.json({ alerts: data });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Greška na serveru' });
  }
});

// GET /api/public/latest-readings — most recent measurement per pollutant per station
// Optional query param: hours (default 168 = 7 days)
router.get('/latest-readings', async (req, res) => {
  try {
    const hours = Math.min(Math.max(parseInt(req.query.hours) || 168, 1), 168);
    const since = new Date(Date.now() - hours * 60 * 60 * 1000).toISOString();

    const { data, error } = await supabase
      .from('measurements')
      .select('station_id, value, timestamp, pollutants(name, unit)')
      .gte('timestamp', since)
      .order('timestamp', { ascending: false });

    if (error) throw error;

    // Keep only the latest row per station + pollutant combination
    const seen = new Set();
    const latest = data.filter(row => {
      const key = `${row.station_id}:${row.pollutants?.name}`;
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    });

    res.json({ readings: latest });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Greška na serveru' });
  }
});

// GET /api/public/export — download measurements/statistics as .xlsx; no authentication required
// Params: type (hourly|daily|monthly|yearly), station_id, pollutant_name
router.get('/export', async (req, res) => {
  const { type = 'hourly', station_id, pollutant_name } = req.query;

  try {
    let rows = [];

    if (type === 'hourly') {
      let query = supabase
        .from('measurements')
        .select('timestamp, value, validation_status, stations(station_name, city), pollutants(name, unit)')
        .order('timestamp', { ascending: false })
        .limit(5000);

      if (station_id)    query = query.eq('station_id', station_id);
      if (pollutant_name) {
        const { data: poll } = await supabase.from('pollutants').select('pollutant_id').eq('name', pollutant_name).single();
        if (poll) query = query.eq('pollutant_id', poll.pollutant_id);
      }

      const { data, error } = await query;
      if (error) throw error;

      rows = (data || []).map(r => ({
        'Datum i vrijeme': r.timestamp,
        'Postaja':         r.stations?.station_name,
        'Grad':            r.stations?.city,
        'Polutant':        r.pollutants?.name,
        'Vrijednost':      r.value,
        'Jedinica':        r.pollutants?.unit,
      }));

    } else if (type === 'daily') {
      let query = supabase
        .from('daily_statistics')
        .select('date, daily_average, daily_min, daily_max, exceedance_count, stations(station_name, city), pollutants(name, unit)')
        .order('date', { ascending: false })
        .limit(2000);

      if (station_id)    query = query.eq('station_id', station_id);
      if (pollutant_name) {
        const { data: poll } = await supabase.from('pollutants').select('pollutant_id').eq('name', pollutant_name).single();
        if (poll) query = query.eq('pollutant_id', poll.pollutant_id);
      }

      const { data, error } = await query;
      if (error) throw error;

      rows = (data || []).map(r => ({
        'Datum':            r.date,
        'Postaja':          r.stations?.station_name,
        'Grad':             r.stations?.city,
        'Polutant':         r.pollutants?.name,
        'Jedinica':         r.pollutants?.unit,
        'Dnevni prosjek':   r.daily_average,
        'Dnevni min':       r.daily_min,
        'Dnevni max':       r.daily_max,
        'Broj prekoračenja': r.exceedance_count,
      }));

    } else if (type === 'monthly' || type === 'yearly') {
      let query = supabase
        .from('monthly_statistics')
        .select('year, month, monthly_average, monthly_min, monthly_max, stations(station_name, city), pollutants(name, unit)')
        .order('year', { ascending: false })
        .order('month', { ascending: false });

      if (station_id)    query = query.eq('station_id', station_id);
      if (pollutant_name) {
        const { data: poll } = await supabase.from('pollutants').select('pollutant_id').eq('name', pollutant_name).single();
        if (poll) query = query.eq('pollutant_id', poll.pollutant_id);
      }

      const { data, error } = await query;
      if (error) throw error;

      rows = (data || []).map(r => ({
        'Godina':            r.year,
        'Mjesec':            r.month,
        'Postaja':           r.stations?.station_name,
        'Grad':              r.stations?.city,
        'Polutant':          r.pollutants?.name,
        'Jedinica':          r.pollutants?.unit,
        'Mjes. prosjek':     r.monthly_average,
        'Mjes. min':         r.monthly_min,
        'Mjes. max':         r.monthly_max,
      }));
    }

    if (rows.length === 0) {
      return res.status(404).json({ error: 'Nema podataka za odabrane filtere.' });
    }

    const worksheet = XLSX.utils.json_to_sheet(rows);
    const workbook  = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, type);

    const buffer   = XLSX.write(workbook, { type: 'buffer', bookType: 'xlsx' });
    const filename = `export_${type}_${pollutant_name ?? 'svi'}_${Date.now()}.xlsx`;

    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
    res.send(buffer);

  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Greška na serveru' });
  }
});

// POST /api/public/subscribe — subscribe an email to alert notifications by region
// Required table in Supabase:
//   CREATE TABLE alert_subscriptions (
//     id SERIAL PRIMARY KEY,
//     email TEXT NOT NULL,
//     region TEXT,
//     min_level TEXT,
//     created_at TIMESTAMPTZ DEFAULT NOW(),
//     UNIQUE(email, region, min_level)
//   );
router.post('/subscribe', async (req, res) => {
  const { email, region, min_level } = req.body;

  if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return res.status(400).json({ error: 'Neispravan email.' });
  }

  try {
    const { error } = await supabase
      .from('alert_subscriptions')
      .upsert(
        { email, region: region || null, min_level: min_level || null },
        { onConflict: 'email,region,min_level', ignoreDuplicates: true }
      );

    if (error) throw error;
    res.json({ ok: true });
  } catch (err) {
    console.error('[Subscribe]', err.message);
    res.status(500).json({ error: 'Greška pri pretplati.' });
  }
});

// POST /api/public/contact — sends contact form message to institute email
router.post('/contact', async (req, res) => {
  console.log('[Contact] Request primljen:', req.body);
  const { name, email, subject, message } = req.body;

  if (!name?.trim() || !email?.trim() || !message?.trim()) {
    return res.status(400).json({ error: 'Ime, e-mail i poruka su obavezni.' });
  }

  const { sendContactEmail } = require('../services/emailService');
  try {
    await sendContactEmail({ name, email, subject, message });
    res.json({ ok: true });
  } catch (err) {
    console.error('[Contact] Greška pri slanju:', err.message);
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
