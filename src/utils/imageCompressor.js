import imageCompression from 'browser-image-compression';

/**
 * Comprime y convierte una imagen en el navegador del celular antes de subirla a Supabase Storage.
 * Blindado para Android y iPhone (incluyendo fotos .heic o cámaras de alta resolución).
 *
 * @param {File} file - Archivo original seleccionado desde cámara o galería móvil.
 * @param {(progress: number) => void} [onProgress] - Callback de progreso (0 a 100).
 * @returns {Promise<{ file: File, originalSize: number, compressedSize: number, reductionPercent: number, mimeType: string }>}
 */
export async function compressProductImage(file, onProgress) {
  if (!file) {
    throw new Error('No se seleccionó ninguna imagen.');
  }

  const originalSize = file.size;

  // Reglas técnicas obligatorias para despliegue gratuito:
  // - maxSizeMB: 0.25 (~250 KB máx)
  // - maxWidthOrHeight: 900
  // - fileType: 'image/jpeg' (fuerza JPEG estándar universal)
  // - useWebWorker: true (evita congelar pantalla móvil)
  const options = {
    maxSizeMB: 0.25,
    maxWidthOrHeight: 900,
    fileType: 'image/jpeg',
    useWebWorker: true,
    initialQuality: 0.82,
    onProgress: (percent) => {
      if (typeof onProgress === 'function') {
        onProgress(Math.min(98, Math.max(5, Math.round(percent))));
      }
    },
  };

  let processedBlob;

  try {
    processedBlob = await imageCompression(file, options);
  } catch (err) {
    console.warn('Compresión en navegador reportó advertencia/fallo:', err);
    // try / catch de respaldo: si el celular antiguo falla pero el archivo ya pesa <= 1 MB, usar el original
    if (originalSize <= 1024 * 1024) {
      processedBlob = file;
    } else {
      throw new Error(
        'La foto es demasiado pesada y tu navegador no pudo optimizarla. Intenta elegir otra imagen o tomar una captura.'
      );
    }
  }

  // Nombre único y seguro: prod_TIMESTAMP_RANDOM.jpg (evita caracteres especiales de celulares)
  const safeUniqueName = `prod_${Date.now()}_${Math.random().toString(36).substring(2, 7)}.jpg`;

  const compressedFile = new File(
    [processedBlob],
    safeUniqueName,
    { type: 'image/jpeg', lastModified: Date.now() }
  );

  if (typeof onProgress === 'function') {
    onProgress(100);
  }

  const compressedSize = compressedFile.size;
  const reductionPercent =
    originalSize > 0
      ? Math.max(0, Math.round(((originalSize - compressedSize) / originalSize) * 100))
      : 0;

  return {
    file: compressedFile,
    originalSize,
    compressedSize,
    reductionPercent,
    mimeType: 'image/jpeg',
  };
}
