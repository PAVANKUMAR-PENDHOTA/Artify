/** Draws a preview image and repeated diagonal Artify Preview marks onto a canvas.
 * This is a display deterrent, not DRM: users can still capture screenshots.
 */
export function drawWatermark(canvas, image, label = 'Artify Preview') {
  if (!canvas || !image) return;
  const maxWidth = 1440;
  const ratio = Math.min(1, maxWidth / image.naturalWidth);
  const width = Math.max(1, Math.round(image.naturalWidth * ratio));
  const height = Math.max(1, Math.round(image.naturalHeight * ratio));
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  ctx.clearRect(0, 0, width, height);
  ctx.drawImage(image, 0, 0, width, height);

  const fontSize = Math.max(18, Math.min(width, height) * 0.055);
  ctx.save();
  ctx.translate(width / 2, height / 2);
  ctx.rotate(-Math.PI / 5.5);
  ctx.font = `800 ${fontSize}px Manrope, Arial, sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.lineWidth = Math.max(1, fontSize / 11);
  ctx.strokeStyle = 'rgba(25, 18, 46, 0.26)';
  ctx.fillStyle = 'rgba(255, 255, 255, 0.72)';
  const stepX = Math.max(220, width * 0.55);
  const stepY = Math.max(110, height * 0.28);
  for (let y = -height; y <= height; y += stepY) {
    for (let x = -width; x <= width; x += stepX) {
      ctx.strokeText(label, x, y);
      ctx.fillText(label, x, y);
    }
  }
  ctx.restore();
}
