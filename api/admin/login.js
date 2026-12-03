const { checkPassword, setSessionCookie } = require('../../lib/auth');
const { parseJsonBody, sendJson } = require('../../lib/http');

module.exports = async function handler(req, res) {
  if (req.method !== 'POST') {
    return sendJson(res, 405, { error: 'Método no permitido.' });
  }
  const body = await parseJsonBody(req);
  if (!checkPassword(body.password)) {
    return sendJson(res, 401, { error: 'Contraseña incorrecta.' });
  }
  setSessionCookie(res);
  return sendJson(res, 200, { ok: true });
};
