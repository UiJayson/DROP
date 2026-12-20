export const RIDER_DOCUMENT_MAX_BYTES = 8 * 1024 * 1024;
export const RIDER_DOCUMENT_MIME_TYPES = ['image/jpeg', 'image/png', 'image/webp'] as const;
export type RiderDocumentMime = (typeof RIDER_DOCUMENT_MIME_TYPES)[number];
export type RiderDocumentExt = 'jpg' | 'png' | 'webp';

const jpegMagic = [0xff, 0xd8, 0xff];
const pngMagic = [0x89, 0x50, 0x4e, 0x47];

function startsWith(bytes: Uint8Array, magic: number[]): boolean {
  return magic.every((value, index) => bytes[index] === value);
}

function isWebp(bytes: Uint8Array): boolean {
  if (bytes.length < 12) {
    return false;
  }
  const riff = String.fromCharCode(bytes[0]!, bytes[1]!, bytes[2]!, bytes[3]!);
  const webp = String.fromCharCode(bytes[8]!, bytes[9]!, bytes[10]!, bytes[11]!);
  return riff === 'RIFF' && webp === 'WEBP';
}

function asciiPrefix(bytes: Uint8Array, length: number): string {
  let text = '';
  const limit = Math.min(bytes.length, length);
  for (let index = 0; index < limit; index += 1) {
    text += String.fromCharCode(bytes[index]!);
  }
  return text.trim().toLowerCase();
}

function looksLikeTextPayload(bytes: Uint8Array): boolean {
  const sample = asciiPrefix(bytes, 64);
  return (
    sample.startsWith('<svg') ||
    sample.startsWith('<?xml') ||
    sample.startsWith('<!doctype') ||
    sample.startsWith('<html') ||
    sample.startsWith('<script')
  );
}

export function sniffRiderDocumentMime(bytes: ArrayBuffer | Uint8Array): RiderDocumentMime | null {
  const view = bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes);
  if (view.length < 12 || looksLikeTextPayload(view)) {
    return null;
  }
  if (startsWith(view, jpegMagic)) {
    return 'image/jpeg';
  }
  if (startsWith(view, pngMagic)) {
    return 'image/png';
  }
  if (isWebp(view)) {
    return 'image/webp';
  }
  return null;
}

export function riderDocumentExtForMime(mime: RiderDocumentMime): RiderDocumentExt {
  if (mime === 'image/png') {
    return 'png';
  }
  if (mime === 'image/webp') {
    return 'webp';
  }
  return 'jpg';
}

export function validateRiderDocument(input: {
  bytes: ArrayBuffer | Uint8Array;
  declaredType?: string | null;
}): { ok: true; mime: RiderDocumentMime; ext: RiderDocumentExt } | { ok: false; message: string } {
  const view = input.bytes instanceof Uint8Array ? input.bytes : new Uint8Array(input.bytes);
  if (view.byteLength === 0) {
    return { ok: false, message: 'Choose a photo of your face, licence, or Keke.' };
  }
  if (view.byteLength > RIDER_DOCUMENT_MAX_BYTES) {
    return { ok: false, message: 'Use a photo smaller than 8 MB.' };
  }

  const sniffed = sniffRiderDocumentMime(view);
  if (!sniffed) {
    return { ok: false, message: 'Use a JPEG, PNG, or WebP photo.' };
  }

  const declared = (input.declaredType ?? '').trim().toLowerCase();
  if (declared && declared !== sniffed && !(declared === 'image/jpg' && sniffed === 'image/jpeg')) {
    return { ok: false, message: 'The file type does not match the photo contents.' };
  }

  return { ok: true, mime: sniffed, ext: riderDocumentExtForMime(sniffed) };
}
