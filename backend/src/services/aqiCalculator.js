const supabase = require('../db');

// EAQI breakpoint thresholds per pollutant (µg/m³).
// Each array contains the lower bounds for: Good, Fair, Moderate, Poor, VeryPoor, ExtremelyPoor
const THRESHOLDS = {
  'PM2.5': [0, 10, 20, 25, 50, 75],
  'PM10':  [0, 20, 40, 50, 100, 150],
  'NO2':   [0, 40, 90, 120, 230, 340],
  'O3':    [0, 50, 100, 130, 240, 380],
  'SO2':   [0, 100, 200, 350, 500, 750]
};

const CATEGORIES = ['Good', 'Fair', 'Moderate', 'Poor', 'VeryPoor', 'ExtremelyPoor'];

// Numeric value assigned to each category so the worst one can be found with Math.max
const CATEGORY_VALUES = { Good: 1, Fair: 2, Moderate: 3, Poor: 4, VeryPoor: 5, ExtremelyPoor: 6 };

// Hex color associated with each EAQI category (used by the frontend for map/chart coloring)
const CATEGORY_COLORS = {
  Good:         '#50F0E6',
  Fair:         '#50CCAA',
  Moderate:     '#F0E641',
  Poor:         '#FF5050',
  VeryPoor:     '#960032',
  ExtremelyPoor:'#7D2181'
};

// Pollutants included in the EAQI calculation
const AQI_POLLUTANTS = ['PM2.5', 'PM10', 'NO2', 'O3', 'SO2'];

// Returns the EAQI category string for a measured concentration of a given pollutant
function getCategory(pollutant, value) {
  const thresholds = THRESHOLDS[pollutant];
  if (!thresholds) return null;
  // Iterate from the highest threshold downward and return the first that the value meets
  for (let i = thresholds.length - 1; i >= 0; i--) {
    if (value >= thresholds[i]) return CATEGORIES[i];
  }
  return CATEGORIES[0];
}

// Returns the display color for a given EAQI category string
function getCategoryColor(category) {
  return CATEGORY_COLORS[category] || null;
}

// Calculates EAQI for each station in stationIds and inserts a new row per station.
// A new row is always inserted (not upserted) so the history is preserved hour by hour.
async function calculateAndSaveAQI(stationIds) {
  const { data: pollutants, error: pError } = await supabase
    .from('pollutants')
    .select('pollutant_id, name');

  if (pError) {
    console.error('[AQI] Failed to load pollutants:', pError.message);
    return;
  }

  // Build a lookup map from pollutant name to its database ID
  const pollutantMap = Object.fromEntries(pollutants.map(p => [p.name, p.pollutant_id]));

  for (const stationId of stationIds) {
    const categories = [];

    for (const pollutantName of AQI_POLLUTANTS) {
      const pollutantId = pollutantMap[pollutantName];
      if (!pollutantId) continue;

      // Fetch only the single most recent measurement for this station + pollutant
      const { data } = await supabase
        .from('measurements')
        .select('value')
        .eq('station_id', stationId)
        .eq('pollutant_id', pollutantId)
        .order('timestamp', { ascending: false })
        .limit(1)
        .maybeSingle();

      if (data) {
        const category = getCategory(pollutantName, data.value);
        if (category) categories.push(category);
      }
    }

    if (categories.length === 0) continue;

    // Overall EAQI is determined by the worst (highest) individual pollutant category
    const worstValue    = Math.max(...categories.map(c => CATEGORY_VALUES[c]));
    const worstCategory = CATEGORIES[worstValue - 1];
    const color         = getCategoryColor(worstCategory);

    // Insert a new record; the public /aqi endpoint deduplicates to get the latest per station
    const { error: iError } = await supabase
      .from('aqi_values')
      .insert({ station_id: stationId, aqi_value: worstValue, aqi_category: worstCategory, color });

    if (iError) {
      console.error(`[AQI] Failed to insert AQI for station ${stationId}:`, iError.message);
    }
  }
}

module.exports = { calculateAndSaveAQI, getCategory, getCategoryColor, CATEGORIES, CATEGORY_VALUES };
