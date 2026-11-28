import { getDimensionConfig } from '@/src/lib/carousel/presets';
import type { CarouselDimension } from '@/src/types/carousel';

export interface ExportProgress {
  current: number;
  total: number;
  stage: string;
}

export interface ExportOptions {
  quality?: 1 | 2 | 3;
  format?: 'png' | 'jpeg';
  includeSafeZone?: boolean;
  customWidth?: number;
  customHeight?: number;
}

export function getExportPixelRatio(quality: 1 | 2 | 3 = 2): number {
  if (quality === 1) return 1;
  if (quality === 3) return 3;
  if (typeof window === 'undefined') return 2;
  return Math.max(2, Math.min(3, window.devicePixelRatio || 2));
}

export function sanitizeExportFilename(input: string, fallback: string): string {
  const cleaned = input
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9-]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 40);
  return cleaned || fallback;
}

export async function triggerFileDownload(blob: Blob, filename: string): Promise<void> {
  const safeFilename = filename.replace(/[^a-zA-Z0-9._-]+/g, '-');
  const isIosDevice =
    typeof navigator !== 'undefined' &&
    /iPad|iPhone|iPod/.test(navigator.userAgent) &&
    !('MSStream' in window);

  if (isIosDevice && typeof document !== 'undefined') {
    const objectUrl = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = objectUrl;
    link.download = safeFilename;
    link.target = '_blank';
    link.rel = 'noopener noreferrer';
    link.style.display = 'none';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    window.setTimeout(() => {
      URL.revokeObjectURL(objectUrl);
    }, 15_000);
    return;
  }

  const { saveAs } = await import('file-saver');
  saveAs(blob, safeFilename);
}

export async function ensureFontsLoaded(): Promise<void> {
  if (typeof document !== 'undefined' && 'fonts' in document) {
    try {
      await document.fonts.ready;
    } catch {
      // Ignore if document.fonts is partially supported
    }
  }
}

export async function ensureImagesLoaded(root: HTMLElement): Promise<void> {
  const imgs = Array.from(root.querySelectorAll('img'));
  await Promise.all(
    imgs.map((img) => {
      if (img.complete) return Promise.resolve();
      return new Promise<void>((resolve) => {
        const done = () => resolve();
        img.addEventListener('load', done, { once: true });
        img.addEventListener('error', done, { once: true });
        window.setTimeout(done, 3500);
      });
    })
  );
}

export function createCarouselExportFilter(
  includeSafeZone = false
): (domNode: HTMLElement) => boolean {
  return (domNode: HTMLElement) => {
    if (domNode instanceof HTMLElement) {
      if (
        domNode.classList.contains('no-export') ||
        domNode.dataset.exportIgnore === 'true'
      ) {
        return false;
      }
      if (
        domNode.classList.contains('react-resizable-handle') ||
        domNode.dataset.rndHandle === 'true'
      ) {
        return false;
      }
      if (!includeSafeZone && domNode.classList.contains('safe-zone-overlay')) {
        return false;
      }
    }
    return true;
  };
}

export async function renderNodeToImageDataUrl(
  node: HTMLElement,
  dimension: CarouselDimension,
  options: ExportOptions = {}
): Promise<string> {
  await ensureFontsLoaded();
  await ensureImagesLoaded(node);
  const { toPng, toJpeg } = await import('html-to-image');
  const dim = getDimensionConfig(dimension, options.customWidth, options.customHeight);
  const format = options.format ?? 'png';
  const pixelRatio = getExportPixelRatio(options.quality ?? 2);
  const includeSafeZone = Boolean(options.includeSafeZone);

  const renderConfig = {
    width: dim.width,
    height: dim.height,
    pixelRatio,
    cacheBust: true,
    skipFonts: false,
    quality: format === 'jpeg' ? 0.94 : 1,
    filter: createCarouselExportFilter(includeSafeZone),
  };

  if (format === 'jpeg') {
    return toJpeg(node, renderConfig);
  }
  return toPng(node, renderConfig);
}

export async function exportSingleSlideImage(
  node: HTMLElement,
  slideIndex: number,
  dimension: CarouselDimension,
  title = 'carousel',
  options: ExportOptions = {}
): Promise<void> {
  const format = options.format ?? 'png';
  const dataUrl = await renderNodeToImageDataUrl(node, dimension, options);
  const cleanTitle = sanitizeExportFilename(title, 'slide');
  const slideNum = String(slideIndex + 1).padStart(2, '0');
  const ext = format === 'jpeg' ? 'jpg' : 'png';
  const filename = `muselet-${cleanTitle}-slide-${slideNum}.${ext}`;

  const blob = await (await fetch(dataUrl)).blob();
  await triggerFileDownload(blob, filename);
}

