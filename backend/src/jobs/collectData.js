const cron = require('node-cron');
const collectData = require('../services/dataCollector');

// Starts the hourly data collection job.
// Runs once immediately on server start so there is no gap before the first scheduled tick.
function startDataCollection() {
  // Run immediately so data is collected as soon as the server boots
  collectData().catch(err => console.error('[DataCollector] Greška pri pokretanju:', err));

  // Schedule to run at the top of every hour (00:00, 01:00, 02:00, ...)
  cron.schedule('0 * * * *', () => {
    collectData().catch(err => console.error('[DataCollector] Greška:', err));
  });

  console.log('[DataCollector] Pokrenut, radi svaki sat.');
}

module.exports = startDataCollection;
