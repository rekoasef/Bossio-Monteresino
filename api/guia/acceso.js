// POST /api/guia/acceso  { email, registrar?, novedades? }
// Pide el email a cambio de la guía gratuita y devuelve un link de descarga firmado.
// Con "registrar" (cuando se completa el formulario) guarda el email en la planilla.
import { crearToken, leerJson, puedeFirmar, responderJson } from '../_lib/ebook.js';
import { guardarContacto, normalizarEmail } from '../_lib/contactos.js';

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return responderJson(res, 405, { error: 'metodo' });
  }

  if (!puedeFirmar()) {
    return responderJson(res, 503, { error: 'config' });
  }

  const { email, registrar, novedades, sitio } = await leerJson(req);

  const emailLimpio = normalizarEmail(email);
  if (!emailLimpio) {
    return responderJson(res, 400, { error: 'email' });
  }

  // "sitio" es un campo invisible: si viene completo lo llenó un robot.
  if (registrar && !sitio) {
    await guardarContacto({ email: emailLimpio, origen: 'guia', novedades: novedades === true });
  }

  const { token, exp } = crearToken('guia');
  return responderJson(res, 200, {
    descargar: `/api/guia/descargar?t=${encodeURIComponent(token)}`,
    leer: `/api/guia/descargar?t=${encodeURIComponent(token)}&ver=1`,
    vence: exp,
  });
}
