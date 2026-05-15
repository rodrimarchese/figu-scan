// Captura un frame del <video> recortado al área de la guía,
// para reducir el tamaño enviado al OCR y mejorar la precisión.

export type CaptureOptions = {
  guideRatio?: number; // alto/ancho del recuadro guía relativo al video
  maxWidth?: number;
  quality?: number;
};

export function captureFrame(
  video: HTMLVideoElement,
  canvas: HTMLCanvasElement,
  opts: CaptureOptions = {}
): string | null {
  const { guideRatio = 1.25, maxWidth = 720, quality = 0.78 } = opts;
  const vw = video.videoWidth;
  const vh = video.videoHeight;
  if (!vw || !vh) return null;

  // Recuadro guía: centrado, ocupa ~70% del ancho del video.
  const guideW = Math.floor(vw * 0.72);
  const guideH = Math.floor(guideW * guideRatio);
  const sx = Math.max(0, Math.floor((vw - guideW) / 2));
  const sy = Math.max(0, Math.floor((vh - guideH) / 2));
  const sw = Math.min(guideW, vw - sx);
  const sh = Math.min(guideH, vh - sy);

  // Escalar a maxWidth para no enviar imagenes enormes.
  const scale = Math.min(1, maxWidth / sw);
  const dw = Math.round(sw * scale);
  const dh = Math.round(sh * scale);

  canvas.width = dw;
  canvas.height = dh;
  const ctx = canvas.getContext("2d");
  if (!ctx) return null;
  ctx.drawImage(video, sx, sy, sw, sh, 0, 0, dw, dh);

  try {
    return canvas.toDataURL("image/jpeg", quality);
  } catch {
    return null;
  }
}
