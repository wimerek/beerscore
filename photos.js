// Card 04: photo sizing rules (pure) and in-browser shrinking.
export const MAX_SIDE = 1280;
export const MAX_CHARS = 300000; // the saved data URL, so roughly a 220 KB JPEG
export const JPEG_PREFIX = 'data:image/jpeg;base64,';

/** New width and height so the longest side is at most `max`, keeping the shape. Never enlarges. */
export function fitWithin(width, height, max = MAX_SIDE) {
  const scale = Math.min(1, max / Math.max(width, height));
  return { width: Math.round(width * scale), height: Math.round(height * scale) };
}

/** Error message for a photo that can't be saved, or null if it's fine. */
export function photoError(dataUrl) {
  if (typeof dataUrl !== 'string' || !dataUrl.startsWith(JPEG_PREFIX)) return 'That file is not a photo.';
  if (dataUrl.length > MAX_CHARS) return 'That photo is too big, even after shrinking.';
  return null;
}

/**
 * Browser only: turns a picked image file into a small JPEG data URL.
 * Tries lower quality, then smaller sizes, until it fits under MAX_CHARS.
 */
export async function shrinkPhoto(file) {
  const bitmap = await createImageBitmap(file, { imageOrientation: 'from-image' });
  let side = MAX_SIDE;
  try {
    while (side >= 320) {
      const { width, height } = fitWithin(bitmap.width, bitmap.height, side);
      const canvas = document.createElement('canvas');
      canvas.width = width;
      canvas.height = height;
      canvas.getContext('2d').drawImage(bitmap, 0, 0, width, height);
      for (const quality of [0.85, 0.75, 0.65, 0.55, 0.45]) {
        const url = canvas.toDataURL('image/jpeg', quality);
        if (url.length <= MAX_CHARS) return url;
      }
      side = Math.round(side * 0.75);
    }
  } finally {
    bitmap.close?.();
  }
  throw new Error('That photo is too big, even after shrinking.');
}
