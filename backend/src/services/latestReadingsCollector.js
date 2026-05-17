const fs = require('fs');
const path = require('path');
const cron = require('node-cron');
const supabase = require('../db');
const { calculateDailyStatsForBatch, calculateMonthlyStatsForBatch } = require('./statisticsService');

const FILE_PATH = path.join(__dirname, '../../data/latest_readings.csv');

// Reads latest_readings.csv and batch inserts all rows into measurements table
async function collectLatestReadings() {
  const timestamp = new Date().toISOString();
  console.log(`[Collector] Starting run at ${timestamp}`);

  let rowsInserted = 0;
  let runStatus = 'success';
  let errorMessage = null;

  try {
    const content = fs.readFileSync(FILE_PATH, 'utf-8');
    const lines = content.split('\n').filter(l => l.trim());
    const dataLines = lines.slice(1); // skip header row

    // Load lookup tables once per run
    const { data: stations }   = await supabase.from('stations').select('station_id, station_name');
    const { data: pollutants } = await supabase.from('pollutants').select('pollutant_id, name');

    const stationMap   = Object.fromEntries(stations.map(s => [s.station_name, s.station_id]));
    const pollutantMap = Object.fromEntries(pollutants.map(p => [p.name, p.pollutant_id]));

    const inserts = [];

    for (const line of dataLines) {
      const [station_name, pollutant_name, value] = line.split(',').map(v => v?.trim());

      const station_id   = stationMap[station_name];
      const pollutant_id = pollutantMap[pollutant_name];

      if (!station_id) {
        console.warn(`[Collector] Stanica nije pronađena: ${station_name}`);
        continue;
      }
      if (!pollutant_id) {
        console.warn(`[Collector] Polutant nije pronađen: ${pollutant_name}`);
        continue;
      }

      inserts.push({
        station_id,
        pollutant_id,
        value: parseFloat(value),
        timestamp,
        validation_status: 'pending',
        source: 'fhmz'
      });
    }

    if (inserts.length === 0) {
      console.warn('[Collector] Nema redova za upisivanje.');
      runStatus = 'error';
      errorMessage = 'No rows to insert';
    } else {
      // Batch insert all rows in a single Supabase call
      const { error } = await supabase.from('measurements').insert(inserts);

      if (error) {
        console.error('[Collector] Greška pri upisivanju:', error.message);
        runStatus = 'error';
        errorMessage = error.message;
      } else {
        rowsInserted = inserts.length;
        console.log(`[Collector] Upisano ${inserts.length} mjerenja`);
        await calculateDailyStatsForBatch(inserts);
        await calculateMonthlyStatsForBatch(inserts);
        console.log('[Collector] Statistike ažurirane.');
      }
    }
  } catch (err) {
    console.error('[Collector] Greška pri čitanju fajla:', err.message);
    runStatus = 'error';
    errorMessage = err.message;
  }

  // Write a log entry to the collector_logs table so admins can review import history
  await supabase.from('collector_logs').insert({
    run_at: timestamp,
    rows_inserted: rowsInserted,
    status: runStatus,
    error_message: errorMessage
  });
}

// Starts the collector immediately and schedules it to run every hour
function startLatestReadingsCollector() {
  collectLatestReadings().catch(err => console.error('[Collector] Greška pri pokretanju:', err));

  // Run every hour at :00
  cron.schedule('0 * * * *', () => {
    collectLatestReadings().catch(err => console.error('[Collector] Greška:', err));
  });

  console.log('[Collector] Pokrenut, radi svaki sat.');
}

module.exports = startLatestReadingsCollector;
