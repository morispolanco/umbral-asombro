const { isAuthenticated } = require('../../lib/auth');
const { getPool, ensureSchema } = require('../../lib/db');
const { sendJson } = require('../../lib/http');

module.exports = async function handler(req, res) {
  if (!isAuthenticated(req)) {
    return sendJson(res, 401, { error: 'No autorizado.' });
  }

  try {
    await ensureSchema();
    const db = getPool();
    const days = Math.min(Math.max(parseInt(req.query.days, 10) || 30, 7), 90);

    const [
      totalsRes,
      readersCountRes,
      dailyRes,
      devicesRes,
      countriesRes,
      referrersRes,
      volumesRes,
      trilogiesRes,
      recentEventsRes,
    ] = await Promise.all([
      db.query(`
        SELECT
          COUNT(*) FILTER (WHERE event_type = 'pageview')::int AS total_views,
          COUNT(DISTINCT visitor_id) FILTER (WHERE event_type = 'pageview')::int AS unique_visitors,
          COUNT(*) FILTER (WHERE event_type = 'pageview' AND created_at >= NOW() - INTERVAL '24 hours')::int AS views_24h,
          COUNT(*) FILTER (WHERE event_type = 'pageview' AND created_at >= NOW() - INTERVAL '7 days')::int AS views_7d,
          COUNT(*) FILTER (WHERE event_type = 'compass_complete')::int AS compass_completions,
          COUNT(*) FILTER (WHERE event_type = 'volume_view')::int AS volume_opens
        FROM analytics_events
      `),
      db.query(`
        SELECT
          COUNT(*)::int AS total_readers,
          COUNT(*) FILTER (WHERE created_at >= NOW() - INTERVAL '7 days')::int AS readers_7d,
          COUNT(*) FILTER (WHERE reading_circle = TRUE)::int AS circle_interested,
          COUNT(*) FILTER (WHERE status = 'nuevo')::int AS pending_readers
        FROM readers
      `),
      db.query(
        `
        SELECT
          TO_CHAR(d::date, 'YYYY-MM-DD') AS day,
          COALESCE(v.views, 0)::int AS views,
          COALESCE(v.uniques, 0)::int AS uniques,
          COALESCE(r.signups, 0)::int AS signups
        FROM generate_series(
          CURRENT_DATE - ($1::int - 1) * INTERVAL '1 day',
          CURRENT_DATE,
          INTERVAL '1 day'
        ) AS d
        LEFT JOIN (
          SELECT
            DATE(created_at) AS day,
            COUNT(*)::int AS views,
            COUNT(DISTINCT visitor_id)::int AS uniques
          FROM analytics_events
          WHERE event_type = 'pageview'
          GROUP BY DATE(created_at)
        ) v ON v.day = d::date
        LEFT JOIN (
          SELECT DATE(created_at) AS day, COUNT(*)::int AS signups
          FROM readers
          GROUP BY DATE(created_at)
        ) r ON r.day = d::date
        ORDER BY d ASC
        `,
        [days]
      ),
      db.query(`
        SELECT device_type, COUNT(*)::int AS count
        FROM analytics_events
        WHERE event_type = 'pageview'
        GROUP BY device_type
        ORDER BY count DESC
      `),
      db.query(`
        SELECT country, COUNT(*)::int AS count
        FROM analytics_events
        WHERE event_type = 'pageview'
        GROUP BY country
        ORDER BY count DESC
        LIMIT 8
      `),
      db.query(`
        SELECT referrer, COUNT(*)::int AS count
        FROM analytics_events
        WHERE event_type = 'pageview'
        GROUP BY referrer
        ORDER BY count DESC
        LIMIT 8
      `),
      db.query(`
        SELECT event_label AS volume, COUNT(*)::int AS views
        FROM analytics_events
        WHERE event_type = 'volume_view' AND event_label <> ''
        GROUP BY event_label
        ORDER BY views DESC
        LIMIT 9
      `),
      db.query(`
        SELECT
          COALESCE(NULLIF(trilogy_interest, ''), 'Sin especificar') AS trilogy,
          COUNT(*)::int AS count
        FROM readers
        GROUP BY trilogy
        ORDER BY count DESC
      `),
      db.query(`
        SELECT id, event_type, page_path, event_label, device_type, browser, country, city, referrer, created_at
        FROM analytics_events
        ORDER BY created_at DESC
        LIMIT 25
      `),
    ]);

    const t = totalsRes.rows[0];
    const r = readersCountRes.rows[0];
    const conversionRate =
      t.unique_visitors > 0
        ? Number(((r.total_readers / t.unique_visitors) * 100).toFixed(1))
        : 0;

    return sendJson(res, 200, {
      kpis: {
        ...t,
        ...r,
        conversion_rate: conversionRate,
      },
      daily: dailyRes.rows,
      devices: devicesRes.rows,
      countries: countriesRes.rows,
      referrers: referrersRes.rows,
      top_volumes: volumesRes.rows,
      trilogy_breakdown: trilogiesRes.rows,
      recent_events: recentEventsRes.rows,
    });
  } catch (err) {
    console.error('Error en GET /api/admin/overview:', err);
    return sendJson(res, 500, {
      error: 'Error al consultar las métricas en la base de datos.',
      detail: err.message,
    });
  }
};
