const { isAuthenticated } = require('../../lib/auth');
const { getPool, ensureSchema } = require('../../lib/db');

function csvCell(val) {
  const s = String(val == null ? '' : val).replace(/"/g, '""');
  return `"${s}"`;
}

module.exports = async function handler(req, res) {
  if (!isAuthenticated(req)) {
    res.statusCode = 401;
    return res.end('No autorizado');
  }

  try {
    await ensureSchema();
    const db = getPool();
    const { rows } = await db.query(
      'SELECT * FROM readers ORDER BY created_at DESC'
    );

    const headers = [
      'ID',
      'Fecha',
      'Nombre completo',
      'Correo',
      'País',
      'Rango de edad',
      'Trilogía de interés',
      'Volumen de interés',
      'Formato preferido',
      'Círculo de lectura',
      'Resultado Brújula',
      'Favoritos',
      'Estado',
      'Notas',
    ];

    const lines = [headers.map(csvCell).join(',')];
    for (const r of rows) {
      const favs = Array.isArray(r.favorites) ? r.favorites.join(' | ') : '';
      lines.push(
        [
          r.id,
          new Date(r.created_at).toISOString(),
          r.full_name,
          r.email,
          r.country,
          r.age_range,
          r.trilogy_interest,
          r.volume_interest,
          r.preferred_format,
          r.reading_circle ? 'Sí' : 'No',
          r.compass_result,
          favs,
          r.status,
          r.notes,
        ]
          .map(csvCell)
          .join(',')
      );
    }

    res.statusCode = 200;
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader(
      'Content-Disposition',
      'attachment; filename="lectores-umbral-del-asombro.csv"'
    );
    // UTF-8 BOM para Excel
    res.end('\uFEFF' + lines.join('\r\n'));
  } catch (err) {
    res.statusCode = 500;
    res.end('Error al exportar CSV: ' + err.message);
  }
};
