/**
 * Claves de acceso. Todo se guarda en el dispositivo (localStorage).
 * - Clave de inicio: se pide una sola vez al abrir la app (por defecto 2026).
 *   Raúl puede cambiarla desde Opciones.
 * - Clave de Raúl: se pide la primera vez que se elige ese usuario (1123) y
 *   después se recuerda en el mismo dispositivo.
 */

const LS_CLAVE_INICIO = 'stock_clave_inicio';
const LS_DESBLOQUEADO = 'stock_desbloqueado';
const LS_RAUL_OK = 'stock_raul_autorizado';

export const CLAVE_INICIO_POR_DEFECTO = '2026';
export const CLAVE_RAUL_POR_DEFECTO = '1123';

export function leerClaveInicio(): string {
  return localStorage.getItem(LS_CLAVE_INICIO) || CLAVE_INICIO_POR_DEFECTO;
}

export function guardarClaveInicio(clave: string) {
  localStorage.setItem(LS_CLAVE_INICIO, clave);
}

export function estaDesbloqueado(): boolean {
  return localStorage.getItem(LS_DESBLOQUEADO) === '1';
}

export function marcarDesbloqueado() {
  localStorage.setItem(LS_DESBLOQUEADO, '1');
}

export function raulEstaAutorizado(): boolean {
  return localStorage.getItem(LS_RAUL_OK) === '1';
}

export function autorizarRaul() {
  localStorage.setItem(LS_RAUL_OK, '1');
}

/** Para cuando haya que volver a pedir la clave de inicio (lo usaremos más adelante). */
export function bloquearApp() {
  localStorage.removeItem(LS_DESBLOQUEADO);
}

/**
 * Cerrar sesión: se vuelve a pedir usuario y contraseña la próxima vez.
 * También se olvida el permisito de Raúl, así tiene que poner su clave otra vez.
 */
export function cerrarSesion() {
  localStorage.removeItem(LS_DESBLOQUEADO);
  localStorage.removeItem(LS_RAUL_OK);
}

/** Comparación sin espacios: las claves son solo números. */
export function claveCorrecta(ingresada: string, esperada: string): boolean {
  return ingresada.trim() === esperada.trim() && ingresada.trim() !== '';
}
