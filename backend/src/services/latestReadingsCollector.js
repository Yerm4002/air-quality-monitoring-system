const fs = require('fs');
const path = require('path');
const cron = require('node-cron');
const supabase = require('../db');
const { calculateAndSaveAQI } = require('./aqiCalculator');
const { calculateDailyStatsForBatch, calculateMonthlyStatsForBatch } = require('./statisticsService');

const FILE_PATH = path.join(__dirname, '../../data/latest_readings.csv');

function getAlertLevel(value, limit) {
  const ratio = value / limit;
  if (ratio <= 2) return 'medium';
  if (ratio <= 3) return 'high';
  return 'critical';
}

// Reads latest_readings.csv and batch inserts all rows into measurements table
async function collectLatestReadings() {
  // Round to the nearest 5-minute boundary so re-runs within the same window
  // produce the same timestamp and don't create duplicate rows in the satni view.
  const now = new Date();
  now.setSeconds(0, 0);
  now.setMinutes(Math.floor(now.getMinutes() / 5) * 5);
  const timestamp = now.toISOString();
  console.log(`[Collector] Starting run at ${timestamp}`);

  let rowsInserted = 0;
  let runStatus = 'success';
  let errorMessage = null;
  let inserts = [];
  let alerts = [];

  try {
    const content = fs.readFileSync(FILE_PATH, 'utf-8');
    const lines = content.split('\n').filter(l => l.trim());
    const dataLines = lines.slice(1); // skip header row

    // Load lookup tables once per run (include limit_value for alert checking)
    const { data: stations }   = await supabase.from('stations').select('station_id, station_name');
    const { data: pollutants } = await supabase.from('pollutants').select('pollutant_id, name, limit_value');

    const stationMap   = Object.fromEntries(stations.map(s => [s.station_name, s.station_id]));
    const pollutantMap = Object.fromEntries(
      pollutants.map(p => [p.name, { id: p.pollutant_id, limit: parseFloat(p.limit_value) }])
    );

    

    for (const line of dataLines) {
      const [station_name, pollutant_name, value] = line.split(',').map(v => v?.trim());

      const station_id = stationMap[station_name];
      const pollutant  = pollutantMap[pollutant_name];

      if (!station_id) {
        console.warn(`[Collector] Stanica nije pronađena: ${station_name}`);
        continue;
      }
      if (!pollutant) {
        console.warn(`[Collector] Polutant nije pronađen: ${pollutant_name}`);
        continue;
      }

      // Add ±15% random variation to simulate real sensor fluctuation
      const variation = 1 + (Math.random() * 0.3 - 0.15);
      const numValue = Math.max(0, parseFloat(value) * variation);

      inserts.push({
        station_id,
        pollutant_id: pollutant.id,
        value: numValue,
        timestamp,
        validation_status: 'pending',
        source: 'fhmz'
      });

      // Queue an alert if the value exceeds the legal limit
      if (!isNaN(pollutant.limit) && numValue > pollutant.limit) {
        alerts.push({
          station_id,
          pollutant_id: pollutant.id,
          alert_level: getAlertLevel(numValue, pollutant.limit),
          message: `${pollutant_name} vrijednost ${numValue} premašuje granicu ${pollutant.limit}`
        });
      }
    }

    if (inserts.length === 0) {
      console.warn('[Collector] Nema redova za upisivanje.');
      runStatus = 'error';
      errorMessage = 'No rows to insert';
    } else {
      // Batch insert measurements
      const { error: insertError } = await supabase.from('measurements').insert(inserts);

      if (insertError) {
        console.error('[Collector] Greška pri upisivanju:', insertError.message);
        runStatus = 'error';
        errorMessage = insertError.message;
      } else {
        rowsInserted = inserts.length;
        console.log(`[Collector] Upisano ${inserts.length} mjerenja`);

        // Insert alerts only if no unresolved alert exists for that station+pollutant
        if (alerts.length > 0) {
          const { data: existing } = await supabase
            .from('alerts')
            .select('station_id, pollutant_id')
            .eq('is_resolved', false)

          const existingSet = new Set(
            (existing || []).map(a => `${a.station_id}_${a.pollutant_id}`)
          )

          const newAlerts = alerts.filter(
            a => !existingSet.has(`${a.station_id}_${a.pollutant_id}`)
          )

          if (newAlerts.length > 0) {
            await supabase.from('alerts').insert(newAlerts)
            console.log(`[Collector] Kreirano ${newAlerts.length} novih upozorenja.`)
          } else {
            console.log('[Collector] Sva upozorenja već postoje, ništa novo.')
          }
        }

        // Recalculate AQI for every station that got new readings
        const uniqueStationIds = [...new Set(inserts.map(r => r.station_id))];
        await calculateAndSaveAQI(uniqueStationIds);

        // Recalculate daily and monthly statistics
        await calculateDailyStatsForBatch(inserts);
        await calculateMonthlyStatsForBatch(inserts);
        console.log('[Collector] AQI i statistike ažurirane.');
      }
    }
  } catch (err) {
    console.error('[Collector] Greška pri čitanju fajla:', err.message);
    runStatus = 'error';
    errorMessage = err.message;
  }

  // Write a log entry to the collector_logs table so admins can review import history
  const uniqueStationIds = [...new Set(inserts.map(r => r.station_id))];

  for (const stationId of uniqueStationIds) {
    const stationRows = inserts.filter(r => r.station_id === stationId).length;
    await supabase.from('collector_logs').insert({
      run_at: timestamp,
      rows_inserted: stationRows,
      status: runStatus,
      error_message: errorMessage,
      station_id: stationId
    });
  }

  if (uniqueStationIds.length === 0) {
    await supabase.from('collector_logs').insert({
      run_at: timestamp,
      rows_inserted: 0,
      status: runStatus,
      error_message: errorMessage,
      station_id: null
    });
  }

  
  
}

// Starts the collector and schedules it to run every hour.
// Awaits the initial run so the server logs show completion before "Pokrenut".
async function startLatestReadingsCollector() {
  try {
    await collectLatestReadings();
  } catch (err) {
    console.error('[Collector] Greška pri pokretanju:', err.message);
  }

  // Run every hour
  cron.schedule('0 * * * *', () => {
    collectLatestReadings().catch(err => console.error('[Collector] Greška:', err.message));
  });

  console.log('[Collector] Pokrenut, radi svake 5 minuta.');
}

module.exports = startLatestReadingsCollector;
