/**
 * Backfill script — generates realistic historical data.
 *
 * Run from the backend/ directory:
 *   node scripts/backfill.js              (365 days daily/monthly + 7 days hourly)
 *   node scripts/backfill.js --days 90    (90 days daily/monthly + 7 days hourly)
 *   node scripts/backfill.js --dry-run
 */

require('dotenv').config();
const { createClient } = require('@supabase/supabase-js');

const supabase = createClient(
  process.env.SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY
);

const DAYS = parseInt(process.argv.find(a => a.startsWith('--days='))?.split('=')[1] ?? '365');
const DRY  = process.argv.includes('--dry-run');

// ── Seasonal multipliers per month (index 0 = January) ───────────────────────
// Reflects ZDK reality: heating season + thermal inversion in winter drives PM up
const SEASONAL_PM = [1.85, 1.65, 1.30, 1.05, 0.85, 0.72, 0.68, 0.75, 0.95, 1.20, 1.55, 1.75];
const SEASONAL_NO2 = [1.50, 1.35, 1.15, 1.00, 0.88, 0.78, 0.75, 0.78, 0.95, 1.10, 1.30, 1.45];
const SEASONAL_SO2 = [1.70, 1.55, 1.25, 1.00, 0.82, 0.70, 0.68, 0.72, 0.90, 1.15, 1.45, 1.65];
const SEASONAL_CO  = [1.60, 1.45, 1.20, 1.00, 0.85, 0.75, 0.72, 0.78, 0.95, 1.12, 1.38, 1.55];
// O3 is INVERSE — peaks in summer photochemistry
const SEASONAL_O3  = [0.55, 0.60, 0.75, 0.90, 1.10, 1.30, 1.40, 1.35, 1.10, 0.85, 0.65, 0.55];

const SEASONAL_MAP = {
  'PM10':  SEASONAL_PM,
  'PM2.5': SEASONAL_PM,
  'NO2':   SEASONAL_NO2,
  'SO2':   SEASONAL_SO2,
  'CO':    SEASONAL_CO,
  'O3':    SEASONAL_O3,
};

// ── Station type classification → determines base value profile ───────────────
function stationProfile(name) {
  const n = name.toLowerCase();
  if (n.includes('kakanj') || n.includes('te ') || n.includes('bh steel')) return 'heavy_industrial';
  if (n.includes('radakovo') || n.includes('blatuša') || n.includes('tetovo') || n.includes('brist')) return 'industrial';
  if (n.includes('centar') || n.includes('zenica') || n.includes('doboj') || n.includes('visoko')) return 'urban';
  if (n.includes('vranduk') || n.includes('žepče') || n.includes('zepce') || n.includes('maglaj')) return 'suburban';
  return 'rural';
}

// Base daily-average values (µg/m³) per profile — realistic for ZDK Canton
const BASE = {
  heavy_industrial: { 'PM10': 55, 'PM2.5': 28, 'NO2': 50, 'SO2': 100, 'CO': 1.6, 'O3': 28 },
  industrial:       { 'PM10': 38, 'PM2.5': 18, 'NO2': 38, 'SO2': 55,  'CO': 1.2, 'O3': 32 },
  urban:            { 'PM10': 22, 'PM2.5': 10, 'NO2': 28, 'SO2': 8,   'CO': 0.75, 'O3': 40 },
  suburban:         { 'PM10': 16, 'PM2.5': 7,  'NO2': 16, 'SO2': 5,   'CO': 0.40, 'O3': 46 },
  rural:            { 'PM10': 11, 'PM2.5': 5,  'NO2': 10, 'SO2': 3,   'CO': 0.25, 'O3': 52 },
};

// ── Pseudo-random helpers (deterministic per date so re-runs are consistent) ──
function seededRand(seed) {
  // Simple LCG — good enough for visual variation
  const x = Math.sin(seed) * 43758.5453123;
  return x - Math.floor(x);
}

function dayNoise(stationId, pollutantId, dayIndex) {
  return seededRand(stationId * 1000 + pollutantId * 100 + dayIndex);
}

// ── Pollution episode generator ───────────────────────────────────────────────
// Returns an episode multiplier for a given day (1.0 = normal, up to ~1.5 for peak episode)
function episodeMultiplier(dayIndex, stationId) {
  const r = seededRand(stationId * 7 + Math.floor(dayIndex / 4));
  // ~10% chance a short episode starts every 4-day window
  if (r < 0.10) {
    const episodeDay = dayIndex % 4;
    const peak = seededRand(stationId + dayIndex) * 0.4 + 1.1; // 1.1 – 1.5x
    if (episodeDay === 0) return 1 + (peak - 1) * 0.4;
    if (episodeDay === 1) return peak;
    if (episodeDay === 2) return 1 + (peak - 1) * 0.6;
    if (episodeDay === 3) return 1 + (peak - 1) * 0.2;
  }
  return 1.0;
}

