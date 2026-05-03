const fs = require('fs');
const path = require('path');
const iconv = require('iconv-lite');
const supabase = require('../db');

const FILE_PATH = path.join(__dirname, '../../data/hourly mean values-merima.txt');
const TRACKER_PATH = path.join(__dirname, '../../data/tracker.json');
const COLLECT = new Set(['PM10', 'CO', 'NO2', 'SO2', 'O3']);

function getLastRowIndex() {
  if (!fs.existsSync(TRACKER_PATH)) {
    fs.writeFileSync(TRACKER_PATH, JSON.stringify({ last_row_index: 3 }));
    return 3;
  }
  return JSON.parse(fs.readFileSync(TRACKER_PATH)).last_row_index;
}

function saveLastRowIndex(index) {
  fs.writeFileSync(TRACKER_PATH, JSON.stringify({ last_row_index: index }));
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
  const rowIndex = getLastRowIndex();
  const rows = parseFile();

  if (rowIndex >= rows.length) {
    console.log('[DataCollector] Nema novih redova za obradu.');
    return;
  }

  const dataRow = rows[rowIndex];
  if (!dataRow || !dataRow[0]?.trim()) {
    saveLastRowIndex(rowIndex + 1);
    return;
  }

  const columnMap = buildColumnMap(rows);

  const { data: stations } = await supabase.from('stations').select('station_id, station_name');
  const { data: pollutants } = await supabase.from('pollutants').select('pollutant_id, name, limit_value');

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

    await supabase.from('measurements').insert({
      station_id: stationId,
      pollutant_id: pollutant.id,
      value,
      validation_status: 'pending'
    });
    inserted++;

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

  saveLastRowIndex(rowIndex + 1);
  console.log(`[DataCollector] Red ${rowIndex} obrađen: ${inserted} mjerenja, ${alertCount} upozorenja.`);
}

module.exports = collectData;
