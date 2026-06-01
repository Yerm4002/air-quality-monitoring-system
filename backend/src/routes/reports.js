const express = require('express');
const router = express.Router();
const fs = require('fs');
const path = require('path');
const XLSX = require('xlsx');
const supabase = require('../db');
const authenticateToken = require('../middleware/auth');
const authorizeRoles = require('../middleware/roles');

// Directory where generated JSON report files are stored on disk
const REPORTS_DIR = path.join(__dirname, '../../data/reports');
if (!fs.existsSync(REPORTS_DIR)) fs.mkdirSync(REPORTS_DIR, { recursive: true });

// GET /api/reports/export — streams an Excel (.xlsx) file to the browser
// Accepts token as a query parameter so the file can be downloaded directly from the browser address bar.
// Must be declared before /:id to prevent Express matching 'export' as an ID.
// Supported types: hourly_raw, hourly_validated, daily_raw, daily_validated, monthly_raw, monthly_validated
router.get('/export', (req, res, next) => {
  // Allow token to be passed as a query param for browser-initiated downloads
  if (req.query.token) {
    req.headers['authorization'] = `Bearer ${req.query.token}`;
  }
  next();
}, authenticateToken, async (req, res) => {
  const {
    type, station_id, pollutant_ids,
    date_from, date_to, month, year, year_from, year_to
  } = req.query;

  const VALID_TYPES = ['hourly_raw', 'hourly_validated', 'daily_raw', 'daily_validated', 'monthly_raw', 'monthly_validated'];
  if (!VALID_TYPES.includes(type)) {
    return res.status(400).json({ error: `type mora biti jedan od: ${VALID_TYPES.join(', ')}` });
  }

  // Parse comma-separated pollutant IDs into an integer array if provided
  const pollutantIdArray = pollutant_ids
    ? pollutant_ids.split(',').map(id => parseInt(id.trim())).filter(Boolean)
    : null;

  try {
    let rows = [];
    const isHourly   = type.startsWith('hourly');
    const isDaily    = type.startsWith('daily');
    const isMonthly  = type.startsWith('monthly');

    if (isHourly) {
      let query = supabase
        .from('measurements')
        .select('timestamp, value, validation_status, stations(station_name, city), pollutants(name, unit)')
        .order('timestamp', { ascending: true });

      // hourly_validated filters to only measurements that passed QA
      if (type === 'hourly_validated') query = query.eq('validation_status', 'accepted');

      if (station_id)       query = query.eq('station_id', station_id);
      if (pollutantIdArray) query = query.in('pollutant_id', pollutantIdArray);
      if (date_from)        query = query.gte('timestamp', `${date_from}T00:00:00`);
      if (date_to)          query = query.lte('timestamp', `${date_to}T23:59:59`);
      if (year && !year_from) {
        query = query.gte('timestamp', `${year}-01-01T00:00:00`)
                     .lte('timestamp', `${year}-12-31T23:59:59`);
      }
      if (year_from && year_to) {
        query = query.gte('timestamp', `${year_from}-01-01T00:00:00`)
                     .lte('timestamp', `${year_to}-12-31T23:59:59`);
      }

      const { data, error } = await query;
      if (error) throw error;

      let filtered = data || [];
      // Supabase JS does not support EXTRACT(), so month filtering is done in JavaScript
      if (month) filtered = filtered.filter(r => new Date(r.timestamp).getMonth() + 1 === parseInt(month));

      rows = filtered.map(r => ({
        Timestamp:           r.timestamp,
        'Station Name':      r.stations?.station_name,
        City:                r.stations?.city,
        Pollutant:           r.pollutants?.name,
        Value:               r.value,
        Unit:                r.pollutants?.unit,
        'Validation Status': r.validation_status
      }));

    } else if (isDaily) {
      let query = supabase
        .from('daily_statistics')
        .select('date, daily_average, daily_min, daily_max, exceedance_count, stations(station_name, city), pollutants(name, unit)')
        .order('date', { ascending: true });

      if (station_id)       query = query.eq('station_id', station_id);
      if (pollutantIdArray) query = query.in('pollutant_id', pollutantIdArray);
      if (date_from)        query = query.gte('date', date_from);
      if (date_to)          query = query.lte('date', date_to);
      if (year && !year_from) {
        query = query.gte('date', `${year}-01-01`).lte('date', `${year}-12-31`);
      }
      if (year_from && year_to) {
        query = query.gte('date', `${year_from}-01-01`).lte('date', `${year_to}-12-31`);
      }

      const { data, error } = await query;
      if (error) throw error;

      let filtered = data || [];
      // Filter by month using substring comparison since EXTRACT is not available in Supabase JS
      if (month) filtered = filtered.filter(r => parseInt(r.date.substring(5, 7)) === parseInt(month));

      rows = filtered.map(r => ({
        Date:                r.date,
        'Station Name':      r.stations?.station_name,
        City:                r.stations?.city,
        Pollutant:           r.pollutants?.name,
        Unit:                r.pollutants?.unit,
        'Daily Average':     r.daily_average,
        'Daily Min':         r.daily_min,
        'Daily Max':         r.daily_max,
        'Exceedance Count':  r.exceedance_count
      }));

    } else if (isMonthly) {
      let query = supabase
        .from('monthly_statistics')
        .select('year, month, monthly_average, monthly_min, monthly_max, stations(station_name, city), pollutants(name, unit)')
        .order('year', { ascending: true })
        .order('month', { ascending: true });

      if (station_id)       query = query.eq('station_id', station_id);
      if (pollutantIdArray) query = query.in('pollutant_id', pollutantIdArray);
      if (month)            query = query.eq('month', parseInt(month));
      if (year && !year_from) query = query.eq('year', parseInt(year));
      if (year_from && year_to) {
        query = query.gte('year', parseInt(year_from)).lte('year', parseInt(year_to));
      }

      const { data, error } = await query;
      if (error) throw error;

      rows = (data || []).map(r => ({
        Year:               r.year,
        Month:              r.month,
        'Station Name':     r.stations?.station_name,
        City:               r.stations?.city,
        Pollutant:          r.pollutants?.name,
        Unit:               r.pollutants?.unit,
        'Monthly Average':  r.monthly_average,
        'Monthly Min':      r.monthly_min,
        'Monthly Max':      r.monthly_max
      }));
    }

    if (rows.length === 0) {
      return res.status(404).json({ error: 'No data found for the given filters' });
    }

    // Build the Excel workbook and send it as a binary download
    const worksheet = XLSX.utils.json_to_sheet(rows);
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, type);

    const buffer = XLSX.write(workbook, { type: 'buffer', bookType: 'xlsx' });
    const filename = `export_${type}_${Date.now()}.xlsx`;

    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
    res.send(buffer);

  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Greška na serveru' });
  }
});

