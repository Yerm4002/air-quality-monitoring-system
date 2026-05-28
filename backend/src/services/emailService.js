const nodemailer = require('nodemailer');
const supabase   = require('../db');

// SMTP transport configured via environment variables.
// Required .env entries: SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASS, NOTIFY_EMAIL
const transporter = nodemailer.createTransport({
  host: process.env.SMTP_HOST,
  port: parseInt(process.env.SMTP_PORT || '587'),
  secure: false,
  auth: {
    user: process.env.SMTP_USER,
    pass: process.env.SMTP_PASS
  }
});

// Returns false when SMTP is not configured so callers can skip silently
function isConfigured() {
  return !!(process.env.SMTP_HOST && process.env.SMTP_USER && process.env.SMTP_PASS && process.env.NOTIFY_EMAIL);
}

// Sends an email notification when a new alert is created
async function sendAlertEmail(alert) {
  if (!isConfigured()) {
    console.warn('[Email] SMTP not configured — skipping alert notification');
    return;
  }

  const subject = `[ISKZ] Nova notifikacija: ${alert.alert_level || 'UPOZORENJE'}`;
  const body = [
    `Nova notifikacija je kreirana u sistemu ISKZ.`,
    ``,
    `Stanica:   ${alert.station_name || alert.station_id}`,
    `Polutant:  ${alert.pollutant_name || alert.pollutant_id || '-'}`,
    `Nivo:      ${alert.alert_level}`,
    `Poruka:    ${alert.message}`,
    `Vrijeme:   ${new Date().toLocaleString('bs-BA')}`
  ].join('\n');

  try {
    await transporter.sendMail({
      from: process.env.SMTP_USER,
      to: process.env.NOTIFY_EMAIL,
      subject,
      text: body
    });
    console.log('[Email] Alert notification sent to', process.env.NOTIFY_EMAIL);
  } catch (err) {
    console.error('[Email] Failed to send alert notification:', err.message);
  }

  // Notify subscribers whose region matches the alert's station city
  try {
    // Look up the station's region (city) if we only have station_id
    let stationRegion = alert.station_region || null;
    if (!stationRegion && alert.station_id) {
      const { data: st } = await supabase
        .from('stations')
        .select('city')
        .eq('station_id', alert.station_id)
        .single();
      stationRegion = st?.city || null;
    }

    const { data: subs } = await supabase
      .from('alert_subscriptions')
      .select('email, region, min_level');

    const LEVEL_ORDER = { critical: 0, high: 1, medium: 2, low: 3 };
    const alertOrder  = LEVEL_ORDER[alert.alert_level] ?? 99;

    for (const sub of (subs || [])) {
      // null region = sve regije, inače mora matchovati
      if (sub.region && sub.region !== stationRegion) continue;
      if (sub.min_level && alertOrder > (LEVEL_ORDER[sub.min_level] ?? 99)) continue;

      await transporter.sendMail({
        from: process.env.SMTP_USER,
        to:   sub.email,
        subject,
        text: body
      }).catch(e => console.error('[Email] Subscriber send error:', e.message));
    }
  } catch (err) {
    console.error('[Email] Subscriber query error:', err.message);
  }
}

// Sends an email notification when a station goes offline or into maintenance
async function sendStationDowntimeEmail(stationName, newStatus) {
  if (!isConfigured()) {
    console.warn('[Email] SMTP not configured — skipping station downtime notification');
    return;
  }

  const subject = `[ISKZ] Stanica "${stationName}" — status: ${newStatus}`;
  const body = [
    `Promjena statusa stanice u sistemu ISKZ.`,
    ``,
    `Stanica:   ${stationName}`,
    `Novi status: ${newStatus}`,
    `Vrijeme:   ${new Date().toLocaleString('bs-BA')}`
  ].join('\n');

  try {
    await transporter.sendMail({
      from: process.env.SMTP_USER,
      to: process.env.NOTIFY_EMAIL,
      subject,
      text: body
    });
    console.log(`[Email] Downtime notification sent for station "${stationName}"`);
  } catch (err) {
    console.error('[Email] Failed to send downtime notification:', err.message);
  }
}

// Forwards a contact form submission to the institute inbox
async function sendContactEmail({ name, email, subject, message }) {
  if (!process.env.SMTP_HOST || !process.env.SMTP_USER || !process.env.SMTP_PASS) {
    throw new Error('SMTP nije konfigurisan.');
  }

  const mailSubject = `[Kontakt] ${subject || 'Upit s web stranice'}`;
  const body = [
    `Nova poruka s kontakt forme na ISKZ web stranici.`,
    ``,
    `Ime:     ${name}`,
    `E-mail:  ${email}`,
    `Tema:    ${subject || '-'}`,
    ``,
    `Poruka:`,
    message,
    ``,
    `--- Poslano automatski s iskz.ba kontakt forme ---`
  ].join('\n');

  await transporter.sendMail({
    from: `"ISKZ Kontakt" <${process.env.SMTP_USER}>`,
    to: process.env.CONTACT_EMAIL || process.env.NOTIFY_EMAIL,
    replyTo: email,
    subject: mailSubject,
    text: body,
  });

  console.log('[Email] Contact message forwarded from', email);
}

module.exports = { sendAlertEmail, sendStationDowntimeEmail, sendContactEmail };
