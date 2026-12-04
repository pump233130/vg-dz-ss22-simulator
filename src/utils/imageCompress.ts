/**
 * Compresses an uploaded card image on an offscreen canvas to <= ~90KB WebP
 * so custom card art stores cleanly in Firestore free tier without Firebase Storage.
 */
export async function compressCardImage(
  file: File
): Promise<{ dataUrl: string; kb: number }> {
  const bitmap = await createImageBitmap(file);
  const targetW = 300;
  const targetH = 420;

  const canvas = document.createElement('canvas');
  canvas.width = targetW;
  canvas.height = targetH;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas 2D context unavailable');

  // Cover-crop source into 5:7 Vanguard card ratio
  const srcRatio = bitmap.width / bitmap.height;
  const dstRatio = targetW / targetH;
  let sx = 0;
  let sy = 0;
  let sw = bitmap.width;
  let sh = bitmap.height;

  if (srcRatio > dstRatio) {
    sw = Math.round(bitmap.height * dstRatio);
    sx = Math.round((bitmap.width - sw) / 2);
  } else {
    sh = Math.round(bitmap.width / dstRatio);
    sy = Math.round((bitmap.height - sh) / 2);
  }

  ctx.drawImage(bitmap, sx, sy, sw, sh, 0, 0, targetW, targetH);
  bitmap.close();

  const tryEncode = (mime: string, q: number) => canvas.toDataURL(mime, q);

  let dataUrl = tryEncode('image/webp', 0.78);
  if (!dataUrl.startsWith('data:image/webp')) {
    dataUrl = tryEncode('image/jpeg', 0.78);
  }
  if (dataUrl.length > 120000) {
    dataUrl = tryEncode('image/webp', 0.58);
    if (!dataUrl.startsWith('data:image/webp')) {
      dataUrl = tryEncode('image/jpeg', 0.58);
    }
  }

  const kb = Math.round((dataUrl.length * 0.75) / 1024);
  return { dataUrl, kb };
}
