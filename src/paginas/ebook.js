import { iniciarComun, linkWhatsApp, alScrollear } from './comun.js';
import { popupDescarga, emailValido } from './descarga.js';

iniciarComun();

const TITULO = '«La empresa que construimos, la familia que somos»';
const MENSAJE_COMPRA = `Hola Florencia, quiero comprar el ebook ${TITULO}. ¿Cómo hago para conseguir la contraseña?`;

document.querySelectorAll('[data-wa-compra]').forEach((a) => { a.href = linkWhatsApp(MENSAJE_COMPRA); });
document.querySelectorAll('[data-wa]').forEach((a) => { a.href = linkWhatsApp(a.dataset.wa); });

// ---------- Línea de pasos que se completa con el scroll ----------
const marcoPasos = document.querySelector('[data-pasos]');
const lineaPasos = document.querySelector('[data-pasos-linea]');
const pasos = [...document.querySelectorAll('[data-paso]')];
if (marcoPasos && lineaPasos) {
  alScrollear(marcoPasos, (p) => {
    lineaPasos.style.setProperty('--p', p.toFixed(3));
    pasos.forEach((paso, i) => paso.classList.toggle('is-alcanzado', p >= i / Math.max(1, pasos.length - 1) - 0.02));
  }, { inicio: 0.8, fin: 0.55 });
}

// ---------- Pop-up de acceso: email + contraseña ----------
const dialogo = document.getElementById('acceso');
const inputEmail = dialogo.querySelector('#email-ebook');
const inputPassword = dialogo.querySelector('#password-ebook');
const botonVer = dialogo.querySelector('[data-ver-password]');

botonVer.addEventListener('click', () => {
  const visible = inputPassword.type === 'text';
  inputPassword.type = visible ? 'password' : 'text';
  botonVer.setAttribute('aria-pressed', String(!visible));
  botonVer.setAttribute('aria-label', visible ? 'Mostrar contraseña' : 'Ocultar contraseña');
  botonVer.querySelector('i').className = visible ? 'ph ph-eye' : 'ph ph-eye-slash';
  inputPassword.focus();
});

popupDescarga({
  dialogo,
  endpoint: '/api/ebook/acceso',
  // Solo en esta pestaña: la contraseña no queda guardada en el dispositivo.
  almacen: sessionStorage,
  clave: 'ebook-acceso-v2',
  leerFormulario() {
    const email = inputEmail.value.trim();
    const password = inputPassword.value.trim();
    if (!emailValido(email)) {
      return { error: { mensaje: email ? 'Revisá tu email: parece que tiene un error de tipeo.' : 'Escribí tu email.', campo: inputEmail } };
    }
    if (!password) return { error: { mensaje: 'Pegá la contraseña que te enviamos por WhatsApp.', campo: inputPassword } };
    return { datos: { email, password } };
  },
  mensajes: {
    incorrecta: 'Esa contraseña no es correcta. Copiala completa desde WhatsApp, sin espacios de más, y pegala de nuevo.',
  },
  mensajeInvalidado: (codigo) => (codigo === 'incorrecta' ? 'La contraseña cambió. Pedí la nueva por WhatsApp y pegala acá.' : null),
});
