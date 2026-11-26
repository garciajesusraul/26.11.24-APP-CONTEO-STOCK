import { supabase } from './supabase';

let canvasCache: HTMLCanvasElement | null = null;
let ctxCache: CanvasRenderingContext2D | null = null;

function getCanvas(): { canvas: HTMLCanvasElement; ctx: CanvasRenderingContext2D } {
  if (!canvasCache) {
    canvasCache = document.createElement('canvas');
    ctxCache = canvasCache.getContext('2d')!;
  }
  return { canvas: canvasCache!, ctx: ctxCache! };
}

export async function comprimirImagen(file: File, maxAncho = 1280, calidad = 0.72): Promise<File> {
  const img = new Image();
  img.src = URL.createObjectURL(file);
  await new Promise<void>((resolve) => {
    img.onload = () => resolve();
    img.onerror = () => resolve();
  });

  const { canvas, ctx } = getCanvas();
  let { width, height } = img;
  if (width > maxAncho) {
    height = Math.round((height * maxAncho) / width);
    width = maxAncho;
  }
  canvas.width = width;
  canvas.height = height;
  ctx.drawImage(img, 0, 0, width, height);

  return new Promise<File>((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (!blob) return reject(new Error('No se pudo comprimir la imagen'));
        const nuevo = new File([blob], file.name.replace(/\.[^/.]+$/, '.jpg'), { type: 'image/jpeg' });
        resolve(nuevo);
      },
      'image/jpeg',
      calidad
    );
  });
}

export function urlFoto(path: string): string {
  return `${import.meta.env.VITE_SUPABASE_URL}/storage/v1/object/public/fotos/${path}`;
}

export async function subirFoto(registroId: string, archivo: File, orden: number): Promise<string> {
  const comprimida = await comprimirImagen(archivo);
  const nombre = `${registroId}/${Date.now()}_${Math.random().toString(36).slice(2)}.jpg`;
  const { error } = await supabase.storage.from('fotos').upload(nombre, comprimida, {
    contentType: 'image/jpeg',
    cacheControl: '3600',
    upsert: false,
  });
  if (error) throw error;
  return nombre;
}

export async function borrarFotoStorage(path: string): Promise<void> {
  await supabase.storage.from('fotos').remove([path]);
}
