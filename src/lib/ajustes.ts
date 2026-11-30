const LS_USUARIO = 'stock_usuario';
const LS_TEMA = 'stock_tema';
// Clave nueva (v2): el tamaño de la app ahora va de 50% a 150% y arranca en 80%
const LS_ESCALA = 'stock_escala_v2';

export const TEMAS = ['claro', 'oscuro'] as const;
export type Tema = (typeof TEMAS)[number];

/** Tamaño de la app: de 50% a 150%. El usuario la dejó en 80% (20% más chica). */
export const ESCALAS = [0.5, 0.6, 0.7, 0.8, 0.9, 1.0, 1.1, 1.2, 1.3, 1.4, 1.5] as const;
export type Escala = (typeof ESCALAS)[number];
export const ESCALA_POR_DEFECTO: Escala = 0.8;

export function cargarAjustes(): { usuario: string; tema: Tema; escala: Escala } {
  const usuario = localStorage.getItem(LS_USUARIO) || 'Marco';
  const tema = (localStorage.getItem(LS_TEMA) as Tema) || 'claro';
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