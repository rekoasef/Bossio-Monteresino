// GET /api/ebook/descargar?t=<token>[&ver=1]
// Entrega el PDF guardado en /private solo si el link firmado sigue vigente.
import { NOMBRE_ARCHIVO } from '../_lib/ebook.js';
import { entregarPdf } from '../_lib/pdf.js';

export default function handler(req, res) {
  return entregarPdf(req, res, {
    recurso: 'ebook',
    archivo: 'ebook.pdf',
    nombre: NOMBRE_ARCHIVO,
    volver: { href: '/ebook', texto: 'Volver a la página del ebook' },
    mensajes: {
      vencido: 'Por seguridad, cada enlace de descarga dura unos minutos. Volvé a la página del ebook, tocá «Descargar» y se genera uno nuevo con tu contraseña.',
      invalido: 'Para descargar el ebook ingresá tu email y la contraseña que te enviamos por WhatsApp en la página del ebook.',
    },
  });
}
