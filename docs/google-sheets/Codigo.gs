/**
 * Planilla de emails del sitio Bossio & Monteresino.
 * Recibe los emails de quienes descargan la guía gratuita o el ebook y los anota en la hoja "Emails".
 * Instalación: ver docs/emails-google-sheets.md
 */

// Debe ser igual a la variable SHEETS_WEBHOOK_KEY de Vercel.
const CLAVE = 'PEGAR-ACA-LA-CLAVE';

const NOMBRE_HOJA = 'Emails';
const ENCABEZADOS = ['Fecha', 'Email', 'Descargó', 'Acepta novedades', 'Última descarga', 'Veces'];
const ORIGENES = { guia: 'Guía gratuita', ebook: 'Ebook' };

function doPost(e) {
  let datos;
  try {
    datos = JSON.parse(e.postData.contents);
  } catch (error) {
    return responder({ ok: false, error: 'json' });
  }

  if (datos.clave !== CLAVE) return responder({ ok: false, error: 'clave' });

  const email = String(datos.email || '').trim().toLowerCase();
  if (email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return responder({ ok: false, error: 'email' });
  }
  const origen = ORIGENES[datos.origen];
  if (!origen) return responder({ ok: false, error: 'origen' });
  const novedades = datos.novedades === true;

  // Evita que dos descargas al mismo tiempo se pisen.
  const candado = LockService.getScriptLock();
  candado.waitLock(15000);
  try {
    const hoja = obtenerHoja();
    const ahora = new Date();
    const filas = hoja.getLastRow() - 1;

    // Si el email ya descargó lo mismo, se actualiza su fila en vez de repetirlo.
    if (filas > 0) {
      const valores = hoja.getRange(2, 2, filas, 2).getValues();
      for (let i = 0; i < valores.length; i++) {
        if (String(valores[i][0]).toLowerCase() === email && valores[i][1] === origen) {
          const fila = i + 2;
          const veces = Number(hoja.getRange(fila, 6).getValue()) || 1;
          hoja.getRange(fila, 5, 1, 2).setValues([[ahora, veces + 1]]);
          if (novedades) hoja.getRange(fila, 4).setValue('Sí');
          return responder({ ok: true, nuevo: false });
        }
      }
    }

    hoja.appendRow([ahora, comoTexto(email), origen, novedades ? 'Sí' : 'No', ahora, 1]);
    return responder({ ok: true, nuevo: true });
  } finally {
    candado.releaseLock();
  }
}

// Abrir la dirección /exec en el navegador sirve para comprobar que está publicada.
function doGet() {
  return ContentService.createTextOutput('La planilla de emails está funcionando.');
}

function obtenerHoja() {
  const libro = SpreadsheetApp.getActiveSpreadsheet();
  let hoja = libro.getSheetByName(NOMBRE_HOJA);
  if (!hoja) {
    hoja = libro.insertSheet(NOMBRE_HOJA);
  }
  if (hoja.getLastRow() === 0) {
    hoja.appendRow(ENCABEZADOS);
    hoja.getRange(1, 1, 1, ENCABEZADOS.length).setFontWeight('bold');
    hoja.setFrozenRows(1);
    hoja.getRange('A:A').setNumberFormat('dd/mm/yyyy hh:mm');
    hoja.getRange('E:E').setNumberFormat('dd/mm/yyyy hh:mm');
  }
  return hoja;
}

// Un email que empieza con =, +, - o @ se guarda como texto y no como fórmula.
function comoTexto(valor) {
  return /^[=+\-@]/.test(valor) ? "'" + valor : valor;
}

function responder(objeto) {
  return ContentService.createTextOutput(JSON.stringify(objeto)).setMimeType(ContentService.MimeType.JSON);
}
