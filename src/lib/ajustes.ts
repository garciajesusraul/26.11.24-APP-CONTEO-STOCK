const LS_USUARIO = 'stock_usuario';
const LS_TEMA = 'stock_tema';
// Clave nueva (v2): el tamaño de la app ahora va de 50% a 150% y arranca en 80%
const LS_ESCALA = 'stock_escala_v2';
// Modo total de Raúl: puede abrir todas las pantallas aunque todavía no llegue la fecha
const LS_MODO_TOTAL = 'stock_modo_total';
// Marca de que ya se pasó el tema inicial a OSCURO (se hace una sola vez)
const LS_TEMA_OSCURO = 'stock_tema_oscuro_v1';

export const TEMAS = ['claro', 'oscuro'] as const;
export type Tema = (typeof TEMAS)[number];
/** El tema con el que arranca la app: OSCURO. */
export const TEMA_INICIAL: Tema = 'oscuro';

/** Tamaño de la app: de 50% a 150%. El usuario la dejó en 80% (20% más chica). */
export const ESCALAS = [0.5, 0.6, 0.7, 0.8, 0.9, 1.0, 1.1, 1.2, 1.3, 1.4, 1.5] as const;
export type Escala = (typeof ESCALAS)[number];
export const ESCALA_POR_DEFECTO: Escala = 0.8;

export function cargarAjustes(): { usuario: string; tema: Tema; escala: Escala } {
  // Una sola vez: el modo oscuro pasa a ser el inicial.
  // Después, si alguien elige claro desde Opciones, se respeta.
  if (localStorage.getItem(LS_TEMA_OSCURO) !== '1') {
    localStorage.removeItem(LS_TEMA);
    localStorage.setItem(LS_TEMA_OSCURO, '1');
  }

  const usuario = localStorage.getItem(LS_USUARIO) || 'Marco';
  const tema = (localStorage.getItem(LS_TEMA) as Tema) || TEMA_INICIAL;
  const guardada = Number(localStorage.getItem(LS_ESCALA));
  const escala = ((ESCALAS as readonly number[]).includes(guardada) ? guardada : ESCALA_POR_DEFECTO) as Escala;
  return { usuario, tema, escala };
}

export function guardarUsuario(nombre: string) {
  localStorage.setItem(LS_USUARIO, nombre);
}

export function guardarTema(tema: Tema) {
  localStorage.setItem(LS_TEMA, tema);
}

export function guardarEscala(escala: Escala) {
  localStorage.setItem(LS_ESCALA, String(escala));
}

/** Modo total (solo Raúl): abre todas las pantallas para probarlas. */
export function leerModoTotal(): boolean {
  return localStorage.getItem(LS_MODO_TOTAL) === '1';
}

export function guardarModoTotal(valor: boolean) {
  localStorage.setItem(LS_MODO_TOTAL, valor ? '1' : '0');
}