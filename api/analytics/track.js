const { getPool, ensureSchema } = require('../../lib/db');
const { parseJsonBody, sendJson, cleanText } = require('../../lib/http');

function detectDevice(ua) {
  const s = (ua || '').toLowerCase();
  if (/ipad|tablet|playbook|silk/.test(s)) return 'tablet';
  if (/mobile|iphone|ipod|android.*mobile|windows phone/.test(s)) return 'mobile';
  return 'desktop';
}

function detectBrowser(ua) {
  const s = ua || '';
  if (/Edg\//i.test(s)) return 'Edge';
  if (/OPR\/|Opera/i.test(s)) return 'Opera';
  if (/Chrome\//i.test(s) && !/Edg\//i.test(s)) return 'Chrome';
  if (/Safari\//i.test(s) && !/Chrome\//i.test(s)) return 'Safari';
  if (/Firefox\//i.test(s)) return 'Firefox';
  return 'Otro';
}

module.exports = async function handler(req, res) {
  if (req.method !== 'POST') {
    return sendJson(res, 405, { error: 'Método no permitido.' });
  }

  try {
    await ensureSchema();
    const body = await parseJsonBody(req);

    const visitor_id = cleanText(body.visitor_id || 'anon', 80);
    const allowedEvents = new Set([
      'pageview',
      'volume_view',
      'compass_complete',
      'favorite_toggle',
      'form_submit',
    ]);
    const event_type = allowedEvents.has(body.event_type)
      ? body.event_type
      : 'pageview';
    const page_path = cleanText(body.page_path || '/', 160);
    const event_label = cleanText(body.event_label || '', 180);

    let referrer = cleanText(body.referrer || '', 250);
    if (referrer) {
      try {
        const u = new URL(referrer);
        referrer = u.hostname.replace(/^www\./, '');
      } catch {
        referrer = referrer.slice(0, 120);
      }
    } else {
      referrer = 'Directo';
    }

    const ua = req.headers['user-agent'] || '';
    const device_type = detectDevice(ua);
    const browser = detectBrowser(ua);

    const country = cleanText(
      req.headers['x-vercel-ip-country'] || 'Local / Desconocido',
      60
    );
    const city = cleanText(
      decodeURIComponent(req.headers['x-vercel-ip-city'] || ''),
      80
    );

    const db = getPool();
    await db.query(
      `
      INSERT INTO analytics_events (
        visitor_id, event_type, page_path, event_label,
        referrer, device_type, browser, country, city
      )
      VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9)
      `,
      [
        visitor_id,
        event_type,
        page_path,
        event_label,
        referrer,
        device_type,
        browser,
        country,
        city,
      ]
    );

    return sendJson(res, 200, { ok: true });
  } catch (err) {
    console.error('Error en POST /api/analytics/track:', err);
    return sendJson(res, 200, { ok: false });
  }
};
