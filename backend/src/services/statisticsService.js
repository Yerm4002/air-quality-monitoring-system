const supabase = require('../db');

// Calculates and upserts daily avg/min/max and exceedance count
// for a single station + pollutant combination on a given date
async function calculateDailyStats(stationId, pollutantId, date) {
  // Fetch the pollutant's legal limit so we can count how many measurements exceeded it
  const { data: pollutant } = await supabase
    .from('pollutants')
    .select('limit_value')
    .eq('pollutant_id', pollutantId)
    .single();

  const limit = pollutant ? parseFloat(pollutant.limit_value) : null;

  // Fetch all non-rejected measurements for this station/pollutant on the given day
  const { data: measurements } = await supabase
    .from('measurements')
    .select('value')
    .eq('station_id', stationId)
    .eq('pollutant_id', pollutantId)
    .gte('timestamp', `${date}T00:00:00`)
    .lt('timestamp', `${date}T23:59:59.999`)
    .neq('validation_status', 'rejected');

  if (!measurements || measurements.length === 0) return;

  const values = measurements.map(m => parseFloat(m.value));
  const daily_average = Math.round((values.reduce((a, b) => a + b, 0) / values.length) * 100) / 100;
  const daily_min = Math.min(...values);
  const daily_max = Math.max(...values);
  const exceedance_count = limit !== null ? values.filter(v => v > limit).length : 0;

  // Upsert so re-running for the same day updates instead of duplicating
  await supabase.from('daily_statistics').upsert(
    { station_id: stationId, pollutant_id: pollutantId, date, daily_average, daily_min, daily_max, exceedance_count },
    { onConflict: 'station_id,pollutant_id,date' }
  );
}

// Runs calculateDailyStats for today for each unique station + pollutant pair in the batch
async function calculateDailyStatsForBatch(insertedRows) {
  const today = new Date().toISOString().split('T')[0];
  // Deduplicate to avoid redundant DB calls for the same pair
  const unique = new Map();
  for (const row of insertedRows) {
    const key = `${row.station_id}_${row.pollutant_id}`;
    if (!unique.has(key)) unique.set(key, row);
  }
  for (const { station_id, pollutant_id } of unique.values()) {
    await calculateDailyStats(station_id, pollutant_id, today);
  }
}

// Calculates and upserts monthly avg/min/max by aggregating from daily_statistics rows
async function calculateMonthlyStats(stationId, pollutantId, month, year) {
  const monthStr = String(month).padStart(2, '0');
  // Determine the start of the next month to use as the exclusive upper bound
  const nextMonth = month === 12 ? 1 : month + 1;
  const nextYear = month === 12 ? year + 1 : year;
  const nextMonthStr = String(nextMonth).padStart(2, '0');

  const { data: dailyRows } = await supabase
    .from('daily_statistics')
    .select('daily_average, daily_min, daily_max')
    .eq('station_id', stationId)
    .eq('pollutant_id', pollutantId)
    .gte('date', `${year}-${monthStr}-01`)
    .lt('date', `${nextYear}-${nextMonthStr}-01`);

  if (!dailyRows || dailyRows.length === 0) return;

  const avgs = dailyRows.map(r => parseFloat(r.daily_average));
  const mins = dailyRows.map(r => parseFloat(r.daily_min));
  const maxs = dailyRows.map(r => parseFloat(r.daily_max));

  // Monthly average is the mean of daily averages; min/max are the extremes across all days
  const monthly_average = Math.round((avgs.reduce((a, b) => a + b, 0) / avgs.length) * 100) / 100;
  const monthly_min = Math.min(...mins);
  const monthly_max = Math.max(...maxs);

  // Upsert so re-running for the same month/year updates instead of duplicating
  await supabase.from('monthly_statistics').upsert(
    { station_id: stationId, pollutant_id: pollutantId, month, year, monthly_average, monthly_min, monthly_max },
    { onConflict: 'station_id,pollutant_id,month,year' }
  );
}

// Runs calculateMonthlyStats for the current month/year for each unique pair in the batch
async function calculateMonthlyStatsForBatch(insertedRows) {
  const now = new Date();
  const month = now.getMonth() + 1;
  const year = now.getFullYear();
  // Deduplicate to avoid redundant DB calls for the same pair
  const unique = new Map();
  for (const row of insertedRows) {
    const key = `${row.station_id}_${row.pollutant_id}`;
    if (!unique.has(key)) unique.set(key, row);
  }
  for (const { station_id, pollutant_id } of unique.values()) {
    await calculateMonthlyStats(station_id, pollutant_id, month, year);
  }
}

module.exports = { calculateDailyStatsForBatch, calculateMonthlyStatsForBatch };
