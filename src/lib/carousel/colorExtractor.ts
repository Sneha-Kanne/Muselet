export interface ExtractedImagePalette {
  dataUrl: string;
  dominantColor: string;
  suggestedTextColor: string;
  recommendedOverlayOpacity: number;
  isDarkImage: boolean;
}

function rgbToHex(r: number, g: number, b: number): string {
  const clamp = (n: number) => Math.max(0, Math.min(255, Math.round(n)));
  return (
    '#' +
    [clamp(r), clamp(g), clamp(b)]
      .map((c) => c.toString(16).padStart(2, '0'))
      .join('')
      .toUpperCase()
  );
}

function relativeLuminance(r: number, g: number, b: number): number {
  const toLinear = (v: number) => {
    const s = v / 255;
    return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
  };
  return 0.2126 * toLinear(r) + 0.7152 * toLinear(g) + 0.0722 * toLinear(b);
}

function tintHex(r: number, g: number, b: number, mixTarget: [number, number, number], amount: number): string {
  return rgbToHex(
    r + (mixTarget[0] - r) * amount,
    g + (mixTarget[1] - g) * amount,
    b + (mixTarget[2] - b) * amount
  );
}

export async function processDroppedBackgroundImage(
  file: File
): Promise<ExtractedImagePalette> {
  if (!file.type.startsWith('image/')) {
    throw new Error('Please drop a valid image file (PNG, JPG, or WebP).');
  }

  const objectUrl = URL.createObjectURL(file);

  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error('Unable to decode dropped image.'));
      el.src = objectUrl;
    });

    // 1. Resize gracefully to <= 1440px max edge for crisp 1080x1350 export & fast storage
    const maxDim = 1440;
    const ratio = Math.min(1, maxDim / Math.max(img.naturalWidth || 1, img.naturalHeight || 1));
    const targetW = Math.max(1, Math.round((img.naturalWidth || 1080) * ratio));
    const targetH = Math.max(1, Math.round((img.naturalHeight || 1350) * ratio));

    const exportCanvas = document.createElement('canvas');
    exportCanvas.width = targetW;
    exportCanvas.height = targetH;
    const exportCtx = exportCanvas.getContext('2d');
    if (!exportCtx) {
      throw new Error('Canvas context unavailable.');
    }
    exportCtx.drawImage(img, 0, 0, targetW, targetH);
    const dataUrl = exportCanvas.toDataURL('image/jpeg', 0.86);

    // 2. Sample pixels on a 48x48 grid to extract dominant color & luminance
    const sampleSize = 48;
    const sampleCanvas = document.createElement('canvas');
    sampleCanvas.width = sampleSize;
    sampleCanvas.height = sampleSize;
    const sampleCtx = sampleCanvas.getContext('2d');
    if (!sampleCtx) {
      throw new Error('Color sampling context unavailable.');
    }
    sampleCtx.drawImage(img, 0, 0, sampleSize, sampleSize);
    const { data } = sampleCtx.getImageData(0, 0, sampleSize, sampleSize);

    const buckets = new Map<
      string,
      { count: number; rSum: number; gSum: number; bSum: number }
    >();

    let totalLum = 0;
    let countedPixels = 0;

    for (let i = 0; i < data.length; i += 4) {
      const a = data[i + 3];
      if (a < 128) continue;

      const r = data[i];
      const g = data[i + 1];
      const b = data[i + 2];

      totalLum += relativeLuminance(r, g, b);
      countedPixels++;

      // Quantize to 24-step buckets so dominant tone clusters cleanly
      const qr = Math.round(r / 24) * 24;
      const qg = Math.round(g / 24) * 24;
      const qb = Math.round(b / 24) * 24;
      const key = `${qr},${qg},${qb}`;

      const entry = buckets.get(key) ?? { count: 0, rSum: 0, gSum: 0, bSum: 0 };
      entry.count++;
      entry.rSum += r;
      entry.gSum += g;
      entry.bSum += b;
      buckets.set(key, entry);
    }

    let domR = 31;
    let domG = 27;
    let domB = 22;
    let bestCount = -1;

    for (const bucket of buckets.values()) {
      if (bucket.count > bestCount) {
        bestCount = bucket.count;
        domR = bucket.rSum / bucket.count;
        domG = bucket.gSum / bucket.count;
        domB = bucket.bSum / bucket.count;
      }
    }

    const dominantColor = rgbToHex(domR, domG, domB);
    const avgLum = countedPixels > 0 ? totalLum / countedPixels : 0.35;
    const isDarkImage = avgLum < 0.46;

    // Suggest a harmonious yet high-contrast readable text color tinted gently from dominant tone
    const suggestedTextColor = isDarkImage
      ? tintHex(domR, domG, domB, [250, 247, 242], 0.88)
      : tintHex(domR, domG, domB, [31, 27, 22], 0.86);

    const recommendedOverlayOpacity = isDarkImage ? 0.38 : 0.32;

    return {
      dataUrl,
      dominantColor,
      suggestedTextColor,
      recommendedOverlayOpacity,
      isDarkImage,
    };
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}
