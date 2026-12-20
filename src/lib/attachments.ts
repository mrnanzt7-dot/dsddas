import { AttachmentKind, LIMITS } from '../types/chat';

export interface PreparedAttachment {
  name: string;
  type: string;
  size: number;
  kind: AttachmentKind;
  base64: string;
  dataUrl: string;
  chunkCount: number;
}

export function formatFileSize(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return '0 B';
  if (bytes < 1024) return `${bytes} B`;
  const kb = bytes / 1024;
  if (kb < 1024) return `${kb.toFixed(kb < 10 ? 1 : 0)} KB`;
  const mb = kb / 1024;
  return `${mb.toFixed(1)} MB`;
}

function readFileAsDataUrl(file: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.onerror = () => reject(new Error('تعذر قراءة الملف.'));
    reader.readAsDataURL(file);
  });
}

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('تعذر معالجة الصورة.'));
    img.src = src;
  });
}

async function compressImageFile(file: File): Promise<{ dataUrl: string; type: string; size: number }> {
  const originalUrl = await readFileAsDataUrl(file);
  if (file.type === 'image/gif' && file.size <= LIMITS.attachmentMaxBytes) {
    return { dataUrl: originalUrl, type: file.type, size: file.size };
  }

  const img = await loadImage(originalUrl);
  const maxDim = 1280;
  let width = img.naturalWidth || img.width;
  let height = img.naturalHeight || img.height;

  if (width > maxDim || height > maxDim) {
    const ratio = Math.min(maxDim / width, maxDim / height);
    width = Math.max(1, Math.round(width * ratio));
    height = Math.max(1, Math.round(height * ratio));
  }

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    return { dataUrl: originalUrl, type: file.type || 'image/jpeg', size: file.size };
  }
  ctx.drawImage(img, 0, 0, width, height);

  const mime = file.type === 'image/png' ? 'image/webp' : 'image/jpeg';
  let quality = 0.82;
  let dataUrl = canvas.toDataURL(mime, quality);

  // Step down quality/resolution if still large
  while (dataUrl.length > 1_400_000 && quality > 0.45) {
    quality -= 0.12;
    dataUrl = canvas.toDataURL(mime, quality);
  }

  if (dataUrl.length > 1_800_000) {
    const scale = 0.65;
    const smallCanvas = document.createElement('canvas');
    smallCanvas.width = Math.max(1, Math.round(width * scale));
    smallCanvas.height = Math.max(1, Math.round(height * scale));
    const sCtx = smallCanvas.getContext('2d');
    if (sCtx) {
      sCtx.drawImage(canvas, 0, 0, smallCanvas.width, smallCanvas.height);
      dataUrl = smallCanvas.toDataURL('image/jpeg', 0.72);
    }
  }

  const commaIdx = dataUrl.indexOf(',');
  const base64Len = commaIdx >= 0 ? dataUrl.length - commaIdx - 1 : dataUrl.length;
  const approxBytes = Math.round((base64Len * 3) / 4);
  return {
    dataUrl,
    type: dataUrl.startsWith('data:image/webp') ? 'image/webp' : mime,
    size: approxBytes,
  };
}

export async function prepareAttachmentFile(file: File): Promise<PreparedAttachment> {
  const isImage = file.type.startsWith('image/') && file.type !== 'image/svg+xml';

  let dataUrl: string;
  let mimeType: string;
  let finalSize: number;

  if (isImage) {
    if (file.size > 12 * 1024 * 1024) {
      throw new Error('حجم الصورة كبير جداً. الحد الأقصى للصورة 12 ميجابايت قبل الضغط.');
    }
    const compressed = await compressImageFile(file);
    dataUrl = compressed.dataUrl;
    mimeType = compressed.type;
    finalSize = compressed.size;
  } else {
    if (file.size > LIMITS.attachmentMaxBytes) {
      throw new Error('حجم الملف يتجاوز الحد المسموح (2 ميجابايت). يرجى اختيار ملف أصغر.');
    }
    dataUrl = await readFileAsDataUrl(file);
    mimeType = file.type || 'application/octet-stream';
    finalSize = file.size;
  }

  const commaIdx = dataUrl.indexOf(',');
  const base64 = commaIdx >= 0 ? dataUrl.slice(commaIdx + 1) : '';
  if (!base64) {
    throw new Error('الملف فارغ أو غير صالح.');
  }

  const chunkCount = Math.ceil(base64.length / LIMITS.attachmentChunkChars);
  if (chunkCount > LIMITS.attachmentMaxChunks) {
    throw new Error('حجم الملف بعد الترميز يتجاوز الحد المسموح.');
  }

  return {
    name: file.name.trim().slice(0, LIMITS.attachmentNameMax) || (isImage ? 'image.jpg' : 'file'),
    type: mimeType.slice(0, LIMITS.attachmentTypeMax),
    size: finalSize,
    kind: isImage ? 'image' : 'file',
    base64,
    dataUrl,
    chunkCount,
  };
}

export function splitBase64IntoChunks(base64: string): string[] {
  const chunks: string[] = [];
  for (let i = 0; i < base64.length; i += LIMITS.attachmentChunkChars) {
    chunks.push(base64.slice(i, i + LIMITS.attachmentChunkChars));
  }
  return chunks;
}
