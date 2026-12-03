const { getPool, ensureSchema } = require('../lib/db');
const { parseJsonBody, sendJson, cleanText } = require('../lib/http');

module.exports = async function handler(req, res) {
  if (req.method !== 'POST') {
    return sendJson(res, 405, { error: 'Método no permitido.' });
  }

  try {
    await ensureSchema();
    const body = await parseJsonBody(req);

    const full_name = cleanText(body.full_name, 140);
    const email = cleanText(body.email, 180).toLowerCase();
    const country = cleanText(
      body.country || req.headers['x-vercel-ip-country'] || '',
      100
    );
    const age_range = cleanText(body.age_range, 40);
    const trilogy_interest = cleanText(body.trilogy_interest, 120);
    const volume_interest = cleanText(body.volume_interest, 160);
    const preferred_format = cleanText(
      body.preferred_format || 'Tapa blanda (5,5" × 8,5")',
      80
    );
    const reading_circle = Boolean(body.reading_circle);
    const compass_result = cleanText(body.compass_result, 160);
    const notes = cleanText(body.notes, 1000);
    const source_referrer = cleanText(body.source_referrer, 250);
    const favorites = Array.isArray(body.favorites)
      ? body.favorites.slice(0, 9).map((f) => cleanText(f, 120))
      : [];

    if (!full_name || full_name.length < 2) {
      return sendJson(res, 400, {
        error: 'Por favor, indique su nombre completo.',
      });
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!email || !emailRegex.test(email)) {
      return sendJson(res, 400, {
        error: 'Por favor, ingrese una dirección de correo electrónico válida.',
      });
    }

    const db = getPool();
    const result = await db.query(
      `
      INSERT INTO readers (
        full_name, email, country, age_range, trilogy_interest,
        volume_interest, preferred_format, reading_circle,
        compass_result, favorites, notes, source_referrer
      )
      VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10::jsonb,$11,$12)
      ON CONFLICT (email) DO UPDATE SET
        full_name = EXCLUDED.full_name,
        country = COALESCE(NULLIF(EXCLUDED.country, ''), readers.country),
        age_range = COALESCE(NULLIF(EXCLUDED.age_range, ''), readers.age_range),
        trilogy_interest = COALESCE(NULLIF(EXCLUDED.trilogy_interest, ''), readers.trilogy_interest),
        volume_interest = COALESCE(NULLIF(EXCLUDED.volume_interest, ''), readers.volume_interest),
        preferred_format = EXCLUDED.preferred_format,
        reading_circle = EXCLUDED.reading_circle,
        compass_result = COALESCE(NULLIF(EXCLUDED.compass_result, ''), readers.compass_result),
        favorites = CASE WHEN jsonb_array_length(EXCLUDED.favorites) > 0 THEN EXCLUDED.favorites ELSE readers.favorites END,
        notes = COALESCE(NULLIF(EXCLUDED.notes, ''), readers.notes),
        updated_at = NOW()
      RETURNING id, (xmax = 0) AS inserted;
      `,
      [
        full_name,
        email,
        country,
        age_range,
        trilogy_interest,
        volume_interest,
        preferred_format,
        reading_circle,
        compass_result,
        JSON.stringify(favorites),
        notes,
        source_referrer,
      ]
    );

    const row = result.rows[0];
    return sendJson(res, 200, {
      ok: true,
      id: row.id,
      updated: !row.inserted,
      message: row.inserted
        ? 'Su inscripción como lector fundador ha quedado registrada.'
        : 'Sus preferencias de lector han sido actualizadas correctamente.',
    });
  } catch (err) {
    console.error('Error en POST /api/readers:', err);
    return sendJson(res, 500, {
      error: 'No se pudo guardar su registro en este momento.',
      detail: process.env.NODE_ENV === 'development' ? err.message : undefined,
    });
  }
};
