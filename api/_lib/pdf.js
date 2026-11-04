// Entrega un PDF guardado en /private solo si el link firmado sigue vigente.
import { createReadStream } from 'node:fs';
import { stat } from 'node:fs/promises';
import { join } from 'node:path';
import { verificarToken } from './ebook.js';

function paginaError(res, estado, titulo, texto, volver) {
  res.statusCode = estado;
  res.setHeader('Content-Type', 'text/html; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store');
  res.setHeader('X-Robots-Tag', 'noindex');
  res.end(`<!doctype html><html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${titulo}</title>
<style>body{margin:0;min-height:100vh;display:grid;place-items:center;background:#121110;color:#f2eee9;font:17px/1.6 system-ui,sans-serif;padding:24px}main{max-width:30rem}h1{font-family:Georgia,serif;font-weight:600;font-size:1.75rem;margin:0 0 .5rem}a{display:inline-block;margin-top:1.25rem;background:#F39C4F;color:#1A1A1A;font-weight:700;text-decoration:none;padding:.8rem 1.4rem;border-radius:6px}</style></head>
<body><main><h1>${titulo}</h1><p>${texto}</p><a href="${volver.href}">${volver.texto}</a></main></body></html>`);
}

/**
 * @param {object} opciones
 * @param {string} opciones.recurso   'ebook' | 'guia'
 * @param {string} opciones.archivo   nombre del PDF dentro de /private
 * @param {string} opciones.nombre    nombre con el que se descarga
 * @param {{href: string, texto: string}} opciones.volver  botón de las páginas de error
 * @param {{vencido: string, invalido: string}} opciones.mensajes
 */
export async function entregarPdf(req, res, { recurso, archivo, nombre, volver, mensajes }) {
  const url = new URL(req.url, 'http://localhost');
  const token = req.query?.t ?? url.searchParams.get('t');
  const ver = (req.query?.ver ?? url.searchParams.get('ver')) === '1';

  const estado = verificarToken(token, recurso);
  if (estado === 'vencido') {
    return paginaError(res, 410, 'Este enlace ya venció', mensajes.vencido, volver);
  }
  if (estado !== 'ok') {
    return paginaError(res, 403, 'Enlace no válido', mensajes.invalido, volver);
  }

  const ruta = join(process.cwd(), 'private', archivo);
  let info;
  try {
    info = await stat(ruta);
  } catch {
    return paginaError(res, 500, 'No pudimos encontrar el archivo',
      'Escribinos por WhatsApp y te lo enviamos enseguida.', volver);
  }

  res.statusCode = 200;
  res.setHeader('Content-Type', 'application/pdf');
  res.setHeader('Content-Length', info.size);
  res.setHeader('Content-Disposition', `${ver ? 'inline' : 'attachment'}; filename="${nombre}"`);
  res.setHeader('Cache-Control', 'private, no-store');
  res.setHeader('X-Robots-Tag', 'noindex');
  createReadStream(ruta).pipe(res);
}
