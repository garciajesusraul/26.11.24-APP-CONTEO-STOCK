/**
 * Iconos SVG propios (no hay librería de iconos instalada).
 * Todos acceptan tamaño y color por herencia.
 */

type P = { size?: number; className?: string };

const base = (size: number) => ({
  width: size,
  height: size,
  viewBox: '0 0 24 24',
  fill: 'none',
  xmlns: 'http://www.w3.org/2000/svg' as const,
});

/* Caja / Sector */
export function IconoSector({ size = 22, className }: P) {
  return (
    <svg {...base(size)} className={className}>
      <path d="M12 2.5 21 7v10l-9 4.5L3 17V7l9-4.5Z" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" />
      <path d="M3 7l9 4.5L21 7M12 11.5V21.5" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" />
    </svg>
  );
}

/* Columnas / barras */
export function IconoColumna({ size = 22, className }: P) {
  return (
    <svg {...base(size)} className={className}>
      <rect x="4" y="11" width="3.6" height="9" rx="1" fill="currentColor" />
      <rect x="10.2" y="6" width="3.6" height="14" rx="1" fill="currentColor" />
      <rect x="16.4" y="9" width="3.6" height="11" rx="1" fill="currentColor" />
    </svg>
  );
}

/* Fila / tres líneas */
export function IconoFila({ size = 22, className }: P) {
  return (
    <svg {...base(size)} className={className}>
      <rect x="3.5" y="5.5" width="17" height="3" rx="1.5" fill="currentColor" />
      <rect x="3.5" y="10.5" width="17" height="3" rx="1.5" fill="currentColor" />
      <rect x="3.5" y="15.5" width="17" height="3" rx="1.5" fill="currentColor" />
    </svg>
  );
}

/* Engranaje */
export function IconoEngranaje({ size = 22, className }: P) {
  return (
    <svg {...base(size)} className={className}>
      <path
        d="M12 15.2a3.2 3.2 0 1 0 0-6.4 3.2 3.2 0 0 0 0 6.4Z"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinejoin="round"
      />
      <path
        d="M19.4 12c0-.5 0-.9-.1-1.3l1.8-1.3-1.8-3.1-2.1.8c-.7-.5-1.4-1-2.2-1.3l-.3-2.3h-3.6l-.3 2.3c-.8.3-1.5.8-2.2 1.3l-2.1-.8-1.8 3.1 1.8 1.3c-.1.4-.1.8-.1 1.3s0 .9.1 1.3l-1.8 1.3 1.8 3.1 2.1-.8c.7.5 1.4 1 2.2 1.3l.3 2.3h3.6l.3-2.3c.8-.3 1.5-.8 2.2-1.3l2.1.8 1.8-3.1-1.8-1.3c.1-.4.1-.8.1-1.3Z"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinejoin="round"
      />
    </svg>
  );
}

/* Persona / usuario */
export function IconoUsuario({ size = 22, className }: P) {
  return (
    <svg {...base(size)} className={className}>
      <circle cx="12" cy="8.5" r="3.6" stroke="currentColor" strokeWidth="1.8" />
      <path d="M4.8 20c1-3.4 3.8-5 7.2-5s6.2 1.6 7.2 5" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
    </svg>
  );
}

/* Teclado */
export function IconoTeclado({ size = 22, className }: P) {
  return (
    <svg {...base(size)} className={className}>
      <rect x="2.5" y="6" width="19" height="12" rx="2" stroke="currentColor" strokeWidth="1.8" />
      <path d="M6 10h.01M9 10h.01M12 10h.01M15 10h.01M18 10h.01M7.5 14h9" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
    </svg>
  );
}

/* Guardar (disquete) */
export function IconoGuardar({ size = 22, className }: P) {
  return (
    <svg {...base(size)} className={className}>
      <path d="M5 3.5h11L20.5 8v12.5H5V3.5Z" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" />
      <path d="M8.5 3.5v5h7v-5M8.5 14.5h7v6h-7v-6Z" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" />
    </svg>
  );
}

/* Cámara / foto con + */
export function IconoCamara({ size = 22, className }: P) {
  return (
    <svg {...base(size)} className={className}>
      <rect x="3" y="7" width="18" height="13" rx="2.5" stroke="currentColor" strokeWidth="1.8" />
      <path d="M9 7l1.2-2h3.6L15 7" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" />
      <circle cx="12" cy="13.5" r="3.2" stroke="currentColor" strokeWidth="1.8" />
    </svg>
  );
}

