const fs = require('fs');
const path = require('path');
const iconv = require('iconv-lite');
const supabase = require('../db');
const { calculateAndSaveAQI } = require('./aqiCalculator');
const { calculateDailyStatsForBatch, calculateMonthlyStatsForBatch } = require('./statisticsService');

// Path to the CSV file with columns: station_name, pollutant_name, value, timestamp
const FILE_PATH = path.join(__dirname, '../../data/measurements_zdk_full.csv');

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

// Returns the index of the next unprocessed row; initializes the tracker at row 1 (skip header)
function getLastRowIndex() {
  if (!fs.existsSync(TRACKER_PATH)) {
    fs.writeFileSync(TRACKER_PATH, JSON.stringify({ last_row_index: 1 }));
    return 1;
  }
  return JSON.parse(fs.readFileSync(TRACKER_PATH)).last_row_index;
}

// Persists the current row index to disk so the next run knows where to continue
function saveLastRowIndex(index) {
  fs.writeFileSync(TRACKER_PATH, JSON.stringify({ last_row_index: index }));
}

// Reads the CSV file and returns an array of parsed row objects
// CSV format: station_name, pollutant_name, value, timestamp
function parseFile() {
  const buffer = fs.readFileSync(FILE_PATH);
  const content = iconv.decode(buffer, 'ISO-8859-1');
  const lines = content.split('\n').filter(l => l.trim());

  // Skip header row (index 0), parse each data row into an object
  return lines.slice(1).map(line => {
    const [station_name, pollutant_name, value, timestamp] = line.split(',').map(v => v?.trim());
    return { station_name, pollutant_name, value, timestamp };
  });
}

// Returns the alert severity based on how many times the measured value exceeds the legal limit
function getAlertLevel(value, limit) {
  const ratio = value / limit;
  if (ratio <= 2) return 'medium';
  if (ratio <= 3) return 'high';
  return 'critical';
}

// Reads one row from the CSV, inserts the measurement, triggers alerts if needed,
// recalculates AQI and statistics, then advances the tracker by one row
async function collectData() {
  const rows = parseFile();
  const rowIndex = getLastRowIndex();

  if (rowIndex > rows.length) {
    console.log('[DataCollector] Nema novih redova za obradu.');
    return;
  }

  // rowIndex 1 = first data row, but rows array is 0-indexed after slice
  const dataRow = rows[rowIndex - 1];
  if (!dataRow || !dataRow.station_name) {
    saveLastRowIndex(rowIndex + 1);
    return;
  }

  const { station_name, pollutant_name, value: rawValue, timestamp } = dataRow;

  if (!COLLECT.has(pollutant_name)) {
    saveLastRowIndex(rowIndex + 1);
    console.log(`[DataCollector] Red ${rowIndex} preskočen (${pollutant_name} nije u listi).`);
    return;
  }

  // Load station and pollutant lookup tables
  const { data: stations }   = await supabase.from('stations').select('station_id, station_name');
  const { data: pollutants } = await supabase.from('pollutants').select('pollutant_id, name, limit_value');

  const stationMap   = Object.fromEntries(stations.map(s => [s.station_name, s.station_id]));
  const pollutantMap = Object.fromEntries(pollutants.map(p => [p.name, { id: p.pollutant_id, limit: parseFloat(p.limit_value) }]));

  const stationId = stationMap[station_name];
  const pollutant = pollutantMap[pollutant_name];

  if (!stationId || !pollutant) {
    saveLastRowIndex(rowIndex + 1);
    console.log(`[DataCollector] Red ${rowIndex} preskočen (stanica ili polutant nisu pronađeni: ${station_name}, ${pollutant_name}).`);
    return;
  }

  const value = parseFloat(rawValue);
  if (isNaN(value)) {
    saveLastRowIndex(rowIndex + 1);
    return;
  }

  // Insert the measurement; use timestamp from file if available, otherwise let DB default to now
  await supabase.from('measurements').insert({
    station_id: stationId,
    pollutant_id: pollutant.id,
    value,
    timestamp: timestamp || undefined,
    validation_status: 'pending',
    source: 'fhmz'
  });

  let alertCount = 0;

  // Create an alert if the value exceeds the legal limit
  if (value > pollutant.limit) {
    const level = getAlertLevel(value, pollutant.limit);
    await supabase.from('alerts').insert({
      station_id: stationId,
      pollutant_id: pollutant.id,
      alert_level: level,
      message: `${pollutant_name} vrijednost ${value} premašuje granicu ${pollutant.limit}`
    });
    alertCount++;
  }

  // Recalculate AQI and statistics for this station
  await calculateAndSaveAQI([stationId]);
  await calculateDailyStatsForBatch([{ station_id: stationId, pollutant_id: pollutant.id }]);
  await calculateMonthlyStatsForBatch([{ station_id: stationId, pollutant_id: pollutant.id }]);

  saveLastRowIndex(rowIndex + 1);
  console.log(`[DataCollector] Red ${rowIndex} obrađen: ${station_name} - ${pollutant_name} = ${value}, ${alertCount} upozorenja.`);
}

module.exports = collectData;
