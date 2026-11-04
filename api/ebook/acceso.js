// POST /api/ebook/acceso  { email, password, registrar?, novedades? }
// Si la contraseña es correcta devuelve un link de descarga firmado que vence en minutos.
// Con "registrar" (primer ingreso desde el formulario) guarda el email en la planilla.
import { crearToken, estaConfigurado, leerJson, passwordCorrecta, responderJson } from '../_lib/ebook.js';
import { guardarContacto, normalizarEmail } from '../_lib/contactos.js';

const esperar = (ms) => new Promise((r) => setTimeout(r, ms));

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return responderJson(res, 405, { error: 'metodo' });
  }

  if (!estaConfigurado()) {
    return responderJson(res, 503, { error: 'config' });
  }

  const { email, password, registrar, novedades, sitio } = await leerJson(req);

  const emailLimpio = normalizarEmail(email);
  if (!emailLimpio) {
    return responderJson(res, 400, { error: 'email' });
  }

  if (!passwordCorrecta(password)) {
    // Una pequeña demora hace impráctico probar contraseñas en masa.
    await esperar(700);
    return responderJson(res, 401, { error: 'incorrecta' });
  }

  // "sitio" es un campo invisible: si viene completo lo llenó un robot.
  if (registrar && !sitio) {
    await guardarContacto({ email: emailLimpio, origen: 'ebook', novedades: novedades === true });
  }

  const { token, exp } = crearToken('ebook');
  return responderJson(res, 200, {
    descargar: `/api/ebook/descargar?t=${encodeURIComponent(token)}`,
    leer: `/api/ebook/descargar?t=${encodeURIComponent(token)}&ver=1`,
    vence: exp,
  });
}
