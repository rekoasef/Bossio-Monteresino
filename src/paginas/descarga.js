// Pop-up de descarga protegida, compartido por /guia y /ebook.
// Paso 1: formulario (email, y en el ebook también la contraseña).
// Paso 2: botones de descarga. Cada clic pide al servidor un enlace nuevo que vence en minutos.

const MENSAJES_BASE = {
  email: 'Revisá tu email: parece que falta o tiene un error de tipeo.',
  config: 'La descarga no está disponible en este momento. Escribinos por WhatsApp y te lo enviamos.',
  red: 'No pudimos conectarnos. Revisá tu conexión e intentá de nuevo.',
};

function guardado(almacen, clave) {
  return {
    leer() {
      try { return JSON.parse(almacen.getItem(clave)); } catch { return null; }
    },
    guardar(valor) {
      try { almacen.setItem(clave, JSON.stringify(valor)); } catch { /* sin almacenamiento: queda en memoria */ }
    },
    borrar() {
      try { almacen.removeItem(clave); } catch { /* nada */ }
    },
  };
}

/**
 * @param {object} o
 * @param {HTMLDialogElement} o.dialogo
 * @param {string} o.endpoint            /api/.../acceso
 * @param {Storage} o.almacen            sessionStorage o localStorage
 * @param {string} o.clave               clave dentro del almacén
 * @param {(form: HTMLFormElement) => {datos?: object, error?: {mensaje: string, campo: HTMLInputElement}}} o.leerFormulario
 * @param {Record<string, string>} o.mensajes   textos por código de error del servidor
 * @param {(codigo: string) => string|null} o.mensajeInvalidado  qué decir si los datos guardados dejaron de servir
 */
