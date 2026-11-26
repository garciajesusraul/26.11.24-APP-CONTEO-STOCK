const LS_USUARIO = 'stock_usuario';
const LS_TEMA = 'stock_tema';
const LS_ESCALA = 'stock_escala';

export const TEMAS = ['claro', 'oscuro'] as const;
export type Tema = (typeof TEMAS)[number];

export const ESCALAS = [0.9, 1.0, 1.1, 1.25, 1.4] as const;
export type Escala = (typeof ESCALAS)[number];

export function cargarAjustes(): { usuario: string; tema: Tema; escala: Escala } {
  const usuario = localStorage.getItem(LS_USUARIO) || 'Marco';
  const tema = (localStorage.getItem(LS_TEMA) as Tema) || 'claro';
  const escala = ((localStorage.getItem(LS_ESCALA) ?? '1.0') as unknown) as Escala;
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
