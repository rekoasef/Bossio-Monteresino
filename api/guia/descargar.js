// GET /api/guia/descargar?t=<token>[&ver=1]
// Entrega la guía gratuita a quien dejó su email.
import { entregarPdf } from '../_lib/pdf.js';

export default function handler(req, res) {
  return entregarPdf(req, res, {
    recurso: 'guia',
    archivo: 'guia.pdf',
    nombre: 'Guia-El-campo-tambien-necesita-acuerdos.pdf',
    volver: { href: '/guia', texto: 'Volver a la guía' },
    mensajes: {
      vencido: 'Por seguridad, cada enlace de descarga dura unos minutos. Volvé a la página de la guía y tocá «Descargar»: se genera uno nuevo al instante.',
      invalido: 'Para descargar la guía gratuita dejá tu email en la página de la guía.',
    },
  });
}
