const fs = require('fs');
const path = require('path');
const iconv = require('iconv-lite');
const supabase = require('../db');
const { calculateAndSaveAQI } = require('./aqiCalculator');
const { calculateDailyStatsForBatch, calculateMonthlyStatsForBatch } = require('./statisticsService');

// Path to the source data file provided by FHMZ (encoded in ISO-8859-1, tab-separated)
const FILE_PATH = path.join(__dirname, '../../data/hourly mean values-merima.txt');

// Local JSON file that remembers which row was last processed so the cron job can resume after a restart
const TRACKER_PATH = path.join(__dirname, '../../data/tracker.json');

// Only these pollutants are collected; others present in the file are ignored
const COLLECT = new Set(['PM10', 'PM2.5', 'CO', 'NO2', 'SO2', 'O3']);

// Parses a timestamp from the file's "M/D/YYYY H:MM AM|PM" format to ISO 8601.
// Returns null if the value is missing or unparseable (column defaults to CURRENT_TIMESTAMP).
function parseTimestamp(raw) {
  if (!raw?.trim()) return null;
  const match = raw.trim().match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})\s+(\d{1,2}):(\d{2})\s+(AM|PM)$/i);
  if (!match) return null;
  let [, month, day, year, hour, minute, ampm] = match;
  hour = parseInt(hour, 10);
  if (ampm.toUpperCase() === 'AM') {
    if (hour === 12) hour = 0;
  } else {
    if (hour !== 12) hour += 12;
  }
  const date = new Date(Date.UTC(parseInt(year, 10), parseInt(month, 10) - 1, parseInt(day, 10), hour, parseInt(minute, 10)));
  return isNaN(date.getTime()) ? null : date.toISOString();
}

// Returns the index of the next unprocessed row; initializes the tracker file if it does not exist
function getLastRowIndex() {
  if (!fs.existsSync(TRACKER_PATH)) {
    // Start at row 3 to skip the three header rows (station names, parameter names, units)
    fs.writeFileSync(TRACKER_PATH, JSON.stringify({ last_row_index: 3 }));
    return 3;
  }
  return JSON.parse(fs.readFileSync(TRACKER_PATH)).last_row_index;
}

// Persists the current row index to disk so the next run knows where to continue
function saveLastRowIndex(index) {
  fs.writeFileSync(TRACKER_PATH, JSON.stringify({ last_row_index: index }));
}

// Reads the file and splits it into a 2-D array of rows × columns
function parseFile() {
  const buffer = fs.readFileSync(FILE_PATH);
  // The file uses ISO-8859-1 encoding (Windows-1252 compatible) — decode before splitting
  const content = iconv.decode(buffer, 'ISO-8859-1');
  return content.split('\n').map(line => line.split('\t'));
}

// Builds a mapping from column index to { station, param }
// using the first two header rows of the file
function buildColumnMap(rows) {
  const stationRow = rows[0];
  const paramRow   = rows[1];
  const map = [];
  for (let i = 1; i < stationRow.length; i++) {
    const station = stationRow[i]?.trim();
    const param   = paramRow[i]?.trim();
    if (station && param) map.push({ colIndex: i, station, param });
  }
  return map;
}

// Returns the alert severity based on how many times the measured value exceeds the legal limit
function getAlertLevel(value, limit) {
  const ratio = value / limit;
  if (ratio <= 2) return 'medium';
  if (ratio <= 3) return 'high';
  return 'critical';
}

// Reads one row from the data file, inserts measurements, triggers alerts,
// recalculates AQI and statistics, then advances the tracker by one row
async function collectData() {
  const rowIndex = getLastRowIndex();
  const rows = parseFile();

  if (rowIndex >= rows.length) {
    console.log('[DataCollector] Nema novih redova za obradu.');
    return;
  }

  const dataRow = rows[rowIndex];
  // Skip completely empty rows
  if (!dataRow || !dataRow[0]?.trim()) {
    saveLastRowIndex(rowIndex + 1);
    return;
  }

  const timestamp = parseTimestamp(dataRow[0]);

  const columnMap = buildColumnMap(rows);

  // Load station and pollutant lookup tables once per run
  const { data: stations }  = await supabase.from('stations').select('station_id, station_name');
  const { data: pollutants } = await supabase.from('pollutants').select('pollutant_id, name, limit_value');

  const stationMap  = Object.fromEntries(stations.map(s => [s.station_name, s.station_id]));
  const pollutantMap = Object.fromEntries(pollutants.map(p => [p.name, { id: p.pollutant_id, limit: parseFloat(p.limit_value) }]));

  let alertCount = 0;
  const insertedRows = [];         // tracks { station_id, pollutant_id } pairs for statistics recalculation
  const affectedStationIds = new Set();

  for (const { colIndex, station, param } of columnMap) {
    if (!COLLECT.has(param)) continue;

    const stationId  = stationMap[station];
    const pollutant  = pollutantMap[param];
    if (!stationId || !pollutant) continue;

    const rawValue = dataRow[colIndex]?.trim();
    if (!rawValue) continue;

    const value = parseFloat(rawValue);
    if (isNaN(value)) continue;

    // Insert the raw measurement with validation pending; source is 'fhmz' for automated ingestion
    const record = {
      station_id: stationId,
      pollutant_id: pollutant.id,
      value,
      validation_status: 'pending',
      source: 'fhmz'
    };
    if (timestamp) record.timestamp = timestamp;
    await supabase.from('measurements').insert(record);

    insertedRows.push({ station_id: stationId, pollutant_id: pollutant.id });
    affectedStationIds.add(stationId);

    // Create an alert if the value exceeds the legal limit; severity depends on how far above it is
    if (value > pollutant.limit) {
      const level = getAlertLevel(value, pollutant.limit);
      await supabase.from('alerts').insert({
        station_id: stationId,
        pollutant_id: pollutant.id,
        alert_level: level,
        message: `${param} vrijednost ${value} premašuje granicu ${pollutant.limit}`
      });
      alertCount++;
    }
  }

  // Recalculate AQI and statistics only when at least one measurement was inserted
  if (insertedRows.length > 0) {
    await calculateAndSaveAQI([...affectedStationIds]);
    await calculateDailyStatsForBatch(insertedRows);
    await calculateMonthlyStatsForBatch(insertedRows);
  }

  saveLastRowIndex(rowIndex + 1);
  console.log(`[DataCollector] Red ${rowIndex} obrađen: ${insertedRows.length} mjerenja, ${alertCount} upozorenja.`);
}

module.exports = collectData;