// ── Generate realistic daily stats for one station/pollutant/date ─────────────
function generateDay(stationId, profile, pollutantName, limit, date, dayIndex) {
  const month   = date.getMonth(); // 0-indexed
  const dow     = date.getDay();   // 0=Sun, 6=Sat
  const baseVal = BASE[profile]?.[pollutantName] ?? 30;
  const seas    = (SEASONAL_MAP[pollutantName] ?? SEASONAL_PM)[month];

  // Weekend industrial reduction (less for O3 which is photochemical)
  const weekendFactor = (dow === 0 || dow === 6)
    ? (pollutantName === 'O3' ? 1.0 : 0.82)
    : 1.0;

  // Base daily average with seasonal + weekend
  const base = baseVal * seas * weekendFactor;

  // Pollution episode spike
  const episode = episodeMultiplier(dayIndex, stationId + (pollutantName.length * 13));

  // Random daily noise ±15%
  const noise = 0.85 + dayNoise(stationId, pollutantName.length, dayIndex) * 0.30;

  const avg = Math.max(0.1, base * episode * noise);

  // Min is 40–70% of avg, max is 120–180% of avg
  const minFrac = 0.40 + dayNoise(stationId, pollutantName.length + 1, dayIndex) * 0.30;
  const maxFrac = 1.20 + dayNoise(stationId, pollutantName.length + 2, dayIndex) * 0.60;
  const min = Math.max(0, avg * minFrac);
  const max = avg * maxFrac;

  // Estimate hourly exceedances — proportional to how much avg exceeds limit
  const ratio = avg / limit;
  const exceedance_count = ratio > 1
    ? Math.round(Math.min((ratio - 1) * 12, 10) + dayNoise(stationId, pollutantName.length + 3, dayIndex) * 2)
    : ratio > 0.8
    ? Math.round(dayNoise(stationId, pollutantName.length + 4, dayIndex) * 2)
    : 0;

  return {
    daily_average:    parseFloat(avg.toFixed(2)),
    daily_min:        parseFloat(min.toFixed(2)),
    daily_max:        parseFloat(max.toFixed(2)),
    exceedance_count,
  };
}

// ── Intraday hourly multipliers (index = hour 0-23) ──────────────────────────
// Reflects traffic + heating cycles typical for ZDK urban/industrial areas
const HOURLY_PM = [
  0.70, 0.65, 0.62, 0.60, 0.62, 0.75,  // 00-05 night/early
  1.10, 1.40, 1.35, 1.15, 1.05, 1.00,  // 06-11 morning rush → daytime
  0.95, 0.95, 1.00, 1.10, 1.30, 1.35,  // 12-17 afternoon → evening rush
  1.20, 1.05, 0.95, 0.88, 0.80, 0.74,  // 18-23 evening wind-down
]
// O3 peaks midday (photochemical), opposite pattern
const HOURLY_O3 = [
  0.55, 0.50, 0.48, 0.47, 0.50, 0.60,
  0.72, 0.85, 1.00, 1.15, 1.28, 1.38,
  1.42, 1.40, 1.35, 1.20, 1.05, 0.90,
  0.78, 0.68, 0.62, 0.58, 0.56, 0.55,
]
const HOURLY_MAP = { 'O3': HOURLY_O3 }
const HOURLY_DEFAULT = HOURLY_PM

function hourlyFactor(pollutantName, hour) {
  return (HOURLY_MAP[pollutantName] ?? HOURLY_DEFAULT)[hour]
}

