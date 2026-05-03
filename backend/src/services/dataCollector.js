const fs = require('fs');
const path = require('path');
const iconv = require('iconv-lite');
const pool = require('../db');

const FILE_PATH = path.join(__dirname, '../../data/hourly mean values-merima.txt');
const COLLECT = new Set(['PM10', 'CO', 'NO2', 'SO2', 'O3']);

async function ensureFileTracker() {
  await pool.query(`
    CREATE TABLE IF NOT EXISTS file_tracker (
      id SERIAL PRIMARY KEY,
      last_row_index INTEGER DEFAULT 3,
      updated_at TIMESTAMP DEFAULT NOW()
    )
  `);
  const result = await pool.query('SELECT id FROM file_tracker LIMIT 1');
  if (result.rows.length === 0) {
    await pool.query('INSERT INTO file_tracker (last_row_index) VALUES (3)');
  }
}

function parseFile() {
  const buffer = fs.readFileSync(FILE_PATH);
  const content = iconv.decode(buffer, 'ISO-8859-1');
  return content.split('\n').map(line => line.split('\t'));
}

function buildColumnMap(rows) {
  const stationRow = rows[0];
  const paramRow = rows[1];
  const map = [];
  for (let i = 1; i < stationRow.length; i++) {
    const station = stationRow[i]?.trim();
    const param = paramRow[i]?.trim();
    if (station && param) map.push({ colIndex: i, station, param });
  }
  return map;
}

function getAlertLevel(value, limit) {
  const ratio = value / limit;
  if (ratio <= 2) return 'medium';
  if (ratio <= 3) return 'high';
  return 'critical';
}

async function collectData() {
  await ensureFileTracker();

  const rows = parseFile();
  const { rows: [tracker] } = await pool.query('SELECT id, last_row_index FROM file_tracker LIMIT 1');
  const rowIndex = tracker.last_row_index;

  if (rowIndex >= rows.length) {
    console.log('[DataCollector] No new rows to process.');
    return;
  }

  const dataRow = rows[rowIndex];
  if (!dataRow || !dataRow[0]?.trim()) {
    console.log(`[DataCollector] Row ${rowIndex} is empty, skipping.`);
    await pool.query('UPDATE file_tracker SET last_row_index = $1, updated_at = NOW() WHERE id = $2', [rowIndex + 1, tracker.id]);
    return;
  }

  const columnMap = buildColumnMap(rows);

  const { rows: stations } = await pool.query('SELECT station_id, station_name FROM stations');
  const { rows: pollutants } = await pool.query('SELECT pollutant_id, name, limit_value FROM pollutants');

  const stationMap = Object.fromEntries(stations.map(s => [s.station_name, s.station_id]));
  const pollutantMap = Object.fromEntries(pollutants.map(p => [p.name, { id: p.pollutant_id, limit: parseFloat(p.limit_value) }]));

  let inserted = 0;
  let alertCount = 0;

  for (const { colIndex, station, param } of columnMap) {
    if (!COLLECT.has(param)) continue;

    const stationId = stationMap[station];
    const pollutant = pollutantMap[param];
    if (!stationId || !pollutant) continue;

    const rawValue = dataRow[colIndex]?.trim();
    if (!rawValue) continue;

    const value = parseFloat(rawValue);
    if (isNaN(value)) continue;

    await pool.query(
      `INSERT INTO measurements (station_id, pollutant_id, value, validation_status)
       VALUES ($1, $2, $3, 'pending')`,
      [stationId, pollutant.id, value]
    );
    inserted++;

    if (value > pollutant.limit) {
      const level = getAlertLevel(value, pollutant.limit);
      await pool.query(
        `INSERT INTO alerts (station_id, pollutant_id, alert_level, message)
         VALUES ($1, $2, $3, $4)`,
        [stationId, pollutant.id, level,
          `${param} vrijednost ${value} premašuje granicu ${pollutant.limit}`]
      );
      alertCount++;
    }
  }

  await pool.query(
    'UPDATE file_tracker SET last_row_index = $1, updated_at = NOW() WHERE id = $2',
    [rowIndex + 1, tracker.id]
  );

  console.log(`[DataCollector] Red ${rowIndex} obrađen: ${inserted} mjerenja, ${alertCount} upozorenja.`);
}

module.exports = collectData;