// GET /api/reports — returns all saved report metadata with the author's name and email
router.get('/', authenticateToken, async (req, res) => {
  try {
    const { data, error } = await supabase
      .from('reports')
      .select('*, users(name, email)')
      .order('generated_at', { ascending: false });

    if (error) throw error;
    res.json({ reports: data });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Greška na serveru' });
  }
});

// POST /api/reports — generates a new report from measurements and saves it as a JSON file on disk
// Also inserts a metadata row into the reports table with the file path and the generating user
router.post('/', authenticateToken, authorizeRoles('admin', 'data_admin'), async (req, res) => {
  const { report_type, station_id, pollutant_id, date_from, date_to } = req.body;

  if (!report_type || !date_from || !date_to) {
    return res.status(400).json({ error: 'report_type, date_from i date_to su obavezni' });
  }

  try {
    let query = supabase
      .from('measurements')
      .select('*, stations(station_name), pollutants(name, unit)')
      .gte('timestamp', `${date_from}T00:00:00`)
      .lte('timestamp', `${date_to}T23:59:59`)
      .order('timestamp', { ascending: true });

    if (station_id)  query = query.eq('station_id', station_id);
    if (pollutant_id) query = query.eq('pollutant_id', pollutant_id);

    const { data: measurements, error: mError } = await query;
    if (mError) throw mError;

    // Write report content to a timestamped JSON file in the data/reports directory
    const timestamp = Date.now();
    const filename = `report_${timestamp}.json`;
    const filePath = path.join(REPORTS_DIR, filename);
    const relPath = `data/reports/${filename}`;

    const reportContent = {
      report_type,
      generated_at: new Date().toISOString(),
      filters: { station_id, pollutant_id, date_from, date_to },
      count: measurements.length,
      measurements
    };

    fs.writeFileSync(filePath, JSON.stringify(reportContent, null, 2));

    // Insert metadata row so the report is discoverable via GET /api/reports
    const { data: report, error: rError } = await supabase
      .from('reports')
      .insert({ report_type, file_path: relPath, generated_by: req.user.id })
      .select()
      .single();

    if (rError) throw rError;

    res.status(201).json({ report, data: reportContent });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Greška na serveru' });
  }
});

// GET /api/reports/:id — returns a report's metadata and its full content read from disk
router.get('/:id', authenticateToken, async (req, res) => {
  try {
    const { data: report, error } = await supabase
      .from('reports')
      .select('*, users(name, email)')
      .eq('report_id', req.params.id)
      .single();

    if (error || !report) return res.status(404).json({ error: 'Izvještaj nije pronađen' });

    const filePath = path.join(__dirname, '../..', report.file_path);
    if (!fs.existsSync(filePath)) {
      return res.status(404).json({ error: 'Fajl nije pronađen na disku' });
    }

    const content = JSON.parse(fs.readFileSync(filePath, 'utf-8'));
    res.json({ report, data: content });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Greška na serveru' });
  }
});

// DELETE /api/reports/:id — admin only; removes both the JSON file on disk and the database row
router.delete('/:id', authenticateToken, authorizeRoles('admin'), async (req, res) => {
  try {
    const { data: report, error } = await supabase
      .from('reports')
      .select('file_path')
      .eq('report_id', req.params.id)
      .single();

    if (error || !report) return res.status(404).json({ error: 'Izvještaj nije pronađen' });

    // Delete the file from disk if it still exists
    const filePath = path.join(__dirname, '../..', report.file_path);
    if (fs.existsSync(filePath)) fs.unlinkSync(filePath);

    await supabase.from('reports').delete().eq('report_id', req.params.id);

    res.json({ message: 'Izvještaj obrisan' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Greška na serveru' });
  }
});

module.exports = router;