export function popupDescarga({ dialogo, endpoint, almacen, clave, leerFormulario, mensajes, mensajeInvalidado }) {
  const form = dialogo.querySelector('[data-form]');
  const error = dialogo.querySelector('[data-error]');
  const errorTexto = dialogo.querySelector('[data-error-texto]');
  const botonEnviar = dialogo.querySelector('[data-enviar]');
  const textoEnviar = dialogo.querySelector('[data-enviar-texto]');
  const textoEnviarOriginal = textoEnviar.textContent;
  const pasoForm = dialogo.querySelector('[data-paso-form]');
  const pasoListo = dialogo.querySelector('[data-paso-listo]');
  const tituloListo = dialogo.querySelector('[data-titulo-listo]');
  const notaListo = dialogo.querySelector('[data-nota-listo]');
  const notaListoOriginal = notaListo.textContent;
  const pie = dialogo.querySelector('[data-pie]');
  const botonDescargar = dialogo.querySelector('[data-descargar]');
  const botonLeer = dialogo.querySelector('[data-leer]');
  const novedades = form.querySelector('[name="novedades"]');
  const trampa = form.querySelector('[name="sitio"]');
  const textos = { ...MENSAJES_BASE, ...mensajes };

  const memoria = guardado(almacen, clave);
  let credenciales = memoria.leer();

  const inputs = [...form.querySelectorAll('input:not([type="checkbox"]):not([name="sitio"])')];

  function mostrarError(mensaje, campo) {
    errorTexto.textContent = mensaje;
    error.hidden = false;
    inputs.forEach((i) => i.removeAttribute('aria-invalid'));
    campo?.setAttribute('aria-invalid', 'true');
    form.classList.remove('tiembla');
    void form.offsetWidth;
    form.classList.add('tiembla');
  }

  function limpiarError() {
    error.hidden = true;
    inputs.forEach((i) => i.removeAttribute('aria-invalid'));
  }

  function mostrarListo() {
    pasoForm.hidden = true;
    pasoListo.hidden = false;
    if (pie) pie.hidden = true;
    tituloListo.focus();
  }

  function mostrarFormulario() {
    pasoForm.hidden = false;
    pasoListo.hidden = true;
    if (pie) pie.hidden = false;
  }

  function primerCampoVacio() {
    return inputs.find((i) => !i.value.trim()) || inputs[0];
  }

  function abrir() {
    if (credenciales) mostrarListo(); else mostrarFormulario();
    dialogo.showModal();
    if (!credenciales) setTimeout(() => primerCampoVacio().focus(), 60);
  }

  document.querySelectorAll(`[data-abrir="${dialogo.id}"]`).forEach((b) => b.addEventListener('click', (e) => {
    e.preventDefault();
    abrir();
  }));
  dialogo.querySelector('[data-cerrar]').addEventListener('click', () => dialogo.close());
  // Cerrar tocando fuera de la tarjeta
  dialogo.addEventListener('click', (e) => {
    if (e.target !== dialogo) return;
    const r = dialogo.getBoundingClientRect();
    const fuera = e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom;
    if (fuera) dialogo.close();
  });
  if (location.hash === `#${dialogo.id}`) abrir();

  inputs.forEach((i) => i.addEventListener('input', limpiarError));

  async function pedirEnlace(cuerpo) {
    const respuesta = await fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(cuerpo),
    });
    if (respuesta.ok) return respuesta.json();
    const datos = await respuesta.json().catch(() => ({}));
    const fallo = new Error(datos.error || 'red');
    fallo.codigo = datos.error || 'red';
    throw fallo;
  }

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const { datos, error: invalido } = leerFormulario(form);
    if (invalido) {
      mostrarError(invalido.mensaje, invalido.campo);
      invalido.campo?.focus();
      return;
    }

    botonEnviar.setAttribute('aria-busy', 'true');
    botonEnviar.disabled = true;
    textoEnviar.textContent = 'Un momento…';
    try {
      await pedirEnlace({
        ...datos,
        registrar: true,
        novedades: Boolean(novedades?.checked),
        sitio: trampa?.value || '',
      });
      credenciales = datos;
      memoria.guardar(datos);
      limpiarError();
      mostrarListo();
    } catch (err) {
      const campo = err.codigo === 'email' ? form.querySelector('[type="email"]') : inputs[inputs.length - 1];
      mostrarError(textos[err.codigo] || textos.red, campo);
      campo?.select?.();
    } finally {
      botonEnviar.removeAttribute('aria-busy');
      botonEnviar.disabled = false;
      textoEnviar.textContent = textoEnviarOriginal;
    }
  });

  // Cada clic pide un enlace nuevo: nadie se topa con uno vencido.
  async function conEnlaceNuevo(boton, usar) {
    const etiqueta = boton.querySelector('span');
    const original = etiqueta?.textContent;
    boton.setAttribute('aria-busy', 'true');
    boton.disabled = true;
    if (etiqueta) etiqueta.textContent = 'Preparando…';
    try {
      const enlaces = await pedirEnlace(credenciales);
      usar(enlaces);
      notaListo.textContent = notaListoOriginal;
      return true;
    } catch (err) {
      const aviso = mensajeInvalidado(err.codigo);
      if (aviso) {
        // Los datos guardados ya no sirven (por ejemplo, cambió la contraseña): se piden de nuevo.
        credenciales = null;
        memoria.borrar();
        mostrarFormulario();
        const campo = inputs[inputs.length - 1];
        mostrarError(aviso, campo);
        campo.focus();
        campo.select();
        return null;
      }
      notaListo.textContent = textos[err.codigo] || textos.red;
      return null;
    } finally {
      boton.removeAttribute('aria-busy');
      boton.disabled = false;
      if (etiqueta) etiqueta.textContent = original;
    }
  }

  botonDescargar.addEventListener('click', () => conEnlaceNuevo(botonDescargar, ({ descargar }) => {
    window.location.href = descargar;
  }));

  botonLeer.addEventListener('click', () => {
    // La pestaña se abre en el mismo clic para que el navegador no la bloquee.
    const pestana = window.open('', '_blank');
    conEnlaceNuevo(botonLeer, ({ leer }) => {
      if (pestana) pestana.location.href = leer; else window.location.href = leer;
    }).then((ok) => { if (!ok && pestana) pestana.close(); });
  });

  return { abrir, credenciales: () => credenciales };
}

// Validación rápida en el navegador; el servidor vuelve a validar.
export function emailValido(valor) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(valor);
}