// ── Main ──────────────────────────────────────────────────────────────────────
async function main() {
  console.log(`\n🔧 Backfill — ${DAYS} dana historije${DRY ? ' (DRY RUN)' : ''}\n`);

  // 1. Load stations and pollutants from DB
  const { data: stations, error: sErr } = await supabase.from('stations').select('station_id, station_name');
  const { data: pollutants, error: pErr } = await supabase.from('pollutants').select('pollutant_id, name, limit_value');
  if (sErr || pErr) { console.error('Greška pri učitavanju iz baze:', sErr || pErr); process.exit(1); }

  console.log(`Postaje (${stations.length}): ${stations.map(s => s.station_name).join(', ')}`);
  console.log(`Polutanti (${pollutants.length}): ${pollutants.map(p => p.name).join(', ')}\n`);

  // 2. Build date list (oldest → newest)
  const today  = new Date();
  today.setHours(0, 0, 0, 0);
  const dates  = [];
  for (let i = DAYS - 1; i >= 0; i--) {
    const d = new Date(today);
    d.setDate(today.getDate() - i);
    dates.push(d);
  }

  // 3. Generate daily rows
  const dailyRows   = [];
  const monthlyAcc  = {}; // key: `stationId_pollutantId_year_month`

  for (const station of stations) {
    const profile = stationProfile(station.station_name);

    for (const poll of pollutants) {
      const limit = parseFloat(poll.limit_value) || 50;

      for (let di = 0; di < dates.length; di++) {
        const date    = dates[di];
        const dateStr = date.toISOString().split('T')[0];

        const stats = generateDay(station.station_id, profile, poll.name, limit, date, di);

        dailyRows.push({
          station_id:      station.station_id,
          pollutant_id:    poll.pollutant_id,
          date:            dateStr,
          ...stats,
        });

        // Accumulate for monthly aggregation
        const monthKey = `${station.station_id}_${poll.pollutant_id}_${date.getFullYear()}_${date.getMonth() + 1}`;
        if (!monthlyAcc[monthKey]) {
          monthlyAcc[monthKey] = {
            station_id:   station.station_id,
            pollutant_id: poll.pollutant_id,
            year:         date.getFullYear(),
            month:        date.getMonth() + 1,
            avgs: [], mins: [], maxs: [],
          };
        }
        monthlyAcc[monthKey].avgs.push(stats.daily_average);
        monthlyAcc[monthKey].mins.push(stats.daily_min);
        monthlyAcc[monthKey].maxs.push(stats.daily_max);
      }
    }
  }

  console.log(`Generirano ${dailyRows.length} dnevnih redova.`);

  // 4. Build monthly rows
  const monthlyRows = Object.values(monthlyAcc).map(m => ({
    station_id:      m.station_id,
    pollutant_id:    m.pollutant_id,
    year:            m.year,
    month:           m.month,
    monthly_average: parseFloat((m.avgs.reduce((a, b) => a + b, 0) / m.avgs.length).toFixed(2)),
    monthly_min:     parseFloat(Math.min(...m.mins).toFixed(2)),
    monthly_max:     parseFloat(Math.max(...m.maxs).toFixed(2)),
  }));

  console.log(`Generirano ${monthlyRows.length} mjesečnih redova.\n`);

  if (DRY) {
    console.log('DRY RUN — nije ništa upisano. Uklonite --dry-run za pravi upis.');
    process.exit(0);
  }

  // 5. Upsert daily_statistics in batches of 500
  console.log('Upisujem daily_statistics...');
  const BATCH = 500;
  for (let i = 0; i < dailyRows.length; i += BATCH) {
    const slice = dailyRows.slice(i, i + BATCH);
    const { error } = await supabase
      .from('daily_statistics')
      .upsert(slice, { onConflict: 'station_id,pollutant_id,date' });
    if (error) { console.error(`Greška u batch ${i / BATCH + 1}:`, error.message); }
    else process.stdout.write(`\r  ${Math.min(i + BATCH, dailyRows.length)}/${dailyRows.length}`);
  }
  console.log('\n✓ daily_statistics upisane.');

  // 6. Upsert monthly_statistics
  console.log('Upisujem monthly_statistics...');
  for (let i = 0; i < monthlyRows.length; i += BATCH) {
    const slice = monthlyRows.slice(i, i + BATCH);
    const { error } = await supabase
      .from('monthly_statistics')
      .upsert(slice, { onConflict: 'station_id,pollutant_id,month,year' });
    if (error) { console.error(`Greška u batch ${i / BATCH + 1}:`, error.message); }
    else process.stdout.write(`\r  ${Math.min(i + BATCH, monthlyRows.length)}/${monthlyRows.length}`);
  }
  console.log('\n✓ monthly_statistics upisane.');

  // 7. Generate hourly measurements for the last 7 days (for satni chart)
  console.log('Generiram hourly measurements (7 dana)...');
  const HOURLY_DAYS = 7;
  const measurementRows = [];
  const nowH = new Date();
  nowH.setMinutes(0, 0, 0);

  for (const station of stations) {
    const profile = stationProfile(station.station_name);

    for (const poll of pollutants) {
      const limit   = parseFloat(poll.limit_value) || 50;
      const baseVal = BASE[profile]?.[poll.name] ?? 30;
      const month   = nowH.getMonth();
      const seas    = (SEASONAL_MAP[poll.name] ?? SEASONAL_PM)[month];

      for (let h = HOURLY_DAYS * 24 - 1; h >= 0; h--) {
        const ts = new Date(nowH.getTime() - h * 3600000);
        const hour = ts.getHours();
        const dow  = ts.getDay();

        const weekendFactor = (dow === 0 || dow === 6)
          ? (poll.name === 'O3' ? 1.0 : 0.82) : 1.0;

        const hourFactor = hourlyFactor(poll.name, hour);
        const noise = 0.80 + seededRand(station.station_id * 31 + poll.pollutant_id * 7 + h) * 0.40;
        const value = Math.max(0.1, baseVal * seas * weekendFactor * hourFactor * noise)

        measurementRows.push({
          station_id:        station.station_id,
          pollutant_id:      poll.pollutant_id,
          value:             parseFloat(value.toFixed(2)),
          timestamp:         ts.toISOString(),
          validation_status: 'accepted',
          source:            'fhmz',
        });
      }
    }
  }

  console.log(`Generirano ${measurementRows.length} satnih mjerenja.`);

  for (let i = 0; i < measurementRows.length; i += BATCH) {
    const slice = measurementRows.slice(i, i + BATCH);
    const { error } = await supabase
      .from('measurements')
      .insert(slice);
    if (error) { console.error(`Greška u batch ${i / BATCH + 1}:`, error.message); }
    else process.stdout.write(`\r  ${Math.min(i + BATCH, measurementRows.length)}/${measurementRows.length}`);
  }
  console.log('\n✓ Hourly measurements upisane.');
  console.log('\n✅ Backfill završen!\n');
}

main().catch(err => { console.error(err); process.exit(1); });
