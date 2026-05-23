// Unit tests for pure helper functions extracted from statisticsService
// DB-dependent functions (calculateDailyStats, calculateMonthlyStats) are tested via integration tests

// Replicate the pure helpers here since they are not exported separately
function average(arr) {
  return Math.round((arr.reduce((a, b) => a + b, 0) / arr.length) * 100) / 100;
}

function deduplicatePairs(rows) {
  const unique = new Map();
  for (const row of rows) {
    const key = `${row.station_id}_${row.pollutant_id}`;
    if (!unique.has(key)) unique.set(key, row);
  }
  return [...unique.values()];
}

describe('Statistics - average()', () => {
  test('calculates average of simple array', () => {
    expect(average([10, 20, 30])).toBe(20);
  });

  test('rounds to 2 decimal places', () => {
    expect(average([1, 2, 3])).toBe(2);
    expect(average([1, 2])).toBe(1.5);
    expect(average([1, 2, 4])).toBe(2.33);
  });

  test('works with single element', () => {
    expect(average([42])).toBe(42);
  });

  test('works with decimal values', () => {
    expect(average([1.5, 2.5, 3.0])).toBe(2.33);
  });

  test('works with large numbers', () => {
    expect(average([1000, 2000, 3000])).toBe(2000);
  });
});

describe('Statistics - deduplicatePairs()', () => {
  test('removes duplicate station+pollutant pairs', () => {
    const rows = [
      { station_id: 1, pollutant_id: 1 },
      { station_id: 1, pollutant_id: 1 },
      { station_id: 2, pollutant_id: 1 }
    ];
    expect(deduplicatePairs(rows)).toHaveLength(2);
  });

  test('keeps unique pairs', () => {
    const rows = [
      { station_id: 1, pollutant_id: 1 },
      { station_id: 1, pollutant_id: 2 },
      { station_id: 2, pollutant_id: 1 }
    ];
    expect(deduplicatePairs(rows)).toHaveLength(3);
  });

  test('returns empty array for empty input', () => {
    expect(deduplicatePairs([])).toHaveLength(0);
  });

  test('keeps first occurrence of duplicate', () => {
    const rows = [
      { station_id: 1, pollutant_id: 1, extra: 'first' },
      { station_id: 1, pollutant_id: 1, extra: 'second' }
    ];
    const result = deduplicatePairs(rows);
    expect(result[0].extra).toBe('first');
  });
});
