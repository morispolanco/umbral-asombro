const { isAuthenticated } = require('../../lib/auth');
const { getPool, ensureSchema } = require('../../lib/db');
const { parseJsonBody, sendJson, cleanText } = require('../../lib/http');

module.exports = async function handler(req, res) {
  if (!isAuthenticated(req)) {
    return sendJson(res, 401, { error: 'No autorizado.' });
  }

  try {
    await ensureSchema();
    const db = getPool();

    if (req.method === 'GET') {
      const search = cleanText(req.query.q || '', 120);
      const status = cleanText(req.query.status || '', 40);
      const trilogy = cleanText(req.query.trilogy || '', 120);

      const conditions = [];
      const params = [];

      if (search) {
        params.push(`%${search}%`);
        const idx = params.length;
        conditions.push(
          `(full_name ILIKE $${idx} OR email ILIKE $${idx} OR country ILIKE $${idx} OR notes ILIKE $${idx})`
        );
      }
      if (status && status !== 'todos') {
        params.push(status);
        conditions.push(`status = $${params.length}`);
      }
      if (trilogy && trilogy !== 'todas') {
        params.push(trilogy);
        conditions.push(`trilogy_interest = $${params.length}`);
      }

      const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';
      const result = await db.query(
        `
        SELECT *
        FROM readers
        ${where}
        ORDER BY created_at DESC
        LIMIT 500
        `,
        params
      );

      return sendJson(res, 200, { readers: result.rows });
    }

    if (req.method === 'PATCH') {
      const id = parseInt(req.query.id, 10);
      if (!id) return sendJson(res, 400, { error: 'ID inválido.' });

      const body = await parseJsonBody(req);
      const allowedStatus = new Set([
        'nuevo',
        'contactado',
        'circulo',
        'comprador',
        'archivado',
      ]);
      const updates = [];
      const params = [];

      if (body.status && allowedStatus.has(body.status)) {
        params.push(body.status);
        updates.push(`status = $${params.length}`);
      }
      if (typeof body.notes === 'string') {
        params.push(cleanText(body.notes, 2000));
        updates.push(`notes = $${params.length}`);
      }
      if (updates.length === 0) {
        return sendJson(res, 400, { error: 'No hay cambios válidos.' });
      }

      params.push(id);
      const result = await db.query(
        `
        UPDATE readers
        SET ${updates.join(', ')}, updated_at = NOW()
        WHERE id = $${params.length}
        RETURNING *
        `,
        params
      );

      if (result.rows.length === 0) {
        return sendJson(res, 404, { error: 'Lector no encontrado.' });
      }
      return sendJson(res, 200, { ok: true, reader: result.rows[0] });
    }

    if (req.method === 'DELETE') {
      const id = parseInt(req.query.id, 10);
      if (!id) return sendJson(res, 400, { error: 'ID inválido.' });

      await db.query('DELETE FROM readers WHERE id = $1', [id]);
      return sendJson(res, 200, { ok: true });
    }

    return sendJson(res, 405, { error: 'Método no permitido.' });
  } catch (err) {
    console.error('Error en /api/admin/readers:', err);
    return sendJson(res, 500, { error: 'Error en base de datos.', detail: err.message });
  }
};