/* Imagen de foto (placeholder) */
export function IconoImagen({ size = 22, className }: P) {
  return (
    <svg {...base(size)} className={className}>
      <rect x="3" y="4.5" width="18" height="15" rx="2.5" stroke="currentColor" strokeWidth="1.7" />
      <circle cx="8.6" cy="9.6" r="1.6" fill="currentColor" />
      <path d="M3.6 17.5l4.4-4 3.4 3 3-2.6 5.4 4.6" stroke="currentColor" strokeWidth="1.7" strokeLinejoin="round" />
    </svg>
  );
}

/* Lupa */
export function IconoLupa({ size = 22, className }: P) {
  return (
    <svg {...base(size)} className={className}>
      <circle cx="10.5" cy="10.5" r="6.5" stroke="currentColor" strokeWidth="1.9" />
      <path d="M15.5 15.5 21 21" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" />
    </svg>
  );
}

/* Excel / hoja */
export function IconoExcel({ size = 22, className }: P) {
  return (
    <svg {...base(size)} className={className}>
      <path d="M6 3h8l5 5v13H6V3Z" stroke="currentColor" strokeWidth="1.7" strokeLinejoin="round" />
      <path d="M14 3v5h5M9 12.5l4 5M13 12.5l-4 5" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" />
    </svg>
  );
}

/* Luna (modo oscuro) */
export function IconoLuna({ size = 22, className }: P) {
  return (
    <svg {...base(size)} className={className}>
      <path d="M20 14.5A8.5 8.5 0 0 1 9.5 4a8.5 8.5 0 1 0 10.5 10.5Z" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" />
    </svg>
  );
}

/* Ojo (ver / ocultar) */
export function IconoOjo({ size = 22, className, cerrado = false }: P & { cerrado?: boolean }) {
  return (
    <svg {...base(size)} className={className}>
      <path d="M2.5 12S6 6.5 12 6.5 21.5 12 21.5 12 18 17.5 12 17.5 2.5 12 2.5 12Z" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" />
      <circle cx="12" cy="12" r="2.6" stroke="currentColor" strokeWidth="1.8" />
      {cerrado && <path d="M4 20 20 4" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />}
    </svg>
  );
}

/* Candado */
export function IconoCandado({ size = 22, className }: P) {
  return (
    <svg {...base(size)} className={className}>
      <rect x="5" y="10.5" width="14" height="10.5" rx="2.2" stroke="currentColor" strokeWidth="1.8" />
      <path d="M8 10.5V8a4 4 0 0 1 8 0v2.5" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
      <circle cx="12" cy="15.5" r="1.3" fill="currentColor" />
    </svg>
  );
}

/* WhatsApp (burbuja de chat con teléfono) */
export function IconoWhatsapp({ size = 22, className }: P) {
  return (
    <svg {...base(size)} className={className}>
      <path d="M12 3a9 9 0 0 0-7.8 13.5L3 21l4.7-1.2A9 9 0 1 0 12 3Z" stroke="currentColor" strokeWidth="1.7" strokeLinejoin="round" />
      <path d="M8.6 9c.2 2.4 2.5 4.7 4.9 4.9l1-1.5-1.6-.7-.8.8a6 6 0 0 1-2.1-2.1l.8-.8-.7-1.6L8.6 9Z" fill="currentColor" />
    </svg>
  );
}

/* Clonar / copiar (dos hojas superpuestas) */
export function IconoClonar({ size = 22, className }: P) {
  return (
    <svg {...base(size)} className={className}>
      <rect x="8" y="8" width="12" height="12" rx="2" stroke="currentColor" strokeWidth="1.8" />
      <path d="M16 8V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h2" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
    </svg>
  );
}

/* Pantalla completa (esquinas afuera / adentro) */
export function IconoPantallaCompleta({ size = 22, className, salir = false }: P & { salir?: boolean }) {
  return (
    <svg {...base(size)} className={className}>
      {salir ? (
        <>
          <path d="M9 4v5H4M15 4v5h5M9 20v-5H4M15 20v-5h5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
        </>
      ) : (
        <>
          <path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
        </>
      )}
    </svg>
  );
}

/* Letra A (tamaño de letra) */
export function IconoLetra({ size = 22, className }: P) {
  return (
    <svg {...base(size)} className={className}>
      <path d="M4 18 10 6l6 12M6.6 14h6.8" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M16 18l2.6-6 2.6 6M17.2 15.6h2.8" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}