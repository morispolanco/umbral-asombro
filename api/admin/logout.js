const { clearSessionCookie } = require('../../lib/auth');
const { sendJson } = require('../../lib/http');

module.exports = async function handler(req, res) {
  clearSessionCookie(res);
  return sendJson(res, 200, { ok: true });
};
