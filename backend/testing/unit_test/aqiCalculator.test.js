const { getCategory, getCategoryColor, CATEGORIES, CATEGORY_VALUES } = require('../../src/services/aqiCalculator');

describe('AQI Calculator - getCategory', () => {
  test('PM10 value 10 should be Good', () => {
    expect(getCategory('PM10', 10)).toBe('Good');
  });

  test('PM10 value 25 should be Fair', () => {
    expect(getCategory('PM10', 25)).toBe('Fair');
  });

  test('PM10 value 45 should be Moderate', () => {
    expect(getCategory('PM10', 45)).toBe('Moderate');
  });

  test('PM10 value 55 should be Poor', () => {
    expect(getCategory('PM10', 55)).toBe('Poor');
  });

  test('PM10 value 120 should be VeryPoor', () => {
    expect(getCategory('PM10', 120)).toBe('VeryPoor');
  });

  test('PM10 value 200 should be ExtremelyPoor', () => {
    expect(getCategory('PM10', 200)).toBe('ExtremelyPoor');
  });

  test('NO2 value 0 should be Good', () => {
    expect(getCategory('NO2', 0)).toBe('Good');
  });

  test('SO2 value 300 should be Moderate', () => {
    expect(getCategory('SO2', 300)).toBe('Moderate');
  });

  test('Unknown pollutant should return null', () => {
    expect(getCategory('UNKNOWN', 100)).toBeNull();
  });

  test('PM2.5 value 60 should be VeryPoor', () => {
    expect(getCategory('PM2.5', 60)).toBe('VeryPoor');
  });
});

describe('AQI Calculator - getCategoryColor', () => {
  test('Good category returns correct color', () => {
    expect(getCategoryColor('Good')).toBe('#50F0E6');
  });

  test('Poor category returns correct color', () => {
    expect(getCategoryColor('Poor')).toBe('#FF5050');
  });

  test('ExtremelyPoor category returns correct color', () => {
    expect(getCategoryColor('ExtremelyPoor')).toBe('#7D2181');
  });

  test('Unknown category returns null', () => {
    expect(getCategoryColor('Unknown')).toBeNull();
  });
});

describe('AQI Calculator - CATEGORIES and CATEGORY_VALUES', () => {
  test('CATEGORIES array has 6 elements', () => {
    expect(CATEGORIES).toHaveLength(6);
  });

  test('CATEGORIES are in correct order from best to worst', () => {
    expect(CATEGORIES[0]).toBe('Good');
    expect(CATEGORIES[5]).toBe('ExtremelyPoor');
  });

  test('Good has lowest numeric value', () => {
    expect(CATEGORY_VALUES['Good']).toBe(1);
  });

  test('ExtremelyPoor has highest numeric value', () => {
    expect(CATEGORY_VALUES['ExtremelyPoor']).toBe(6);
  });
});
