let twilio = null;
try { twilio = require('twilio'); } catch (e) { twilio = null; }

function isConfigured() {
  return !!(twilio && process.env.TWILIO_ACCOUNT_SID && process.env.TWILIO_AUTH_TOKEN && process.env.TWILIO_FROM);
}

let client = null;
function getClient() {
  if (!isConfigured()) return null;
  if (client) return client;
  client = twilio(process.env.TWILIO_ACCOUNT_SID, process.env.TWILIO_AUTH_TOKEN);
  return client;
}

async function sendSms(to, body) {
  const c = getClient();
  if (!c) return { sent: false, reason: 'SMS not configured' };
  if (!to) return { sent: false, reason: 'No recipient number' };
  try {
    await c.messages.create({ from: process.env.TWILIO_FROM, to, body });
    return { sent: true };
  } catch (e) {
    return { sent: false, reason: e.message };
  }
}

module.exports = { isConfigured, sendSms };