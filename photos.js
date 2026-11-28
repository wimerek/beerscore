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

// ---- Card 06: list thumbnails ----
export const THUMB_SIDE = 120;
export const THUMB_MAX_CHARS = 20000;

/** The largest centered square inside a width × height image: { sx, sy, side }. */
export function centerSquare(width, height) {
  const side = Math.min(width, height);
  return { sx: Math.floor((width - side) / 2), sy: Math.floor((height - side) / 2), side };
}

/** Error message for a thumbnail that can't be saved, or null if it's fine. */
export function thumbError(dataUrl) {
  if (typeof dataUrl !== 'string' || !dataUrl.startsWith(JPEG_PREFIX)) return 'That thumbnail is not a JPEG.';
  if (dataUrl.length > THUMB_MAX_CHARS) return 'That thumbnail is too big.';
  return null;
}

/**
 * What to do about a beer's thumbnail, given its photos (newest first).
 * Returns { del, make }: delete the current thumbnail first, and/or make one from photo `make` (an ID).
 * Does nothing when the photo list is only the phone's saved copy (`fromCache`), which may be out of date.
 */
export function thumbPlan({ thumb, photos, isFamily, fromCache }) {
  const none = { del: false, make: null };
  if (fromCache) return none;
  if (thumb && photos.some((ph) => ph.id === thumb.photoId)) return none;
  if (thumb && !isFamily) return none; // only Derek or Drew can delete a stale thumbnail
  if (!thumb && !photos.length) return none;
  return { del: Boolean(thumb), make: photos.length ? photos[0].id : null };
}

/** Browser only: a 120 × 120 JPEG data URL cropped from the middle of a saved photo. */
export async function makeThumb(photoDataUrl) {
  const img = new Image();
  img.src = photoDataUrl;
  await img.decode();
  const { sx, sy, side } = centerSquare(img.naturalWidth, img.naturalHeight);
  const canvas = document.createElement('canvas');
  canvas.width = THUMB_SIDE;
  canvas.height = THUMB_SIDE;
  canvas.getContext('2d').drawImage(img, sx, sy, side, side, 0, 0, THUMB_SIDE, THUMB_SIDE);
  for (const quality of [0.75, 0.6, 0.45]) {
    const url = canvas.toDataURL('image/jpeg', quality);
    if (!thumbError(url)) return url;
  }
  throw new Error('That thumbnail is too big.');
}
