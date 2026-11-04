// Guarda los emails de quienes descargan en la planilla de Google Sheets.
// La planilla tiene un Apps Script publicado como aplicación web (ver docs/emails-google-sheets.md);
// acá solo le mandamos los datos a esa dirección.

const EMAIL_VALIDO = /^[a-z0-9._%+-]+@[a-z0-9-]+(\.[a-z0-9-]+)*\.[a-z]{2,}$/;

// Devuelve el email limpio, o null si no parece un email.
export function normalizarEmail(valor) {
  if (typeof valor !== 'string') return null;
  const email = valor.trim().toLowerCase();
  if (email.length > 254 || !EMAIL_VALIDO.test(email)) return null;
  return email;
}

// Nunca frena la descarga: si la planilla no responde, se deja registro en los logs de Vercel.
export async function guardarContacto({ email, origen, novedades }) {
  const url = process.env.SHEETS_WEBHOOK_URL;
  if (!url) {
    console.warn(`[contactos] Falta SHEETS_WEBHOOK_URL: no se guardó ${email} (${origen})`);
    return false;
  }
  try {
    const respuesta = await fetch(url, {
      method: 'POST',
      // Apps Script lee el cuerpo tal cual; text/plain evita problemas con su redirección.
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify({ clave: process.env.SHEETS_WEBHOOK_KEY || '', email, origen, novedades: Boolean(novedades) }),
      redirect: 'follow',
      signal: AbortSignal.timeout(8000),
    });
    const datos = await respuesta.json().catch(() => null);
    if (!respuesta.ok || !datos?.ok) {
      console.error(`[contactos] La planilla rechazó ${email} (${origen}):`, respuesta.status, datos?.error ?? 'sin respuesta JSON');
      return false;
    }
    return true;
  } catch (error) {
    console.error(`[contactos] No se pudo guardar ${email} (${origen}):`, error.message);
    return false;
  }
}
