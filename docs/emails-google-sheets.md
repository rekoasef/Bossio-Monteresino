# Planilla de emails (Google Sheets)

Cada vez que alguien descarga la **guía gratuita** (`/guia`) o ingresa al **ebook** (`/ebook`), su email queda anotado en una planilla de Google Sheets:

| Fecha | Email | Descargó | Acepta novedades | Última descarga | Veces |
|---|---|---|---|---|---|
| 04/11/2026 10:40 | ana@ejemplo.com | Guía gratuita | Sí | 06/11/2026 18:02 | 2 |

- Si la misma persona vuelve a descargar lo mismo, no se repite: se actualizan «Última descarga» y «Veces».
- «Acepta novedades» dice **Sí** solo si la persona marcó la casilla para recibir novedades por email. Para enviar campañas, filtrá por esa columna.
- Si la planilla no responde, la descarga funciona igual (el email no se guarda y queda un aviso en los logs de Vercel).

## Instalación (una sola vez, unos 10 minutos)

Conviene hacerlo con la cuenta de Google de Florencia, así la planilla queda a su nombre.

### 1. Crear la planilla

1. Entrá a [sheets.new](https://sheets.new). Ponele de nombre, por ejemplo, «Emails del sitio».
2. No hace falta escribir nada: la hoja «Emails» con sus encabezados se crea sola con el primer email.

### 2. Pegar el script

1. En la planilla: **Extensiones → Apps Script**.
2. Borrá lo que aparece y pegá todo el contenido de [`docs/google-sheets/Codigo.gs`](google-sheets/Codigo.gs).
3. En la línea `const CLAVE = 'PEGAR-ACA-LA-CLAVE';` reemplazá `PEGAR-ACA-LA-CLAVE` por una clave larga inventada, por ejemplo `bm-planilla-7Qx2-Lucero-9184`. Guardala: se usa en el paso 4.
4. Guardá (ícono del disquete).

### 3. Publicarlo como aplicación web

1. Arriba a la derecha: **Implementar → Nueva implementación**.
2. En el engranaje de «Seleccionar tipo», elegí **Aplicación web**.
3. Completá:
   - **Ejecutar como:** Yo (tu cuenta).
   - **Quién tiene acceso:** Cualquier usuario.
4. **Implementar** → Google pide autorización: **Autorizar acceso** → elegí la cuenta → «Configuración avanzada» → «Ir a … (no seguro)» → **Permitir**. (Lo de «no seguro» aparece porque el script es tuyo y no está verificado por Google; es normal).
5. Copiá la **URL de la aplicación web** (termina en `/exec`).

Para comprobarlo, abrí esa URL en el navegador: tiene que decir «La planilla de emails está funcionando».

### 4. Cargar los datos en Vercel

En [vercel.com](https://vercel.com) → proyecto del sitio → **Settings → Environment Variables**, agregá dos variables (para Production, Preview y Development):

| Nombre | Valor |
|---|---|
| `SHEETS_WEBHOOK_URL` | La URL que termina en `/exec` del paso 3 |
| `SHEETS_WEBHOOK_KEY` | La misma clave que pusiste en el script (paso 2) |

Después, en **Deployments**, en el último deploy: **⋯ → Redeploy**.

### 5. Probar

Entrá a `/guia`, tocá «Descargar la guía gratis», poné un email y descargala. En unos segundos aparece la fila en la planilla.

## Si cambiás el script

Cada vez que edites el código del script hay que volver a publicarlo: **Implementar → Gestionar implementaciones → ✏️ (editar) → Versión: Nueva versión → Implementar**. Así la URL sigue siendo la misma y no hay que tocar Vercel.

## Probar en la computadora (desarrolladores)

Copiá las dos variables a `.env.local` y corré `npm run dev`. Las descargas de `/guia` y `/ebook` van a escribir en la planilla real.
