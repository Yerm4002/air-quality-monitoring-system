const cron = require('node-cron');
const collectData = require('../services/dataCollector');

function startDataCollection() {
  collectData().catch(err => console.error('[DataCollector] Greška pri pokretanju:', err));

  cron.schedule('0 * * * *', () => {
    collectData().catch(err => console.error('[DataCollector] Greška:', err));
  });

  console.log('[DataCollector] Pokrenut, radi svaki sat.');
}

module.exports = startDataCollection;