export async function exportAllSlidesZip(
  renderSlideCallback: (index: number) => Promise<HTMLElement | null>,
  totalSlides: number,
  dimension: CarouselDimension,
  title = 'carousel',
  onProgress?: (progress: ExportProgress) => void,
  options: ExportOptions = {}
): Promise<void> {
  await ensureFontsLoaded();
  const { default: JSZip } = await import('jszip');
  const zip = new JSZip();
  const format = options.format ?? 'png';
  const ext = format === 'jpeg' ? 'jpg' : 'png';
  const cleanTitle = sanitizeExportFilename(title, 'carousel');

  for (let i = 0; i < totalSlides; i++) {
    onProgress?.({
      current: i + 1,
      total: totalSlides,
      stage: `Rendering slide ${i + 1} of ${totalSlides}...`,
    });

    const node = await renderSlideCallback(i);
    if (!node) {
      throw new Error(`Failed to mount artboard node for slide ${i + 1}`);
    }

    const dataUrl = await renderNodeToImageDataUrl(node, dimension, options);
    const base64Data = dataUrl.replace(/^data:image\/(png|jpeg);base64,/, '');
    const slideNum = String(i + 1).padStart(2, '0');
    zip.file(`muselet-slide-${slideNum}.${ext}`, base64Data, { base64: true });
  }

  onProgress?.({
    current: totalSlides,
    total: totalSlides,
    stage: 'Packaging ZIP bundle...',
  });

  const zipBlob = await zip.generateAsync({ type: 'blob' });
  const zipFilename =
    cleanTitle === 'carousel' || !cleanTitle
      ? 'muselet-carousel.zip'
      : `muselet-${cleanTitle}-carousel.zip`;
  await triggerFileDownload(zipBlob, zipFilename);
}

export async function exportSlidesPdf(
  renderSlideCallback: (index: number) => Promise<HTMLElement | null>,
  totalSlides: number,
  dimension: CarouselDimension,
  title = 'carousel',
  onProgress?: (progress: ExportProgress) => void,
  options: ExportOptions = {}
): Promise<void> {
  await ensureFontsLoaded();
  const { jsPDF } = await import('jspdf');
  const dim = getDimensionConfig(dimension, options.customWidth, options.customHeight);
  const cleanTitle = sanitizeExportFilename(title, 'carousel');

  // Always render PDF pages as lossless high-res PNG (>= 2x) with the exact same
  // handle-cleanup filter as PNG export so typography stays razor-sharp.
  const pdfOptions: ExportOptions = {
    ...options,
    format: 'png',
    quality: options.quality === 3 ? 3 : 2,
  };

  const pdf = new jsPDF({
    orientation: dim.height >= dim.width ? 'portrait' : 'landscape',
    unit: 'px',
    format: [dim.width, dim.height],
    hotfixes: ['px_scaling'],
    compress: true,
  });

  for (let i = 0; i < totalSlides; i++) {
    onProgress?.({
      current: i + 1,
      total: totalSlides,
      stage: `Rendering high-res PDF page ${i + 1} of ${totalSlides}...`,
    });

    const node = await renderSlideCallback(i);
    if (!node) {
      throw new Error(`Failed to mount artboard node for slide ${i + 1}`);
    }

    const dataUrl = await renderNodeToImageDataUrl(node, dimension, pdfOptions);
    if (i > 0) {
      pdf.addPage(
        [dim.width, dim.height],
        dim.height >= dim.width ? 'portrait' : 'landscape'
      );
    }
    pdf.addImage(dataUrl, 'PNG', 0, 0, dim.width, dim.height, undefined, 'SLOW');
  }

  const pdfBlob = pdf.output('blob');
  await triggerFileDownload(pdfBlob, `muselet-${cleanTitle}-carousel.pdf`);
}

export async function generateTemplatePreviewThumbnail(
  node: HTMLElement,
  dimension: CarouselDimension
): Promise<{ dataUrl: string; blob: Blob }> {
  const fullDataUrl = await renderNodeToImageDataUrl(node, dimension, {
    format: 'png',
    quality: 1,
    includeSafeZone: false,
  });

  const targetWidth = 300;
  const targetHeight = 375;

  const img = await new Promise<HTMLImageElement>((resolve, reject) => {
    const image = new Image();
    image.crossOrigin = 'anonymous';
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error('Could not decode slide preview image.'));
    image.src = fullDataUrl;
  });

  const canvas = document.createElement('canvas');
  canvas.width = targetWidth;
  canvas.height = targetHeight;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Could not initialize 2D canvas for template preview.');
  }

  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';

  // Cover-scale source slide cleanly into 300x375 (exact 4:5 ratio for 1080x1350)
  const srcRatio = img.width / img.height;
  const dstRatio = targetWidth / targetHeight;
  let drawWidth = targetWidth;
  let drawHeight = targetHeight;
  let offsetX = 0;
  let offsetY = 0;

  if (srcRatio > dstRatio) {
    drawWidth = targetHeight * srcRatio;
    offsetX = (targetWidth - drawWidth) / 2;
  } else if (srcRatio < dstRatio) {
    drawHeight = targetWidth / srcRatio;
    offsetY = (targetHeight - drawHeight) / 2;
  }

  ctx.drawImage(img, offsetX, offsetY, drawWidth, drawHeight);

  const dataUrl = canvas.toDataURL('image/png');
  const blob = await new Promise<Blob>((resolve, reject) => {
    canvas.toBlob((result) => {
      if (result) resolve(result);
      else reject(new Error('Failed to encode template thumbnail PNG.'));
    }, 'image/png');
  });

  return { dataUrl, blob };
}

export async function generateQrTransferUrl(textOrUrl: string): Promise<string> {
  const { default: QRCode } = await import('qrcode');
  return QRCode.toDataURL(textOrUrl, {
    width: 280,
    margin: 2,
    color: {
      dark: '#140F12',
      light: '#FBF8F6',
    },
  });
}

