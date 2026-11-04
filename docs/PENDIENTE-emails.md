# Pendiente: base de emails en Google Sheets

Estado al 04/11/2026. Borrar este archivo cuando esté todo en producción.

## Qué pidió la clienta

Audio de WhatsApp del 04/11/2026: quiere armar una base de datos de emails. En vez de que la descarga dependa solo de WhatsApp, pedir el email para descargar y guardarlo, para después ofrecer otras cosas. También dijo que iba a mandar "lo que falta" (contenido pendiente, todavía no llegó).

## Qué está hecho (rama `emails-google-sheets`)

- `/guia`: los botones de descarga abren un pop-up que pide el email. El PDF se movió a `private/guia.pdf` y se entrega con link firmado (`api/guia/acceso.js`, `api/guia/descargar.js`). El link viejo `/descargas/...pdf` redirige a `/guia` (`vercel.json`).
- `/ebook`: el pop-up pide email + contraseña (`api/ebook/acceso.js`).
- Los emails se mandan a una planilla de Google por medio de un Apps Script (`api/_lib/contactos.js` → `docs/google-sheets/Codigo.gs`).
- Casilla optativa "Quiero recibir novedades" → columna "Acepta novedades".
- Si la planilla falla, la descarga funciona igual (queda un aviso `[contactos]` en los logs de Vercel).
- Probado en local con una planilla simulada y en el navegador: validaciones, descarga, robots filtrados, enlaces de guía y ebook no intercambiables.

## Qué falta

1. **Crear la planilla y el Apps Script** con la cuenta de Google de la clienta: seguir `docs/emails-google-sheets.md` (pasos 1 a 3). Anotar la URL `/exec` y la clave.
2. **Probar en local contra la planilla real**: en `.env.local` agregar
   ```
   SHEETS_WEBHOOK_URL=https://script.google.com/macros/s/.../exec
   SHEETS_WEBHOOK_KEY=la-clave
   ```
   (junto a `EBOOK_PASSWORD`), correr `npm run dev`, descargar la guía desde `/guia` y ver que aparezca la fila.
3. **Cargar las dos variables en Vercel** (Production, Preview y Development).
4. **Probar en el deploy de preview** de la rama (Vercel lo genera solo al subirla): descargar la guía y entrar al ebook, revisar la planilla.
5. **Pasar a producción**: merge de `emails-google-sheets` a `main` (o Redeploy si ya está).
6. Borrar este archivo.

## Para retomar en otra compu

```bash
git fetch origin
git switch emails-google-sheets
npm install
```

## Ojo

- No pasar a producción antes de cargar las variables en Vercel: la guía pediría el email pero no se guardaría ninguno.
- Si se edita `Codigo.gs` después de publicarlo, hay que publicar una **nueva versión** en Apps Script (ver la guía).
